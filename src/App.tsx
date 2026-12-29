import React, { useState } from "react";
import { ExecutiveBrief, ModelSettings, TimeSeriesPoint } from "./types";
import { buildForecastSeries, getSampleCatalog } from "./engine/timeSeriesModel";
import DiagnosticsBar from "./components/DiagnosticsBar";
import DataSourcePanel from "./components/DataSourcePanel";
import ModelControls from "./components/ModelControls";
import ProjectionWorkspace from "./components/ProjectionWorkspace";
import DecompositionLab from "./components/DecompositionLab";
import StrategyBrief from "./components/StrategyBrief";
import { Activity, BarChart2, Database, FileText, Sliders, Calendar, Sparkles } from "lucide-react";

type WorkspaceTab = "projections" | "decomposition" | "brief";
type InspectorTab = "source" | "tuning" | "events";

export default function App() {
  const catalog = getSampleCatalog();

  const [datasetTitle, setDatasetTitle] = useState(catalog[0].title);
  const [sector, setSector] = useState(catalog[0].sector);
  const [observations, setObservations] = useState<TimeSeriesPoint[]>(catalog[0].series);

  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>("projections");
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("source");

  const [settings, setSettings] = useState<ModelSettings>({
    trendMode: "linear",
    saturationCap: 2500,
    slopeBias: 0,
    projectionDays: 180,
    enableWeeklyPattern: true,
    enableAnnualPattern: true,
    seasonalGain: 1.0,
    intervalLevel: 95,
    events: [
      { id: "ev-bf", label: "Cyber Week Surge", monthDay: "11-28", factor: 1.5 },
      { id: "ev-jan", label: "Early Jan Lull", monthDay: "01-05", factor: 0.72 },
      { id: "ev-mid", label: "Mid-Year Promo", monthDay: "07-15", factor: 1.25 },
    ],
  });

  const [brief, setBrief] = useState<ExecutiveBrief | null>(null);
  const [briefLoading, setBriefLoading] = useState(false);
  const [briefModelUsed, setBriefModelUsed] = useState<string | null>(null);
  const [briefWarning, setBriefWarning] = useState<string | null>(null);

  const historicalPeak =
    observations.length > 0 ? Math.max(...observations.map((o) => o.sales)) : 1000;

  const { timeline, diagnostics } = buildForecastSeries(observations, settings);
  const forecastSlice = timeline.filter((pt) => pt.isForecast);
  const historySlice = timeline.filter((pt) => !pt.isForecast);

  const handleLoadDataset = (title: string, series: TimeSeriesPoint[], nextSector: string) => {
    setDatasetTitle(title);
    setObservations(series);
    setSector(nextSector);
    setBrief(null);

    const nextPeak = series.length > 0 ? Math.max(...series.map((s) => s.sales)) : 1000;
    setSettings((prev) => ({
      ...prev,
      saturationCap: Math.round(nextPeak * 1.5),
    }));
  };

  const generateBrief = async () => {
    setWorkspaceTab("brief");
    setBriefLoading(true);
    setBriefModelUsed(null);
    setBriefWarning(null);

    try {
      const sorted = [...forecastSlice].sort((a, b) => b.sales - a.sales);
      const peakPt = sorted[0];
      const lowPt = sorted[sorted.length - 1];

      const values = observations.map((o) => o.sales);
      const sum = values.reduce((acc, v) => acc + v, 0);
      const average = Number((sum / (values.length || 1)).toFixed(2));

      const res = await fetch("/api/brief/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          diagnostics,
          extrema: {
            peakValue: peakPt?.sales ?? 0,
            peakDate: peakPt?.date ?? "N/A",
            troughValue: lowPt?.sales ?? 0,
            troughDate: lowPt?.date ?? "N/A",
          },
          settings,
          sector,
          summaryStats: {
            average,
            min: values.length > 0 ? Math.min(...values) : 0,
            max: values.length > 0 ? Math.max(...values) : 0,
          },
        }),
      });

      const data = await res.json();
      if (data.error === "GEMINI_API_KEY_MISSING" && data.fallbackBrief) {
        setBriefWarning("GEMINI_API_KEY is not configured in .env; showing offline template output.");
        setBrief(data.fallbackBrief);
      } else if (res.ok && data.brief) {
        setBriefModelUsed(data.modelUsed || "gemini");
        setBrief(data.brief);
      } else {
        throw new Error(data.message || `Request failed (${res.status})`);
      }
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "Live Gemini request failed.";
      setBriefWarning(`Live Gemini API temporarily failed (${detail}); showing local fallback summary. Click Regenerate to retry.`);
      setBrief({
        overview:
          "Local server fallback: Demand follows your configured trend and weekly/annual cycles. Review horizon peaks and adjust inventory buffers accordingly.",
        diagnosticFindings: [
          {
            title: "In-Sample Fit Summary",
            detail: `Current configuration achieves MAE $${diagnostics.mae} and MAPE ${diagnostics.mape}% over ${diagnostics.observationCount} observations.`,
            severity: "low",
          },
        ],
        horizonWindows: [
          {
            windowLabel: `Next ${settings.projectionDays} Days`,
            projectedHigh: forecastSlice.length > 0 ? Math.max(...forecastSlice.map((f) => f.sales)) : 0,
            projectedLow: forecastSlice.length > 0 ? Math.min(...forecastSlice.map((f) => f.sales)) : 0,
            actionNote: "Scale stock and shift coverage proportionally ahead of recurring seasonal highs.",
          },
        ],
        departmentActions: {
          supplyChain: "Align reorder lead times with expected peak dates and preserve a 15% buffer.",
          workforce: "Concentrate flexible labor on highest-volume weekdays.",
          demandGen: "Schedule promotional bursts right before seasonal transitions.",
        },
        contingencyPlans: {
          cautious: "Hold inventory commitments flat and monitor trailing 14-day run rates.",
          baseline: "Execute standard seasonal replenishment and promotion cadence.",
          expansion: "Increase forward purchasing and extend campaign budgets into peak weeks.",
        },
      });
    } finally {
      setBriefLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f5f7] text-slate-900 flex flex-col">
      {/* Top Studio Bar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 py-3">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base font-extrabold tracking-tight text-slate-900 leading-none">
                  Demand<span className="text-indigo-600">Lens</span>
                </h1>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Revenue &amp; Time-Series Studio
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={generateBrief}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Brief</span>
            </button>
          </div>

          {/* Center Workspace Switcher */}
          <nav aria-label="Workspace Views" className="inline-flex p-1 bg-slate-100 rounded-xl self-start lg:self-center">
            <button
              type="button"
              onClick={() => setWorkspaceTab("projections")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                workspaceTab === "projections"
                  ? "bg-white text-indigo-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5" />
              <span>Projection Studio</span>
            </button>

            <button
              type="button"
              onClick={() => setWorkspaceTab("decomposition")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                workspaceTab === "decomposition"
                  ? "bg-white text-indigo-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Signal Decomposition</span>
            </button>

            <button
              type="button"
              onClick={() => setWorkspaceTab("brief")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                workspaceTab === "brief"
                  ? "bg-white text-indigo-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Executive Brief</span>
            </button>
          </nav>

          {/* Right Quick Action */}
          <div className="hidden lg:flex items-center gap-2.5">
            <span className="text-xs font-medium text-slate-600 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 max-w-[200px] truncate">
              {datasetTitle}
            </span>
            <button
              type="button"
              onClick={generateBrief}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Generate AI Brief</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
        <DiagnosticsBar diagnostics={diagnostics} history={historySlice} forecast={forecastSlice} />

        {workspaceTab === "projections" && (
          <div className="grid gap-5 lg:grid-cols-12 items-start">
            {/* Primary Chart Workspace on Left */}
            <div className="lg:col-span-8">
              <ProjectionWorkspace
                timeline={timeline}
                settings={settings}
                datasetTitle={datasetTitle}
                sector={sector}
              />
            </div>

            {/* Tabbed Inspector Rail on Right */}
            <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-4">
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setInspectorTab("source")}
                  className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                    inspectorTab === "source"
                      ? "bg-white text-indigo-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>Data</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab("tuning")}
                  className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                    inspectorTab === "tuning"
                      ? "bg-white text-indigo-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Model</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab("events")}
                  className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                    inspectorTab === "events"
                      ? "bg-white text-indigo-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Events</span>
                </button>
              </div>

              {inspectorTab === "source" && (
                <DataSourcePanel activeTitle={datasetTitle} onLoadDataset={handleLoadDataset} />
              )}

              {inspectorTab === "tuning" && (
                <ModelControls
                  section="tuning"
                  settings={settings}
                  onUpdate={setSettings}
                  historicalPeak={historicalPeak}
                />
              )}

              {inspectorTab === "events" && (
                <ModelControls
                  section="events"
                  settings={settings}
                  onUpdate={setSettings}
                  historicalPeak={historicalPeak}
                />
              )}
            </aside>
          </div>
        )}

        {workspaceTab === "decomposition" && (
          <DecompositionLab timeline={timeline} settings={settings} diagnostics={diagnostics} />
        )}

        {workspaceTab === "brief" && (
          <StrategyBrief
            history={historySlice}
            forecast={forecastSlice}
            diagnostics={diagnostics}
            settings={settings}
            sector={sector}
            brief={brief}
            loading={briefLoading}
            modelUsed={briefModelUsed}
            warningMessage={briefWarning}
            onGenerate={generateBrief}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white px-6 py-3 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>DemandLens Studio · Time-Series Forecasting &amp; Decomposition</span>
          <span className="font-mono text-[11px]">Additive Trend · Weekly &amp; Monthly Cycles · Event Modifiers</span>
        </div>
      </footer>
    </div>
  );
}
