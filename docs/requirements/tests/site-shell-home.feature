@FR-1
Feature: Site shell and home page
  Visitors understand the firm and can navigate to any section or book from anywhere.

  Scenario: Hero shows offer and booking CTA above the fold   # US-1.1
    Given I am a visitor on a "mobile" viewport
    When I open the home page
    Then I see the firm name and the hero headline above the fold
    And I see a "Book a free consultation" button linking to "/book"

  Scenario: Home lists all six services                       # US-1.1
    Given I am a visitor
    When I open the home page and scroll to the services section
    Then I see 6 service cards each linking to "/services/<slug>"

  Scenario: Desktop header navigation                         # US-1.2
    Given I am a visitor on a "desktop" viewport
    When I open any public page
    Then the header shows Services, Industries, About, Insights, Contact and "Book a consultation"
    And the Services dropdown lists all 6 services

  Scenario: Mobile menu is accessible                         # US-1.2
    Given I am a visitor on a "mobile" viewport
    When I open the menu
    Then the same navigation links are shown
    And keyboard focus is trapped in the menu
    And pressing Escape closes the menu

  Scenario: Unknown URL shows branded 404                     # US-1.2 (unhappy path)
    Given I am a visitor
    When I open "/this-page-does-not-exist"
    Then the response status is 404
    And I see links to Home, Services and Book
