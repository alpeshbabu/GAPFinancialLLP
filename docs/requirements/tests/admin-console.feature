@FR-9
Feature: Admin console

  Scenario: Team member signs in with email and password     # US-9.1 (changed from magic link at the owner's request)
    Given "owner@example.com" is a seeded admin
    When they sign in with their email and password
    Then I am signed in and see the admin overview

  Scenario: Wrong password or unknown email is refused        # US-9.1 (unhappy path)
    When I sign in as "owner@example.com" with password "not-the-password"
    Then I see "Email or password is incorrect." and stay on the sign-in page
    When I sign in as "stranger@example.com" with password "anything-at-all"
    Then I see "Email or password is incorrect." and stay on the sign-in page

  Scenario: Deactivated team members can't sign in            # US-9.1 (unhappy path)
    Given "former@staff.test" is a deactivated staff member with password "former-password-123"
    When I sign in as "former@staff.test" with password "former-password-123"
    Then I see "Email or password is incorrect." and stay on the sign-in page

  Scenario: Forgotten password is reset by email              # US-9.1
    When I request a password reset for "owner@example.com"
    And I open the emailed link and choose "brand-new-password-456"
    Then I can sign in with "brand-new-password-456" but not with the old password

  Scenario: Unknown email gets no reset link                  # US-9.1 (unhappy path)
    When I request a password reset for "stranger@example.com"
    Then no email is sent

  Scenario: Admin routes require a session                    # US-9.1 (unhappy path)
    Given I am not signed in
    When I open "/admin/bookings"
    Then I am redirected to "/admin/sign-in"
    And "GET /api/admin/bookings" responds 401

  Scenario: Upcoming bookings list                            # US-9.2
    Given I am signed in as an admin and upcoming bookings exist
    When I open "/admin/bookings"
    Then bookings are sorted by start time in Pacific time with name, email, service and status

  Scenario: Admin confirms a consultation request             # US-9.2
    Given I am signed in as an admin and a pending consultation request exists
    Then the request is listed under Requests with status "Awaiting confirmation"
    When I confirm the request
    Then its status is "CONFIRMED" and the slot stays booked on "/book"
    And the client receives a confirmation email with a calendar invite
    And the firm receives a calendar invitation for the slot

  Scenario: Admin declines a consultation request             # US-9.2
    Given I am signed in as an admin and a pending consultation request exists
    When I decline the request with reason "Out of office"
    Then its status is "DECLINED", the slot is available on "/book" and the client is asked to pick another time

  Scenario: Firm confirms from the alert email's review link  # US-9.2
    Given a pending consultation request exists
    When I open the review link from the alert email and confirm
    Then its status is "CONFIRMED" and the slot stays booked on "/book"
    And the client receives a confirmation email with a calendar invite

  Scenario: Whoever confirms first takes the consultation     # US-9.2
    Given a pending consultation request exists
    And a staff member "haresh@staff.test" named "Haresh Patel" receives booking requests
    When "haresh@staff.test" confirms from their review link
    Then the booking is assigned to "haresh@staff.test" and the slot stays booked
    And "haresh@staff.test" receives the calendar invitation and "owner@example.com" is told "Haresh Patel" took it
    And the client is told they'll meet "Haresh Patel, Accountant"
    When "owner@example.com" tries to confirm the same request from their review link
    Then the API responds 422 with code "INVALID_STATE" and the booking is still "CONFIRMED"

  Scenario: Review link rejects a wrong token                 # US-9.2 (unhappy path)
    Given a pending consultation request exists
    When I open the review link with a wrong token
    Then the review page responds 404 and the request is still "PENDING"

  Scenario: A decided request cannot be decided again         # US-9.2 (unhappy path)
    Given a pending consultation request exists
    When I open the review link from the alert email and confirm
    And the confirm link is opened a second time
    Then the API responds 422 with code "INVALID_STATE" and the booking is still "CONFIRMED"

  Scenario: Admin cancels a booking and frees the slot        # US-9.2
    Given I am signed in as an admin and an upcoming confirmed booking exists
    When I cancel it with reason "Conflict"
    Then its status is "CANCELLED" and its slot is available on "/book"
    And the client receives a cancellation email with a rebook link

  Scenario: Mark a past booking as no-show                    # US-9.2
    Given I am signed in as an admin and a past confirmed booking exists
    When I mark it "No-show"
    Then its status is "NO_SHOW" and it is not listed under Upcoming

  Scenario: Edit weekly availability                          # US-9.3
    Given I am signed in as an admin
    When I set Friday availability to 09:00-12:00 only and save
    Then visitors see only 9, 10 and 11 AM Pacific slots on Fridays

  Scenario: Add a blackout                                    # US-9.3
    Given I am signed in as an admin
    When I add a blackout from Apr 13 00:00 to Apr 15 23:59 Pacific
    Then no slots are offered on Apr 13, 14 and 15

  Scenario: Availability change never auto-cancels bookings   # US-9.3 (unhappy path)
    Given a confirmed booking exists next Friday at 14:00 Pacific
    When I set Friday availability to 09:00-12:00 only and save
    Then the save succeeds and the booking is still "CONFIRMED"
    And I see a warning listing that booking

  Scenario: Invalid availability window                       # US-9.3 (unhappy path)
    Given I am signed in as an admin
    When I save a window with end 09:00 before start 12:00
    Then I see a validation error and nothing is saved

  Scenario: Review inquiries                                  # US-9.4
    Given I am signed in as an admin and NEW inquiries exist
    When I open "/admin/inquiries"
    Then I see them newest first with a "New" badge
    And I can mark one "Responded"
