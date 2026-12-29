import React, { useState } from "react";
import { FitDiagnostics, ModelSettings, TimeSeriesPoint } from "../types";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BookOpen, ChevronDown, ChevronUp } from "lucide-react";

interface DecompositionLabProps {
  timeline: TimeSeriesPoint[];
  settings: ModelSettings;
  diagnostics: FitDiagnostics;
}

function usd(val: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(val);
}

export default function DecompositionLab({
  timeline,
  settings,
  diagnostics,
}: DecompositionLabProps) {
  const [showNotes, setShowNotes] = useState(false);

  const trendSeries = timeline.map((pt) => ({
    date: pt.date,
    trend: pt.baselineTrend ?? 0,
  }));

  const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const weekdayBars = weekdayNames.map((label, dow) => {
    const match = timeline.find((pt) => new Date(pt.date).getUTCDay() === dow);
    return {
      day: label,
      effect: Number((match?.weekdayEffect ?? 0).toFixed(2)),
    };
  });

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const annualCurve = monthNames.map((label, monthIdx) => {
    const match = timeline.find((pt) => new Date(pt.date).getUTCMonth() === monthIdx);
    return {
      month: label,
      effect: Number((match?.annualEffect ?? 0).toFixed(2)),
    };
  });

  return (
    <div className="space-y-5">
      {/* Error Diagnostics Trio + Methodology Toggle */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Model Error &amp; Decomposition Diagnostics</h2>
            <p className="text-xs text-slate-500">
              In-sample residual benchmarks and additive components across trend, weekday, and monthly cycles.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer self-start sm:self-center"
          >
            <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
            <span>Model Notes</span>
            {showNotes ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              MAE (Mean Absolute Error)
            </span>
            <p className="mt-1 text-xl font-bold text-slate-900 font-mono">{usd(diagnostics.mae)}</p>
            <p className="mt-1 text-xs text-slate-500">Typical daily dollar gap between fitted and actual sales.</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              MAPE (Mean % Error)
            </span>
            <p className="mt-1 text-xl font-bold text-indigo-700 font-mono">{diagnostics.mape.toFixed(2)}%</p>
            <p className="mt-1 text-xs text-slate-500">Average relative deviation across non-zero historical dates.</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              RMSE (Root Mean Squared)
            </span>
            <p className="mt-1 text-xl font-bold text-slate-900 font-mono">{usd(diagnostics.rmse)}</p>
            <p className="mt-1 text-xs text-slate-500">Error spread used to scale confidence bands across the horizon.</p>
          </div>
        </div>

        {showNotes && (
          <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-200 text-xs text-slate-700 space-y-1.5 leading-relaxed">
            <p>
              <strong>1. Baseline Trend ({settings.trendMode}):</strong> Estimated via ordinary least squares on raw
              values (linear), log-transformed values (exponential), or logit-bounded values (logistic).
            </p>
            <p>
              <strong>2. Weekday &amp; Annual Cycles:</strong> Computed from event-adjusted residuals, centered around
              zero, and scaled by the seasonal amplitude slider ({settings.seasonalGain.toFixed(1)}x).
            </p>
            <p>
              <strong>3. Expanding Bands:</strong> Forecast uncertainty grows linearly over the horizon using RMSE and
              the selected {settings.intervalLevel}% normal quantile.
            </p>
          </div>
        )}
      </div>

      {/* Baseline Trend Full-Width Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Baseline Growth Component</h3>
          <p className="text-xs text-slate-500">
            Underlying trajectory isolated from weekday, monthly, and calendar event swings ({settings.trendMode} mode).
          </p>
        </div>
        <div className="h-[240px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trendSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="date"
                stroke="#64748b"
                tick={{ fontSize: 10 }}
                minTickGap={45}
                tickLine={false}
                tickFormatter={(v) =>
                  new Date(v).toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" })
                }
              />
              <YAxis
                stroke="#64748b"
                tick={{ fontSize: 10, fontFamily: "IBM Plex Mono, monospace" }}
                tickFormatter={(v) => `$${v}`}
                tickLine={false}
              />
              <Tooltip formatter={(val) => [usd(Number(val)), "Baseline Trend"]} />
              <Line type="monotone" dataKey="trend" stroke="#4f46e5" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Side-by-side Weekly + Annual */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Day-of-Week Effect</h3>
            <p className="text-xs text-slate-500">
              {settings.enableWeeklyPattern
                ? "Zero-centered average deviation by weekday."
                : "Enable Weekly Cycle in Model Tuning to display weekday effects."}
            </p>
          </div>
          {settings.enableWeeklyPattern ? (
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekdayBars} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="day" stroke="#64748b" tick={{ fontSize: 11 }} />
                  <YAxis
                    stroke="#64748b"
                    tick={{ fontSize: 10, fontFamily: "IBM Plex Mono, monospace" }}
                    tickFormatter={(v) => `${v >= 0 ? "+" : ""}$${v}`}
                  />
                  <ReferenceLine y={0} stroke="#94a3b8" />
                  <Tooltip formatter={(val) => [usd(Number(val)), "Weekday Delta"]} />
                  <Bar dataKey="effect" radius={[5, 5, 0, 0]}>
                    {weekdayBars.map((entry) => (
                      <Cell key={entry.day} fill={entry.effect >= 0 ? "#0d9488" : "#e11d48"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[240px] flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
              Weekly cycle disabled
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Annual Monthly Wave</h3>
            <p className="text-xs text-slate-500">
              {settings.enableAnnualPattern
                ? "Interpolated seasonal offset across calendar months."
                : "Enable Annual Cycle in Model Tuning to display monthly seasonality."}
            </p>
          </div>
          {settings.enableAnnualPattern ? (
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={annualCurve} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" stroke="#64748b" tick={{ fontSize: 11 }} />
                  <YAxis
                    stroke="#64748b"
                    tick={{ fontSize: 10, fontFamily: "IBM Plex Mono, monospace" }}
                    tickFormatter={(v) => `${v >= 0 ? "+" : ""}$${v}`}
                  />
                  <ReferenceLine y={0} stroke="#94a3b8" />
                  <Tooltip formatter={(val) => [usd(Number(val)), "Monthly Offset"]} />
                  <Line type="monotone" dataKey="effect" stroke="#0d9488" strokeWidth={2.5} dot={{ r: 3.5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[240px] flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
              Annual cycle disabled
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
