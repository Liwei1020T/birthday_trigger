## ADDED Requirements

### Requirement: RSVP Collection
The system SHALL provide an RSVP endpoint and page for employees to confirm participation in the monthly celebration, collecting name, employee ID, and a join decision (Yes/No).

#### Scenario: RSVP via secure link
- **WHEN** an employee opens the RSVP link from an invite
- **THEN** the system SHALL display their celebration details
- **AND** allow entering or confirming name, employee ID, and joining Yes/No
- **AND** persist the response

#### Scenario: Update RSVP until cutoff
- **WHEN** an employee changes their mind before the cutoff
- **THEN** the system SHALL allow updating the RSVP and record the change

### Requirement: RSVP Token Security
RSVP links MUST be signed, non-guessable, and scoped to a single employee and month.

#### Scenario: Token validation
- **WHEN** an RSVP request is received
- **THEN** the token SHALL be validated (signature, expiry)
- **AND** rejected if invalid or expired

#### Scenario: Minimal friction for employees
- **WHEN** using a valid RSVP link
- **THEN** no additional login SHALL be required for the employee to respond
