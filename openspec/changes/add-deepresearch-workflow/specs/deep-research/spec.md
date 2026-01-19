## ADDED Requirements

### Requirement: DeepResearch Workflow
The system SHALL provide a DeepResearch workflow that analyzes questions, plans research, performs section research, and generates a Canvas artifact.

#### Scenario: Successful deep research execution
- **WHEN** the user submits a research question
- **THEN** the system runs the workflow and returns a Canvas artifact stream

### Requirement: DeepResearch API
The system SHALL expose a dedicated DeepResearch API endpoint that streams SSE events aligned with the chat streaming format.

#### Scenario: Stream deep research results
- **WHEN** the client calls `/api/deepresearch`
- **THEN** the server streams `message.delta`, `tool.calls`, `tool.result`, and `end` events

### Requirement: Canvas Artifact Publication
The system SHALL auto-publish DeepResearch Canvas artifacts using the existing artifact storage pipeline.

#### Scenario: Auto-publish artifact
- **WHEN** a Canvas artifact is produced
- **THEN** it is saved via `/api/artifacts` and accessible at `/artifact/[id]`
