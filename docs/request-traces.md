# Request flows as runtime diagrams

These diagrams show the real call order in TaskFlow. The first follows the user submitting a task through the database write and the UI refresh.

## Create task: browser to PostgreSQL and back

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant Form as TodoForm
  participant Validate as taskValidation
  participant Hook as useTasks
  participant TaskAPI as taskService.js
  participant Client as lib/api.js
  participant Nest as NestJS request pipeline
  participant Guard as JwtAuthGuard + JwtStrategy
  participant Controller as TasksController
  participant Service as TasksService
  participant Prisma as PrismaService
  participant DB as PostgreSQL

  User->>Form: Click Create Task
  Form->>Validate: validateTask(formData)
  alt Form fields invalid
    Validate-->>Form: Field errors
    Form-->>User: Show field messages&#59; stop here
  else
    Validate-->>Form: No errors
    Form->>Hook: addTask(formData)
    Note over Form: Form clears immediately&#59; it does not await the API call
    activate Hook
    Hook->>TaskAPI: createTask(newTask)
    TaskAPI->>TaskAPI: mapTaskPayload(newTask)
    Note right of TaskAPI: Lowercase priority becomes uppercase enum. Empty dueDate becomes null.
    TaskAPI->>Client: apiRequest('/tasks', POST, body)
    Client->>Client: Read taskflow-token from localStorage
    Client->>Nest: POST /api/tasks + JSON + Bearer token
    Nest->>Guard: Run route guard
    Guard->>Guard: Verify JWT signature and expiration
    Guard-->>Nest: req.user.userId and req.user.email
    Nest->>Nest: Global ValidationPipe validates CreateTaskDto
    Nest->>Controller: TasksController.create(req, dto)
    Controller->>Service: create(req.user.userId, dto)
    Service->>Prisma: task.create(data + userId)
    Prisma->>DB: INSERT task row
    DB-->>Prisma: Created task row
    Prisma-->>Service: Task record
    Service-->>Controller: Task record
    Controller-->>Nest: Task record
    Nest-->>Client: HTTP 201 + JSON task
    Client-->>TaskAPI: Parsed task
    TaskAPI->>TaskAPI: mapApiTask(response)
    Note right of TaskAPI: Priority becomes lowercase, DONE becomes completed=true, date becomes YYYY-MM-DD.
    TaskAPI-->>Hook: UI-shaped task
    Hook->>Hook: setTasks([created, ...previous])
    Note over Hook: React renders the updated task list
  end
```

After the updated task list renders, `DashboardStats` observes the new `tasks` prop and runs its summary effect. That follow-up request is shown separately below.

### Dashboard summary refresh after task state changes

```mermaid
sequenceDiagram
  autonumber
  participant Hook as useTasks state
  participant Stats as DashboardStats
  participant Service as dashboardService.js
  participant Client as lib/api.js
  participant Guard as JwtAuthGuard + JwtStrategy
  participant Controller as DashboardController
  participant Logic as DashboardService
  participant Prisma as PrismaService
  participant DB as PostgreSQL

  Hook-->>Stats: tasks prop changed
  Stats->>Service: getDashboardSummary()
  Service->>Client: apiRequest('/dashboard/summary')
  Client->>Guard: GET /api/dashboard/summary + Bearer token
  Guard-->>Controller: Authenticated req.user
  Controller->>Logic: summary(req.user.userId)
  Logic->>Prisma: Count total, TODO, IN_PROGRESS, DONE
  Prisma->>DB: Four user-scoped count queries
  DB-->>Prisma: Counts
  Prisma-->>Logic: Counts
  Logic-->>Controller: { total, todo, inProgress, done }
  Controller-->>Client: HTTP 200 + JSON summary
  Client-->>Service: Parsed JSON
  Service-->>Stats: Summary values
  Stats->>Stats: setStats(data)
  Stats-->>Hook: React renders updated dashboard stats
```

## Register: form to authenticated dashboard

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant Form as Register
  participant Provider as AuthProvider
  participant AuthAPI as authService.js
  participant Client as lib/api.js
  participant Nest as NestJS request pipeline
  participant Controller as AuthController
  participant Logic as AuthService
  participant Prisma as PrismaService
  participant DB as PostgreSQL
  participant JWT as JwtService
  participant App as App.jsx

  User->>Form: Submit name, email, password
  Form->>Form: Trim name and email
  Form->>Provider: register(userData)
  Provider->>AuthAPI: registerUser(userData)
  AuthAPI->>Client: apiRequest('/auth/register', POST, body)
  Client->>Nest: POST /api/auth/register + JSON
  Nest->>Nest: Global ValidationPipe validates RegisterDto
  Nest->>Controller: AuthController.register(dto)
  Controller->>Logic: register(dto)
  Logic->>Prisma: user.findUnique(normalized email)
  Prisma->>DB: SELECT existing user
  DB-->>Prisma: No matching user
  Logic->>Logic: bcrypt.hash(password, 12)
  Logic->>Prisma: user.create(name, email, passwordHash)
  Prisma->>DB: INSERT user row
  DB-->>Prisma: User fields selected for response
  Prisma-->>Logic: id, name, email, createdAt
  Logic->>JWT: signAsync({ sub: user.id, email })
  JWT-->>Logic: accessToken
  Logic-->>Controller: { user, accessToken }
  Controller-->>Client: HTTP 201 + JSON
  Client-->>AuthAPI: Parsed JSON
  AuthAPI-->>Provider: Auth response
  Provider->>Provider: Save taskflow-token and set user state
  Provider-->>App: isAuthenticated becomes true
  App->>App: Render Dashboard
```

## What the failure branches look like

```mermaid
flowchart TD
  Request[HTTP request arrives] --> Guard{Protected route?}
  Guard -->|No| Pipe[Global ValidationPipe]
  Guard -->|Yes| Token{Valid bearer token?}
  Token -->|No| Unauthorized[401 response]
  Token -->|Yes| Pipe
  Pipe --> Valid{DTO valid and no extra fields?}
  Valid -->|No| BadRequest[400 validation response]
  Valid -->|Yes| Controller[Controller method]
  Controller --> Service[Feature service]
  Service --> Database{Database operation succeeds?}
  Database -->|No| Exception[Nest error response]
  Database -->|Yes| Response[2xx JSON response]
  Unauthorized --> ClientError[apiRequest throws Error]
  BadRequest --> ClientError
  Exception --> ClientError
  Response --> Client[apiRequest returns parsed JSON]
```

`apiRequest` turns non-2xx responses into `Error` objects. Login/register display the error in their forms; task, preference, and profile features store and render their request errors.
