import os
import sys
from datetime import datetime

# Add project root to sys.path so we can import backend
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.db import init_db, save_meeting, get_meetings, get_meeting
from backend.analyzer import get_mock_analysis
from backend.exporter import generate_pdf_report, generate_markdown_report

def run_tests():
    print("=== STARTING BACKEND TESTING ===")
    
    # 1. Init Database
    print("\n1. Testing Database Initialization...")
    init_db()
    
    # 2. Test Mock Analysis
    print("\n2. Testing Mock Analyzer...")
    mock_transcript = """
    John: Hey everyone, let's align on the website launch.
    Sarah: Yes, we need to decide on the launch date. I propose July 15th.
    John: Works for me. Let's make that our official target.
    Bob: I need to finalize the database migration before that. I will get it done by July 10th.
    Sarah: Excellent. John, can you prepare the newsletter slides by Friday?
    John: Sure, I will do that.
    """
    analysis = get_mock_analysis(mock_transcript)
    assert analysis["title"] is not None
    assert len(analysis["summary"]) > 0
    assert len(analysis["action_items"]) > 0
    print("Mock analyzer output validated.")
    
    # 3. Test Database Insertion
    print("\n3. Testing Database Save...")
    meeting_data = {
        "id": "test-uuid-12345",
        "title": "Project Launch Alignment",
        "transcript": mock_transcript,
        "summary": analysis["summary"],
        "decisions": analysis["decisions"],
        "action_items": analysis["action_items"],
        "speaker_breakdown": analysis["speaker_breakdown"],
        "metadata": analysis["metadata"],
        "user_id": "test-user-999"
    }
    
    saved = save_meeting(meeting_data)
    assert saved["id"] == "test-uuid-12345"
    print("Successfully saved meeting to database.")
    
    # 4. Test Retrieval
    print("\n4. Testing Database Retrieval...")
    fetched = get_meeting("test-uuid-12345", "test-user-999")
    assert fetched is not None
    assert fetched["title"] == "Project Launch Alignment"
    
    meetings = get_meetings("test-user-999")
    assert len(meetings) > 0
    print("Successfully retrieved saved meeting and list of meetings.")
    
    # 5. Test PDF Generation
    print("\n5. Testing PDF Exporter...")
    pdf_buffer = generate_pdf_report(fetched)
    pdf_bytes = pdf_buffer.getvalue()
    assert len(pdf_bytes) > 0
    
    pdf_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "test_meeting.pdf")
    with open(pdf_path, "wb") as f:
        f.write(pdf_bytes)
    print(f"Successfully generated PDF and saved to: {pdf_path}")
    
    # 6. Test Markdown Generation
    print("\n6. Testing Markdown Exporter...")
    markdown_content = generate_markdown_report(fetched)
    assert "# " in markdown_content
    assert "## " in markdown_content
    print("Successfully generated Markdown content.")
    
    print("\n=== ALL BACKEND TESTS PASSED SUCCESSFULLY! ===")

if __name__ == "__main__":
    run_tests()
