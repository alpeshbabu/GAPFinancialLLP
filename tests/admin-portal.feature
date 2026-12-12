@admin-portal
Feature: Admin portal — clients, team roles, site content
  The owner and staff run the firm from /admin. Client documents and client messaging live in the
  external client portal service; the admin keeps contact records, an internal activity log and history.

  Scenario: Turn an inquiry into a client record and log a call
    Given I am signed in as the owner and an inquiry from "lee@example.com" exists
    When I choose "Add as client" on that inquiry
    Then a client record for "lee@example.com" opens with the inquiry in its timeline
    When I log a "Call" saying "Discussed S-corp election timing; sending engagement letter."
    Then the call appears at the top of the timeline and in Communications

  Scenario: Sensitive numbers are refused in client notes
    Given I am signed in as the owner and a client "dana@example.com" exists
    When I log a "Note" saying "Her SSN is 123-45-6789"
    Then I see "Keep those in the client portal" and nothing is logged

  Scenario: Staff see only their assigned clients and no owner settings
    Given a staff member "sam@staff.test" is assigned client "dana@example.com" and not "omar@example.com"
    When "sam@staff.test" signs in
    Then the clients list shows "dana@example.com" but not "omar@example.com"
    And opening the client "omar@example.com" shows not found
    And the navigation has no "Team" or "Site settings" links
    And "PUT /api/admin/site-settings" as staff responds 403

  Scenario: The owner adds a staff member who receives an invite
    Given I am signed in as the owner
    When I add team member "Riya Shah" with email "riya@staff.test" as "Staff"
    Then "riya@staff.test" appears in the team list as Staff
    And "riya@staff.test" receives an email with a link to set their password

  Scenario: The last owner can't remove their own access
    Given I am signed in as the owner
    Then I can't deactivate or demote myself on the team page

  Scenario: Site settings update the public site
    Given I am signed in as the owner
    When I set the phone to "(909) 555-0100", the client portal URL to "https://portal.example.com/login" and turn on the announcement "Closed Dec 25 for the holiday."
    Then the public footer shows "(909) 555-0100"
    And the header shows a "Client login" link to "https://portal.example.com/login"
    And every public page shows the announcement "Closed Dec 25 for the holiday."

  Scenario: Staff draft an article; only the owner publishes it
    Given a staff member "sam@staff.test" is signed in
    When they create a draft article "Year-end payroll checklist for small businesses"
    Then they see no "Publish" button
    When the owner signs in and publishes it
    Then "/insights/year-end-payroll-checklist-for-small-businesses" shows the article with the disclaimer
