@FR-2
Feature: Services hub and service detail pages
  Six services, each explained in depth with a booking CTA.

  Scenario: Services hub lists six services                   # US-2.1
    Given I am a visitor
    When I open "/services"
    Then I see 6 services with a name, a summary and a "Learn more" link

  Scenario Outline: Each service page has the full template   # US-2.2
    Given I am a visitor
    When I open "/services/<slug>"
    Then I see the sections "Who this is for", "What's included", "How it works", "Deliverables", "Tools" and "FAQ"
    And the page has a unique title and meta description
    And the page contains FAQPage JSON-LD

    Examples:
      | slug                      |
      | bookkeeping-monthly-close |
      | payroll                   |
      | financial-statements      |
      | fractional-cfo            |
      | tax-planning-preparation  |
      | new-entity-setup          |

  Scenario: Unknown service returns 404                       # US-2.2 (unhappy path)
    Given I am a visitor
    When I open "/services/unknown-service"
    Then the response status is 404

  Scenario: Service CTA preselects the service on booking     # US-2.3
    Given I am on "/services/new-entity-setup"
    When I click "Book a consultation about New Entity Setup"
    Then I am on "/book"
    And the service interest "New Entity Setup" is preselected

  Scenario: Scope notes on regulated services                 # US-2.2
    Given I am a visitor
    When I open "/services/new-entity-setup"
    Then I see a note that legal formation documents are prepared by or with an attorney
