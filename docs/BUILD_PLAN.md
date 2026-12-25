# LandslideAI - Build Plan (Phase 1: ~40% of project)

Root folder: `Landslide Detection/` (contains a space; always quote paths).
This file is the single source of truth for WHAT to build. `docs/progress.md` is the source of truth for WHERE the build currently stands.

---

## 1. Project summary

**LandslideAI: AI-Driven Landslide Risk Prediction and Early Warning System for Northeast India**. A BE final-year project, four-member team.

It is an **academic decision-support prototype**, not an official government warning service.

Target region: eight northeastern states: Arunachal Pradesh, Assam, Manipur, Meghalaya, Mizoram, Nagaland, Sikkim, Tripura.

### Phase 1 scope (this plan)
1. React frontend (pages: Dashboard, Risk Prediction, Map, Weather, Reports, Alerts) running on **placeholder data**.
2. Register and login with protected routes.
3. FastAPI auth endpoints.
4. PostgreSQL setup: all six tables, migrations, seed data.
5. Finalised dataset plan (documentation only, no model training in this phase).

### Explicitly NOT in Phase 1
ML model training, real prediction endpoint, real weather API, XGBoost, SHAP, Rasterio, Docker, PostGIS, real alert generation logic. Pages for these show clearly labelled sample data.

---

## 2. Locked decisions (do not change)

| Item | Decision |
|---|---|
| Frontend | **React** (Vite). Streamlit, Folium, streamlit-folium are NOT used |
| Map | **Leaflet via react-leaflet**, topographic base layers (see section 5) |
| Charts | Recharts, styled plainly |
| UI style | **2014-era look** (Bootstrap 3). See section 4 |
| Backend | FastAPI + Uvicorn, Python 3.10+ |
| ORM / driver | SQLAlchemy 2.x + psycopg 3 |
| Migrations | Alembic |
| Database | PostgreSQL, database name `landslideai`, **no PostGIS**, lat/lon as numeric columns |
| Auth | JWT bearer tokens, bcrypt password hashing, roles `user` and `admin` |
| Config | python-dotenv, `.env` (never committed) + `.env.example` |
| Tests | Pytest (backend) |

---

## 3. Honesty rules (must be reflected in UI text and code)

- Everything shown on the map, charts, weather, reports and alerts in Phase 1 is **sample data** and must be labelled "Sample data" in the UI.
- Model output must never be described as a calibrated real-world landslide probability.
- A location with no prediction is shown as **No Data**. Never assign a risk level just because none exists.
- Weather must be either from a verified source or clearly labelled **Simulated**.
- The footer or disclaimer on every page: "Academic prototype. Not an official government warning system."

---

## 4. UI style: 2014 look

Goal: looks like a typical 2014 Bootstrap 3 web app. Must NOT look modern, minimal or AI-generated.

