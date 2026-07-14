# MindTrack — Mental Health Stress Detection System for University Students

MindTrack is a full-stack web application that helps university students monitor, understand, and manage their mental health through AI-powered stress assessments and personalized recommendations.

---

## Features

- **Stress Assessments** — 10-category questionnaire (academic pressure, financial stress, sleep quality, anxiety, and more) rated on a 1–5 scale
- **ML Stress Prediction** — 5 machine-learning models (Random Forest, Logistic Regression, Decision Tree, SVM, Neural Network) that predict stress level and risk score
- **Student Dashboard** — visual stress trend charts, recent assessment history, and quick-action shortcuts
- **Personalized Recommendations** — AI-generated tips based on the student's specific stress profile
- **Emergency Resources** — curated list of helplines, counselors, articles, and meditation guides
- **Notifications** — automated alerts and wellness tips triggered by assessment results
- **Admin Panel** — counselor/admin view with student management, stress distribution charts, and trend analytics
- **JWT Authentication** — secure login, registration, and password reset flow
- **Dark/Light Mode** — full theme support

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 7, Tailwind CSS v4, Wouter (routing), TanStack Query v5 |
| Backend | Express 5, Node.js 24, TypeScript 5.9 |
| Database | PostgreSQL + Drizzle ORM |
| Validation | Zod v4, drizzle-zod |
| API Contract | OpenAPI 3.1 spec → Orval codegen (React Query hooks + Zod schemas) |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Build | esbuild (API), Vite (frontend) |
| Package Manager | pnpm workspaces (monorepo) |

---

## Project Structure

```
mindtrack/
├── artifacts/
│   ├── api-server/          # Express API server
│   │   └── src/
│   │       ├── app.ts        # Express app setup
│   │       ├── index.ts      # Entry point
│   │       ├── lib/
│   │       │   └── ml-predict.ts   # 5 ML stress prediction models
│   │       ├── middlewares/
│   │       │   └── auth.ts         # JWT auth middleware
│   │       └── routes/
│   │           ├── index.ts        # Route registration
│   │           ├── auth.ts         # Login / Register / Me
│   │           ├── profile.ts      # User profile CRUD
│   │           ├── assessments.ts  # Submit & retrieve assessments
│   │           ├── predictions.ts  # Stress predictions
│   │           ├── recommendations.ts
│   │           ├── dashboard.ts    # Dashboard summary
│   │           ├── notifications.ts
│   │           ├── resources.ts    # Emergency resources
│   │           └── admin.ts        # Admin-only endpoints
│   │
│   └── mindtrack/           # React + Vite frontend
│       └── src/
│           ├── App.tsx            # Routing (wouter)
│           ├── main.tsx           # Entry point
│           ├── components/
│           │   ├── layout/        # Sidebar, AppLayout
│           │   └── ui/            # shadcn-style UI primitives
│           ├── context/
│           │   ├── auth-context.tsx
│           │   └── theme-context.tsx
│           └── pages/
│               ├── login.tsx / register.tsx / forgot-password.tsx
│               ├── dashboard.tsx
│               ├── assessment.tsx     # Multi-step assessment form
│               ├── results.tsx        # Assessment results + ML scores
│               ├── history.tsx
│               ├── recommendations.tsx
│               ├── resources.tsx
│               ├── notifications.tsx
│               ├── profile.tsx
│               └── admin/
│                   ├── overview.tsx
│                   ├── students.tsx
│                   ├── student-detail.tsx
│                   └── trends.tsx
│
├── lib/
│   ├── db/                  # Drizzle ORM schema + db client
│   │   └── src/schema/      # users, profiles, assessments, predictions, notifications, resources
│   ├── api-spec/            # OpenAPI 3.1 spec + Orval config
│   └── api-client-react/    # Generated React Query hooks + Zod schemas
│
├── scripts/
│   └── src/seed.ts          # Database seed script
│
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── package.json
```

---

## Prerequisites

- **Node.js** 20+ (24 recommended)
- **pnpm** 9+
- **PostgreSQL** 14+

Install pnpm if you don't have it:

```bash
npm install -g pnpm
```

---

## Getting Started

### 1. Clone and install dependencies

```bash
git clone <repo-url>
cd mindtrack
pnpm install
```

### 2. Configure environment variables

Create a `.env` file in the project root:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/mindtrack
SESSION_SECRET=your-super-secret-jwt-key-here
```

### 3. Set up the database

Push the schema to your PostgreSQL database:

```bash
pnpm --filter @workspace/db run push
```

### 4. Seed initial data

The seed script creates an admin user and populates the resources table:

```bash
# Run from the db lib (uses DATABASE_URL from environment)
cd lib/db
npx tsx -e "
import { db, resourcesTable, usersTable, profilesTable } from './src/index.ts';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';

