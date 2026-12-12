@FR-3
Feature: Industries hub and industry pages

  Scenario: Industries hub lists seven industries             # US-3.1
    Given I am a visitor
    When I open "/industries"
    Then I see 7 industry cards linking to their pages

  Scenario: Industry page shows challenges, KPIs and services # US-3.1
    Given I am a visitor
    When I open "/industries/construction"
    Then I see an industry challenges section and an industry KPIs section
    And I see at least 2 links to relevant service pages
    And I see a booking CTA
