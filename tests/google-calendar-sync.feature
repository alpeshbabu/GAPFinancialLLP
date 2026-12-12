@FR-12 @phase2
Feature: Google Calendar sync

  Scenario: Booking creates a calendar event with Meet link   # US-12.1
    Given Google Calendar is connected
    When a client books Tuesday 10:00 Pacific
    Then an event with a Google Meet link is created on the firm calendar
    And the client's confirmation email contains that Meet link

  Scenario: Busy events block slots                           # US-12.1
    Given the firm Google Calendar is busy Wednesday 13:00-15:00 Pacific
    When a visitor views Wednesday on "/book"
    Then the 1 PM and 2 PM slots are not offered

  Scenario: Google outage degrades gracefully                 # US-12.1 (unhappy path)
    Given the Google API is unreachable
    When a visitor loads availability and books a slot
    Then slots are computed from availability rules only and the booking succeeds
    And the admin sees a "Calendar sync error" banner
