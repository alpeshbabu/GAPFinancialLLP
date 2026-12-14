@FR-6
Feature: Contact and inquiry form

  Scenario: Valid inquiry is stored and the firm is notified  # US-6.1
    Given I am on "/contact"
    When I submit the form with valid details and a passing spam check
    Then I see "Thanks — we'll reply within one business day"
    And an inquiry is stored with status "NEW"
    And the firm receives a notification email with my details

  Scenario: Invalid email is rejected                         # US-6.1 (unhappy path)
    Given I am on "/contact"
    When I submit the form with email "abc"
    Then I see an inline error on the email field
    And no inquiry is stored

  Scenario: Rate limit                                        # US-6.1 (unhappy path)
    Given my IP has submitted 5 inquiries in the last minute
    When I submit another inquiry
    Then the API responds 429
    And the form shows "Too many attempts, please try again shortly"

  Scenario: Honeypot submissions are silently dropped         # US-6.1 (unhappy path)
    Given the honeypot field is filled
    When the inquiry is submitted
    Then the API responds 201
    And no inquiry is stored and no email is sent

  Scenario: Forged spam-check token is rejected               # US-6.1 (unhappy path)
    Given the spam-check token is forged
    When the inquiry is submitted
    Then the API responds 400
    And no inquiry is stored and no email is sent
