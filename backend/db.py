import os
import sqlite3
import json
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY")

# Check if we should use Supabase or fallback to SQLite
USE_SUPABASE = bool(SUPABASE_URL and SUPABASE_ANON_KEY)
supabase_client = None

if USE_SUPABASE:
    try:
        from supabase import create_client, Client
        supabase_client = create_client(SUPABASE_URL, SUPABASE_ANON_KEY)
        print("Minutely DB: Connected to Supabase.")
    except Exception as e:
        print(f"Minutely DB: Failed to connect to Supabase: {e}. Falling back to SQLite.")
        USE_SUPABASE = False

SQLITE_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "minutely.db")

def init_db():
    """Initializes SQLite database if we are not using Supabase."""
    if not USE_SUPABASE:
        conn = sqlite3.connect(SQLITE_PATH)
        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS meetings (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                transcript TEXT NOT NULL,
                summary TEXT NOT NULL,
                decisions TEXT NOT NULL, -- JSON string
                action_items TEXT NOT NULL, -- JSON string
                speaker_breakdown TEXT NOT NULL, -- JSON string
                meeting_metadata TEXT NOT NULL, -- JSON string
                user_id TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
            )
        """)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT NOT NULL,
                name TEXT NOT NULL,
                picture TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
            )
        """)
        conn.commit()
        conn.close()
        print(f"Minutely DB: Local SQLite initialized at {SQLITE_PATH}.")
    else:
        print("Minutely DB: Using Supabase remote PostgreSQL tables.")

def save_user(user_profile: dict) -> dict:
    """Saves or updates a user profile in the database."""
    init_db()
    user_id = user_profile["id"]
    email = user_profile["email"]
    name = user_profile["name"]
    picture = user_profile.get("picture", "")
    created_at = datetime.utcnow().isoformat()
    
    if USE_SUPABASE:
        data = {
            "id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "created_at": created_at
        }
        try:
            supabase_client.table("users").upsert(data).execute()
        except Exception as e:
            print(f"Minutely DB: Failed to save user to Supabase: {e}")
        return data
    else:
        conn = sqlite3.connect(SQLITE_PATH)
        cursor = conn.cursor()
        cursor.execute(
            "INSERT OR REPLACE INTO users (id, email, name, picture) VALUES (?, ?, ?, ?)",
            (user_id, email, name, picture)
        )
        conn.commit()
        conn.close()
        return {
            "id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "created_at": created_at
        }

def save_meeting(meeting_data: dict) -> dict:
    """Saves a meeting record and returns the saved object."""
    # Ensure tables are ready (for SQLite)
    init_db()

    # Normalize fields for database ingestion
    meeting_id = meeting_data["id"]
    title = meeting_data["title"]
    transcript = meeting_data["transcript"]
    summary = meeting_data["summary"]
    decisions = meeting_data["decisions"]
    action_items = meeting_data["action_items"]
    speaker_breakdown = meeting_data["speaker_breakdown"]
    metadata = meeting_data["metadata"]
    user_id = meeting_data.get("user_id", "anonymous")
    created_at = meeting_data.get("created_at") or datetime.utcnow().isoformat()

    if USE_SUPABASE:
        # Supabase accepts list/dict structures natively for JSON/JSONB
        data = {
            "id": meeting_id,
            "title": title,
            "transcript": transcript,
            "summary": summary,
            "decisions": decisions,
            "action_items": action_items,
            "speaker_breakdown": speaker_breakdown,
            "meeting_metadata": metadata,
            "user_id": user_id,
            "created_at": created_at
        }
        res = supabase_client.table("meetings").insert(data).execute()
        # If response data is available, return it, else return our formatted data
        return res.data[0] if res.data else data
    else:
        # SQLite needs JSON columns serialized as text
        conn = sqlite3.connect(SQLITE_PATH)
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT OR REPLACE INTO meetings (id, title, transcript, summary, decisions, action_items, speaker_breakdown, meeting_metadata, user_id, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                meeting_id,
                title,
                transcript,
                summary,
                json.dumps(decisions),
                json.dumps(action_items),
                json.dumps(speaker_breakdown),
                json.dumps(metadata),
                user_id,
                created_at
            )
        )
        conn.commit()
        conn.close()
        
        # Return format matching python schema
        return {
            "id": meeting_id,
            "title": title,
            "transcript": transcript,
            "summary": summary,
            "decisions": decisions,
            "action_items": action_items,
            "speaker_breakdown": speaker_breakdown,
            "metadata": metadata,
            "user_id": user_id,
            "created_at": created_at
        }

