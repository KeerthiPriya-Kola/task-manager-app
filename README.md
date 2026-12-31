# Task Manager Application

A full-stack Task Manager application built using **Node.js, Express.js, SQLite, and Sequelize**. The application provides task management with user authentication and workspace organization.

## Features

- **User Authentication:** User registration and login with password hashing.
- **Task Management:** Create, view, update, and delete tasks.
- **Workspace Management:** Organize tasks through workspaces.
- **User-specific Access:** Tasks and workspaces are associated with individual users.
- **Database Management:** SQLite database with Sequelize ORM.
- **REST APIs:** Backend APIs for authentication, tasks, and workspaces.
- **Frontend Integration:** Serves the application frontend through Express.
- **Testing:** Jest and Supertest dependencies for backend testing.

## Tech Stack

| Technology | Purpose |
|---|---|
| Node.js | Runtime environment |
| Express.js | Backend framework |
| SQLite | Database |
| Sequelize | ORM |
| HTML, CSS, JavaScript | Frontend |
| bcryptjs | Password hashing |
| Jest, Supertest | Testing |

## Project Structure

```text
task-manager-app/
│
├── config/
├── dao/
├── models/
├── public/
├── routes/
├── tests/
├── server.js
├── package.json
└── package-lock.json
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/KeerthiPriya-Kola/task-manager-app.git
```

### 2. Navigate to the project directory

```bash
cd task-manager-app
```

### 3. Install dependencies

```bash
npm install
```

### 4. Start the application

```bash
npm start
```

For development mode:

```bash
npm run dev
```

### 5. Open the application

Visit:

```text
http://localhost:3000
```

The server connects to the SQLite database and synchronizes the database models when it starts.

## Available Scripts

| Command | Description |
|---|---|
| `npm start` | Starts the application |
| `npm run dev` | Starts the application using Nodemon |
| `npm test` | Runs backend tests |
| `npm run test:watch` | Runs tests in watch mode |
| `npm run db:reset` | Resets database tables |
| `npm run db:seed` | Runs the database seed script |

**Note:** The database reset command deletes existing database tables and their data.

## API Routes

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/register` | Register a user |
| POST | `/api/login` | Authenticate a user |
| POST | `/api/delete-account` | Delete a user account |
| GET, POST, PUT, DELETE | `/api/tasks` | Task operations |
| GET, POST, DELETE | `/api/workspaces` | Workspace operations |

## Future Improvements

- Enhance task filtering and search.
- Improve user experience and interface design.
- Add more comprehensive automated tests.
- Extend task organization and productivity features.

## Author

**Keerthi Priya Kola**

[GitHub Profile](https://github.com/KeerthiPriya-Kola)

---

If you find this project useful, consider giving the repository a star.