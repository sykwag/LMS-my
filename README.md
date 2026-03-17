# LMS-my

A lightweight **Learning Management System** (LMS) built with Node.js, Express, and SQLite. It provides a REST API and a simple browser-based UI for managing **users**, **courses**, and **enrollments**.

## Features

- **User management** – create, read, update, and delete users with roles (`admin`, `instructor`, `student`)
- **Course management** – create, read, update, and delete courses with an optional instructor assignment
- **Enrollment management** – enroll/unenroll users in courses; list a user's courses or a course's students
- **Web UI** – single-page admin interface served at `/`

## Tech Stack

| Layer      | Technology            |
|------------|-----------------------|
| Runtime    | Node.js ≥ 18          |
| Framework  | Express 5             |
| Database   | SQLite (better-sqlite3) |
| Auth util  | bcryptjs (password hashing) |
| Testing    | Jest + Supertest      |

## Getting Started

```bash
# Install dependencies
npm install

# Start the server (default port 3000)
npm start
```

Open <http://localhost:3000> in your browser to access the UI.

## REST API

### Users

| Method | Path             | Description          |
|--------|------------------|----------------------|
| GET    | /api/users        | List all users       |
| POST   | /api/users        | Create a user        |
| GET    | /api/users/:id    | Get a user by ID     |
| PUT    | /api/users/:id    | Update a user        |
| DELETE | /api/users/:id    | Delete a user        |
| GET    | /api/users/:id/enrollments | List courses a user is enrolled in |

**Create / Update user body:**
```json
{
  "name": "Alice Smith",
  "email": "alice@example.com",
  "password": "secret",
  "role": "student"
}
```
Valid roles: `admin`, `instructor`, `student` (default: `student`).  
Passwords are stored as bcrypt hashes; they are never returned in responses.

### Courses

| Method | Path              | Description           |
|--------|-------------------|-----------------------|
| GET    | /api/courses       | List all courses      |
| POST   | /api/courses       | Create a course       |
| GET    | /api/courses/:id   | Get a course by ID    |
| PUT    | /api/courses/:id   | Update a course       |
| DELETE | /api/courses/:id   | Delete a course       |
| GET    | /api/courses/:id/enrollments | List students enrolled in a course |

**Create / Update course body:**
```json
{
  "title": "Intro to Node.js",
  "description": "Learn the basics of Node.js",
  "instructor_id": 3
}
```

### Enrollments

| Method | Path             | Description                |
|--------|------------------|----------------------------|
| POST   | /api/enrollments  | Enroll a user in a course  |
| DELETE | /api/enrollments  | Unenroll a user from a course |

**Enroll / Unenroll body:**
```json
{
  "user_id": 1,
  "course_id": 2
}
```

## Running Tests

```bash
npm test
```

All 24 tests cover user CRUD, course CRUD, and enrollment operations.

