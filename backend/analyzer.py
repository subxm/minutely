import os
import re
import json
import uuid
import requests
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field
import google.generativeai as genai
from dotenv import load_dotenv

# Document parsers
from docx import Document
from pypdf import PdfReader

load_dotenv()

# API Keys Configuration
gemini_key = os.getenv("GEMINI_API_KEY")
groq_key = os.getenv("GROQ_API_KEY")

if gemini_key:
    genai.configure(api_key=gemini_key)
    print("Minutely Analyzer: Gemini API Configured.")
elif groq_key:
    print("Minutely Analyzer: Groq API Configured.")
else:
    print("Minutely Analyzer: WARNING - Neither GEMINI_API_KEY nor GROQ_API_KEY found. Fallback mock generator will be used.")

# ==========================================
# Pydantic Schemas for Structured JSON Output
# ==========================================

class ActionItem(BaseModel):
    task: str = Field(description="The action item task description. What needs to be done.")
    owner: str = Field(description="The name of the person assigned to this task. Return 'Unassigned' if no specific owner is mentioned.")
    priority: str = Field(description="Priority of the task: High, Medium, or Low. Infer based on urgency and tone.")
    deadline: Optional[str] = Field(None, description="Deadline or date mentioned for this task, if any. Return null if not mentioned.")

class Decision(BaseModel):
    decision: str = Field(description="Key decision made during the meeting.")
    confidence: str = Field(description="Confidence level of this extraction: High, Medium, or Low.")

class SpeakerDetail(BaseModel):
    speaker: str = Field(description="Name or label of the speaker.")
    summary: str = Field(description="Short summary of what this speaker talked about or contributed.")

class MeetingMetadata(BaseModel):
    date: str = Field(description="Date of the meeting. If not found in transcript, use 'Unknown' or estimate.")
    duration_estimate: str = Field(description="Estimated duration of the meeting (e.g. '30 mins', '1 hr') based on transcript length or context.")
    participant_count: int = Field(description="Number of unique participants detected.")
    topic: str = Field(description="Overall main topic/topic detected of the meeting.")

class MeetingAnalysis(BaseModel):
    title: str = Field(description="A descriptive title for the meeting.")
    summary: str = Field(description="A 3-5 sentence plain English summary of the entire meeting.")
    decisions: List[Decision] = Field(description="List of key decisions made. If none, return empty list.")
    action_items: List[ActionItem] = Field(description="List of action items. If none, return empty list.")
    speaker_breakdown: List[SpeakerDetail] = Field(description="Breakdown of who spoke about what. If no speakers are identifiable, return empty list.")
    metadata: MeetingMetadata = Field(description="Meeting metadata.")

# ==========================================
# Ingestion and Parsing functions
# ==========================================

def extract_text_from_file(file_path: str, filename: str) -> str:
    """Extracts raw text from TXT, DOCX, or PDF files."""
    ext = os.path.splitext(filename.lower())[1]
    
    if ext == ".txt":
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            return f.read()
            
    elif ext == ".docx":
        doc = Document(file_path)
        full_text = []
        for para in doc.paragraphs:
            full_text.append(para.text)
        return "\n".join(full_text)
        
    elif ext == ".pdf":
        reader = PdfReader(file_path)
        full_text = []
        for page in reader.pages:
            text = page.extract_text()
            if text:
                full_text.append(text)
        return "\n".join(full_text)
        
    else:
        raise ValueError(f"Unsupported file extension: {ext}")

def preprocess_transcript(text: str) -> str:
    """
    Cleans transcript by removing repetitive timestamps, extra newlines, 
    and doing basic normalization to make it easier for Gemini to parse.
    """
    # Remove common timestamp patterns, e.g., [00:12:30], 12:30 PM, 01:23
    text = re.sub(r'\[\d{2}:\d{2}(:\d{2})?\]', '', text)
    text = re.sub(r'\b\d{2}:\d{2}(:\d{2})?\b', '', text)
    
    # Remove multiple spaces/newlines
    text = re.sub(r'\n+', '\n', text)
    text = re.sub(r' +', ' ', text)
    
    return text.strip()

# ==========================================
# Mock Analyzer (Fallback)
# ==========================================

def get_mock_analysis(transcript: str) -> dict:
    """Generates a realistic, structured mock analysis from a transcript when API is unavailable."""
    # Try to extract potential speaker names from the transcript
    lines = transcript.split("\n")
    speakers = set()
    for line in lines[:30]:
        match = re.match(r'^([^:]+):', line)
        if match:
            # Clean speaker name
            sp = match.group(1).strip()
            if len(sp) < 30 and not any(x in sp.lower() for x in ["http", "www", "january", "february"]):
                speakers.add(sp)
                
    if not speakers:
        speakers = {"Alex", "Jordan", "Taylor"}
        
    speaker_list = list(speakers)
    
    # Simple heuristic to extract a topic or title
    title_match = re.search(r'(project|launch|budget|design|marketing|sprint|weekly)', transcript.lower())
    topic = title_match.group(1).capitalize() if title_match else "General Update"
    title = f"{topic} Alignment Meeting"
    
    # Build decisions
    decisions = [
        {"decision": f"Agreed to proceed with the Q3 {topic} plan.", "confidence": "High"},
        {"decision": "Decided to run testing cycles on a weekly cadence starting next Tuesday.", "confidence": "Medium"}
    ]
    
    # Build action items
    action_items = [
        {
            "task": f"Prepare the slides for the Q3 {topic} review.",
            "owner": speaker_list[0] if len(speaker_list) > 0 else "Alex",
            "priority": "High",
            "deadline": "Friday EOD"
        },
        {
            "task": "Set up database schemas and repository structure.",
            "owner": speaker_list[1] if len(speaker_list) > 1 else "Jordan",
            "priority": "Medium",
            "deadline": "Next Monday"
        },
        {
            "task": "Coordinate calendar syncs and schedule follow-ups.",
            "owner": "Unassigned",
            "priority": "Low",
            "deadline": "Next week"
        }
    ]
    
    # Build speaker breakdown
    speaker_breakdown = []
    topics_pool = ["design requirements", "timeline expectations", "testing criteria", "resource allocation"]
    for i, sp in enumerate(speaker_list[:4]):
        tp = topics_pool[i % len(topics_pool)]
        speaker_breakdown.append({
            "speaker": sp,
            "summary": f"Discussed details regarding {tp} and aligned with the group on next steps."
        })
        
    return {
        "title": title,
        "summary": f"The team gathered to discuss details of the Q3 {topic} plan and set core milestones. Key tasks were distributed among participants, with critical reviews scheduled for the end of the week. Progress on database development and calendar alignments will continue as scheduled. Overall, the group aligned on goals and expects to finalize the setup within the next sprint.",
        "decisions": decisions,
        "action_items": action_items,
        "speaker_breakdown": speaker_breakdown,
        "metadata": {
            "date": datetime.now().strftime("%Y-%m-%d"),
            "duration_estimate": "30 minutes" if len(transcript) < 10000 else "1 hour",
            "participant_count": len(speaker_list),
            "topic": topic
        }
    }

