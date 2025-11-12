## ADDED Requirements

### Requirement: Auto-Filled Employee Context
The RSVP page SHALL prefill employee name, code, branch, and department when a valid token is present.

#### Scenario: Prefill on token load
- **WHEN** an employee opens the RSVP link with a valid token
- **THEN** the page SHALL show their name, employee code, branch, and department read-only
- **AND** the backend SHALL reject requests whose token employee ID does not match the submitted code

### Requirement: Event Detail Banner
Employees SHALL see celebration date, time, venue, and summary on the RSVP form so they understand what they are joining.

#### Scenario: Display configured celebration info
- **WHEN** celebration settings exist
- **THEN** the RSVP page SHALL show the configured date, start time, venue, and optional agenda text above the form

### Requirement: Meal Preference Capture
The RSVP form SHALL allow employees to submit a meal preference (e.g., Regular, Halal, Vegetarian) along with their attendance decision.

#### Scenario: Persist meal preference
- **WHEN** an employee submits the RSVP form with a meal preference
- **THEN** the backend SHALL persist the choice with the RSVP record
- **AND** the admin detail view SHALL surface the stored preference

### Requirement: Confirmation Experience
RSVP submissions SHALL show a confirmation view and provide follow-up instructions.

#### Scenario: Post-submit confirmation panel
- **WHEN** an RSVP is accepted by the backend
- **THEN** the UI SHALL replace the form with a confirmation panel summarizing the employee’s response, meal choice, and event reminders
- **AND** offer a CTA to add the event to their calendar (link or ICS download)
