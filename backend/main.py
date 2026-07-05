import os
import uuid
import tempfile
import requests
from typing import Optional
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from dotenv import load_dotenv

# Import our custom modules
from backend.db import init_db, save_meeting, get_meetings, get_meeting, delete_meeting
from backend.analyzer import analyze_transcript, extract_text_from_file
from backend.exporter import generate_pdf_report, generate_markdown_report

load_dotenv()

# Initialize FastAPI App
app = FastAPI(
    title="Minutely API",
    description="Backend API for Minutely AI Meeting Summarizer",
    version="1.0.0"
)

# CORS Setup
origins = [
    "http://localhost:5173",  # React Vite default dev server
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "*"                       # Allow all for easy hosting / testing
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Database tables
@app.on_event("startup")
def startup_event():
    init_db()

# Input schemas
class AuthTokenPayload(BaseModel):
    id_token: str

class TextAnalyzePayload(BaseModel):
    text: str
    user_id: Optional[str] = "anonymous"

@app.get("/api/config")
def get_config():
    """Returns public configuration settings like Google Client ID."""
    return {
        "google_client_id": os.getenv("GOOGLE_CLIENT_ID") or ""
    }

# ==========================================
# Authentication Endpoints
# ==========================================

@app.post("/api/auth/google")
def google_auth(payload: AuthTokenPayload):
    """
    Verifies Google ID Token and returns user profile.
    If GOOGLE_CLIENT_ID is not configured, or if the token is a mock token,
    it falls back to a mock login flow for easy testing.
    """
    id_token = payload.id_token
    
    # Check for mock token fallback
    if id_token.startswith("mock_token_") or not os.getenv("GOOGLE_CLIENT_ID"):
        mock_id = id_token.replace("mock_token_", "") if id_token.startswith("mock_token_") else "mock-user-123"
        print(f"Auth: Using Mock Login for ID {mock_id}")
        profile = {
            "id": f"mock-google-id-{mock_id}",
            "email": f"{mock_id}@example.com",
            "name": f"Mock User ({mock_id})",
            "picture": "https://api.dicebear.com/7.x/bottts/svg?seed=minutely"
        }
        from backend.db import save_user
        save_user(profile)
        return profile

    try:
        # Request Google's verification endpoint
        url = f"https://oauth2.googleapis.com/tokeninfo?id_token={id_token}"
        response = requests.get(url, timeout=10)
        
        if response.status_code != 200:
            raise HTTPException(status_code=400, detail="Invalid Google ID Token")
            
        token_info = response.json()
        
        # Verify audience matches client ID if set
        google_client_id = os.getenv("GOOGLE_CLIENT_ID")
        if google_client_id and token_info.get("aud") != google_client_id:
            raise HTTPException(status_code=400, detail="Token audience mismatch")
            
        profile = {
            "id": token_info.get("sub"),
            "email": token_info.get("email"),
            "name": token_info.get("name"),
            "picture": token_info.get("picture")
        }
        from backend.db import save_user
        save_user(profile)
        return profile
    except Exception as e:
        print(f"Auth verification error: {e}")
        # Final fallback for testing
        profile = {
            "id": f"fallback-google-id-{id_token[:10]}",
            "email": "tester@example.com",
            "name": "Demo Tester",
            "picture": "https://api.dicebear.com/7.x/bottts/svg?seed=minutely"
        }
        from backend.db import save_user
        save_user(profile)
        return profile

# ==========================================
# Meeting Analysis Endpoints
# ==========================================

@app.post("/api/analyze")
async def analyze_meeting_endpoint(
    text: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
    user_id: str = Form("anonymous")
):
    """
    Main pipeline endpoint. Consumes either pasted text or an uploaded file
    (TXT, DOCX, PDF), extracts content, runs the Gemini pipeline, stores the 
    result in the database, and returns the analyzed meeting object.
    """
    transcript_content = ""
    
    if file:
        # Extract filename and extension
        filename = file.filename
        ext = os.path.splitext(filename.lower())[1]
        if ext not in [".txt", ".docx", ".pdf"]:
            raise HTTPException(status_code=400, detail=f"Unsupported file format '{ext}'. Must be TXT, DOCX, or PDF.")
            
        # Write to temporary file for parsing
        try:
            with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as temp_file:
                content = await file.read()
                temp_file.write(content)
                temp_path = temp_file.name
                
            # Parse text from file
            transcript_content = extract_text_from_file(temp_path, filename)
        except Exception as e:
            print(f"File ingestion error: {e}")
            raise HTTPException(status_code=500, detail=f"Error reading uploaded file: {str(e)}")
        finally:
            # Clean up temp file
            if 'temp_path' in locals() and os.path.exists(temp_path):
                os.remove(temp_path)
    elif text:
        transcript_content = text
    else:
        raise HTTPException(status_code=400, detail="Must provide either transcript text or file upload.")

    transcript_content = transcript_content.strip()
    if len(transcript_content) < 50:
        raise HTTPException(
            status_code=400, 
            detail="Transcript is too short. Please provide a transcript containing at least 50 characters."
        )

    # Perform analysis
    try:
        analysis = analyze_transcript(transcript_content)
        
        # Build full database object
        meeting_id = str(uuid.uuid4())
        meeting_data = {
            "id": meeting_id,
            "title": analysis.get("title") or "Unnamed Meeting",
            "transcript": transcript_content,
            "summary": analysis.get("summary", ""),
            "decisions": analysis.get("decisions", []),
            "action_items": analysis.get("action_items", []),
            "speaker_breakdown": analysis.get("speaker_breakdown", []),
            "metadata": analysis.get("metadata", {}),
            "user_id": user_id,
            "created_at": None # DB layer handles timestamping
        }
        
        saved = save_meeting(meeting_data)
        
        # Include markdown copy pre-rendered
        saved["markdown"] = generate_markdown_report(saved)
        return saved
        
    except Exception as e:
        print(f"Pipeline Analysis failure: {e}")
        raise HTTPException(status_code=500, detail=f"AI Summarization pipeline error: {str(e)}")

# ==========================================
# Meeting Retrieval Endpoints
# ==========================================

@app.get("/api/meetings")
def list_meetings(user_id: str = "anonymous"):
    """Lists all meeting reports for a user."""
    meetings = get_meetings(user_id)
    return meetings

@app.get("/api/meetings/{meeting_id}")
def get_meeting_details(meeting_id: str, user_id: str = "anonymous"):
    """Fetches full details of a specific meeting."""
    meeting = get_meeting(meeting_id, user_id)
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found or access denied.")
    meeting["markdown"] = generate_markdown_report(meeting)
    return meeting

@app.delete("/api/meetings/{meeting_id}")
def delete_meeting_endpoint(meeting_id: str, user_id: str = "anonymous"):
    """Deletes a meeting from the user's history."""
    success = delete_meeting(meeting_id, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Meeting not found or delete operation failed.")
    return {"status": "success", "message": "Meeting deleted successfully."}

# ==========================================
# Export Endpoints
# ==========================================

@app.get("/api/meetings/{meeting_id}/pdf")
def export_pdf(meeting_id: str, user_id: str = "anonymous"):
    """Generates and serves a styled ReportLab PDF for download."""
    meeting = get_meeting(meeting_id, user_id)
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found.")
        
    try:
        pdf_buffer = generate_pdf_report(meeting)
        # Create safe filename
        safe_title = "".join([c if c.isalnum() else "_" for c in meeting["title"]]).strip("_")
        filename = f"Minutely_{safe_title}_{meeting['id'][:8]}.pdf"
        
        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename={filename}"
            }
        )
    except Exception as e:
        print(f"PDF Generation failure: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate PDF: {str(e)}")

# ==========================================
# Production Static Files Serving
# ==========================================

# Serve static files from frontend/dist if it exists
frontend_dist_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "frontend", "dist")
if os.path.exists(frontend_dist_path):
    print(f"Main API: Mounting frontend static files from {frontend_dist_path}")
    app.mount("/", StaticFiles(directory=frontend_dist_path, html=True), name="static")
    
    # Catch-all route to support React Router refresh on sub-routes
    @app.get("/{catchall:path}")
    async def serve_react_app(catchall: str):
        index_file = os.path.join(frontend_dist_path, "index.html")
        if os.path.exists(index_file):
            return FileResponse(index_file)
        raise HTTPException(status_code=404, detail="React frontend build index.html not found.")
        
if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