# ==========================================
# Core AI Pipeline
# ==========================================

def analyze_transcript(transcript: str) -> dict:
    """
    Cleans the transcript, routes it to the configured AI API (Groq or Gemini),
    and falls back to mock analysis if both are missing or if calls fail.
    """
    cleaned_text = preprocess_transcript(transcript)
    
    if not cleaned_text:
        raise ValueError("The transcript content is empty or contains only whitespace.")
        
    # Standard Instructions for structured JSON extraction
    system_instruction = f"""
    You are an expert AI meeting summarizer. Your task is to analyze the meeting transcript and extract high-quality, structured information matching the specified JSON schema.
    
    You MUST output ONLY a valid JSON object matching this exact schema:
    {{
      "title": "A descriptive title for the meeting",
      "summary": "A 3-5 sentence summary of the entire meeting in plain, clear English",
      "decisions": [
        {{
          "decision": "Key decision made",
          "confidence": "High, Medium, or Low"
        }}
      ],
      "action_items": [
        {{
          "task": "Action item task description",
          "owner": "Name of assignee, or 'Unassigned' if none is specified",
          "priority": "High, Medium, or Low",
          "deadline": "Deadline or date mentioned, or null if none is mentioned"
        }}
      ],
      "speaker_breakdown": [
        {{
          "speaker": "Name of speaker",
          "summary": "Short summary of what this speaker talked about"
        }}
      ],
      "metadata": {{
        "date": "Date of meeting (YYYY-MM-DD format). If not found, use current date ({datetime.now().strftime('%Y-%m-%d')})",
        "duration_estimate": "Estimated duration (e.g. '30 mins', '1 hr')",
        "participant_count": 0,
        "topic": "Overall main topic detected"
      }}
    }}
    
    Rules:
    - Be strictly grounded in the transcript: do not hallucinate tasks, owners, or decisions.
    - If speakers are not labeled in the dialogue (e.g. "Speaker: text"), the speaker_breakdown list should be empty.
    - The output must be pure valid JSON only, without any markdown formatting wrappers or backticks.
    """

    prompt = f"""
    Analyze this transcript:
    ---
    {cleaned_text}
    ---
    """

    # 1. Groq Path
    if groq_key:
        print("Minutely Analyzer: Analyzing with Groq...")
        url = "https://api.groq.com/openai/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {groq_key}",
            "Content-Type": "application/json"
        }
        
        # Primary model: llama-3.3-70b-versatile (high speed and quality)
        models_to_try = ["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "qwen/qwen3.6-27b"]
        
        for model_name in models_to_try:
            data = {
                "model": model_name,
                "messages": [
                    {"role": "system", "content": system_instruction},
                    {"role": "user", "content": prompt}
                ],
                "response_format": {"type": "json_object"},
                "temperature": 0.2
            }
            
            try:
                response = requests.post(url, headers=headers, json=data, timeout=30)
                if response.status_code == 200:
                    res_json = response.json()
                    content = res_json["choices"][0]["message"]["content"]
                    
                    # Clean up common markdown wrappers if the model ignored instructions
                    cleaned_content = re.sub(r"^```json\s*", "", content.strip())
                    cleaned_content = re.sub(r"\s*```$", "", cleaned_content)
                    
                    return json.loads(cleaned_content)
                else:
                    print(f"Minutely Analyzer: Groq model {model_name} failed with status {response.status_code}: {response.text}")
            except Exception as e:
                print(f"Minutely Analyzer: Groq request failed for model {model_name}: {e}")
                
        print("Minutely Analyzer: Groq API attempts failed. Checking Gemini fallback...")

    # 2. Gemini Path
    if gemini_key:
        print("Minutely Analyzer: Analyzing with Gemini...")
        gemini_prompt = f"{system_instruction}\n\n{prompt}"
        try:
            model = genai.GenerativeModel('gemini-1.5-flash')
            response = model.generate_content(
                gemini_prompt,
                generation_config=genai.GenerationConfig(
                    response_mime_type="application/json",
                    response_schema=MeetingAnalysis,
                    temperature=0.2
                )
            )
            return json.loads(response.text)
        except Exception as e:
            print(f"Minutely Analyzer: Gemini API failed: {e}")

    # 3. Fallback to Mock
    print("Minutely Analyzer: Using fallback mock analysis.")
    return get_mock_analysis(cleaned_text)