def get_meetings(user_id: str = "anonymous") -> list:
    """Retrieves all meetings for a specific user."""
    init_db()
    if USE_SUPABASE:
        res = supabase_client.table("meetings").select("*").eq("user_id", user_id).order("created_at", desc=True).execute()
        meetings = []
        for row in (res.data or []):
            meetings.append({
                "id": row["id"],
                "title": row["title"],
                "transcript": row["transcript"],
                "summary": row["summary"],
                "decisions": row["decisions"],
                "action_items": row["action_items"],
                "speaker_breakdown": row["speaker_breakdown"],
                "metadata": row["meeting_metadata"],
                "user_id": row["user_id"],
                "created_at": row["created_at"]
            })
        return meetings
    else:
        conn = sqlite3.connect(SQLITE_PATH)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute(
            "SELECT * FROM meetings WHERE user_id = ? ORDER BY created_at DESC", 
            (user_id,)
        )
        rows = cursor.fetchall()
        meetings = []
        for r in rows:
            meetings.append({
                "id": r["id"],
                "title": r["title"],
                "transcript": r["transcript"],
                "summary": r["summary"],
                "decisions": json.loads(r["decisions"]),
                "action_items": json.loads(r["action_items"]),
                "speaker_breakdown": json.loads(r["speaker_breakdown"]),
                "metadata": json.loads(r["meeting_metadata"]),
                "user_id": r["user_id"],
                "created_at": r["created_at"]
            })
        conn.close()
        return meetings

def get_meeting(meeting_id: str, user_id: str = "anonymous") -> dict:
    """Retrieves a single meeting by ID."""
    init_db()
    if USE_SUPABASE:
        # If user_id is provided and not anonymous, we filter by it.
        # But we also want to allow fetching if they own it.
        query = supabase_client.table("meetings").select("*").eq("id", meeting_id)
        if user_id != "anonymous":
            query = query.eq("user_id", user_id)
        res = query.execute()
        if res.data:
            row = res.data[0]
            return {
                "id": row["id"],
                "title": row["title"],
                "transcript": row["transcript"],
                "summary": row["summary"],
                "decisions": row["decisions"],
                "action_items": row["action_items"],
                "speaker_breakdown": row["speaker_breakdown"],
                "metadata": row["meeting_metadata"],
                "user_id": row["user_id"],
                "created_at": row["created_at"]
            }
        return None
    else:
        conn = sqlite3.connect(SQLITE_PATH)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        if user_id != "anonymous":
            cursor.execute("SELECT * FROM meetings WHERE id = ? AND user_id = ?", (meeting_id, user_id))
        else:
            cursor.execute("SELECT * FROM meetings WHERE id = ?", (meeting_id,))
        row = cursor.fetchone()
        conn.close()
        if row:
            return {
                "id": row["id"],
                "title": row["title"],
                "transcript": row["transcript"],
                "summary": row["summary"],
                "decisions": json.loads(row["decisions"]),
                "action_items": json.loads(row["action_items"]),
                "speaker_breakdown": json.loads(row["speaker_breakdown"]),
                "metadata": json.loads(row["meeting_metadata"]),
                "user_id": row["user_id"],
                "created_at": row["created_at"]
            }
        return None

def delete_meeting(meeting_id: str, user_id: str = "anonymous") -> bool:
    """Deletes a meeting by ID."""
    init_db()
    if USE_SUPABASE:
        query = supabase_client.table("meetings").delete().eq("id", meeting_id)
        if user_id != "anonymous":
            query = query.eq("user_id", user_id)
        res = query.execute()
        return len(res.data) > 0 if res.data else True
    else:
        conn = sqlite3.connect(SQLITE_PATH)
        cursor = conn.cursor()
        if user_id != "anonymous":
            cursor.execute("DELETE FROM meetings WHERE id = ? AND user_id = ?", (meeting_id, user_id))
        else:
            cursor.execute("DELETE FROM meetings WHERE id = ?", (meeting_id,))
        conn.commit()
        affected = cursor.rowcount
        conn.close()
        return affected > 0
