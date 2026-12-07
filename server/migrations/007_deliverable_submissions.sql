CREATE TABLE deliverable_submissions (
  id TEXT PRIMARY KEY,
  deliverable_id TEXT NOT NULL REFERENCES deliverables(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  evidence_url TEXT NOT NULL DEFAULT '',
  filename TEXT,
  content_type TEXT,
  document BLOB,
  note TEXT NOT NULL DEFAULT '',
  review_status TEXT CHECK (review_status IN ('approved', 'changes_requested')),
  review_note TEXT NOT NULL DEFAULT '',
  reviewer_id TEXT REFERENCES users(id),
  reviewed_at TEXT,
  CHECK (
    (evidence_url <> '' AND filename IS NULL AND content_type IS NULL AND document IS NULL)
    OR (evidence_url = '' AND filename IS NOT NULL AND content_type IS NOT NULL AND document IS NOT NULL)
  )
);
CREATE INDEX deliverable_submissions_task ON deliverable_submissions(deliverable_id);
CREATE UNIQUE INDEX deliverable_submissions_pending ON deliverable_submissions(deliverable_id) WHERE review_status IS NULL;
