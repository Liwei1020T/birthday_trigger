## ADDED Requirements

### Requirement: Monthly Celebration Invitations
The system SHALL send an initial celebration invitation on the 1st of each month to all employees whose birthday or work-anniversary falls within that month.

#### Scenario: Initial monthly invite sent
- **WHEN** it is the 1st of the month and eligible employees are identified
- **THEN** an invitation message is sent via the preferred channel with an RSVP link
- **AND** the send is recorded with status and correlation id

#### Scenario: Email fallback when phone unavailable
- **WHEN** an employee lacks a valid phone number
- **THEN** the system SHALL send the invitation via email, if available
- **AND** SHALL mark the contact channel used

### Requirement: Weekly Reminders Until Cutoff
Employees who have not responded SHALL receive weekly reminders until the configured celebration cutoff date/time.

#### Scenario: Weekly reminder cadence
- **WHEN** an employee has not RSVPed
- **THEN** send a reminder once per week
- **AND** stop reminders after RSVP, opt-out, or cutoff date

#### Scenario: Throttle and deduplicate
- **WHEN** retries or re-scheduling occurs
- **THEN** the system SHALL avoid sending duplicate messages to the same employee within the same window

### Requirement: Channel Selection and Fallback
The system SHALL prefer SMS delivery via Twilio and fall back to email (SMTP) when phone delivery is not possible.

#### Scenario: Prefer SMS over email
- **WHEN** an employee has both phone and email
- **THEN** send via SMS (Twilio)
- **AND** do not send email unless configured for dual-channel

#### Scenario: Mark unreachable contacts
- **WHEN** an employee has neither phone nor email
- **THEN** mark the employee as unreachable and surface in the admin dashboard

### Requirement: Delivery Reliability and Idempotence
All sends MUST be idempotent, retriable, and recorded with outcomes for auditing.

#### Scenario: Retry with backoff
- **WHEN** a transient provider error occurs
- **THEN** the system SHALL retry with exponential backoff up to a configured limit

#### Scenario: Idempotent send operations
- **WHEN** the same invite is attempted multiple times
- **THEN** only one message is delivered per channel for that invite
