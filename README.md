# MedPrice IQ

Medical Devices Revenue, Pricing & Margin Intelligence Engine

## Quick Start

### 1. Start the app

```bash
npm install
npm run dev
```

- Backend: http://localhost:4000
- Frontend: http://localhost:5173

### 2. Default Admin Credentials

| Email | Password | Role |
|-------|----------|------|
| `admin@acme.com` | `password123` | Admin |

### 3. Registration & Approval Flow

1. Visit `/register` to create a new account
2. New accounts are created with **pending** status
3. Pending users **cannot** log in
4. Admin logs in → goes to **User Management** → sees pending users
5. Admin **approves** or **rejects** the request
6. Only after approval can the user log in

### 4. Demo Accounts

| Email | Password | Role |
|-------|----------|------|
| `admin@acme.com` | `password123` | Admin |
| `exec@acme.com` | `password123` | Executive |
| `finance@acme.com` | `password123` | Finance Controller |
| `pricing@acme.com` | `password123` | Pricing Manager |
| `sales@acme.com` | `password123` | Sales User |

## Tech Stack

- **FE**: React + Vite, React Router, Tailwind CSS, Framer Motion, Recharts, Axios
- **BE**: Node.js + Express, JWT, bcrypt, Zod
- **DB**: SQLite (local dev) / PostgreSQL (Supabase recommended for production)
- **AI**: Google Gemini API (backend-only, isolated behind orchestration layer)

## Architecture

React SPA → Express API Gateway (Auth / Domain Services / AI Orchestration → Gemini / Audit Service) → SQLite/PostgreSQL

Multi-tenant via `organization_id` on every domain table. All approve/reject/override calls write to Audit Service synchronously.
