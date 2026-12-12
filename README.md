# ZimGENE

Curated genomic database and analysis pipeline for livestock and crop pathogens affecting Zimbabwe (FMDV, ASFV, TMV, Maize streak virus). Independent student project.

**Live demo:** https://zimgene-web.onrender.com
**API docs:** https://zimgene.onrender.com/docs

![ZimGENE homepage showing organisms and sequences tables](docs/screenshot1.png)

---

## What it does

1. A Python/BioPython pipeline pulls sequence records from NCBI via Entrez.
2. Records are stored in a normalized PostgreSQL schema (9 tables).
3. R scripts produce GC-content and sequence-length visualizations.
4. A read-only FastAPI service exposes the data over HTTPS.
5. A React + TypeScript web application separates public landing pages (`/`, `/about`) from a filterable database explorer (`/app/*`) with light/dark mode, dashboard charts, sequence/FASTA inspection, and Zimbabwe collection site mapping.

---

## Tech Stack & Dependencies

PostgreSQL (Neon), Python (BioPython, psycopg 3, FastAPI), R (ggplot2),
React, TypeScript, Vite, Tailwind CSS, Recharts. Hosted on Render.

---

## API endpoints

| Endpoint | Description |
|---|---|
| /species, /species/{id} | Host species |
| /pathogens, /pathogens/{id} | Pathogens |
| /organisms, /organisms/{id} | Specimens joined with collection site (filters: host_status, species_name, pathogen_name, province, specimen_type) |
| /sequences, /sequences/{id} | Sequence summaries with pathogen/species/QC joins (filters: pathogen_name, species_name, species_category, sequence_type, qc_status, scale, min_length, max_length, min_gc, max_gc, search, sort_by, sort_dir) and full records |
| /collection_site, /collection_site/{id} | Collection sites |
| /qc, /qc/{id} | QC records |
| /stats | Aggregated database counts and per-pathogen sequence/GC summaries |

All list endpoints support ?limit= and ?offset=.

---

## Database schema

Defined in `sql/zimgene_schema.sql` (9 tables):

1. `species`, `pathogen`: reference tables for hosts (livestock, plants) and pathogens
2. `collection_site`: district, province, and coordinates
3. `contributor`: people who curate or submit data
4. `organism`: specimen records linking host, pathogen, site, and collector
5. `sequence`: nucleotide sequence, length, GC percentage, and JSONB feature annotations
6. `submission`: tracks submission status of sequences (not yet used)
7. `qc`: quality-control records per sequence
8. `audit_log`: change tracking for inserts, updates, and deletes

---

## Getting started

Developed and tested with PostgreSQL 18 and Python 3.14. R and RStudio are optional (for the plots).

### 1. Database
Create a database, then load the schema:

```
psql -U postgres -d prototype -f sql/zimgene_schema.sql
```

### 2. Ingestion pipeline (`python/`)
Create `python/.env`:

```env
PG_HOST=localhost
PG_PORT=5432
PG_DBNAME=prototype
PG_USER=postgres
PG_PASSWORD=your_password_here
NCBI_EMAIL=your_email@example.com
NCBI_API_KEY=optional
```

Then run `pip install -r requirements.txt` and `python ingest.py`

### 3. API (`api/`)
Create `api/.env` with the same `PG_*` values (or a single `DATABASE_URL` for a hosted database), then:

```
pip install -r requirements.txt
python -m uvicorn main:app --reload
```

Set `CORS_ORIGINS` to your frontend's address if it differs from the localhost defaults.

### 4. Frontend (`frontend/`)
Run the Vite + React + TypeScript dev server on port 5500 (matching the default API CORS allowlist):

```
cd frontend
npm install
npm run dev
```

Optionally set `VITE_API_URL` (defaults to `https://zimgene.onrender.com`) in `frontend/.env`.

**Render Static Site deployment:**
- Root Directory: `frontend`
- Build Command: `npm install && npm run build`
- Publish Directory: `dist`
- Rewrite rule: `/*` → `/index.html` (`200`, configured via `frontend/public/_redirects`)

## 5. R plots (`r/`)
Open `visualization.R` in RStudio, choose Session > Set Working Directory >
To Source File Location, and run the script. It asks for the database password.

 ---

 ## Data and limitations

- Sequence data comes from NCBI GenBank. Search results are filtered
  to exclude PDB and patent records, but records are not independently verified.
- QC records mark NCBI accessions as pre-validated; no independent
  coverage analysis is performed at this stage.
- The free hosting tier sleeps when idle, so the first request can take up to a minute.

---

## Disclaimer
Independent student project, not affiliated with any government body.

---
