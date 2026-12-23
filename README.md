<div align="center">

# PulseRoute
### Emergency coordination, with readiness in view.

An interactive Mumbai dispatch prototype for comparing **simulated** hospital capability, coordinating a destination and sending a hospital pre-alert.

[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![React Router](https://img.shields.io/badge/React_Router-7-CA4245?logo=reactrouter&logoColor=white)](https://reactrouter.com/)
[![Axios](https://img.shields.io/badge/Axios-HTTP_Client-5A29E4?logo=axios&logoColor=white)](https://axios-http.com/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.x-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.x-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![SQLite](https://img.shields.io/badge/Database-SQLite-003B57?logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-ORM-D71F00?logo=sqlalchemy&logoColor=white)](https://www.sqlalchemy.org/)
[![Pydantic](https://img.shields.io/badge/Pydantic-Validation-E92063?logo=pydantic&logoColor=white)](https://docs.pydantic.dev/)
[![Uvicorn](https://img.shields.io/badge/Uvicorn-ASGI-4051B5?logo=gunicorn&logoColor=white)](https://www.uvicorn.org/)
[![React Leaflet](https://img.shields.io/badge/React_Leaflet-Maps-199900?logo=leaflet&logoColor=white)](https://react-leaflet.js.org/)
[![OpenStreetMap](https://img.shields.io/badge/OpenStreetMap-Map_Data-7EBC6F?logo=openstreetmap&logoColor=white)](https://www.openstreetmap.org/)
[![OSRM](https://img.shields.io/badge/OSRM-Route_Engine-333333)](https://project-osrm.org/)
[![Recharts](https://img.shields.io/badge/Recharts-Data_Visualization-22B5BF)](https://recharts.org/)
[![Framer Motion](https://img.shields.io/badge/Framer_Motion-Animations-0055FF?logo=framer&logoColor=white)](https://motion.dev/)
[![Lucide React](https://img.shields.io/badge/Lucide-Icons-F56565?logo=lucide&logoColor=white)](https://lucide.dev/)
[![i18next](https://img.shields.io/badge/i18next-Multilingual-26A69A?logo=i18next&logoColor=white)](https://www.i18next.com/)
[![Pytest](https://img.shields.io/badge/Pytest-Testing-0A9EDC?logo=pytest&logoColor=white)](https://pytest.org/)
[![ESLint](https://img.shields.io/badge/ESLint-Code_Quality-4B32C3?logo=eslint&logoColor=white)](https://eslint.org/)
[![Swagger](https://img.shields.io/badge/Swagger-API_Docs-85EA2D?logo=swagger&logoColor=black)](https://swagger.io/)

</div>

> [!CAUTION]
> **Demo only—not for real clinical or dispatch decisions.** Facilities, resources, readiness, ambulance locations, estimates and statistics are synthetic. PulseRoute is not a diagnostic or validated triage system and does not provide live navigation or emergency-service integration.

## Live Demo

- **Frontend (Vercel):** https://pulse-route-ten.vercel.app/
- **Backend API (Render):** https://pulseroute-d5vo.onrender.com/ (Docs: https://pulseroute-d5vo.onrender.com/docs)

> Render free-tier instances may sleep when idle—the first request can take ~30 seconds to wake up.

## What it does

- 🚑 **Dispatch:** select a demo ambulance, enter or locate pickup coordinates, and report an observed concern—or choose **Not Sure / Unknown**.
- 🏥 **Explainable matching:** check listed speciality and required resources; show ineligibility, freshness and confidence warnings.
- 🗺️ **City map:** view facility and ambulance markers on OpenStreetMap tiles with a labelled straight-line preview. Road routing and live traffic are not connected.
- 📣 **Pre-alerts:** explicitly confirm a proposed destination, then accept, request verification or decline the hospital alert.
- 🔁 **Declines:** keep the original destination, flag dispatcher review, and offer alternatives for a separate, explicit selection.
- 📊 **Operations:** view synthetic readiness metrics, facility data and alert status.

## 🎨 Color palettes

Choose a palette for a future interface theme—or use **Midnight Signal**, the current app palette. Keep text/background contrast high; reserve red and amber for warnings.

| Palette | Swatches | Character |
|---|---|---|
| **Midnight Signal** · current | ![#07111F](https://img.shields.io/badge/07111F-07111F?style=flat-square&color=07111F) ![#101E30](https://img.shields.io/badge/101E30-101E30?style=flat-square&color=101E30) ![#172A40](https://img.shields.io/badge/172A40-172A40?style=flat-square&color=172A40) ![#29D9F2](https://img.shields.io/badge/29D9F2-29D9F2?style=flat-square&color=29D9F2) ![#39D6A1](https://img.shields.io/badge/39D6A1-39D6A1?style=flat-square&color=39D6A1) ![#FF5966](https://img.shields.io/badge/FF5966-FF5966?style=flat-square&color=FF5966) | Command-center navy · electric cyan |
| **Arctic Current** | ![#071A2B](https://img.shields.io/badge/071A2B-071A2B?style=flat-square&color=071A2B) ![#12334A](https://img.shields.io/badge/12334A-12334A?style=flat-square&color=12334A) ![#1C5265](https://img.shields.io/badge/1C5265-1C5265?style=flat-square&color=1C5265) ![#55E6D0](https://img.shields.io/badge/55E6D0-55E6D0?style=flat-square&color=55E6D0) ![#A9D9FF](https://img.shields.io/badge/A9D9FF-A9D9FF?style=flat-square&color=A9D9FF) ![#FFB547](https://img.shields.io/badge/FFB547-FFB547?style=flat-square&color=FFB547) | Deep ocean · mint highlights |
| **Violet Aurora** | ![#111126](https://img.shields.io/badge/111126-111126?style=flat-square&color=111126) ![#242044](https://img.shields.io/badge/242044-242044?style=flat-square&color=242044) ![#40366B](https://img.shields.io/badge/40366B-40366B?style=flat-square&color=40366B) ![#B7A2FF](https://img.shields.io/badge/B7A2FF-B7A2FF?style=flat-square&color=B7A2FF) ![#71E0C0](https://img.shields.io/badge/71E0C0-71E0C0?style=flat-square&color=71E0C0) ![#FF8D9A](https://img.shields.io/badge/FF8D9A-FF8D9A?style=flat-square&color=FF8D9A) | Midnight plum · aurora accents |
| **Daylight Relay** | ![#F1F5F8](https://img.shields.io/badge/F1F5F8-F1F5F8?style=flat-square&color=F1F5F8) ![#FFFFFF](https://img.shields.io/badge/FFFFFF-FFFFFF?style=flat-square&color=FFFFFF) ![#17334A](https://img.shields.io/badge/17334A-17334A?style=flat-square&color=17334A) ![#007F99](https://img.shields.io/badge/007F99-007F99?style=flat-square&color=007F99) ![#087B59](https://img.shields.io/badge/087B59-087B59?style=flat-square&color=087B59) ![#C4374B](https://img.shields.io/badge/C4374B-C4374B?style=flat-square&color=C4374B) | Clean light surfaces · crisp teal |

## Stack & architecture

| Layer | Technologies |
|---|---|
| Web | React 19, TypeScript, Vite, React Router, Framer Motion, Lucide |
| Maps & charts | Leaflet / React Leaflet, OpenStreetMap tiles, Recharts |
| API & data | Python, FastAPI, Pydantic, Uvicorn, SQLAlchemy 2, SQLite |
| Tests | Python `unittest`; frontend TypeScript check + Vite production build |

```mermaid
flowchart LR
  Browser["React + TypeScript"] <-->|"JSON · fetch · 30 s polling"| API["FastAPI"]
  API --> Match["Matching rules"]
  API --> ORM["SQLAlchemy"]
  ORM --> DB[("SQLite")]
  Browser --> Map["Leaflet"]
  Map -->|"map tiles"| OSM["OpenStreetMap"]
  classDef client fill:#EEF2FF,stroke:#6366F1,color:#111827
  classDef service fill:#F5F3FF,stroke:#8B5CF6,color:#111827
  classDef data fill:#ECFEFF,stroke:#06B6D4,color:#111827
  classDef external fill:#FFFBEB,stroke:#F59E0B,color:#111827
  class Browser,Map client
  class API,Match service
  class ORM,DB data
  class OSM external
```

### Project map

```text
backend/app/       FastAPI routes, SQLAlchemy models, SQLite setup, matching, seed data
backend/tests/     Matching unit tests
frontend/src/      React shell, pages, API types, map and styles
frontend/public/   Supplied favicon
```

Database tables: `Hospital` → `HospitalResource`; `Ambulance` → `Emergency`; optional hospital destination on `Emergency`; `Emergency` → `PreAlert` ← `Hospital`. The database is created and demo-seeded on API startup. There are no migrations or persisted recommendation rows.

```mermaid
erDiagram
  HOSPITAL ||--o{ HOSPITAL_RESOURCE : reports
  AMBULANCE ||--o{ EMERGENCY : assigned
  HOSPITAL o|--o{ EMERGENCY : destination
  EMERGENCY ||--o{ PREALERT : triggers
  HOSPITAL ||--o{ PREALERT : receives
```

### Matching & workflow

Known-speciality matching checks listed capability and required resources. Missing resources are not assumed available; stale records (>24 h) or low confidence (<60) require verification. The illustrative known-speciality score weights readiness 40%, estimated-time score 35%, fixed route factor 15% and confidence 10%.

Unknown speciality uses verified general-emergency capability and sorts eligible facilities by a simple haversine-based estimate: `max(4, round(distance_km / 0.42))` minutes. **This is not road distance or a traffic-aware ETA.** The rules are not clinically validated.

```mermaid
flowchart LR
  A["Report concern"] --> B["Match & show warnings"]
  B --> C["Operator reviews options"]
  C --> D["Confirm destination"]
  D --> E["Send pre-alert"]
  E --> F{"Hospital response"}
  F -->|"Accept"| G["Acknowledged"]
  F -->|"Decline"| H["Dispatcher reviews alternatives"]
  H --> I["Explicitly choose destination"]
  classDef action fill:#EEF2FF,stroke:#6366F1,color:#111827
  classDef decision fill:#FFFBEB,stroke:#F59E0B,color:#111827
  classDef safe fill:#ECFDF5,stroke:#10B981,color:#111827
  class A,B,C,D,E,H,I action
  class F decision
  class G safe
```

## Run locally

Requirements: Node.js **20.19+** or **22.12+**, Python **3.10+**, npm. Open two PowerShell terminals from the project root.

**Backend**
```powershell
cd .\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

**Frontend**
```powershell
cd .\frontend
npm install
npm run dev
```

Open **http://localhost:5173** · API docs: **http://localhost:8000/docs**.

If PowerShell blocks activation, run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` in that terminal, or use `.\.venv\Scripts\python.exe -m ...` instead of activating the environment.

## Configuration

No `.env` loader is installed. Set variables in the server process:

| Variable | Default | Purpose |
|---|---|---|
| `PULSEROUTE_DATABASE_URL` | `backend/pulseroute.db` | SQLAlchemy database URL; SQLite is supported out of the box. |
| `PULSEROUTE_CORS_ORIGINS` | `""` | Optional comma-separated extra allowed origins appended to the defaults. |
| `VITE_API_URL` | `https://pulseroute-d5vo.onrender.com` | Frontend API base URL (set to `http://localhost:8000` for local backend dev). Vite variables are public in the built client—never put secrets here. |

Backend CORS allows `https://pulse-route-ten.vercel.app`, `http://localhost:5173`, and `http://127.0.0.1:5173` by default.

## API

All endpoints are unauthenticated JSON. FastAPI/Pydantic handles request validation; unknown records return `404`, invalid payloads or acknowledgement states return `422`. See `/docs` for the live OpenAPI schema.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health and demo-mode status |
| GET | `/api/hospitals`, `/api/ambulances` | Seeded network records |
| GET | `/api/overview` | Dashboard counts and readiness |
| POST | `/api/matching/recommend` | Create emergency and rank hospitals |
| GET | `/api/emergencies` | List emergencies |
| POST | `/api/emergencies/{emergency_id}/confirm` | Confirm destination; create pre-alert |
| GET | `/api/emergencies/{emergency_id}/alternatives` | Re-rank after decline |
| GET | `/api/alerts` | List pre-alerts and case details |
| PATCH | `/api/alerts/{alert_id}/acknowledge` | Accept, request verification, or decline |

Example request:
```json
{
  "ambulance_id": "AMB-104",
  "latitude": 19.115,
  "longitude": 72.854,
  "speciality": "Unknown",
  "condition": "Unknown condition",
  "severity": "Unknown"
}
```

Send it to `POST /api/matching/recommend`. Coordinates are range-validated, `condition` is optional (max 240 characters), and the ambulance ID must exist. The response includes an emergency ID and ordered recommendations with eligibility, status, score, ETA estimate, resource counts, warnings and reasons. Unknown/Not Sure uses the general-emergency fallback.

For confirmation, `POST /api/emergencies/{emergency_id}/confirm` accepts `{"hospital_id":"H-AND-01"}`. Acknowledge with `PATCH /api/alerts/{alert_id}/acknowledge` and `{"status":"accepted","message":""}`; valid statuses: `accepted`, `verification_required`, `declined`. Decline preserves the original destination and flags dispatcher review.

## Validation

```powershell
cd .\backend
python -m unittest discover -s tests -v
cd ..\frontend
npm run build
```

The four backend unit tests cover unavailable/missing resources, unknown-speciality fallback and stale data. `npm run build` runs `tsc -b` then `vite build`. There is no frontend test runner or configured linter.

## Safety, screenshots & deployment

- No authentication or authorization is implemented. CORS is local-only; it is not access control.
- Do not enter real patient information. There is no HTTPS, audit log, security hardening, monitoring, migration or backup setup.
- Public OSM tile requests reveal the approximate visible map area. Exact pickup coordinates are not sent to a routing provider.
- No application screenshots are in the repository; `frontend/public/favicon.png` is an icon, not a screenshot.
- No deployment manifest or production hosting configuration exists. `npm run build` creates `frontend/dist`; `npm run preview` is a local preview only. Configure production API URL, CORS, auth, HTTPS, durable storage and monitoring before any external hosting.

## Next steps & contribution

Possible future work: authenticated roles, verified live facility feeds, road routing/traffic, migrations and backups, translated UI, integration tests, CI and deployment automation. These are **not implemented**.

No contribution policy or license is configured. For changes, use a focused branch, avoid secrets/real patient data, run the tests and build above, and submit a PR with evidence. Project license is **unspecified**; ask the owner before redistribution.

## Credits

- Favicon: [Pulse icons by IYAHICON · Flaticon](https://www.flaticon.com/free-icons/pulse)
- Map tiles/data: [OpenStreetMap](https://www.openstreetmap.org/copyright)
- No public repository URL, maintainer contact or support channel is configured.
