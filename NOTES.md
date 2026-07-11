# Docker (primary way to run this)

```bash
docker compose up --build
```

This one command reads `docker-compose.yml` + the root `.env` and builds/starts 4 containers:

| Service    | What it runs                                                                 | Port                     |
|------------|-------------------------------------------------------------------------------|--------------------------|
| `db`       | `postgres:16-alpine`, database `consentcheck`                                | `localhost:5432`         |
| `backend`  | FastAPI backend, `uvicorn app.main:app --reload` (waits for `db` to be healthy) | `localhost:8000` (docs at `/docs`) |
| `website`  | Vite dev server for the public website (waits for `backend` to be healthy)    | `localhost:5173`         |
| `extension`| `npm run build`, writes the extension bundle, then the container exits       | writes to `apps/extension/dist` (no port) |

The `extension` container is not a long-running server — it just runs the build and stops. Load `apps/extension/dist` in Chrome via `chrome://extensions` → Developer mode → Load unpacked. To rebuild it after making changes without restarting everything else:

```bash
docker compose run --rm extension
```

Stop everything (keeps the Postgres data volume):

```bash
docker compose down
```

Stop everything and wipe the database too:

```bash
docker compose down -v
```

---

# Backup: running each piece separately (no Docker)

Only use this if Docker isn't available. Requires **Node >= 20.19** (`nvm install 20.19.2 && nvm use 20.19.2`) and Python 3.11+.

One-time setup:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp apps/website/.env.example apps/website/.env
cp apps/extension/.env.example apps/extension/.env
# then fill in OPENROUTER_API_KEY in backend/.env

cd backend && python3 -m venv venv && source venv/bin/activate && pip install -r requirements.txt && cd ..
cd apps/website && npm install && cd ../..
cd apps/extension && npm install && cd ../..
```

Then, in separate terminals:

```bash
# terminal 1: just the database
docker compose up -d db

# terminal 2: backend
cd backend && source venv/bin/activate && alembic upgrade head && uvicorn app.main:app --reload

# terminal 3: website
cd apps/website && npm run dev

# terminal 4: extension (rerun after changes, then reload apps/extension/dist in Chrome)
cd apps/extension && npm run build
```

Run the test suites:

```bash
cd backend && source venv/bin/activate && pytest
cd apps/website && npm run test
cd apps/extension && npm run test
```
