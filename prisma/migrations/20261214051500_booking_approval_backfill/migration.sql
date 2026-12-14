-- Bookings confirmed before the approval flow existed were confirmed on creation.
UPDATE "Booking" SET "confirmedAt" = "createdAt" WHERE "status" = 'CONFIRMED' AND "confirmedAt" IS NULL;
