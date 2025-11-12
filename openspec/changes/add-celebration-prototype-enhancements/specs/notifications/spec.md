## ADDED Requirements

### Requirement: RSVP Confirmation Messaging
The system SHALL send a confirmation message via the best available channel immediately after a successful RSVP submission.

#### Scenario: Confirmation via same channel
- **WHEN** an employee RSVPs using a link that originally came via SMS
- **THEN** the system SHALL send a confirmation SMS summarizing their response, event date, time, venue, and a link to manage the RSVP

#### Scenario: Email fallback for confirmation
- **WHEN** the employee lacks a phone number but has an email
- **THEN** the system SHALL send the confirmation via email using the template content with RSVP details

### Requirement: Template Variants and Personalization
Notification templates SHALL exist for invitations, reminders, and confirmations, with consistent personalization tokens (name, event date, venue, RSVP link).

#### Scenario: Template selection by message type
- **WHEN** the service sends a reminder or confirmation
- **THEN** it SHALL render the corresponding template (reminder vs confirmation) with the same placeholder set (name, event_date, venue, registration_link)
- **AND** template updates SHALL not require code changes beyond updating the template file
