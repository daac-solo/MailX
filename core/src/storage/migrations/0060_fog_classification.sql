-- Fog mode: message classification hints and per-sender category overrides.

ALTER TABLE messages ADD COLUMN classification_hints INTEGER NOT NULL DEFAULT 0;

CREATE TABLE sender_category_overrides (
    address TEXT NOT NULL PRIMARY KEY,
    category TEXT NOT NULL CHECK (category IN ('people', 'reading', 'notifications')),
    updated_at TEXT NOT NULL
) STRICT;
