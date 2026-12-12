@FR-8
Feature: Booking notifications

  Scenario: Client confirmation email with invite             # US-8.1
    Given my booking is confirmed
    When the confirmation email is sent
    Then I receive an email showing the time in my time zone, the meeting link and a manage-booking link
    And it has an .ics attachment whose DTSTART equals the booked slot in UTC

  Scenario: Email failure does not break the booking          # US-8.1 (unhappy path)
    Given the email provider returns an error
    When a booking is confirmed
    Then the booking remains "CONFIRMED"
    And its email status is "FAILED" after one retry
    And the admin bookings list shows a warning for it

  Scenario: Firm is notified of new bookings                  # US-8.2
    Given BOOKING_NOTIFY_EMAILS is "owner@example.com"
    When a booking is confirmed
    Then "owner@example.com" receives a notification with the client's details and service interest

  Scenario: 24-hour reminder sent exactly once                # US-8.3
    Given a confirmed booking starts in 24 hours and no reminder was sent
    When the reminder cron runs twice
    Then exactly 1 reminder email is sent
    And the booking has a reminderSentAt timestamp

  Scenario: Cron requires the secret                          # US-8.3 (unhappy path)
    When "/api/cron/reminders" is called without the cron secret
    Then the API responds 401