- Use `bootstrap@3.4.1` (CSS only; do not use jQuery plugins, build the navbar toggle in React state).
- Top **navbar** (`navbar navbar-default` or `navbar-inverse`), brand text "LandslideAI", links: Dashboard, Risk Prediction, Map, Weather, Reports, Alerts; Login/Logout on the right showing username.
- Page layout: fixed-width `container` (about 1170px), white background, light grey page background (#f5f5f5 or Bootstrap default).
- Content in **panels** (`panel panel-default` with `panel-heading` and `panel-body`). Use `well` for notes.
- Tables: `table table-striped table-bordered table-condensed`.
- Forms: `form-horizontal` or stacked, labels above or left of inputs, `form-control`, `btn btn-primary`/`btn-default`, `help-block` for hints.
- Alerts/status: Bootstrap `alert alert-success/info/warning/danger`; risk labels with `label label-success` (Low), `label-warning` (Moderate), orange via small custom CSS (High), `label-danger` (Critical), `label-default` (No Data).
- Font: Helvetica Neue, Helvetica, Arial, sans-serif (Bootstrap 3 default). Font sizes 14px body.
- Glyph icons: none, or at most a few Bootstrap 3 glyphicons. NO emoji, NO icon libraries, NO gradients, NO shadows beyond Bootstrap defaults, NO rounded cards, NO dark mode, NO animations or transitions.
- Login and Register: plain centred form in a panel on a grey background, with a short blue heading.
- Footer: small grey text with the disclaimer from section 3.
- Dashboard: a row of simple count boxes (panels with a big number), a table of recent predictions, a bar chart of risk distribution, a "System status" panel. Keep wording plain and human; avoid buzzwords and marketing phrases.

---

## 5. Map requirements (topographic, NOT a plain street map)

Library: `leaflet` + `react-leaflet`. Page: **Map**. Start view centre approx. lat 26.5, lon 92.5, zoom 7.

**Base layers** (layer switcher control top-right, `L.control.layers` style via react-leaflet `LayersControl`):
1. **Topographic (default):** OpenTopoMap `https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png`, maxZoom 17, attribution: "Map data: © OpenStreetMap contributors, SRTM | Map style: © OpenTopoMap (CC-BY-SA)".
2. **Terrain / Hillshade:** Esri World Hillshade `https://server.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}` with Esri attribution. Optionally overlaid on Esri World Topo Map.
3. **Satellite:** Esri World Imagery `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`.

**Overlays** (checkbox toggles):
- Eight-state boundaries from `frontend/src/data/ne_states_sample.geojson`: simplified, approximate polygons created as a **placeholder**, labelled "Sample boundaries, to be replaced with Survey of India GeoJSON". Keep the loading code generic so the real GeoJSON can be dropped in later without code changes.
- Location markers (sample): about 12 sample locations from placeholder data; coloured circle markers by risk category, grey for No Data. Popup shows: name, state, elevation (m), risk level (or "No Data"), last prediction time (or "None"), and "Sample data".
- Legend (bottom-left): risk colours + No Data, in a plain box.
- Scale control, and a small text box showing cursor lat/lon.

Notes: tiles require internet; tile providers are free public servers (fine for a college prototype, check terms before real deployment). Attribution must always be visible.

---

## 6. Repository layout (create exactly this)

```
Landslide Detection/
├── docs/
│   ├── BUILD_PLAN.md          (this file, already present)
│   ├── progress.md            (created and maintained by the agent)
│   └── dataset_plan.md        (created in task D1)
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py            (FastAPI app, CORS, router include, /api/health)
│   │   ├── config.py          (settings from .env)
│   │   ├── database.py        (engine, SessionLocal, Base, get_db)
│   │   ├── models/            (one file per table + __init__.py importing all)
│   │   ├── schemas/           (Pydantic: auth and basic read schemas)
│   │   ├── security.py        (bcrypt hash/verify, JWT create/decode)
│   │   ├── deps.py            (get_current_user, require_admin)
│   │   └── routers/
│   │       └── auth.py
│   ├── alembic/ + alembic.ini
│   ├── seed/seed.py           (idempotent seed script)
│   ├── tests/                 (test_auth.py, test_health.py)
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── package.json, vite.config.js, index.html
│   ├── .env.example           (VITE_API_BASE_URL=http://localhost:8000)
│   └── src/
│       ├── main.jsx, App.jsx
│       ├── api/               (axios instance with token interceptor, auth.js)
│       ├── auth/              (AuthContext.jsx, ProtectedRoute.jsx)
│       ├── components/        (Navbar, Footer, Panel, RiskLabel, SampleBadge, TopoMap, Legend)
│       ├── pages/             (Login, Register, Dashboard, RiskPrediction, MapPage, Weather, Reports, Alerts, NotFound)
│       ├── data/              (placeholder data .js/.json, ne_states_sample.geojson)
│       └── styles/legacy.css  (small overrides only)
├── data/
│   ├── README.md              (what goes where; raw/processed split)
│   └── sample/synthetic_dev_sample.csv   (20-row synthetic dev file, labelled synthetic)
├── .gitignore
└── README.md                  (setup + run instructions, both services)
```

---

## 7. Database (PostgreSQL, db `landslideai`)

Use Alembic migrations (initial migration creates all six tables). Use `numeric`/`double precision` for coordinates. All tables have `id` (PK) and `created_at` (timestamptz, default now()) unless stated.

**users**
`id`, `full_name`, `email` (unique, indexed), `username` (unique, indexed), `password_hash`, `role` (`user` | `admin`, default `user`), `is_active` (bool, default true), `created_at`.

**locations**
`id`, `name`, `state` (one of the eight states), `latitude` (-90..90), `longitude` (-180..180), `elevation_m`, `created_at`. Unique on (`name`, `state`).

**risk_predictions**
`id`, `location_id` (FK locations), `rainfall_mm`, `soil_moisture`, `slope_deg`, `elevation_m`, `landslide_history`, `rainfall_soil_index`, `steep_slope_flag`, `heavy_rainfall_flag`, `probability` (0..1), `risk_category` (`Low` | `Moderate` | `High` | `Critical`), `model_version`, `is_sample` (bool, default false), `predicted_at` (timestamptz), `created_at`.
Latest prediction per location is found by max `predicted_at`. Locations without rows = No Data.

**weather_data**
`id`, `location_id` (FK), `rainfall_mm`, `temperature_c`, `humidity_pct`, `source` (text), `is_simulated` (bool), `recorded_at`, `created_at`.

**citizen_reports**
`id`, `user_id` (FK users), `incident_type`, `latitude`, `longitude`, `description`, `severity` (`Low` | `Medium` | `High`), `image_path` (nullable), `status` (`Pending` | `Under Review` | `Verified` | `Rejected`, default `Pending`), `created_at`.

**alerts**
`id`, `location_id` (FK, nullable), `risk_level`, `message`, `recommended_action`, `status` (`Active` | `Acknowledged` | `Resolved`, default `Active`), `is_sample` (bool), `issued_at`, `created_at`.

Add sensible indexes (FKs, `predicted_at`, `status`) and CHECK constraints for the enumerations.

### Seed data (`backend/seed/seed.py`, idempotent, safe to re-run)
- 1 admin user (username `admin`, password read from env `SEED_ADMIN_PASSWORD`; generated and printed on first run if empty) and 1 normal demo user.
- 12 to 16 locations spread across all eight states, with realistic approximate coordinates and elevations (e.g. Gangtok, Kohima, Aizawl, Imphal, Shillong, Itanagar, Agartala, Guwahati, Tawang, Cherrapunji, Dibrugarh, Lunglei, Namchi, Ukhrul).
- Sample predictions (`is_sample=true`) for about 8 of the locations, leaving at least 3 locations with **no** prediction to demonstrate No Data. Cover all four risk categories.
- Sample weather rows (`is_simulated=true`, source "Simulated seed data").
- 4 to 6 sample citizen reports across statuses, 3 to 5 sample alerts (`is_sample=true`).

---

## 8. Backend API (Phase 1)

Base prefix `/api`. CORS allows the frontend dev origin (`http://localhost:5173`) from env.

| Method | Path | Auth | Behaviour |
|---|---|---|---|
| GET | `/api/health` | none | `{status: "ok", database: "connected" or "unreachable"}` |
| POST | `/api/auth/register` | none | body: full_name, email, username, password (min 8 chars). 201 with user (no hash). 409 on duplicate email/username. Role always `user` |
| POST | `/api/auth/login` | none | body: username or email + password. Returns `{access_token, token_type: "bearer", user}`. Generic 401 on failure (no hint which field was wrong) |
| GET | `/api/auth/me` | Bearer | current user. 401 if invalid/expired |

Security: bcrypt (use the `bcrypt` package directly, not passlib), JWT (PyJWT, HS256, secret from env `SECRET_KEY`, expiry from env, default 60 min), password never logged or returned, inactive users cannot log in, input validation with Pydantic (email format, username pattern, password length).

Tests (pytest, use a separate test database or SQLite override if Postgres is unavailable): register success, duplicate register, login success, wrong password, `/me` with and without token, health.

---

## 9. Frontend behaviour

- Router: react-router-dom v6. Public: `/login`, `/register`. Protected (wrapped in `ProtectedRoute`): `/`, `/predict`, `/map`, `/weather`, `/reports`, `/alerts`. Unauthenticated users are redirected to `/login` and returned to their page after login.
- `AuthContext`: stores token (localStorage), user object, `login()`, `register()`, `logout()`; on app load, if a token exists, call `/api/auth/me`; on 401 clear the token and redirect.
- Axios instance adds `Authorization: Bearer <token>`.
- Forms have client-side validation and show server errors in `alert alert-danger`.
- **Dashboard:** counts (locations, predictions, active alerts, pending reports), risk distribution bar chart, recent predictions table, system status panel (calls `/api/health`; shows backend connected/not reachable).
- **Risk Prediction:** form with location select, rainfall (mm), soil moisture (%), slope (deg), elevation (m), landslide history (count); input validation with ranges and units. The Calculate button shows a **placeholder result** computed by a clearly labelled dummy rule in the frontend ("Sample estimate, ML model not connected yet"). It must be isolated in one function (`estimateRiskPlaceholder`) so it can be swapped for the real API call.
- **Map:** as in section 5.
- **Weather:** table and a line chart of rainfall/temperature/humidity for a selected location; badge "Simulated data".
- **Reports:** form (incident type, lat, lon, description, severity, optional photo file input with type/size check, preview not required) plus a table of sample reports with status labels. Submission in Phase 1 only adds to local state, with a note that it is not yet saved.
- **Alerts:** table with risk level label, message, recommended precaution, status, timestamp; filter by status.
- All placeholder data lives in `frontend/src/data/` in a shape that mirrors the DB columns (so swapping to API calls later is mechanical).

---

## 10. Dataset plan (final, to be written to `docs/dataset_plan.md`, task D1)

The existing 20-row file is **synthetic** and only for development. Its accuracy is meaningless. The real dataset is built as a point table: one row per (location, date) with features, and a binary label.

| Need | Source | Notes |
|---|---|---|
| Landslide events (positive labels) | NASA Global Landslide Catalog / COOLR (filter to the eight states); Geological Survey of India landslide inventory (Bhukosh / NLSM) where accessible | Verify current access terms and licence; record per source |
| Elevation | Copernicus GLO-30 DEM (alt: SRTM 30 m) | Derive slope (deg) with GDAL/Rasterio; record resolution |
| Rainfall | CHIRPS daily (~5 km); alt: IMD gridded rainfall | Features: same-day, 3-day, 7-day cumulative |
| Soil moisture | ERA5-Land volumetric soil water (alt: NASA SMAP) | Units documented, convert to % |
| State boundaries | Survey of India GeoJSON via National Water Data Portal (already obtained) | For region filtering and map |
| Historical landslide count | Derived: number of past events within a fixed radius (e.g. 5 km) before the sample date | Must not leak the event being predicted |

Label construction: positives = catalogue events with usable coordinates and date. Negatives = random points inside the eight states, sampled away from events (min distance and different dates), ideally stratified by elevation/slope bands. This is a known limitation: negatives are pseudo-absences, so reported metrics describe separability, not real-world forecast skill.

Evaluation plan: temporal or spatial split (no random leakage), precision, recall, F1, confusion matrix, ROC-AUC; compare Random Forest baseline against XGBoost; SHAP for explanation later.

Metadata rule: for every dataset record **source, access date, resolution, licence, processing steps** in `data/README.md`.

`dataset_plan.md` must also state the known biases: reporting bias toward roads and towns, sparse records in remote Arunachal and Mizoram, and catalogue date inaccuracies.

---

## 11. Task list (IDs used in progress.md)

**A. Setup**
- A1 Create folder layout, `.gitignore`, root `README.md` skeleton
- A2 Backend: venv instructions, `requirements.txt` (pinned), `.env.example`
- A3 Frontend: Vite React scaffold, install deps (bootstrap@3.4.1, react-router-dom, axios, leaflet, react-leaflet, recharts), `.env.example`

**B. Database**
- B1 `config.py`, `database.py`
- B2 SQLAlchemy models for six tables
- B3 Alembic init + initial migration
- B4 `seed.py` (idempotent) with data from section 7
- B5 Verify: migration applies, seed runs twice without duplicates (if Postgres reachable; otherwise note in progress.md)

**C. Backend auth**
- C1 `security.py`, `deps.py`, schemas
- C2 `routers/auth.py` (register, login, me) + `/api/health`
- C3 CORS and `main.py` wiring
- C4 Pytest tests, all passing

**D. Dataset**
- D1 `docs/dataset_plan.md`, `data/README.md`, `data/sample/synthetic_dev_sample.csv` (20 rows, header comment or README saying synthetic)

**E. Frontend foundation**
- E1 `legacy.css` + Bootstrap 3 import, Navbar, Footer, Panel, RiskLabel, SampleBadge
- E2 API client, `AuthContext`, `ProtectedRoute`, router
- E3 Login and Register pages (wired to backend)

**F. Frontend pages**
- F1 Placeholder data files (mirror DB shape) + sample GeoJSON
- F2 TopoMap component with layer switcher, overlays, legend (section 5)
- F3 MapPage
- F4 Dashboard
- F5 Risk Prediction (placeholder estimate)
- F6 Weather
- F7 Reports
- F8 Alerts
- F9 NotFound + final nav polish

**G. Wrap-up**
- G1 Root `README.md` with exact run steps (create DB, migrate, seed, run backend, run frontend, default admin note)
- G2 Run `npm run build` and `pytest`; fix errors
- G3 Final review against sections 3, 4, 5 (honesty rules, 2014 style, topographic map); update progress.md to DONE

---

## 12. Definition of done (Phase 1)

- `alembic upgrade head` creates six tables plus the users table relations; `python -m seed.seed` fills data and can be re-run safely.
- Backend starts with `uvicorn app.main:app --reload`; `/docs` shows the four endpoints; pytest passes.
- Frontend starts with `npm run dev`; register, login, logout work against the backend; protected pages redirect when logged out.
- All six pages render with placeholder data labelled as sample; the map shows topographic terrain with switchable base layers.
- UI matches the 2014 Bootstrap 3 look in section 4.
- No secrets committed; `.env.example` files present.
- `docs/progress.md` is fully up to date.
