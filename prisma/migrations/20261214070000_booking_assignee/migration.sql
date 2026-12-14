-- Team approval: every notified team member gets a personal review link; whoever confirms is assigned
-- the booking and receives the calendar invitation.
ALTER TABLE "user" ADD COLUMN "title" TEXT,
                   ADD COLUMN "notifyBookings" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "Booking" ADD COLUMN "assignedToId" TEXT;

CREATE INDEX "Booking_assignedToId_idx" ON "Booking"("assignedToId");

ALTER TABLE "Booking" ADD CONSTRAINT "Booking_assignedToId_fkey"
  FOREIGN KEY ("assignedToId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
