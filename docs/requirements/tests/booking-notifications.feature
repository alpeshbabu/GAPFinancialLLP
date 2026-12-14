@FR-8
Feature: Booking notifications

  Scenario: Request received, then confirmation with invite   # US-8.1
    Given I requested a consultation
    Then I receive a request-received email with a manage-booking link and no calendar invite
    When the firm confirms my request
    And the confirmation email is sent
    Then I receive an email showing the time in my time zone, the meeting link and a manage-booking link
    And it has an .ics attachment whose DTSTART equals the booked slot in UTC
    And "owner@example.com" receives a calendar invitation addressed to them for the confirmed slot

  Scenario: Email failure does not break the booking          # US-8.1 (unhappy path)
    Given the email provider returns an error
    When a booking is requested and the firm confirms it
    Then the booking remains "CONFIRMED"
    And its email status is "FAILED" after one retry
    And the admin bookings list shows a warning for it

  Scenario: Firm is notified of new requests                  # US-8.2
    Given BOOKING_NOTIFY_EMAILS is "owner@example.com"
    When a booking is requested
    Then "owner@example.com" receives a request notification with the client's details, service interest and confirm and decline links

  Scenario: Every team member on booking alerts gets a personal review link   # US-8.2
    Given a staff member "haresh@staff.test" named "Haresh Patel" receives booking requests
    And a staff member "quiet@staff.test" named "Quiet Member" has booking requests turned off
    When a booking is requested
    Then "owner@example.com" receives a request notification with the client's details, service interest and confirm and decline links
    And "haresh@staff.test" receives a request notification with their own confirm link
    And "quiet@staff.test" receives no request notification

  Scenario: 24-hour reminder sent exactly once                # US-8.3
    Given a confirmed booking starts in 24 hours and no reminder was sent
    When the reminder cron runs twice
    Then exactly 1 reminder email is sent
    And the booking has a reminderSentAt timestamp

  Scenario: Cron requires the secret                          # US-8.3 (unhappy path)
    When "/api/cron/reminders" is called without the cron secret
    Then the API responds 401
