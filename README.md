# LearnSpace

An AI-assisted visual learning workspace that turns ambitious goals into connected roadmaps, focused practice, projects, and real progress.

![LearnSpace dashboard](public/screenshots/dashboard.png)

## What works

- Username/password accounts, Google OAuth setup, recovery, sessions, export, and deletion
- AI roadmap generation with persisted React Flow graphs
- Editable nodes and edges with contextual right-click actions
- Notes, tasks, projects, assessments, evidence, search, and activity history
- On-demand YouTube resource discovery with AI-assisted ranking
- Per-user dashboard aggregates, roadmap versions, progress, and learning signals
- Seeded `demo` account with isolated sample content

![Roadmap library](public/screenshots/roadmaps.png)

![Interactive roadmap graph](public/screenshots/roadmap-graph.png)

## Quick start

Requires Node.js 22.13+, Python 3.12+, and an OpenAI API key for roadmap generation.

```bash
git clone https://github.com/xMN-28/LearnSpace.git
cd LearnSpace
cp .env.example .env.local
# Add OPENAI_API_KEY to .env.local
npm install
npm run dev:full
```

Open [localhost:3000](http://localhost:3000). The first run creates the Python environment, installs backend dependencies, initializes SQLite, and seeds the demo workspace.

Demo login: `demo` / `demo`

> Windows PowerShell: use `Copy-Item .env.example .env.local` instead of `cp`.

## Production-style local stack

Docker Compose runs the frontend, FastAPI, PostgreSQL, Redis worker, MinIO, and Mailpit:

```bash
cp .env.example .env
docker compose up --build
```

| Service | URL |
| --- | --- |
| LearnSpace | http://localhost:3000 |
| API docs | http://localhost:8000/docs |
| MinIO console | http://localhost:9001 |
| Mailpit | http://localhost:8025 |

## Configuration

Copy `.env.example`; never commit your populated `.env` files. Core variables are:

```dotenv
OPENAI_API_KEY=
SESSION_SECRET=replace-with-a-long-random-secret
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```

Google login is optional. YouTube discovery uses a quota-free local extractor; `YOUTUBE_API_KEY` is only an optional provider override.

## Tests

```bash
npm run build
cd backend
.venv/bin/python -m pytest
```

On Windows, run `backend\\.venv\\Scripts\\python.exe -m pytest`.

## Stack

Vinext / React 19 / TypeScript / React Flow · FastAPI / SQLAlchemy · PostgreSQL or SQLite · Redis · MinIO · OpenAI

## License

This repository is provided for learning and portfolio use. Add a license before redistributing it as a product.
