import React, { useState } from "react";
import { ExecutiveBrief, FitDiagnostics, ModelSettings, TimeSeriesPoint } from "../types";
import { Sparkles, RefreshCw, Download, AlertTriangle, CheckCircle2 } from "lucide-react";

interface StrategyBriefProps {
  history: TimeSeriesPoint[];
  forecast: TimeSeriesPoint[];
  diagnostics: FitDiagnostics;
  settings: ModelSettings;
  sector: string;
  brief: ExecutiveBrief | null;
  loading: boolean;
  modelUsed: string | null;
  warningMessage: string | null;
  onGenerate: () => void;
}

export default function StrategyBrief({
  settings,
  sector,
  brief,
  loading,
  modelUsed,
  warningMessage,
  onGenerate,
}: StrategyBriefProps) {
  const [planTab, setPlanTab] = useState<"cautious" | "baseline" | "expansion">("baseline");

  const exportText = () => {
    if (!brief) return;
    const content = [
      `DEMANDLENS EXECUTIVE BRIEF — ${sector.toUpperCase()}`,
      `Generated: ${new Date().toLocaleDateString()}`,
      `Model: ${settings.trendMode} | Horizon: ${settings.projectionDays}d | Interval: ${settings.intervalLevel}%`,
      "",
      "OVERVIEW",
      brief.overview,
      "",
      "DIAGNOSTIC FINDINGS",
      ...brief.diagnosticFindings.map((f, i) => `${i + 1}. [${f.severity.toUpperCase()}] ${f.title}: ${f.detail}`),
      "",
      "HORIZON WINDOWS",
      ...brief.horizonWindows.map(
        (w) => `- ${w.windowLabel}: High $${w.projectedHigh} / Low $${w.projectedLow} — ${w.actionNote}`
      ),
      "",
      "DEPARTMENT ACTIONS",
      `- Supply Chain: ${brief.departmentActions.supplyChain}`,
      `- Workforce: ${brief.departmentActions.workforce}`,
      `- Demand Gen: ${brief.departmentActions.demandGen}`,
      "",
      "CONTINGENCY PLANS",
      `- Cautious: ${brief.contingencyPlans.cautious}`,
      `- Baseline: ${brief.contingencyPlans.baseline}`,
      `- Expansion: ${brief.contingencyPlans.expansion}`,
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `DemandLens_Brief_${sector.replace(/\s+/g, "_")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-xs space-y-4">
        <div className="w-10 h-10 border-3 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto" />
        <div>
          <p className="text-sm font-semibold text-slate-900">Synthesizing Executive Brief…</p>
          <p className="text-xs text-slate-500 mt-1">
            Evaluating fit errors, seasonal peaks, and operational trade-offs for {sector}.
          </p>
        </div>
      </div>
    );
  }

  if (!brief) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center shadow-xs space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
          <Sparkles className="w-6 h-6" />
        </div>
        <div className="max-w-lg mx-auto space-y-1.5">
          <h2 className="text-base font-bold text-slate-900">AI Executive Strategy Brief</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Turns your fitted trend parameters, historical error diagnostics, and horizon peaks into an actionable
            brief covering inventory, staffing, marketing timing, and contingency triggers.
          </p>
        </div>
        <button
          type="button"
          onClick={onGenerate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer transition-colors"
        >
          <Sparkles className="w-4 h-4" />
          <span>Generate Strategy Brief</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">Executive Strategy Brief — {sector}</h2>
            <p className="text-xs text-slate-500">
              {settings.trendMode} trend · {settings.projectionDays}d horizon · {settings.intervalLevel}% interval
              {modelUsed ? ` · ${modelUsed}` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onGenerate}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Regenerate</span>
          </button>
          <button
            type="button"
            onClick={exportText}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Brief</span>
          </button>
        </div>
      </div>

      {warningMessage && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{warningMessage}</span>
        </div>
      )}

      <div className="bg-gradient-to-br from-indigo-600 to-slate-900 text-white rounded-2xl p-6 shadow-xs space-y-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-200">
          Executive Overview
        </span>
        <p className="text-sm leading-relaxed text-slate-100">{brief.overview}</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Diagnostic Signals
          </h3>
          <div className="space-y-2.5">
            {brief.diagnosticFindings.map((item, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">{item.title}</span>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                      item.severity === "high"
                        ? "bg-rose-100 text-rose-700"
                        : item.severity === "medium"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-teal-100 text-teal-800"
                    }`}
                  >
                    {item.severity}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Horizon Windows
          </h3>
          <div className="space-y-2.5">
            {brief.horizonWindows.map((win, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">{win.windowLabel}</span>
                  <span className="font-mono text-[11px] text-slate-600">
                    High <strong className="text-teal-700">${win.projectedHigh}</strong> · Low{" "}
                    <strong className="text-rose-600">${win.projectedLow}</strong>
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{win.actionNote}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">Supply &amp; Inventory</span>
          <p className="text-xs text-slate-700 leading-relaxed">{brief.departmentActions.supplyChain}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">Workforce Planning</span>
          <p className="text-xs text-slate-700 leading-relaxed">{brief.departmentActions.workforce}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Demand &amp; Promos</span>
          <p className="text-xs text-slate-700 leading-relaxed">{brief.departmentActions.demandGen}</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Contingency Scenarios
          </h3>
          <div className="inline-flex p-1 bg-slate-100 rounded-lg">
            {(["cautious", "baseline", "expansion"] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setPlanTab(key)}
                className={`px-3 py-1 rounded-md text-xs font-semibold capitalize cursor-pointer transition-colors ${
                  planTab === key ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {key}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
          {brief.contingencyPlans[planTab]}
        </div>
      </div>
    </div>
  );
}
