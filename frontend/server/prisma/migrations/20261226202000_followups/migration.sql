ALTER TABLE "Appointment" ADD COLUMN "originalId" TEXT REFERENCES "Appointment"("id") ON DELETE RESTRICT,
 ADD COLUMN "internalNote" TEXT;
CREATE UNIQUE INDEX "one_active_followup" ON "Appointment"("originalId") WHERE "originalId" IS NOT NULL AND status IN ('PENDING','RESCHEDULED','CONFIRMED');
CREATE INDEX "clinic_schedule" ON "Appointment"("appointmentDate","startTime");
CREATE INDEX "unread_messages" ON "Message"("conversationId","senderType") WHERE "readAt" IS NULL;
