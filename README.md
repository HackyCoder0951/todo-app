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

## Vercel deployment

The root [`vercel.json`](vercel.json) configures the Vite frontend and NestJS API as Vercel services. It routes `/api/*` to the API service and all other public paths to the frontend. Configure `DATABASE_URL` and `JWT_SECRET` in the Vercel project environment before deploying. Leave `VITE_API_URL` unset in Vercel so the frontend uses the same-origin `/api` route.

## Workspace commands

```sh
npm run build
npm run lint
```
