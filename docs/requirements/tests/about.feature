@FR-4
Feature: About and credentials

  Scenario: Principal credentials are shown                   # US-4.1
    Given I am a visitor
    When I open "/about"
    Then I see the principal's name with "CPA", a photo with alt text, a bio and a credentials list
    And the page contains Person JSON-LD

  Scenario: Unapproved claims are not rendered                # US-4.1 (unhappy path)
    Given a result claim in the about content is marked "approved: false"
    When the site is built
    Then that claim does not appear on "/about"
