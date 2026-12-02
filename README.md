# UniHub

**A full-stack academic workspace** that brings courses, assignments, deadlines, materials, schedules and notifications into one place for students, professors and administrators.

[![Watch the UniHub demo](docs/demo-preview.svg)](https://arianadaboc.github.io/UniHub/demo.html)

<p align="center">
  <a href="https://arianadaboc.github.io/UniHub/demo.html"><b>Watch the demo</b></a> (4.5 min, plays in the browser)
  &nbsp;·&nbsp;
  <a href="docs/UniHub-Technical-Documentation.pdf"><b>Technical documentation</b></a>
  &nbsp;·&nbsp;
  <a href="docs/UML.md"><b>UML diagrams</b></a>
</p>

---

## Features

### For students
- Enrol in courses and track semester progress per course
- See upcoming deadlines, with priority labels (urgent / planned)
- Mark assignments as completed
- Download course materials (PDF)
- Weekly schedule and calendar view, with **ICS export** for Google Calendar / Outlook
- Review courses and receive in-app notifications
- Course recommendations based on what other students also enrolled in

### For professors and administrators
- Create courses, assignments and schedules
- Upload PDF materials and define course prerequisites
- Manage enrolled students
- Manage user roles and the academic catalogue (admin)

### Under the hood
- Registration restricted to **university email addresses** (configured university domains and academic domains such as `.edu`)
- Sign-in lockout after repeated failed attempts, and course materials available only to enrolled students
- Course ownership checks, so professors can only edit their own courses
- Prerequisite validation before enrolment
- Deduplicated **email deadline reminders**, sent through your own email account (Gmail by default)

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, TypeScript, Vite, Lucide icons |
| Backend | Java 17, Spring Boot, Spring Web, Spring Data JPA, Spring Mail |
| Security | Spring Security, JWT, role-based authorisation |
| Database | PostgreSQL, Flyway migrations |
| Testing | JUnit 5, Mockito, Spring Security Test, H2 |

## Architecture

```text
React + TypeScript (Vite, :5173)
          │  REST + JWT
          ▼
Spring Boot API (:8080)
  controllers → services → repositories
          │
          ▼
PostgreSQL (schema managed by Flyway)      SMTP server (Gmail by default)
```

## Getting started

### Prerequisites
- Java 17+
- Node.js 18+
- PostgreSQL running locally
- (optional) a Gmail account with an app password, to send reminder emails

### 1. Create the database

```sql
CREATE DATABASE unihub;
```

Tables are created automatically by Flyway when the backend starts.

### 2. Start the backend

```bash
# defaults: jdbc:postgresql://localhost:5432/unihub, user postgres, password postgres
export DB_PASSWORD=your_password        # PowerShell: $env:DB_PASSWORD="your_password"
mvn spring-boot:run
```

Useful environment variables:

| Variable | Default | Purpose |
|---|---|---|
| `DB_URL` / `DB_USERNAME` / `DB_PASSWORD` | local PostgreSQL | Database connection |
| `JWT_SECRET` | development key in the `dev` profile | Signing key for tokens, at least 32 characters. Required outside `dev` |
| `MAIL_ENABLED` | `false` | Turns deadline reminder emails on |
| `MAIL_USERNAME` / `MAIL_PASSWORD` | empty | Email account that sends the reminders (for Gmail, an app password) |
| `MAIL_HOST` / `MAIL_PORT` | `smtp.gmail.com` / `587` | SMTP server, change it for other providers |
| `MAIL_FROM` | `MAIL_USERNAME` | Sender address |
| `APP_SEED_DEMO_DATA` | `true` in `dev`, otherwise `false` | Creates demo users and courses |
| `ALLOWED_EMAIL_DOMAINS` | Romanian university domains | University domains allowed to register (subdomains included) |
| `LOGIN_MAX_FAILED_ATTEMPTS` / `LOGIN_LOCKOUT_MINUTES` | `5` / `15` | Sign-in lockout after repeated wrong passwords |

The backend runs with the `dev` profile by default, which uses a public JWT key and creates demo accounts. Before putting UniHub on a server, run it with another profile (for example `SPRING_PROFILES_ACTIVE=prod`) and set `JWT_SECRET`; the app refuses to start without it.

### Sending reminder emails from your own account

Reminders are sent through a normal email account. With Gmail:

1. Turn on 2-Step Verification for the account, then create an app password at <https://myaccount.google.com/apppasswords>.
2. Copy `.env.example` to `.env` (next to `pom.xml`) and fill in `MAIL_USERNAME` and `MAIL_PASSWORD`. Spring Boot reads this file at startup, and git ignores it, so the password stays on your computer.
3. Start the backend. Every 15 minutes, students get an email for assignments due in the next 72 hours (`MAIL_REMINDER_HOURS`). A professor can also send a test email from a course.

For another provider, set `MAIL_HOST` and `MAIL_PORT` as well (for example `smtp.mail.yahoo.com` and `587`).

### 3. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>.

### Demo accounts

When demo data is enabled, these accounts are created:

| Role | Email | Password |
|---|---|---|
| Admin | `admin.demo@utcluj.ro` | `DemoAdmin2026!` |
| Professor | `profesor.demo@utcluj.ro` | `DemoProfessor2026!` |

Students can register with a university email address.

## Running the tests

```bash
mvn test
```

The suite covers JWT handling, the institutional email policy, assignments, progress tracking, materials, email reminders and repository queries.

## Code style

```bash
mvn spotless:apply              # format Java code
cd frontend && npm run format   # format the frontend with Prettier
```

## Project structure

```text
src/main/java/ro/utcluj/unihub/
  config/        demo data and app configuration
  controller/    REST endpoints
  dto/           request and response objects
  exception/     API error handling
  model/         JPA entities
  repository/    Spring Data repositories
  security/      JWT and Spring Security setup
  service/       business logic
src/main/resources/db/migration/   Flyway SQL migrations
frontend/src/
  App.tsx        app shell and navigation
  api.ts         API client and types
  views/         one file per screen (dashboard, courses, schedule, ...)
  components/    shared UI pieces
  utils.ts       formatting helpers
docs/                              technical documentation (PDF / HTML)
```

## Documentation

- [Technical documentation (PDF)](docs/UniHub-Technical-Documentation.pdf): architecture, data model and role permissions in detail
- [UML and system analysis](docs/UML.md): use case, class, ER, sequence and activity diagrams, plus the business rules and API error handling
