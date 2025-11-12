## ADDED Requirements

### Requirement: Local JSON Data Store (Demo)
The system SHALL use a JSON file as the datastore for employees, invitations, RSVPs, delivery logs, and settings for the demo environment.

#### Scenario: Read/write deterministic JSON
- **WHEN** the system persists updates
- **THEN** it SHALL write valid JSON atomically and maintain stable identifiers for entities

#### Scenario: Eligibility derivation
- **WHEN** employee data exists in the JSON store
- **THEN** the system SHALL derive monthly eligibility from birthday and hire date (3/5-year milestones)

### Requirement: Data Quality and Compliance
The system MUST validate contact fields, respect opt-outs, and avoid duplicates.

#### Scenario: Invalid or missing contact
- **WHEN** phone/email is invalid or absent
- **THEN** the system SHALL mark the employee as unreachable and exclude from sending

#### Scenario: Do-not-contact list
- **WHEN** an employee is flagged as do-not-contact
- **THEN** the system SHALL not send any messages and SHALL surface the status in admin views
