# Intern Task Tracker

A MERN-stack app that automates intern task assignment and reminders. Admins assign tasks with
deadlines; interns get in-app + email reminders as deadlines approach and after they're missed;
admins monitor completion in real time.

## Stack
- **Frontend:** React (Vite) + Tailwind CSS + React Router + Recharts + Axios
- **Backend:** Node.js + Express + MongoDB (Mongoose) + JWT auth + node-cron + Nodemailer

## Features
- JWT auth with two roles: `admin` and `intern`
- Admin: assign tasks (title, description, priority, due date) to any intern, view/delete/edit any task
- Intern: view assigned tasks, update status (pending → in-progress → completed)
- **Automated reminders (node-cron):** a recurring job scans open tasks and, without any manual
  trigger:
  - Sends a reminder (in-app notification + email) 24h and 2h before a task's due date
  - Automatically flips a task to `overdue` and notifies both the intern and the admin who assigned it
- In-app notification bell (polls every 30s, unread badge, mark-as-read)
- Admin progress dashboard: total/pending/completed/overdue counts + a completion-rate chart per intern

## Project structure
```
intern-task-tracker/
├── backend/
│   ├── config/db.js
│   ├── models/          User.js, Task.js, Notification.js
│   ├── controllers/     authController.js, taskController.js, notificationController.js
│   ├── routes/           authRoutes.js, taskRoutes.js, notificationRoutes.js
│   ├── middleware/auth.js
│   ├── utils/sendEmail.js
│   ├── cron/reminderCron.js   <- the automation engine
│   ├── server.js
│   └── .env
└── frontend/
    ├── src/
    │   ├── api/axios.js
    │   ├── context/AuthContext.jsx
    │   ├── components/  Navbar, NotificationBell, TaskCard, ProtectedRoute
    │   ├── pages/        Login, Register, AdminDashboard, InternDashboard
    │   └── App.jsx, main.jsx, index.css
    └── .env.example
```

## Setup

### 1. MongoDB
Create a free cluster at MongoDB Atlas (or run MongoDB locally) and grab the connection string.

### 2. Backend
```bash
cd backend
npm install
cp .env.example .env
# then edit .env: MONGO_URI, JWT_SECRET, EMAIL_USER/EMAIL_PASS (Gmail App Password), etc.
npm run dev
```
Backend runs on `http://localhost:5000`.

### 3. Frontend
```bash
cd frontend
npm install
cp .env.example .env
# VITE_API_URL=http://localhost:5000/api
npm run dev
```
Frontend runs on `http://localhost:5173`.

### 4. Try it out
1. Register one user with role `admin` and one (or more) with role `intern`.
2. Log in as admin → assign a task with a due date a few minutes from now.
3. Set `REMINDER_CRON_SCHEDULE=*/2 * * * *` in the backend `.env` while testing so the cron runs
   every 2 minutes instead of hourly — you'll see the reminder/overdue notification and email fire
   automatically without touching anything.

## Notes on email
If `EMAIL_USER`/`EMAIL_PASS` aren't set, the app doesn't crash, it just skips sending email and
relies on in-app notifications. 
For Gmail, use a 16-character **App Password** (requires 2FA
enabled on the Google account), not your normal password.

## Notes on cron in production
`node-cron` needs a long-running Node process — it won't fire reliably on serverless platforms
like Vercel, since those spin functions down between requests. `server.js` also exposes
`POST /api/cron/run-reminders`, so if you deploy the backend as serverless, point an external
scheduler (Vercel Cron Jobs, cron-job.org, GitHub Actions schedule, etc.) at that route instead of
relying on the in-process `node-cron` timer. If you deploy the backend on Render/Railway/a VM,
the built-in `node-cron` works as-is.
