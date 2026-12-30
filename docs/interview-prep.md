# TaskFlow interview prep guide

Use this as a speaking guide. Start with the short explanation, then go deeper only when the interviewer asks.

## 30-second project explanation

> TaskFlow is a full-stack task management app. The frontend is React with Vite, and the backend is a NestJS REST API backed by PostgreSQL through Prisma. I organized both sides by feature. The browser uses a shared API client, while the backend uses modules, controllers, services, DTO validation, and JWT guards. Users can register, manage their own tasks, view dashboard counts, and save preferences. The API is documented with OpenAPI and Swagger UI.

## Two-minute walkthrough

> The app starts in `main.jsx`, where React is wrapped in `AuthProvider`. The provider restores a saved session by calling the current-user endpoint. If there is no valid session, the app shows the login or registration form. After authentication, the dashboard loads tasks and preferences and requests a server-side summary.
>
> On the frontend, each feature owns its components, hooks, and service functions. Feature services call one shared `lib/api.js` helper. That helper sets the API base URL, adds the bearer token, sends JSON, and converts non-success responses into errors the UI can display.
>
> On the backend, Nest routes requests to a feature controller. Protected controllers use the JWT guard. Request DTOs are checked by the global validation pipe, and services contain the database operations. Task queries include the authenticated user ID, so a user can only read or change their own tasks. Prisma sends those queries to PostgreSQL.
>
> I used a modular monolith so each feature has a clear boundary while the app stays one deployable API. Swagger describes the routes and request and response shapes. The e2e suite checks the route wiring and authentication behavior with mocked services.

## A simple request to explain

If asked to trace task creation, say:

1. The user submits `TodoForm`, which checks its fields with `validateTask`.
2. The form calls `useTasks.addTask`.
3. The task service maps UI values, such as lowercase priority, into the API format.
4. `lib/api.js` sends `POST /api/tasks` with the JWT bearer token.
5. Nest runs the JWT guard, then validates the body with `CreateTaskDto`.
6. `TasksController` passes the authenticated user ID and validated DTO to `TasksService`.
7. The service creates the Prisma task row with that user ID.
8. The API returns the task. The frontend maps it back to UI values and updates React state.
9. The dashboard summary refreshes when its task list changes.

The visual sequence is in [request-traces.md](request-traces.md).

## Architecture memory aid

```text
React component
  -> feature hook
  -> feature service
  -> shared API client
  -> Nest guard and validation
  -> controller
  -> feature service
  -> Prisma
  -> PostgreSQL
  -> JSON response back to React
```

The two things called “service” have different jobs: the frontend service formats and sends HTTP requests; the Nest service applies application rules and uses Prisma.

## React foundations, using TaskFlow

### Components

> A React component is a function that returns UI. I compose smaller components to build a page. `Dashboard` combines the sidebar, task form, task list, profile, preferences, and dashboard statistics.

### Props and state

> Props are values a parent passes to a child. State is data a component owns that can change over time. `TodoList` receives tasks and callbacks as props. `useTasks` owns the task list in state. When that state changes, React renders the affected UI again.

### Hooks

> Hooks let function components use React features. `useState` stores changing values, `useEffect` runs work tied to rendering or lifecycle, and the custom `useTasks` hook packages task loading and update behavior for `Dashboard`.

In TaskFlow, `useTasks` runs an effect when the dashboard mounts to fetch tasks. `DashboardStats` runs an effect when its `tasks` prop changes to refresh summary counts.

### Controlled forms

> A controlled input gets its value from React state and updates that state in its change handler. That keeps the form value and the UI in sync. `Login`, `Register`, and `TodoForm` use this pattern.

### Context

> Context shares a value across a component tree without passing it through every intermediate component. `AuthProvider` provides the user and authentication actions. `useAuth` reads that value from `AuthContext`.

### Effects and cleanup

> An effect is for work that happens because a component mounted or because one of its dependencies changed. Its dependency list controls when it reruns. An effect can return a cleanup function to stop or ignore work after the component is removed.

`usePreferences` uses a cancellation flag so a late response does not update state after unmount. `DashboardStats` does the same for its request.

### One-way data flow

> Data flows from a parent to children through props. A child reports user actions with callback props. For example, `Dashboard` passes `addTask` to `TodoForm`; the form calls it after validation instead of changing the task list directly.

## NestJS foundations, using TaskFlow

### Modules

> A Nest module groups related controllers and providers and declares what the application can use. `TasksModule` groups task HTTP routes and task business logic. `AppModule` composes the feature modules.

### Controllers

> A controller is the HTTP boundary. It matches a route, reads request data, and delegates work. `TasksController` defines `POST /tasks`, `GET /tasks`, and the task-by-ID routes. It passes the authenticated user ID and DTO to `TasksService`.

### Providers and dependency injection

> A provider is a class or value Nest can construct and inject. Dependency injection means a class declares its dependencies in its constructor and Nest supplies them. `TasksService` asks for `PrismaService`; it does not construct its own database client.

This makes ownership clearer and helps tests replace real services with mocks.

### Decorators

> Decorators attach metadata that Nest uses to build the application. `@Controller('tasks')` sets a route prefix, `@Get()` defines a GET handler, `@Injectable()` marks an injectable class, and `@Module()` declares module contents. Swagger decorators add documentation metadata.

### Guards, pipes, interceptors, and filters

> Guards decide whether a request may continue. Pipes validate or transform inputs. Interceptors can wrap work before and after a handler. Exception filters shape errors.

