## ADDED Requirements

### Requirement: Admin Dashboard for Monthly Celebrations
Admins SHALL view eligible employees for the current month, their contactability, delivery attempts, and RSVP status.

#### Scenario: Filter and search
- **WHEN** an admin opens the dashboard
- **THEN** they SHALL see a list filtered by month
- **AND** can search and filter by RSVP status and channel availability

#### Scenario: Resend invitation
- **WHEN** an admin triggers a resend for an employee
- **THEN** the system SHALL send the invitation again respecting idempotence and throttling rules

### Requirement: Admin Settings
Admins SHALL configure schedule windows, reminder cadence, templates, and event details.

#### Scenario: Update schedule settings
- **WHEN** cadence settings are changed
- **THEN** the next scheduled runs SHALL reflect the updated configuration

### Requirement: Admin Authentication (Basic Auth)
Admin endpoints SHALL be protected with Basic Authentication for the initial release.

#### Scenario: Access control for admin routes
- **WHEN** a client requests an admin route without valid credentials
- **THEN** the system SHALL respond with 401 Unauthorized
- **AND** grant access when valid Basic Auth credentials are provided

### Requirement: Admin Frontend (React UI)
The admin experience SHALL be a React SPA page that provides a clear, usable interface for managing monthly celebrations.

#### Scenario: Tabular list with pagination and sorting
- **WHEN** viewing the dashboard
- **THEN** admins SHALL see a table of invitees with columns (name, employee ID, eligibility reason, channel availability, last delivery status, RSVP status)
- **AND** can paginate and sort by at least name and RSVP status

#### Scenario: Status indicators and channel icons
- **WHEN** invitees are listed
- **THEN** RSVP status SHALL be color-coded (e.g., attending, not attending, no response)
- **AND** delivery channels SHALL display icons or badges (SMS/email/unreachable)

### Requirement: Invitee Detail View
Admins SHALL open a detail view to inspect a single invitee.

#### Scenario: View delivery log and contact data
- **WHEN** an admin opens an invitee detail
- **THEN** the UI SHALL show contact info, eligibility reason, and recent delivery attempts with timestamps, channel, and outcome

### Requirement: Export Current View
Admins SHALL export the currently filtered list for reporting.

#### Scenario: Download CSV
- **WHEN** an admin clicks export
- **THEN** the system SHALL download a CSV of the current table (respecting filters)
