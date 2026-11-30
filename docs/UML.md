# UniHub: UML and System Analysis

This document describes UniHub from an analysis point of view: who uses it, how the data is modelled, how the main flows work and which business rules the system enforces. All diagrams are written in Mermaid and rendered directly by GitHub.

**Contents**
1. [Use case diagram](#1-use-case-diagram)
2. [System architecture](#2-system-architecture)
3. [Domain class diagram](#3-domain-class-diagram)
4. [Database (ER) diagram](#4-database-er-diagram)
5. [Sequence diagram: registration and login](#5-sequence-diagram-registration-and-login)
6. [Sequence diagram: course enrolment](#6-sequence-diagram-course-enrolment)
7. [Activity diagram: enrolment rules](#7-activity-diagram-enrolment-rules)
8. [Activity diagram: deadline email reminders](#8-activity-diagram-deadline-email-reminders)
9. [Business rules](#9-business-rules)
10. [API error handling](#10-api-error-handling)

---

## 1. Use case diagram

Three roles use the system. Every user must be authenticated (except for registration), and the server checks the role on each request. An admin can also do everything a professor can, on any course.

```mermaid
flowchart TB
    U(["👤 Authenticated user"])
    S(["👩‍🎓 Student"])
    P(["👨‍🏫 Professor"])
    A(["🛡️ Admin"])

    S -. is a .-> U
    P -. is a .-> U
    A -. "can do everything<br/>a professor can" .-> P

    subgraph Common["All users"]
        C1([Log in])
        C2([Browse and search courses])
        C3([Download materials])
        C4([View notifications])
    end

    subgraph StudentUC["Student"]
        S1([Register with institutional email])
        S2([Enrol in a course])
        S3([Mark assignment as completed])
        S4([View dashboard and deadlines])
        S5([Export calendar as ICS])
        S6([Review a course])
        S7([Get course recommendations])
    end

    subgraph ProfessorUC["Professor"]
        P1([Create course])
        P2([Add assignments, schedule, prerequisites])
        P3([Upload PDF materials])
        P4([View enrolled students])
    end

    subgraph AdminUC["Admin"]
        A1([Manage user roles])
        A2([Delete courses])
    end

    U --- Common
    S --- StudentUC
    P --- ProfessorUC
    A --- AdminUC
```

| Actor | Main goals |
|---|---|
| **Student** | Find and join courses, keep track of assignments and deadlines, access materials |
| **Professor** | Publish and manage their own courses, assignments, materials and schedule |
| **Admin** | Everything a professor can do on any course, plus user role management |

## 2. System architecture

```mermaid
flowchart TB
    subgraph Client["Browser"]
        UI["React + TypeScript SPA<br/>(Vite, :5173)"]
    end

    subgraph Backend["Spring Boot API (:8080)"]
        F["JwtAuthenticationFilter"]
        C["Controllers<br/>Auth · Course · Progress · Material<br/>Notification · Recommendation · Admin"]
        SV["Services<br/>business rules and validation"]
        R["Spring Data JPA repositories"]
        SCH["Scheduled job<br/>EmailReminderService"]
        EH["ApiExceptionHandler"]
    end

    DB[("PostgreSQL<br/>schema managed by Flyway")]
    FS[("Upload folder<br/>PDF materials")]
    MAIL["SMTP server<br/>(Gmail by default)"]

    UI -- "REST + JSON<br/>Authorization: Bearer JWT" --> F --> C --> SV --> R --> DB
    SV --> FS
    SCH --> R
    SCH --> MAIL
    C -. errors .-> EH -. "JSON error + HTTP status" .-> UI
```

## 3. Domain class diagram

```mermaid
classDiagram
    direction LR

    class Role {
        <<enumeration>>
        STUDENT
        PROFESSOR
        ADMIN
    }

    class User {
        Long id
        String firstName
        String lastName
        String email
        String password
        Role role
    }

    class Course {
        Long id
        String name
        String description
        int ects
        String faculty
        String department
        int capacity
    }

    class Enrollment {
        Long id
        Instant enrolledAt
    }

    class Assignment {
        Long id
        String title
        String description
        Instant deadline
        int maxPoints
    }

    class AssignmentCompletion {
        Long id
        Instant completedAt
    }

    class Material {
        Long id
        String title
        String originalFilename
        String storedFilename
        String contentType
        long fileSize
        Instant uploadedAt
    }

    class CoursePrerequisite {
        Long id
    }

    class CourseSchedule {
        Long id
        String dayOfWeek
        LocalTime startTime
        LocalTime endTime
        String room
    }

    class CourseReview {
        Long id
        int rating
        String comment
        Instant createdAt
        Instant updatedAt
    }

    class Notification {
        Long id
        String type
        String title
        String message
        String referenceKey
        boolean read
        Instant createdAt
    }

    class EmailReminder {
        Long id
        Instant sentAt
    }

    User --> Role
    User "1" <-- "0..*" Course : taught by
    User "1" <-- "0..*" Enrollment : student
    Course "1" <-- "0..*" Enrollment
    Course "1" *-- "0..*" Assignment
    Course "1" *-- "0..*" Material
    Course "1" *-- "0..*" CourseSchedule
    Course "1" <-- "0..*" CoursePrerequisite : course
    Course "1" <-- "0..*" CoursePrerequisite : requires
    Course "1" <-- "0..*" CourseReview
    User "1" <-- "0..*" CourseReview : author
    Assignment "1" <-- "0..*" AssignmentCompletion
    User "1" <-- "0..*" AssignmentCompletion : student
    User "1" <-- "0..*" Notification : recipient
    Assignment "1" <-- "0..*" EmailReminder
    User "1" <-- "0..*" EmailReminder : recipient
```

## 4. Database (ER) diagram

Physical model, as created by the Flyway migrations in `src/main/resources/db/migration`.

```mermaid
erDiagram
    users ||--o{ courses : "teaches"
    users ||--o{ enrollments : "has"
    courses ||--o{ enrollments : "has"
    courses ||--o{ assignments : "contains"
    users ||--o{ assignment_completions : "completes"
    assignments ||--o{ assignment_completions : "completed in"
    courses ||--o{ materials : "contains"
    courses ||--o{ course_schedules : "scheduled in"
    courses ||--o{ course_prerequisites : "requires"
    courses ||--o{ course_prerequisites : "is required by"
    courses ||--o{ course_reviews : "receives"
    users ||--o{ course_reviews : "writes"
    users ||--o{ notifications : "receives"
    assignments ||--o{ email_reminders : "triggers"
    users ||--o{ email_reminders : "receives"

    users {
        bigserial id PK
        varchar first_name
        varchar last_name
        varchar email UK
        varchar password "BCrypt hash"
        varchar role "STUDENT, PROFESSOR, ADMIN"
    }
    courses {
        bigserial id PK
        varchar name
        text description
        bigint professor_id FK
        int ects "1 to 30"
        varchar faculty
        varchar department
        int capacity "greater than 0"
    }
    enrollments {
        bigserial id PK
        bigint student_id FK
        bigint course_id FK
        timestamptz enrolled_at
    }
    assignments {
        bigserial id PK
        bigint course_id FK
        varchar title
        text description
        timestamptz deadline
        int max_points "greater than 0"
    }
    assignment_completions {
        bigserial id PK
        bigint student_id FK
        bigint assignment_id FK
        timestamptz completed_at
    }
    materials {
        bigserial id PK
        bigint course_id FK
        varchar title
        varchar original_filename
        varchar stored_filename UK
        varchar content_type
        bigint file_size
        timestamptz uploaded_at
    }
    course_prerequisites {
        bigserial id PK
        bigint course_id FK
        bigint prerequisite_course_id FK
    }
    course_schedules {
        bigserial id PK
        bigint course_id FK
        varchar day_of_week
        time start_time
        time end_time "after start_time"
        varchar room
    }
    course_reviews {
        bigserial id PK
        bigint course_id FK
        bigint student_id FK
        int rating "1 to 5"
        varchar comment
        timestamptz created_at
        timestamptz updated_at
    }
    notifications {
        bigserial id PK
        bigint user_id FK
        varchar type
        varchar title
        varchar message
        varchar reference_key
        boolean is_read
        timestamptz created_at
    }
    email_reminders {
        bigserial id PK
        bigint assignment_id FK
        bigint user_id FK
        timestamptz sent_at
    }
```

**Integrity constraints enforced by the database**

| Table | Constraint | Purpose |
|---|---|---|
| `users` | `email` unique | One account per email address |
| `enrollments` | unique (`student_id`, `course_id`) | A student can't enrol twice in the same course |
| `assignment_completions` | unique (`student_id`, `assignment_id`) | An assignment is completed at most once per student |
| `course_prerequisites` | unique pair, `course_id <> prerequisite_course_id` | No duplicate prerequisites, a course can't require itself |
| `course_schedules` | `end_time > start_time` | Valid time slots only |
| `course_reviews` | unique (`course_id`, `student_id`), `rating` 1–5 | One review per student per course |
| `notifications` | unique (`user_id`, `reference_key`) | The same notification is never created twice |
| `email_reminders` | unique (`assignment_id`, `user_id`) | Each reminder email is sent only once |

## 5. Sequence diagram: registration and login

```mermaid
sequenceDiagram
    autonumber
    actor U as Student
    participant FE as React app
    participant AC as AuthController
    participant AS as AuthService
    participant EP as InstitutionalEmailPolicy
    participant UR as UserRepository
    participant JW as JwtService

    U->>FE: Fill in the registration form
    FE->>AC: POST /api/auth/register
    AC->>AC: Validate request fields (@Valid)
    AC->>AS: register(request)
    AS->>EP: isAllowed(email)
    alt personal domain (gmail.com, yahoo.com, ...)
        EP-->>AS: false
        AS-->>FE: 400 Bad Request "Use the email address provided by your university"
    else institutional email
        AS->>UR: existsByEmailIgnoreCase(email)
        alt email already registered
            AS-->>FE: 409 Conflict "Email is already registered"
        else new email
            AS->>UR: save(user with BCrypt hash, role STUDENT)
            AS->>JW: generate(user)
            JW-->>AS: signed JWT
            AS-->>FE: 201 Created + token and user data
        end
    end

    Note over U,JW: Later sessions

    U->>FE: Enter email and password
    FE->>AC: POST /api/auth/login
    AC->>AS: login(request)
    AS->>AS: AuthenticationManager checks the password
    alt wrong credentials
        AS-->>FE: 401 Unauthorized
    else valid credentials
        AS->>JW: generate(user)
        AS-->>FE: 200 OK + token
        FE->>FE: Send "Authorization: Bearer token" on every request
    end
```

## 6. Sequence diagram: course enrolment

```mermaid
sequenceDiagram
    autonumber
    actor S as Student
    participant FE as React app
    participant JF as JwtAuthenticationFilter
    participant CC as CourseController
    participant CS as CourseService
    participant ER as EnrollmentRepository
    participant PR as CoursePrerequisiteRepository

    S->>FE: Click "Enrol"
    FE->>JF: POST /api/courses/{id}/enroll + Bearer token
    JF->>JF: Validate token and load the user
    alt invalid or missing token
        JF-->>FE: 401 Unauthorized
    else valid token
        JF->>CC: enroll(id, authentication)
        CC->>CS: enroll(courseId, student)
        CS->>ER: existsByStudentIdAndCourseId
        CS->>ER: countByCourseId
        CS->>PR: findByCourseId
        CS->>ER: check enrolment in each prerequisite
        alt every rule passes
            CS->>ER: save(new Enrollment)
            CS-->>FE: 201 Created
        else a rule fails
            CS-->>FE: 403 or 409 with the reason
        end
    end
```

## 7. Activity diagram: enrolment rules

```mermaid
flowchart TD
    start([Student clicks Enrol]) --> role{Is the user a student?}
    role -- no --> e1[403 Forbidden<br/>Student role required]
    role -- yes --> exists{Does the course exist?}
    exists -- no --> e2[404 Not Found<br/>Course not found]
    exists -- yes --> dup{Already enrolled?}
    dup -- yes --> e3[409 Conflict<br/>Already enrolled in this course]
    dup -- no --> cap{Enrolled students < capacity?}
    cap -- no --> e4[409 Conflict<br/>Course capacity has been reached]
    cap -- yes --> pre{Enrolled in every prerequisite?}
    pre -- no --> e5[409 Conflict<br/>Enrol in the following courses first: ...]
    pre -- yes --> save[Save enrolment] --> ok([201 Created])
```

## 8. Activity diagram: deadline email reminders

A scheduled job runs every 15 minutes by default (`MAIL_REMINDER_SCHEDULE`) and only sends emails when `MAIL_ENABLED=true`.

```mermaid
flowchart TD
    t([Scheduled job starts]) --> q[Find assignments with a deadline<br/>in the next 72 hours]
    q --> loopA{More assignments?}
    loopA -- no --> done([Done])
    loopA -- yes --> st[Get students enrolled in the course]
    st --> loopS{More students?}
    loopS -- no --> loopA
    loopS -- yes --> sent{Reminder already sent<br/>for this assignment and student?}
    sent -- yes --> loopS
    sent -- no --> mail[Send reminder email] --> rec[Save EmailReminder record] --> loopS
```

## 9. Business rules

| ID | Rule | Where it is enforced |
|---|---|---|
| BR-01 | Only institutional email addresses can register. A configurable list of personal domains is rejected. | `InstitutionalEmailPolicy` |
| BR-02 | New accounts always get the STUDENT role. Only an admin can change roles. | `AuthService`, `AdminController` |
| BR-03 | Only professors and admins can create courses. | `CourseService.create` |
| BR-04 | A professor can only manage their own courses. Admins can manage any course. | `CourseService.assertOwnerOrAdmin` |
| BR-05 | Only students can enrol. | `CourseService.enroll` |
| BR-06 | A student can't enrol twice in the same course. | `CourseService.enroll`, unique constraint |
| BR-07 | Enrolment is refused when the course is full. | `CourseService.enroll` |
| BR-08 | A student must be enrolled in every prerequisite course first. | `CourseService.enroll` |
| BR-09 | Only enrolled students can mark an assignment as completed, and only once. | `ProgressService`, unique constraint |
| BR-10 | Deadlines get a priority: URGENT under 24 hours, SOON under 72 hours, otherwise OK. | `AssignmentService.priority` |
| BR-11 | A deadline reminder email is sent at most once per assignment and student. | `EmailReminderService`, unique constraint |
| BR-12 | Only enrolled students can review a course. Each student has one review per course (sending it again updates it), with a rating from 1 to 5. | `ReviewService`, constraints |

## 10. API error handling

All errors are returned as JSON by `ApiExceptionHandler`, so the frontend can show a clear message.

| Situation | Exception | HTTP status |
|---|---|---|
| Missing or invalid fields in the request | `MethodArgumentNotValidException` | 400 Bad Request |
| Request breaks a validation rule (for example a personal email) | `BadRequestException` | 400 Bad Request |
| Wrong email or password | `AuthenticationException` | 401 Unauthorized |
| Wrong role or not the course owner | `AccessDeniedException` | 403 Forbidden |
| Course, assignment or material doesn't exist | `ResourceNotFoundException` | 404 Not Found |
| Duplicate or conflicting action (already enrolled, course full) | `ConflictException` | 409 Conflict |
