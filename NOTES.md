# Setup after `git pull`

Run this once after pulling (and again whenever `requirements.txt` or a
`package.json` changes).

**Requires Node >= 20.19** (vite/oxlint won't install correctly on older
Node 20.x — `nvm install 20.19.2 && nvm use 20.19.2` if needed).

```bash
# Env files (fill in OPENROUTER_API_KEY yourself, never commit .env)
cp .env.example .env
cp backend/.env.example backend/.env
cp apps/website/.env.example apps/website/.env
cp apps/extension/.env.example apps/extension/.env

# Backend
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
alembic upgrade head   # requires postgres running, e.g. `docker compose up -d db`
cd ..

# Website
cd apps/website && npm install && cd ../..

# Extension
cd apps/extension && npm install && cd ../..
```

Run the app without Docker:

```bash
# terminal 1
docker compose up -d db
# terminal 2
cd backend && source venv/bin/activate && uvicorn app.main:app --reload
# terminal 3
cd apps/website && npm run dev
# terminal 4 (rebuild after changes, then load apps/extension/dist as an unpacked extension)
cd apps/extension && npm run build
```

Run the test suites:

```bash
cd backend && source venv/bin/activate && pytest
cd apps/website && npm run test
cd apps/extension && npm run test
```

---

# Docker Quick Start

The root `.env` is loaded automatically. Start PostgreSQL, the FastAPI backend, the public website, and build the Chrome extension:

```bash
docker compose up --build
```

- Website: http://localhost:5173
- API: http://localhost:8000
- API docs: http://localhost:8000/docs
- Extension build: `apps/extension/dist`

The extension container finishes after writing its build. Load `apps/extension/dist` as an unpacked extension in Chrome. To rebuild only the extension later:

```bash
docker compose run --rm extension
```

Stop the services while keeping the database:

```bash
docker compose down
```

Stop the services and delete the PostgreSQL volume:

```bash
docker compose down -v
```
