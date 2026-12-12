@FR-10
Feature: Client cancel and reschedule

  Background:
    Given the cancel cutoff is 12 hours

  Scenario: Client cancels before the cutoff                  # US-10.1
    Given I have a confirmed booking starting in 3 days
    When I open my manage link and confirm cancellation
    Then the booking is "CANCELLED" and its slot is available on "/book"
    And the firm and I receive cancellation emails

  Scenario: Changes blocked inside the cutoff                 # US-10.1 (unhappy path)
    Given I have a confirmed booking starting in 6 hours
    When I open my manage link
    Then the Cancel and Reschedule buttons are not shown
    And I see "Please email us to change this booking"

  Scenario: Unknown token                                     # US-10.1 (unhappy path)
    When I open "/book/manage/not-a-real-token"
    Then the response status is 404

  Scenario: Client reschedules to an open slot                # US-10.2
    Given I have a confirmed booking starting in 3 days
    And another slot is available
    When I choose the new slot and confirm
    Then my booking moves to the new slot
    And the old slot is available
    And I receive an updated invite

  Scenario: Reschedule target taken                           # US-10.2 (unhappy path)
    Given I have a confirmed booking starting in 3 days
    And the target slot gets booked by someone else as I confirm
    When I confirm the reschedule
    Then the API responds 409 with code "SLOT_TAKEN"
    And my original booking is unchanged
