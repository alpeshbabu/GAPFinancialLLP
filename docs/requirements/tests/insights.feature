@FR-5
Feature: Insights blog

  Scenario: Index lists published articles newest first       # US-5.1
    Given published articles exist
    When I open "/insights"
    Then I see article cards sorted newest first with title, date, category and reading time

  Scenario: Filter by category                                # US-5.1
    Given I am on "/insights"
    When I select the category "Tax"
    Then only Tax articles are shown
    And the URL contains "?category=tax"

  Scenario: Draft articles are hidden in production           # US-5.1 (unhappy path)
    Given an article has "draft: true"
    When the site is built for production
    Then it is not listed on "/insights"
    And its URL returns 404

  Scenario: Article shows disclaimer and related service      # US-5.2
    Given an article with related service "tax-planning-preparation"
    When I read to the end of the article
    Then I see a disclaimer box
    And I see a card linking to "/services/tax-planning-preparation"
