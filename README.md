# TeamDesk

A multi-role project and task tracker built with **Angular 20**, **NestJS 11** and **MongoDB**.
Admins manage users, managers run projects and assign work, agents move their own tasks across a board,
and regular users get a read-only view of the projects they belong to.

[![CI](https://github.com/skpanchal393/teamdesk/actions/workflows/ci.yml/badge.svg)](https://github.com/skpanchal393/teamdesk/actions/workflows/ci.yml)
![Angular](https://img.shields.io/badge/Angular-20-DD0031?logo=angular&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-8-47A248?logo=mongodb&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)

## Features

- **JWT authentication** with bcrypt-hashed passwords and a global auth guard (routes are private unless marked `@Public()`)
- **Role-based access control** with four roles (Admin, Manager, Agent, User), enforced on the API by a `RolesGuard`
  and in the UI by route guards and a role-aware menu
- **Projects**: managers create projects and add members; everyone only sees projects they manage or belong to
- **Task board**: To do → In progress → Review → Done, with priority, assignee and due date.
  Agents can change the status of their own tasks only; managers and admins can edit everything
- **Dashboard**: task counts by status, overdue tasks and "my open tasks", computed with a MongoDB aggregation
- **User management** (admin only): create users, change roles, disable accounts
- Request validation with `class-validator` DTOs, CORS config, environment-based settings
- Unit tests (guard logic) and end-to-end API tests (Supertest) that cover the permission rules
- Docker Compose for the full stack and a GitHub Actions pipeline (lint, tests, build)

## Tech stack

| Layer    | Tools |
|----------|-------|
| Frontend | Angular 20 (standalone components, signals, new control flow), Reactive Forms, functional guards and HTTP interceptor, SCSS |
| Backend  | NestJS 11, Mongoose, Passport JWT, class-validator |
| Database | MongoDB 8 |
| Testing  | Jest, Supertest, mongodb-memory-server, Karma/Jasmine |
| DevOps   | Docker, Docker Compose, GitHub Actions |

## Project structure

```
teamdesk/
├── api/                  NestJS REST API
│   ├── src/
│   │   ├── auth/         login, JWT strategy, global auth guard
│   │   ├── common/       roles enum, @Roles/@Public/@CurrentUser decorators, RolesGuard
│   │   ├── users/        user schema, admin-only user management
│   │   ├── projects/     projects with manager + members, visibility rules
│   │   ├── tasks/        tasks with status workflow and permission checks
│   │   ├── dashboard/    aggregated stats
│   │   └── seed.ts       demo data
│   └── test/             end-to-end tests
├── web/                  Angular app
│   └── src/app/
│       ├── core/         auth service, interceptor, guards, API service, models
│       └── pages/        login, dashboard, projects, project board, users
└── docker-compose.yml
```

## Getting started

### With Docker

```bash
docker compose up --build
docker compose exec api node dist/seed.js   # optional demo data
```

Open http://localhost:4200. The API runs on http://localhost:3000/api.

### Without Docker

Needs Node.js 20+ and a MongoDB instance.

```bash
# API
cd api
cp .env.example .env        # set MONGODB_URI and JWT_SECRET
npm install
npm run seed                # demo users, projects and tasks
npm run start:dev

# Frontend (second terminal)
cd web
npm install
npm start                   # http://localhost:4200
```

Demo accounts created by the seed script (password `Password@123`):

| Email | Role |
|-------|------|
| admin@teamdesk.dev   | Admin |
| manager@teamdesk.dev | Manager |
| agent@teamdesk.dev   | Agent |
| user@teamdesk.dev    | User |

## API overview

All routes are prefixed with `/api` and need a `Bearer` token, except login.

| Method | Route | Who |
|--------|-------|-----|
| POST | `/auth/login` | public |
| GET | `/auth/me` | any signed-in user |
| GET / POST / PATCH / DELETE | `/users` | admin (GET also manager) |
| GET | `/projects`, `/projects/:id` | members of the project, admin |
| POST / PATCH / DELETE | `/projects` | admin, project manager |
| GET | `/tasks?project=&status=&assignee=me` | members of the project, admin |
| POST / DELETE | `/tasks` | admin, project manager |
| PATCH | `/tasks/:id` | admin, project manager; agent (status of own task only) |
| GET | `/dashboard` | any signed-in user (scoped to their projects) |

## Tests

```bash
cd api
npm test            # unit tests
npm run test:e2e    # API tests; uses MONGODB_TEST_URI if set, otherwise an in-memory MongoDB

cd ../web
npx ng test --watch=false
```

## License

MIT
