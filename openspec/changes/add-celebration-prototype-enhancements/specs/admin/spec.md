## ADDED Requirements

### Requirement: Celebration Summary Cards
The admin dashboard SHALL surface snapshot metrics for the active month, including birthday counts, award milestones, delivery success rate, and next reminder schedule.

#### Scenario: Display celebration stats
- **WHEN** an authenticated admin opens the dashboard
- **THEN** the UI SHALL load aggregated counts for birthdays this month, milestone awardees, invitations sent, and delivery success rate
- **AND** display the next scheduled reminder window (date + time)

### Requirement: Branch and Department Insights
Admins SHALL view participation and RSVP breakdowns per branch and department to identify engagement gaps.

#### Scenario: Branch participation table
- **WHEN** invitees exist across multiple branches
- **THEN** the dashboard SHALL show a table or chart with RSVP counts per branch (attending, not attending, no response)
- **AND** clicking a branch filter SHALL constrain the invitee list to that branch

#### Scenario: Department filter
- **WHEN** a department is selected from filters
- **THEN** only invitees belonging to that department SHALL display in the grid and be included in exports

### Requirement: Manual Notification Control
Admins SHALL manually trigger invitation or reminder runs outside the normal schedule, with safeguards against duplicate sends.

#### Scenario: Manual monthly invite run
- **WHEN** an admin clicks “Send Monthly Invites now”
- **THEN** the backend SHALL enqueue the same logic as the scheduled job
- **AND** SHALL skip employees already invited in the current window

#### Scenario: Manual reminder run
- **WHEN** an admin triggers reminders manually
- **THEN** only invitees currently marked `no_response` SHALL be resent
- **AND** any invitations sent within the last 6 days SHALL be skipped to avoid spam

### Requirement: Advanced Search and Filters
Admin listings SHALL support combined filtering by name, employee code, branch, department, RSVP status, and channel availability.

#### Scenario: Combined filter application
- **WHEN** an admin provides a search term and selects branch + RSVP filters
- **THEN** the API SHALL return invitees that match every supplied criterion
- **AND** the pagination totals SHALL reflect the filtered result set
