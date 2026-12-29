<div align="center">

# DemandLens — Revenue & Demand Intelligence Studio

Interactive time-series forecasting, additive seasonal decomposition, and AI-powered executive strategy briefs built with **React 19, TypeScript, Express, Recharts, and Google Gemini**.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-demandlens--studio.onrender.com-4f46e5?style=for-the-badge&logo=render&logoColor=white)](https://demandlens-studio.onrender.com)
[![React 19](https://img.shields.io/badge/React-19-0f172a?style=for-the-badge&logo=react&logoColor=61dafb)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Express](https://img.shields.io/badge/Express-4.21-0d9488?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Gemini AI](https://img.shields.io/badge/Google%20Gemini-AI%20Briefs-4f46e5?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)

[**Launch Live App →**](https://demandlens-studio.onrender.com)

<sub>Hosted on Render's free tier — initial load after inactivity may take ~50 seconds while the instance wakes up.</sub>

</div>

---

## Screenshots

### 1. Projection Studio
Compare historical observations against future horizons (`30d` to `2y`), shaded `80%` / `95%` confidence bands, KPI summaries, milestone tables, and custom CSV imports.

![DemandLens Projection Studio](docs/screenshots/projection-studio.png)

### 2. Signal Decomposition & Diagnostics
Inspect `MAE`, `MAPE`, and `RMSE` fit errors alongside isolated baseline growth (`linear`, `logistic`, `exponential`), color-coded day-of-week lifts, and annual seasonal curves.

![DemandLens Signal Decomposition](docs/screenshots/signal-decomposition.png)

### 3. AI Executive Strategy Brief
Synthesize model fit statistics, seasonal extrema, and risk windows into structured departmental directives and contingency scenarios via Google Gemini with automatic multi-model fallback.

![DemandLens AI Executive Brief](docs/screenshots/executive-brief.png)

---

## Key Capabilities

- **Multi-Model Trend Engine:** Switch in real time between **Linear**, **Exponential**, and saturation-capped **Logistic** OLS trend curves with adjustable slope sensitivity (`-50%` to `+50%`).
- **Additive Seasonality & Uncertainty:** Estimate zero-centered weekday effects, interpolated monthly waves, and horizon-expanding `80%` (`1.28σ`) or `95%` (`1.96σ`) prediction intervals.
- **Calendar Event Overlays:** Model recurring annual `MM-DD` promotions, holidays, or seasonal dips with custom multiplicative factors.
- **Flexible CSV Upload:** Drag and drop custom CSV files supporting `,`, `;`, or tab delimiters, currency formatting (`$1,397.23`), and common headers (`date`/`ds`, `sales`/`y`/`revenue`/`amount`).
- **Resilient AI Strategy Pipeline:** Express endpoint `POST /api/brief/generate` uses structured JSON schemas across an automatic Gemini fallback chain (`gemini-3.5-flash` → `gemini-3.5-flash-lite` → `gemini-3-flash-preview` → `gemini-3.1-flash-lite`) with offline template fallback and `.txt` export.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide Icons |
| **Forecasting Engine** | Client-side TypeScript OLS, log-linear & logit regression, seasonal residual decomposition |
| **Backend & AI** | Node.js, Express 4, `@google/genai`, `dotenv`, `esbuild` |
| **Deployment** | Render Blueprint (`render.yaml`) serving API + static `dist/` bundle |

---

## Project Structure

```text
├── docs/
│   └── screenshots/          # UI screenshots showcased above
├── src/
│   ├── components/
│   │   ├── DataSourcePanel.tsx
│   │   ├── DecompositionLab.tsx
│   │   ├── DiagnosticsBar.tsx
│   │   ├── ModelControls.tsx
│   │   ├── ProjectionWorkspace.tsx
│   │   └── StrategyBrief.tsx
│   ├── engine/
│   │   └── timeSeriesModel.ts
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   └── types.ts
├── index.html
├── package.json
├── render.yaml
├── server.ts
├── tsconfig.json
└── vite.config.ts
```

---

## Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables** *(optional — without a key, offline template briefs are returned)*

   Create a `.env` file in the project root:

   ```env
   GEMINI_API_KEY=your_gemini_api_key
   ```

3. **Run in development**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`.

4. **Build & run production bundle**

   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

---

## CSV Upload Format

Any daily time-series CSV with at least 5 rows works out of the box:

```csv
date,sales
2025-01-01,1240.50
2025-01-02,1315.00
2025-01-03,1490.25
```

Accepted header aliases: `date`, `ds`, `day`, `time`, `timestamp` and `sales`, `y`, `revenue`, `value`, `amount`, `turnover`.
