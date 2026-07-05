-- Table structure for Minutely meetings history
-- Run this in your Supabase SQL Editor if you are setting up Supabase PostgreSQL.

CREATE TABLE IF NOT EXISTS meetings (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    transcript TEXT NOT NULL,
    summary TEXT NOT NULL,
    decisions JSONB NOT NULL,
    action_items JSONB NOT NULL,
    speaker_breakdown JSONB NOT NULL,
    meeting_metadata JSONB NOT NULL, -- renamed to meeting_metadata to avoid PostgreSQL reserved keyword clashes if any
    user_id TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index for querying user meetings efficiently
CREATE INDEX IF NOT EXISTS meetings_user_id_idx ON meetings(user_id);
