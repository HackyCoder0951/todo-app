# TaskFlow monorepo

TaskFlow uses npm workspaces and a modular monolith backend:

- `apps/web` — React + Vite frontend
- `apps/api` — Node.js + NestJS + TypeScript REST API
- Supabase PostgreSQL accessed through Prisma ORM
- Passport local and JWT strategies for authentication
- Jest + Supertest test setup

## Requirements

- Node.js 20.19+ (Prisma 7) and npm 10+

## Install and run

Run commands from the repository root:

```sh
npm install
npm run dev
npm run api:dev
```

The frontend runs at `http://localhost:5173`; the API runs at `http://localhost:3000/api` by default.

## API documentation

Start the API with `npm run api:dev`, then open the interactive OpenAPI reference at:

- Swagger UI: `http://localhost:3000/api/docs`
- OpenAPI JSON: `http://localhost:3000/api/openapi.json`
- OpenAPI YAML: `http://localhost:3000/api/openapi.yaml`

Use the **Authorize** button in Swagger UI with a JWT access token returned by `/api/auth/register` or `/api/auth/login` to try protected endpoints.

## Developer documentation

See [the documentation index](docs/README.md) for API request flows, local integration steps, frontend and backend architecture, and the feature-by-feature module reference.

## Workspace commands

```sh
npm run build
npm run lint
```
