## ADDED Requirements

### Requirement: Plan Approval Gate
The system SHALL halt DeepResearch execution after plan generation until the user explicitly approves the plan.

#### Scenario: Approval required before execution
- **WHEN** a plan is generated
- **THEN** the status is `waiting_approval`
- **AND** research section execution has not started
- **AND** no tool calls are emitted

#### Scenario: User approves the plan
- **WHEN** the user confirms the plan
- **THEN** the status transitions to `executing`
- **AND** the first research section begins

### Requirement: Feedback-Driven Plan Revision
The system SHALL allow the user to submit feedback that regenerates the plan and returns to the approval state.

#### Scenario: User submits feedback
- **WHEN** the user submits feedback while in `waiting_approval`
- **THEN** the plan is regenerated using the feedback
- **AND** the status returns to `waiting_approval`

### Requirement: Plan Confirmation View
The UI SHALL present a plan confirmation view when `status=waiting_approval` and a plan is available.

#### Scenario: Plan is ready for confirmation
- **WHEN** `status=waiting_approval` and a plan exists
- **THEN** the UI shows the plan title, description, and sections
- **AND** the UI shows a primary action to confirm the plan

### Requirement: Execution Dashboard View
The UI SHALL present an execution dashboard when the research is running or generating results.

#### Scenario: Execution starts
- **WHEN** the status transitions to `executing`
- **THEN** the UI switches to the execution dashboard
- **AND** shows a progress indicator, flow tree, and live output panel

#### Scenario: Results are generating
- **WHEN** the status transitions to `generating`
- **THEN** the execution dashboard remains visible
- **AND** the UI indicates result synthesis is in progress

### Requirement: Node Output Driven Rendering
The UI SHALL render DeepResearch content based solely on the latest node output snapshot.

#### Scenario: Page refresh in approval state
- **WHEN** the page reloads with a stored snapshot where `status=waiting_approval`
- **THEN** the plan confirmation view is shown using the stored plan data

#### Scenario: Page refresh in execution state
- **WHEN** the page reloads with a stored snapshot where `status=executing`
- **THEN** the execution dashboard view is shown using stored section output

### Requirement: Final Artifact Presentation
The UI SHALL surface the final artifact once the workflow completes.

#### Scenario: Completion with final artifact
- **WHEN** `status=completed` and `finalArtifact` is available
- **THEN** the UI presents the final artifact alongside the completed research output
