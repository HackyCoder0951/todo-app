# TaskFlow documentation

This folder describes how the TaskFlow frontend, API, and database fit together.

- [API flow](api-flow.md) follows a request from the browser to PostgreSQL and back.
- [Request flows](request-traces.md) show Mermaid sequence diagrams for registration, task creation, dashboard refresh, and failures.
- [Interview prep guide](interview-prep.md) gives a short project pitch, request walkthrough, common answers, and current tradeoffs.
- [Integration workflow](integration-workflow.md) covers local setup, authentication, and common API calls.
- [Architecture](architecture.md) describes the frontend and backend boundaries.
- [Feature and module reference](module-reference.md) lists the modules, controllers, services, DTOs, and frontend feature files.

The interactive API reference is served by the API at `/api/docs`. OpenAPI JSON and YAML are served at `/api/openapi.json` and `/api/openapi.yaml`.
