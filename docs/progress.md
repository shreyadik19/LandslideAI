# Progress
Last updated: 2026-10-29 10:05
Overall status: DONE (Phase 1 complete; live PostgreSQL verification still needs the local postgres password)
## NEXT ACTION
None required for Phase 1. Optional local step: create the `landslideai` database, put the real
password in `backend/.env`, then run `alembic upgrade head` and `python -m seed.seed`.
## Task checklist
- [x] A1 Create folder layout, `.gitignore`, root `README.md` skeleton (status: DONE)
- [x] A2 Backend: venv instructions, `requirements.txt` (pinned), `.env.example` (status: DONE)
- [x] A3 Frontend: Vite React scaffold, install deps (bootstrap@3.4.1, react-router-dom, axios, leaflet, react-leaflet, recharts), `.env.example` (status: DONE)
- [x] B1 `config.py`, `database.py` (status: DONE)
- [x] B2 SQLAlchemy models for six tables (status: DONE)
- [x] B3 Alembic init + initial migration (status: DONE)
- [x] B4 `seed.py` (idempotent) with data from section 7 (status: DONE)
- [x] B5 Verify: migration applies, seed runs twice without duplicates (status: DONE, SQLite fallback)
- [x] C1 `security.py`, `deps.py`, schemas (status: DONE)
- [x] C2 `routers/auth.py` (register, login, me) + `/api/health` (status: DONE)
- [x] C3 CORS and `main.py` wiring (status: DONE)
- [x] C4 Pytest tests, all passing (status: DONE)
- [x] D1 `docs/dataset_plan.md`, `data/README.md`, `data/sample/synthetic_dev_sample.csv` (status: DONE)
- [x] E1 `legacy.css` + Bootstrap 3 import, Navbar, Footer, Panel, RiskLabel, SampleBadge (status: DONE)
- [x] E2 API client, `AuthContext`, `ProtectedRoute`, router (status: DONE)
- [x] E3 Login and Register pages (wired to backend) (status: DONE)
- [x] F1 Placeholder data files (mirror DB shape) + sample GeoJSON (status: DONE)
- [x] F2 TopoMap component with layer switcher, overlays, legend (status: DONE)
- [x] F3 MapPage (status: DONE)
- [x] F4 Dashboard (status: DONE)
- [x] F5 Risk Prediction (placeholder estimate) (status: DONE)
- [x] F6 Weather (status: DONE)
- [x] F7 Reports (status: DONE)
- [x] F8 Alerts (status: DONE)
- [x] F9 NotFound + final nav polish (status: DONE)
- [x] G1 Root `README.md` with exact run steps (status: DONE)
- [x] G2 Run `npm run build` and `pytest`; fix errors (status: DONE)
- [x] G3 Final review against sections 3, 4, 5; update progress.md to DONE (status: DONE)
## Files created/changed (by task)
- 2026-10-29: docs/progress.md
- A1: .gitignore, README.md, directory layout (backend/app/{models,schemas,routers}, backend/{alembic/versions,seed,tests}, frontend/src/{api,auth,components,pages,data,styles}, data/sample)
- A2: backend/requirements.txt, backend/.env.example, backend/.env (local, gitignored), backend/.venv
- A3: frontend/package.json, package-lock.json, vite.config.js, index.html, .env.example, src/main.jsx, src/App.jsx, src/styles/legacy.css
- B1: backend/app/config.py, backend/app/database.py, backend/app/__init__.py
- B2: backend/app/models/{__init__,user,location,risk_prediction,weather_data,citizen_report,alert}.py
- B3: backend/alembic.ini, backend/alembic/env.py, backend/alembic/versions/0001_initial_schema.py
- B4: backend/app/security.py (created early for password hashing), backend/seed/__init__.py, backend/seed/seed.py
- B5: verified on tmp_verify.db (SQLite fallback; removed afterwards)
- C1: backend/app/schemas/{__init__,auth}.py, backend/app/deps.py
- C2: backend/app/routers/{__init__,auth}.py
- C3: backend/app/main.py
- C4: backend/pytest.ini, backend/tests/{conftest,test_auth,test_health}.py
- D1: docs/dataset_plan.md, data/README.md, data/sample/synthetic_dev_sample.csv (20 synthetic rows)
- E1: frontend/src/styles/legacy.css, frontend/src/components/{Panel,RiskLabel,SampleBadge,Footer,Navbar}.jsx
- E2: frontend/src/api/{client,auth,errors}.js, frontend/src/auth/{AuthContext,ProtectedRoute}.jsx, frontend/src/App.jsx, frontend/src/main.jsx, page stubs
- E3: frontend/src/pages/{Login,Register}.jsx
- F1: frontend/src/data/placeholderData.js, frontend/src/data/ne_states_sample.geojson
- F2: frontend/src/components/{TopoMap,Legend}.jsx
- F3: frontend/src/pages/MapPage.jsx
- F4: frontend/src/pages/Dashboard.jsx
- F5: frontend/src/pages/RiskPrediction.jsx
- F6: frontend/src/pages/Weather.jsx
- F7: frontend/src/pages/Reports.jsx
- F8: frontend/src/pages/Alerts.jsx
- F9: frontend/src/components/TopoMap.jsx (GeoJSON ?raw import, single LayerGroup for hillshade base), frontend/src/pages/NotFound.jsx
- G1: README.md (full setup, default accounts, pages, map layers, troubleshooting)
- G2: frontend/index.html (inline favicon, removes 404), frontend/src/components/SampleBadge.jsx and frontend/src/styles/legacy.css (fixed badge size inside headings), removed stray root package.json and backend/tmp_verify.db artifact
- G3: docs/progress.md
## Decisions
- 2026-10-29 Python 3.10 or newer is supported; setup detects the newest installed interpreter dynamically.
- 2026-10-29 PostgreSQL is detected from the Windows service and its configured port; no PostGIS used.
- 2026-10-29 Browser smoke test uses installed Chrome via `playwright-core` from a temp folder; no test tooling was added to the project.
## Verified commands
- python --version -> detected automatically by setup (3.10+ required)
- node --version -> detected automatically by setup (18+ required)
- PostgreSQL service -> detected from `postgresql*`; port read from `postgresql.conf`
- python -m venv .venv + pip install -r requirements.txt -> backend deps ok
- npm install -> 134 packages, vite 5.4.21, bootstrap 3.4.1 installed
- psql -U postgres -h localhost -> password authentication failed (unknown local password)
- alembic upgrade head --sql -> valid PostgreSQL DDL generated
- DATABASE_URL=sqlite:///./tmp_verify.db alembic upgrade head -> applied 0001
- python -m seed.seed (twice) -> 2 users, 14 locations, 8 predictions, 42 weather rows, 5 reports, 4 alerts; second run created 0; 6 No Data locations
- python -m pytest -q -> 11 passed (SQLite test DB)
- npm run build -> built successfully twice (latest 845.98 kB JS / 136.80 kB CSS; chunk-size warning only); first attempt failed on .geojson import, fixed with `?raw` + JSON.parse
- Browser smoke test (Chrome + playwright-core, 1280x900) against uvicorn + Vite -> passed:
  logout redirect, login, all six pages render; Pilot data badge and footer disclosure on every page; predict rule returns High/70% for test inputs; weather location switch works; report submit adds a local-only row with "Not saved"; alert filter shows 2 of 4 Active; map layer control lists all 3 base layers + 2 overlays, all 8 boundary polygons + 14 markers render, legend/scale/cursor readout present, Satellite switch changes attribution; logout clears token; 0 console errors / 0 failed requests.
## Known issues / blockers
- Early local setup used a SQLite fallback while the PostgreSQL password was unknown; resolved. `start.bat` now prompts for the PostgreSQL password and saves the connection in `backend/.env`.
- Smoke-test uvicorn/Vite processes were stopped and `backend/tmp_smoke.db` was removed after verification.
- Vite production build prints only the expected chunk-size warning (about 842 kB, mostly Leaflet + Recharts); no build failure.
## Handoff notes for next model
- Phase 1 is complete. Follow docs/BUILD_PLAN.md for Phase 2; keep UI Bootstrap 3 (2014), map topographic, and the pilot badge/footer disclosure.
- Real ML training, prediction API, live weather and alert generation are explicitly out of scope for Phase 1.
- Manual fallback: create the database, set `DATABASE_URL` in `backend/.env`, run `alembic upgrade head` and `python -m seed.seed`; `start.bat` does this automatically.
