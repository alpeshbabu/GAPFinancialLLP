@FR-7
Feature: Consultation booking calendar
  1-hour slots; booked slots grayed out and unselectable; one booking per slot.
  A booking starts as a PENDING request that holds the slot until the firm confirms or declines it (FR-9).

  Background:
    Given the firm time zone is "America/Los_Angeles"
    And availability is Monday to Friday 09:00-12:00 and 13:00-17:00
    And minimum notice is 24 hours and the horizon is 30 days

  Scenario: Open slots for a weekday                          # US-7.1
    Given there are no bookings
    And my browser time zone is "America/Los_Angeles"
    When I open "/book" and select next Tuesday
    Then I see 7 available slots: "9:00 AM", "10:00 AM", "11:00 AM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM"

  Scenario: Slots are shown in the client's time zone         # US-7.1
    Given my browser time zone is "America/New_York"
    When I view slots for next Tuesday
    Then the 09:00 Pacific slot is labelled "12:00 PM"
    And the page states times are shown in Eastern Time

  Scenario: Minimum notice hides near-term slots              # US-7.1
    Given the current time is Monday 10:00 Pacific
    When I view Monday and Tuesday
    Then no Monday slots are shown
    And Tuesday slots before 10:00 Pacific are not shown

  Scenario: Blackout dates have no availability               # US-7.1
    Given a blackout covers next Wednesday
    When I view the calendar
    Then next Wednesday is muted and shows "No availability"

  Scenario: Booked slot is grayed out and unselectable        # US-7.2
    Given the Tuesday 10:00 Pacific slot has a confirmed booking
    When I view Tuesday
    Then the "10:00 AM" slot is gray with a strikethrough and the label "Booked"
    And activating it with a click or the Enter key does not select it
    And it is announced as "10:00 AM, booked, unavailable"
    And neither the page nor the availability API response contains the booker's details

  Scenario: Successful booking request                        # US-7.3
    Given I selected an available slot and entered valid details
    When I confirm the booking
    Then a booking is stored with status "PENDING" for that slot
    And I am on "/book/requested" showing the requested time in my time zone and that the firm will confirm it
    And other visitors see that slot as "Booked"

  Scenario: Slot taken between page load and submit           # US-7.3 (unhappy path)
    Given I selected the Tuesday 10:00 Pacific slot
    And another visitor books that slot before I submit
    When I confirm the booking
    Then the API responds 409 with code "SLOT_TAKEN"
    And I see "Sorry — that time was just booked. Please choose another."
    And the slots are refreshed and my form inputs are preserved

  Scenario: Concurrent requests for the same slot             # US-7.3 (unhappy path)
    Given the Tuesday 11:00 Pacific slot is available
    When 5 booking requests for that slot are sent in parallel
    Then exactly 1 response is 201 and 4 responses are 409
    And exactly 1 active booking exists for that slot

  Scenario: Per-email active booking limit                    # US-7.3 (unhappy path)
    Given "pat@example.com" has 2 future active bookings
    When "pat@example.com" tries to book another slot
    Then the API responds 422 with code "BOOKING_LIMIT"

  Scenario: Non-offered slot is rejected                      # US-7.3 (unhappy path)
    When a booking is submitted for next Tuesday 10:30 Pacific
    Then the API responds 422 with code "SLOT_UNAVAILABLE"
    And no booking is stored
