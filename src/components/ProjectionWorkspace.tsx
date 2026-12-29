import React, { useState } from "react";
import { ModelSettings, TimeSeriesPoint } from "../types";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Table, EyeOff } from "lucide-react";

interface ProjectionWorkspaceProps {
  timeline: TimeSeriesPoint[];
  settings: ModelSettings;
  datasetTitle: string;
  sector: string;
}

function usd(val: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(val);
}

function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "2-digit",
    timeZone: "UTC",
  });
}

export default function ProjectionWorkspace({
  timeline,
  settings,
  datasetTitle,
  sector,
}: ProjectionWorkspaceProps) {
  const [showTable, setShowTable] = useState(false);

  const forecastSlice = timeline.filter((p) => p.isForecast);
  const splitDate = forecastSlice[0]?.date;

  const next30 = forecastSlice.slice(0, 30);
  const next30Avg =
    next30.length > 0 ? next30.reduce((sum, p) => sum + p.sales, 0) / next30.length : 0;

  const totalProjectedVolume = forecastSlice.reduce((sum, p) => sum + p.sales, 0);

  let trough = forecastSlice[0];
  let peak = forecastSlice[0];
  for (const pt of forecastSlice) {
    if (pt.sales < (trough?.sales ?? Infinity)) trough = pt;
    if (pt.sales > (peak?.sales ?? -Infinity)) peak = pt;
  }

  const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: Array<{ payload: TimeSeriesPoint }> }) => {
    if (!active || !payload || payload.length === 0) return null;
    const pt = payload[0].payload;
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-3 text-xs space-y-1.5 min-w-[205px]">
        <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
          <span className="font-semibold text-slate-900">{shortDate(pt.date)}</span>
          <span
            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
              pt.isForecast ? "bg-teal-50 text-teal-700" : "bg-indigo-50 text-indigo-700"
            }`}
          >
            {pt.isForecast ? "Forecast" : "Actual"}
          </span>
        </div>

        <div className="flex justify-between font-mono">
          <span className="text-slate-500">{pt.isForecast ? "Projected" : "Observed"}:</span>
          <span className="font-bold text-slate-900">{usd(pt.sales)}</span>
        </div>

        {pt.lowerBound !== undefined && pt.upperBound !== undefined && (
          <div className="flex justify-between font-mono text-[11px] text-slate-500">
            <span>{settings.intervalLevel}% Interval:</span>
            <span>
              {usd(pt.lowerBound)} – {usd(pt.upperBound)}
            </span>
          </div>
        )}

        {pt.baselineTrend !== undefined && (
          <div className="pt-1.5 border-t border-slate-100 text-[11px] space-y-0.5 text-slate-600 font-mono">
            <div className="flex justify-between">
              <span>Trend:</span>
              <span>{usd(pt.baselineTrend)}</span>
            </div>
            {settings.enableWeeklyPattern && (
              <div className="flex justify-between">
                <span>Weekly:</span>
                <span>
                  {(pt.weekdayEffect ?? 0) >= 0 ? "+" : ""}
                  {usd(pt.weekdayEffect ?? 0)}
                </span>
              </div>
            )}
            {settings.enableAnnualPattern && (
              <div className="flex justify-between">
                <span>Annual:</span>
                <span>
                  {(pt.annualEffect ?? 0) >= 0 ? "+" : ""}
                  {usd(pt.annualEffect ?? 0)}
                </span>
              </div>
            )}
            {pt.eventLift ? (
              <div className="flex justify-between text-teal-700 font-semibold">
                <span>Event Lift:</span>
                <span>
                  {pt.eventLift >= 0 ? "+" : ""}
                  {usd(pt.eventLift)}
                </span>
              </div>
            ) : null}
          </div>
        )}
      </div>
    );
  };

  // Sample rows for quick table inspection (weekly steps + any event days)
  const previewRows = forecastSlice.filter((pt, idx) => idx % 7 === 0 || (pt.eventLift ?? 0) !== 0).slice(0, 24);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">{datasetTitle}</h2>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {sector}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Observed history vs {settings.projectionDays}-day {settings.trendMode} projection with{" "}
              {settings.intervalLevel}% confidence envelope
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowTable((v) => !v)}
            className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer transition-colors"
          >
            {showTable ? <EyeOff className="w-3.5 h-3.5" /> : <Table className="w-3.5 h-3.5" />}
            <span>{showTable ? "Hide Forecast Table" : "Inspect Milestone Table"}</span>
          </button>
        </div>

        <div className="h-[380px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={timeline} margin={{ top: 10, right: 14, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="dlHistFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.12} />
                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="date"
                stroke="#64748b"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={42}
                tickFormatter={(val) =>
                  new Date(val).toLocaleDateString("en-US", {
                    month: "short",
                    year: "2-digit",
                    timeZone: "UTC",
                  })
                }
              />
              <YAxis
                stroke="#64748b"
                tick={{ fontSize: 11, fontFamily: "IBM Plex Mono, monospace" }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => `$${val}`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend verticalAlign="top" height={34} wrapperStyle={{ fontSize: 12 }} />

              {splitDate && (
                <ReferenceLine
                  x={splitDate}
                  stroke="#94a3b8"
                  strokeDasharray="4 4"
                  label={{ value: "Forecast Start", position: "insideTopRight", fill: "#64748b", fontSize: 10 }}
                />
              )}

              <Area
                name={`${settings.intervalLevel}% Confidence Band`}
                type="monotone"
                dataKey="upperBound"
                stroke="none"
                fill="#0d9488"
                fillOpacity={0.12}
                connectNulls
              />
              <Area
                type="monotone"
                dataKey="lowerBound"
                stroke="none"
                fill="#ffffff"
                fillOpacity={1}
                legendType="none"
                connectNulls
              />

              <Area
                name="Observed Area"
                type="monotone"
                dataKey={(pt: TimeSeriesPoint) => (!pt.isForecast ? pt.sales : null)}
                stroke="none"
                fill="url(#dlHistFill)"
                legendType="none"
              />

              <Line
                name="Observed History"
                type="monotone"
                dataKey={(pt: TimeSeriesPoint) => (!pt.isForecast ? pt.sales : null)}
                stroke="#4f46e5"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />

              <Line
                name={`Forecast (${settings.trendMode})`}
                type="monotone"
                dataKey={(pt: TimeSeriesPoint) => (pt.isForecast ? pt.sales : null)}
                stroke="#0d9488"
                strokeWidth={2.5}
                strokeDasharray="6 4"
                dot={false}
                activeDot={{ r: 4 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Summary strip under chart */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-medium text-slate-500 block">Next 30-Day Daily Avg</span>
            <span className="text-sm font-bold text-slate-900 font-mono">{usd(next30Avg)} / day</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-medium text-slate-500 block">
              Cumulative {settings.projectionDays}d Forecast
            </span>
            <span className="text-sm font-bold text-indigo-700 font-mono">{usd(totalProjectedVolume)}</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-medium text-slate-500 block">Horizon Low → High</span>
            <span className="text-sm font-bold text-teal-700 font-mono">
              {trough ? usd(trough.sales) : "—"} → {peak ? usd(peak.sales) : "—"}
            </span>
          </div>
        </div>
      </div>

      {showTable && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs overflow-x-auto">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Projected Checkpoints &amp; Event Dates
            </h3>
            <span className="text-xs text-slate-500">Weekly sampling + calendar event days</span>
          </div>
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3 text-right">Projected</th>
                <th className="py-2 pr-3 text-right">Lower</th>
                <th className="py-2 pr-3 text-right">Upper</th>
                <th className="py-2 text-right">Event Lift</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {previewRows.map((row) => (
                <tr key={row.date} className="hover:bg-slate-50">
                  <td className="py-2 pr-3 text-slate-700">{row.date}</td>
                  <td className="py-2 pr-3 text-right font-semibold text-slate-900">{usd(row.sales)}</td>
                  <td className="py-2 pr-3 text-right text-slate-500">{usd(row.lowerBound ?? 0)}</td>
                  <td className="py-2 pr-3 text-right text-slate-500">{usd(row.upperBound ?? 0)}</td>
                  <td
                    className={`py-2 text-right font-semibold ${
                      (row.eventLift ?? 0) > 0
                        ? "text-teal-700"
                        : (row.eventLift ?? 0) < 0
                        ? "text-rose-600"
                        : "text-slate-400"
                    }`}
                  >
                    {row.eventLift ? `${row.eventLift > 0 ? "+" : ""}${usd(row.eventLift)}` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