In this project, `JwtAuthGuard` protects user-scoped controllers and the global `ValidationPipe` validates DTOs. There is no custom response interceptor or exception filter at the moment.

The simplified Nest request order is middleware, guards, interceptors before the handler, pipes, controller and service work, interceptors after the handler, then the response. Exceptions can be handled by filters. A rejected guard stops the request before controller code.

### DTOs

> A DTO is a class describing the shape of data crossing an API boundary. In TaskFlow, request DTO decorators validate input at runtime, and Swagger decorators document those fields. `CreateTaskDto` is used for task creation; `TaskResponseDto` documents the returned task shape.

## OOP foundations, using TaskFlow

React UI code here is mostly functional. The Nest backend uses classes and dependency injection, so it provides direct examples of OOP concepts.

### Encapsulation

> Encapsulation keeps related behavior behind a clear interface. `AuthService.register()` owns the steps for normalizing an email, hashing a password, creating a user, and signing a token. The controller calls the method without needing to manage those steps itself.

### Abstraction

> Abstraction exposes what a caller needs while hiding implementation details. `TasksService.findAll(userId)` expresses the operation the controller needs. The service hides how Prisma builds and runs the query.

### Inheritance

> Inheritance lets a class reuse or extend behavior from a base class. `PrismaService` extends `PrismaClient`. `JwtAuthGuard` extends Nest Passport's `AuthGuard('jwt')`, and `JwtStrategy` extends the Passport strategy base.

### Polymorphism and substitution

> Polymorphism lets different implementations be used through the same expected role. The e2e tests replace feature service providers with mock objects that expose the methods the controllers call. That lets the route tests run without a real database.

Nest dependency injection makes that substitution possible. TaskFlow does not currently define a formal interface for every service, so describe this as provider substitution rather than claiming the code uses a broad interface hierarchy.

### Composition

> Composition builds larger behavior by giving an object collaborators. `TasksController` has a `TasksService`; `TasksService` has a `PrismaService`. This is the main way TaskFlow connects its backend classes.

### Single responsibility

> A class or module should have one clear job. Controllers handle HTTP, services handle feature operations, DTOs describe and validate input, and Prisma handles persistence. Keeping those responsibilities separate makes changes easier to review and test.

## Common questions and answers

### Why use a modular monolith?

> The app has separate auth, tasks, users, preferences, dashboard, and persistence boundaries, but they run in one Nest process. That gives me clear ownership and simpler local development without introducing network calls between services. If scale or team boundaries change, the module boundaries give me a starting point for further separation.

### Why use DTOs and a global validation pipe?

> DTOs define which fields an endpoint accepts and validate their types and constraints at runtime. The global pipe transforms inputs and rejects fields that are not declared by the DTO. Swagger decorators on the DTOs also make the API contract visible in OpenAPI.

### Why use Prisma?

> Prisma gives the API a typed client generated from the schema and a clear place to define the User and Task models. Feature services call Prisma instead of building SQL strings directly. The database migration history records schema changes.

### How does authentication work?

> Registration hashes the password with bcrypt before storing it. Login compares the submitted password with the hash. Both return a signed JWT. The frontend stores it in local storage and sends it as a bearer token. The Passport JWT strategy verifies it and attaches the user ID and email to the request.

### How do you protect user data?

> Protected routes require a valid JWT. The task service includes the authenticated user ID in task lookups, updates, and deletes. The client does not choose the owner ID. That keeps ownership enforcement on the server.

### Why does PreferencesModule use a `/users/me/preferences` URL?

> Preferences have their own module and service so their code is separated from profile operations. The URL stays under `/users/me/preferences` to preserve the existing frontend and API contract.

### Why does the dashboard call a summary endpoint?

> The backend can count tasks by status for the authenticated user and return a small summary. That keeps the dashboard response focused and avoids making the frontend derive all statistics from the task list.

### How do UI task values differ from API values?

> The UI uses lowercase priority strings and a `completed` boolean. The API uses uppercase priority and status enums. The task service maps between those shapes, including converting `DONE` to `completed` and formatting due dates for the form.

### What is the core data model?

> A User has many Tasks. Each Task belongs to one User and stores a title, optional description, status, priority, optional due date, and timestamps. Preferences are stored on the User row. Deleting a user cascades to that user's tasks.

### How do you test the API?

> The e2e suite starts the Nest application with mocked feature services. It checks public auth routes, protected route behavior, task CRUD route wiring, preferences and dashboard routes, and the generated OpenAPI document. It does not connect to PostgreSQL, so database query behavior still needs separate integration tests.

### What would you improve next?

> I would add database integration tests against a dedicated test database, then improve observability with real request IDs and timed spans across the browser and API. The current request diagrams are documentation; they are not live runtime tracing. I would also persist task ordering if that became a product requirement.

## Be clear about tradeoffs and current limits

- The API e2e tests use mocks; they do not prove migrations or real PostgreSQL queries work.
- Task ordering controls are local-only and reset when the page reloads.
- The frontend stores the JWT in local storage. An HttpOnly secure cookie would reduce exposure to token theft through injected scripts, but would require a different CSRF and CORS design.
- The task form currently requires a description and due date even though the API DTO allows those fields to be omitted.
- The diagrams show the expected call order. The app does not yet collect live browser-to-database traces.

## Commands worth remembering

```sh
npm run dev
npm run api:dev
npm run format
npm run lint
npm run lint --workspace @taskflow/api
npm run build
npm run api:build
npm run test:e2e --workspace @taskflow/api -- --runInBand
```
