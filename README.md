# MindBridge HMS - Hiring Management System

A full-stack hiring management system built with Next.js, featuring organization signup, job creation, team collaboration, candidate pipeline management, and real-time activity tracking.

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Database**: SQLite (via Prisma ORM + libSQL adapter)
- **Authentication**: NextAuth.js v4 (JWT + Credentials)
- **Styling**: Tailwind CSS v4
- **Drag & Drop**: @hello-pangea/dnd

## Prerequisites

- **Node.js** >= 18
- **npm** >= 9

No external database setup needed — SQLite runs locally as a file.

## Getting Started

### 1. Clone the repository

```bash
git clone <repo-url>
cd mindbridge-hms
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

Create a `.env` file in the root:

```env
DATABASE_URL="file:./dev.db"
NEXTAUTH_SECRET="mindbridge-hms-secret-key-change-in-production"
NEXTAUTH_URL="http://localhost:3000"
```

### 4. Set up the database

```bash
# Run migrations to create all tables
npx prisma migrate dev

# Generate the Prisma client
npx prisma generate
```

> **Note**: If `prisma migrate dev` says "Already in sync" but the database is empty, apply migrations manually:
> ```bash
> sqlite3 prisma/dev.db < prisma/migrations/20260317040858_init/migration.sql
> sqlite3 prisma/dev.db < prisma/migrations/20260317061904_make_invitation_jobid_optional/migration.sql
> ```

### 5. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 6. (Optional) Browse the database

```bash
npx prisma studio
```

Opens a visual database browser at [http://localhost:5555](http://localhost:5555).

## Features

### Interval 1: Organization Signup & Job Creation

- **Signup** (`/signup`) — Create an organization with admin account (email, password, company name, full name)
- **Login** (`/login`) — Sign in with credentials
- **Dashboard** (`/dashboard`) — View all jobs you have access to, create new jobs (admin only)
- **Job Cards** — Grid display with job title and department, click to open pipeline

### Interval 2: Team Collaboration & Invitations

- **Invite via Job Creation** — Add team member emails when creating a job; invitation links are logged to the server console
- **Invitation Accept** (`/invite/[token]`) — New users sign up via invitation link, auto-assigned as recruiter with job access
- **Job Settings** (`/jobs/[id]/settings`) — Admin-only page to manage team access per job (add/remove members)
- **Org Team Management** (`/settings/team`) — Admin-only page to invite users to the organization, manage roles, view pending invitations
- **Role-based Access** — Admins can create jobs, manage team, access settings; Recruiters can only view assigned jobs and manage candidates

### Interval 3: Candidate Pipeline

- **Kanban Board** (`/jobs/[id]/pipeline`) — 5 columns: Applied, Screening, Interview, Offer, Rejected
- **Drag & Drop** — Move candidates between stages with instant UI and API updates
- **Add Candidate** — Modal with name (required), email (required), phone (optional); duplicate email detection
- **Team Avatars** — Pipeline header shows team member avatars with hover tooltips (max 5, "+N more")
- **Access Control** — Users without job access see a 404 page

### Interval 4: Candidate Detail View

- **Slideout Panel** — Click any candidate card to open a right-side panel (close with ESC or click outside)
- **Stage Dropdown** — Change candidate stage from the slideout header; pipeline updates in real-time
- **Profile Tab** — View/edit phone, location, LinkedIn URL (clickable), resume URL (download button)
- **Notes Tab** — Add notes, view all notes with author and timestamp, auto-polls every 5 seconds
- **Activity Tab** — Timeline of all actions (stage changes, notes added, candidate created) with performer names and relative timestamps

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── [...nextauth]/route.ts   # NextAuth handler
│   │   │   └── signup/route.ts          # User registration
│   │   ├── jobs/
│   │   │   ├── route.ts                 # List/create jobs
│   │   │   └── [id]/
│   │   │       ├── route.ts             # Get single job
│   │   │       ├── team/route.ts        # Job team members
│   │   │       ├── settings/            # Job settings & access management
│   │   │       └── candidates/          # CRUD candidates, notes, activities
│   │   ├── org/
│   │   │   ├── team/route.ts            # Org team management
│   │   │   └── invitations/route.ts     # Org-level invitations
│   │   └── invitations/[token]/         # Accept invitations
│   ├── dashboard/page.tsx               # Main dashboard
│   ├── signup/page.tsx                  # Registration page
│   ├── login/page.tsx                   # Login page
│   ├── settings/team/page.tsx           # Org team management page
│   ├── invite/[token]/page.tsx          # Invitation accept page
│   └── jobs/[id]/
│       ├── pipeline/page.tsx            # Kanban pipeline board
│       └── settings/page.tsx            # Job access settings
├── components/
│   ├── SessionProvider.tsx              # NextAuth session wrapper
│   └── CandidateSlideout.tsx            # Candidate detail slideout panel
├── lib/
│   ├── prisma.ts                        # Prisma client singleton
│   ├── auth.ts                          # NextAuth configuration
│   ├── auth-helpers.ts                  # Server-side auth utilities
│   └── utils.ts                         # Utility functions
└── generated/prisma/                    # Auto-generated Prisma client
```

## Database Schema

| Table | Description |
|-------|-------------|
| **Organization** | Company/org that owns jobs and users |
| **User** | User accounts with role (admin/recruiter) |
| **Job** | Job postings with title and department |
| **JobAccess** | Many-to-many: which users can access which jobs |
| **Invitation** | Invitation tokens for new users (job-specific or org-level) |
| **Candidate** | Job applicants with stage tracking |
| **Note** | Notes on candidates by team members |
| **Activity** | Audit trail of all actions on candidates |

## How It Works

### User Flow

1. **Admin signs up** at `/signup` — Organization + admin account created — Redirected to dashboard
2. **Admin creates a job** — Optionally invites team members via email — Invitation links logged to server console
3. **Invited user clicks link** — Signs up as recruiter — Gets access to the specific job (or just the org)
4. **Team manages candidates** — Add candidates, drag through pipeline stages, add notes
5. **Everyone sees activity** — All actions are tracked and visible in the activity timeline

### Invitation Links

When inviting team members (via job creation or org team page), invitation links are printed to the **server console** (the terminal where `npm run dev` is running):

```
📧 Invitation link for user@example.com: http://localhost:3000/invite/abc123-token
📧 Org invitation link for user@example.com: http://localhost:3000/invite/def456-token
```

Open these links in an incognito/private browser window to test the invitation flow.

### Role Permissions

| Feature | Admin | Recruiter |
|---------|-------|-----------|
| Create jobs | Yes | No |
| Manage team / invite users | Yes | No |
| Job settings (add/remove access) | Yes | No |
| View assigned job pipelines | Yes | Yes |
| Add/move candidates | Yes | Yes |
| Add notes on candidates | Yes | Yes |
| View candidate details | Yes | Yes |

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npx prisma studio` | Open database browser |
| `npx prisma migrate dev` | Run database migrations |
| `npx prisma generate` | Regenerate Prisma client |
