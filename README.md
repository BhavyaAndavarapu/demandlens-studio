# DemandLens — Revenue & Time-Series Studio

An interactive demand and revenue forecasting workstation built with **React 19, TypeScript, Express, Tailwind CSS, Recharts, and Google Gemini**.

## Capabilities

- **Projection Studio**: Compare historical time-series observations against configurable future horizons (`30d` to `2y`) with 80% / 95% confidence bands and a milestone checkpoint table.
- **CSV Import & Benchmark Catalog**: Explore four built-in sample series or import custom CSV files (`date`/`ds`, `sales`/`y`/`revenue`, comma/semicolon/tab delimiters).
- **Additive Decomposition Lab**: Inspect isolated baseline growth (`linear`, `logistic`, `exponential`), weekday seasonality bars, monthly seasonal waves, and `MAE` / `MAPE` / `RMSE` diagnostics.
- **Calendar Event Modifiers**: Overlay recurring annual promotional lifts or seasonal dips (`MM-DD`).
- **AI Executive Strategy Brief**: Synthesize fitted model metrics and forecast extrema into operational and contingency briefs via `/api/brief/generate`.

## Project Structure

```text
demandlens-studio/
├── index.html
├── package.json
├── server.ts
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── App.tsx
    ├── index.css
    ├── main.tsx
    ├── types.ts
    ├── engine/
    │   └── timeSeriesModel.ts
    └── components/
        ├── DataSourcePanel.tsx
        ├── DecompositionLab.tsx
        ├── DiagnosticsBar.tsx
        ├── ModelControls.tsx
        ├── ProjectionWorkspace.tsx
        └── StrategyBrief.tsx
```

## Setup & Running

1. Install dependencies:

```bash
npm install
```

2. Optional: create `.env` with a Gemini API key to enable live AI briefs (otherwise offline template briefs are returned):

```env
GEMINI_API_KEY=your_api_key_here
```

3. Start the development server:

```bash
npm run dev
```

Open `http://localhost:3000`.