const hash = await bcrypt.hash('admin123', 10);
const [u] = await db.insert(usersTable).values({
  email: 'admin@mindtrack.edu',
  passwordHash: hash,
  name: 'Admin User',
  role: 'admin',
}).returning();
await db.insert(profilesTable).values({ userId: u.id, name: 'Admin User' });
console.log('Admin created');
process.exit(0);
"
```

**Default admin credentials:**
- Email: `admin@mindtrack.edu`
- Password: `admin123`

### 5. Start the development servers

Open two terminals:

```bash
# Terminal 1 — API server (port 5000 by default)
pnpm --filter @workspace/api-server run dev

# Terminal 2 — Frontend (Vite dev server)
pnpm --filter @workspace/mindtrack run dev
```

Then open `http://localhost:5173` in your browser.

---

## Available Scripts

| Command | Description |
|---|---|
| `pnpm --filter @workspace/api-server run dev` | Start API server with hot-reload |
| `pnpm --filter @workspace/mindtrack run dev` | Start Vite frontend dev server |
| `pnpm run typecheck` | Full TypeScript check across all packages |
| `pnpm run typecheck:libs` | Build lib declarations only |
| `pnpm --filter @workspace/db run push` | Push DB schema changes (dev) |
| `pnpm --filter @workspace/api-spec run codegen` | Regenerate API hooks from OpenAPI spec |

---

## API Endpoints

All routes are prefixed with `/api`.

### Auth
| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login and receive JWT |
| GET | `/api/auth/me` | Get current user |

### Assessments
| Method | Path | Description |
|---|---|---|
| POST | `/api/assessments` | Submit a new assessment |
| GET | `/api/assessments` | List user's assessments |
| GET | `/api/assessments/:id` | Get a specific assessment |

### Predictions
| Method | Path | Description |
|---|---|---|
| GET | `/api/predictions` | List user's predictions |
| GET | `/api/predictions/:id` | Get a specific prediction |

### Dashboard
| Method | Path | Description |
|---|---|---|
| GET | `/api/dashboard` | Get dashboard summary data |

### Recommendations
| Method | Path | Description |
|---|---|---|
| GET | `/api/recommendations` | Get personalized recommendations |

### Resources
| Method | Path | Description |
|---|---|---|
| GET | `/api/resources` | List emergency resources |

### Notifications
| Method | Path | Description |
|---|---|---|
| GET | `/api/notifications` | List user notifications |
| PATCH | `/api/notifications/:id/read` | Mark notification as read |
| PATCH | `/api/notifications/read-all` | Mark all as read |

### Profile
| Method | Path | Description |
|---|---|---|
| GET | `/api/profile` | Get user profile |
| PUT | `/api/profile` | Update user profile |

### Admin (requires admin or counselor role)
| Method | Path | Description |
|---|---|---|
| GET | `/api/admin/overview` | Platform-wide stats |
| GET | `/api/admin/students` | List all students |
| GET | `/api/admin/students/:id` | Student detail view |
| GET | `/api/admin/trends` | Stress trends over time |
| PATCH | `/api/admin/users/:id` | Update user role |
| DELETE | `/api/admin/users/:id` | Delete a user |

---

## ML Stress Prediction Models

Each assessment is processed by 5 models simultaneously. Results are aggregated into a final prediction:

| Model | Description |
|---|---|
| Random Forest | Ensemble of decision trees; primary model |
| Logistic Regression | Linear boundary classification |
| Decision Tree | Single interpretable tree |
| SVM | Support Vector Machine with RBF kernel |
| Neural Network | 2-layer feed-forward network |

**Stress Levels:** `low` · `moderate` · `high`

---

## Database Schema

| Table | Purpose |
|---|---|
| `users` | Authentication — email, passwordHash, role |
| `profiles` | Extended student info — faculty, department, level, etc. |
| `assessments` | Raw 10-category scores per submission |
| `predictions` | ML output — stressLevel, riskScore, confidenceScore, modelScores |
| `notifications` | User alerts — type, title, message, read flag |
| `resources` | Emergency contacts and wellness resources |

---

## User Roles

| Role | Access |
|---|---|
| `student` | Assessments, dashboard, recommendations, resources, notifications, profile |
| `counselor` | All student access + read-only admin panel |
| `admin` | Full access including user management and deletion |

---

## Regenerating the API Client

If you modify the OpenAPI spec (`lib/api-spec/openapi.yaml`), regenerate the client:

```bash
pnpm --filter @workspace/api-spec run codegen
```

This regenerates React Query hooks and Zod schemas in `lib/api-client-react/src/generated/`.

---

## License

MIT
