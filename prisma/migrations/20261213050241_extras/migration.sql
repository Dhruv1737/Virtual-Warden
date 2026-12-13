CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE SEQUENCE IF NOT EXISTS complaint_ticket_seq START 1;

-- CreateIndex
CREATE INDEX "Complaint_title_trgm_idx" ON "Complaint" USING GIN ("title" gin_trgm_ops);
