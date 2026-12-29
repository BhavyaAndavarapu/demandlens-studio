import React from "react";
import { FitDiagnostics, TimeSeriesPoint } from "../types";
import { CalendarRange, DollarSign, Gauge, ArrowUpRight } from "lucide-react";

interface DiagnosticsBarProps {
  diagnostics: FitDiagnostics;
  history: TimeSeriesPoint[];
  forecast: TimeSeriesPoint[];
}

function formatMoney(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function classifyFit(mape: number): { text: string; pill: string } {
  if (mape <= 5) return { text: "Exceptional Fit", pill: "bg-teal-50 text-teal-700 border-teal-200" };
  if (mape <= 10) return { text: "Strong Fit", pill: "bg-indigo-50 text-indigo-700 border-indigo-200" };
  if (mape <= 20) return { text: "Moderate Fit", pill: "bg-amber-50 text-amber-700 border-amber-200" };
  return { text: "High Variance", pill: "bg-rose-50 text-rose-700 border-rose-200" };
}

export default function DiagnosticsBar({ diagnostics, history, forecast }: DiagnosticsBarProps) {
  const histValues = history.map((h) => h.sales);
  const histSum = histValues.reduce((acc, v) => acc + v, 0);
  const histMean = histSum / (history.length || 1);
  const histPeak = histValues.length > 0 ? Math.max(...histValues) : 0;

  const firstDate = history[0]?.date ?? "—";
  const lastDate = history[history.length - 1]?.date ?? "—";

  let forecastPeak = 0;
  let forecastPeakDate = "—";
  for (const pt of forecast) {
    if (pt.sales >= forecastPeak) {
      forecastPeak = pt.sales;
      forecastPeakDate = pt.date;
    }
  }

  const liftVsMean = histMean > 0 ? ((forecastPeak - histMean) / histMean) * 100 : 0;
  const fitBadge = classifyFit(diagnostics.mape);

  return (
    <section aria-label="Key forecasting metrics" className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Observation Window</span>
          <CalendarRange className="w-4 h-4 text-indigo-600" />
        </div>
        <p className="mt-2 text-lg font-bold text-slate-900 tabular-nums">
          {diagnostics.observationCount} Days
        </p>
        <p className="mt-1 text-xs font-mono text-slate-500 truncate">
          {firstDate} → {lastDate}
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Historical Daily Mean</span>
          <DollarSign className="w-4 h-4 text-slate-600" />
        </div>
        <p className="mt-2 text-lg font-bold text-slate-900 tabular-nums">
          {formatMoney(histMean)}
          <span className="text-xs font-normal text-slate-500"> / day</span>
        </p>
        <p className="mt-1 text-xs text-slate-500 tabular-nums">
          Record peak: <span className="font-semibold text-slate-700">{formatMoney(histPeak)}</span>
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Model Accuracy (MAPE)</span>
          <Gauge className="w-4 h-4 text-teal-600" />
        </div>
        <div className="mt-2 flex items-center gap-2.5">
          <p className="text-lg font-bold text-slate-900 tabular-nums">{diagnostics.mape.toFixed(1)}%</p>
          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${fitBadge.pill}`}>
            {fitBadge.text}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500 tabular-nums">
          MAE {formatMoney(diagnostics.mae)} · RMSE {formatMoney(diagnostics.rmse)}
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Projected Horizon Peak</span>
          <ArrowUpRight className="w-4 h-4 text-teal-600" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <p className="text-lg font-bold text-teal-700 tabular-nums">{formatMoney(forecastPeak)}</p>
          <span className="text-xs font-semibold text-teal-600 tabular-nums">
            {liftVsMean >= 0 ? "+" : ""}
            {liftVsMean.toFixed(0)}% vs mean
          </span>
        </div>
        <p className="mt-1 text-xs font-mono text-slate-500">Peak on {forecastPeakDate}</p>
      </div>
    </section>
  );
}
