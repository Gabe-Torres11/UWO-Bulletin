---
title: UWO Bulletin Search Tool — Design Spec
date: 2026-05-12
status: approved
---

## Overview

A free, static web search tool for the UW Oshkosh Graduate (2024–2026) and Undergraduate (2025–2027) academic bulletins. Designed to be handed to UWO IT as a self-contained folder they drop onto the existing website. No API keys, no backend server, no ongoing costs.

---

## Users

- **Students** — looking up program requirements, course descriptions, policies, degree options
- **Academic advisors** — helping students navigate bulletin content quickly

---

## Architecture

### 1. Content Scraper (run once, offline)

A Node.js script (`scraper/scrape.js`) that:

- Crawls the UWO bulletin HTML pages for both the Graduate and Undergraduate bulletins
- Extracts structured content: section title, body text, subsections, page URL
- Outputs two separate JSON files:
  - `public/grad-index.json`
  - `public/undergrad-index.json`
- Grad and undergrad data are **never merged** — kept in distinct files and labeled throughout

The scraper is a one-time (or periodic) tool for content owners. IT does not need to run it; updated JSON files are handed over when the bulletin changes.

### 2. Search Engine

**MiniSearch** (v7.x, ~9KB gzipped, fully client-side)

- Loaded from a local bundle — no CDN dependency
- Two separate MiniSearch indexes instantiated from the two JSON files
- Searches run against both indexes simultaneously when filter is "All"
- When filter is "Graduate" or "Undergraduate", only that index is queried
- Fields indexed: `title`, `body`, `section`
- Boost: `title` × 2 over `body`

### 3. Frontend

Single-page static app delivered as a folder:

```
public/
  index.html         ← main app
  search-bundle.js   ← MiniSearch + app logic (bundled, no framework)
  grad-index.json    ← graduate bulletin content
  undergrad-index.json ← undergraduate bulletin content
  uwo-logo.png       ← UWO logo asset
```

**UI components:**

- **Search bar** — prominent, full-width, with placeholder "Search the bulletin…"
- **Filter tabs** — `All` / `Graduate` / `Undergraduate` (default: All)
- **Result cards** — each card shows:
  - Section title (bold)
  - Bulletin label chip: `GRADUATE` or `UNDERGRADUATE` (color-coded, never absent)
  - 2–3 sentence snippet with search term highlighted
  - "View in bulletin →" link to the live UWO source page
- **Empty state** — friendly message when no results found
- **Result count** — "X results for 'query'" shown above results

**Branding:**

- UWO gold: `#F5A800`
- UWO black: `#000000`
- Clean sans-serif typography (system font stack)
- Responsive — works on mobile and desktop

### 4. Deliverable to IT

A single ZIP of the `public/` folder. IT unzips and serves the directory from any standard web server. No Node.js, no database, no environment variables required on the server.

---

## Data Separation Guarantee

- Grad content is loaded from `grad-index.json` only; undergrad from `undergrad-index.json` only
- Every result card carries a visible bulletin label (`GRADUATE` / `UNDERGRADUATE`)
- The two MiniSearch indexes are never merged into one object
- **Verification step during implementation:** after building both indexes, assert that no document in the grad index has a source URL from the undergrad bulletin and vice versa

---

## Out of Scope

- AI-generated answers or chatbot features
- User accounts or saved searches
- Admin UI for content updates (content owners re-run the scraper and hand over new JSON)
- Backend server or database

---

## Constraints

- Free — no paid APIs, no paid hosting requirements
- Hand-off friendly — IT receives static files only
- Maintainable — when the bulletin updates, content owners re-run the scraper and replace the JSON files

---

## Resolved Decisions

- **Bulletin base URL:** `https://www.uwosh.edu/bulletins/` — scraper starts here and follows links to grad/undergrad sections
- **IT embed approach:** Standalone page. IT hosts it at a path like `uwosh.edu/bulletin-search/` and links to it from the bulletins landing page or nav. No iframe or CMS injection needed.
