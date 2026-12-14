@FR-11
Feature: Compliance, legal pages, SEO and analytics

  Scenario: Footer legal links and licensing statement        # US-11.1
    Given I am a visitor
    When I open any public page
    Then the footer links to Privacy, Terms, Disclaimer and Accessibility
    And the footer shows the firm licensing statement
    And the footer shows the business address

  Scenario: Disclaimer states the engagement boundary         # US-11.1
    When I open "/disclaimer"
    Then it states that no accountant-client relationship exists until an engagement letter is signed

  Scenario: Sitemap includes public pages only                # US-11.2
    When I request "/sitemap.xml"
    Then it lists every service, industry, published insight and core page
    And it excludes "/admin" and "/book/manage"

  Scenario: Booking conversion event without PII              # US-11.2
    Given I complete a booking for service "PAYROLL"
    When the request-received page loads
    Then a "booking_requested" analytics event is recorded with service "PAYROLL"
    And the event contains no name, email or phone
