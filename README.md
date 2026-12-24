# Sweety – Blood Glucose Tracker

Sweety is a full-stack web application that enables users
to securely record, manage, and analyze their daily blood
glucose readings.

This project was developed as a technical assessment for
the Junior Full Stack Developer – JavaScript & AI position
at Kenpath.

## Features

### Authentication
- User registration and login
- Secure password hashing using bcrypt
- JWT-based authentication
- Protected routes and user data isolation

### Glucose Reading Management
- Add, view, edit and delete readings
- Four daily time slots
- Reading history with date filtering
- Responsive dashboard

### Validation
- Glucose value is required
- Only whole numbers between 40 and 600 mg/dl
- Maximum four readings per day
- No duplicate time slots for the same date
- Future dates are not allowed
- Server-side and database-level validation

### Reports
- Daily report
- Month-to-date report
- Previous calendar month report
- Highest, lowest and average glucose readings
- Average rounded to one decimal place
- Total reading count
- Friendly empty states

### Bonus Feature
- Interactive glucose trend line charts using Recharts

## Tech Stack

### Frontend
- React.js
- Vite
- Tailwind CSS
- React Router
- Axios
- Recharts
- Lucide React

### Backend
- Node.js
- Express.js
- PostgreSQL
- node-postgres (pg)
- bcrypt
- JSON Web Token (JWT)

### Testing
- Jest
- Supertest

## Project Structure

```text
sweety-glucose-tracker/
├── client/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   └── utils/
│   └── .env.example
├── server/
│   ├── config/
│   ├── controllers/
│   ├── database/
│   ├── middleware/
│   ├── routes/
│   ├── tests/
│   ├── utils/
│   ├── app.js
│   ├── server.js
│   ├── jest.config.js
│   └── .env.example
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js 22.12+ (a supported LTS release)
- npm
- PostgreSQL
- Git

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/Fradrick21/sweety-glucose-tracker.git
cd sweety-glucose-tracker
```

### 2. Install backend dependencies

```bash
cd server
npm ci
```

Create a `.env` file using `.env.example` as a template.

```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=sweety_db
DB_USER=postgres
DB_PASSWORD=your_postgresql_password
JWT_SECRET=your_generated_secret
CLIENT_URL=http://localhost:5173
```

Generate a JWT secret using:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Database setup

Create the development database using pgAdmin or SQL:

```sql
CREATE DATABASE sweety_db;
```

Connect to `sweety_db` and execute the contents of:

```text
server/database/schema.sql
```

Alternatively, the seed script creates the required
tables automatically.

### 4. Seed demo data

From the server directory:

```bash
npm run seed
```

The seed script creates a demo account and sample
glucose readings without inserting duplicate records.

### Demo Credentials

For local demonstration only:

- Email: demo@example.com
- Password: Sweety@12345

### 5. Run the backend

```bash
npm run dev
```

Backend URL: http://localhost:5000

Health check: http://localhost:5000/api/health

### 6. Install frontend dependencies

Open another terminal from the project root:

```bash
cd client
npm ci
```

Create a `.env` file using `.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 7. Run the frontend

```bash
npm run dev
```

Frontend URL: http://localhost:5173

## API Endpoints

### Authentication

| Method | Endpoint | Protected |
|--------|----------|-----------|
| POST | /api/auth/register | No |
| POST | /api/auth/login | No |
| GET | /api/auth/profile | Yes |

### Readings

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/readings | Create reading |
| GET | /api/readings | List readings |
| GET | /api/readings/:id | Get reading |
| PUT | /api/readings/:id | Update reading |
| DELETE | /api/readings/:id | Delete reading |

### Reports

| Method | Endpoint |
|--------|----------|
| GET | /api/reports/daily?date=YYYY-MM-DD |
| GET | /api/reports/month-to-date?date=YYYY-MM-DD |
| GET | /api/reports/monthly?date=YYYY-MM-DD |

All readings and report endpoints require:

```http
Authorization: Bearer <JWT_TOKEN>
```

### Example Reading Request

```json
{
  "reading_date": "2026-12-23",
  "time_slot": "morning",
  "value": 110
}
```

Supported time slots:

- morning
- after_breakfast
- after_lunch
- after_dinner

## Database Design

The application uses two relational tables:

- users
- readings

One user can have multiple glucose readings.

Database constraints include:

- Primary keys and foreign keys
- Unique email addresses
- Valid glucose value range
- Valid time slots
- Unique user, date and time slot combination

The composite unique constraint and four allowed time
slots prevent duplicate readings and enforce the
maximum of four readings per day.

## Automated Testing

The application includes 24 automated backend
integration tests using Jest and Supertest.

Create a separate test database:

```sql
CREATE DATABASE sweety_test_db;
```

From the server directory:

```bash
npm test
```

The test environment automatically creates the required
tables and cleans up its temporary test records.

### Test Results

| Category | Passed |
|----------|--------|
| Authentication | 6 |
| Reading validation | 12 |
| CRUD and user isolation | 2 |
| Reports | 4 |
| Total | 24/24 |

The tests verify password hashing, authentication,
boundary values, duplicate prevention, data isolation,
report accuracy and empty states.

### Frontend Verification

From the client directory:

```bash
npm run lint
npm run build
```

## Notes

### Assumptions

- Glucose readings use mg/dl.
- Calendar dates are interpreted using IST
  (Asia/Kolkata).
- Monthly means the entire previous calendar month.
- Average readings are calculated across individual
  measurements, not daily averages.
- Passwords must contain at least eight characters.
- JWT tokens expire after one day.
- PUT requests replace all editable reading fields.
- Demo data is fictional and for local testing only.

### Future Improvements

With more development time, I would implement:

- Pagination and server-side date filtering
- Frontend automated tests
- Docker Compose configuration
- Secure HttpOnly cookie-based authentication
- Authentication rate limiting
- Report caching using Redis
- Consistent database snapshots for report generation

## Disclaimer

Sweety is an educational assessment project for
recording and visualizing glucose measurements.
It is not intended for medical diagnosis or treatment.

## Developer

Fradrick Arockia Raj A

GitHub: https://github.com/Fradrick21