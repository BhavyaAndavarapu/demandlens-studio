import React, { useState } from "react";
import { CalendarEvent, ModelSettings, TrendMode } from "../types";
import { RotateCcw, Plus, Trash2 } from "lucide-react";

interface ModelControlsProps {
  section: "tuning" | "events";
  settings: ModelSettings;
  onUpdate: (next: ModelSettings) => void;
  historicalPeak: number;
}

export default function ModelControls({
  section,
  settings,
  onUpdate,
  historicalPeak,
}: ModelControlsProps) {
  const [eventLabel, setEventLabel] = useState("");
  const [eventDate, setEventDate] = useState("12-25");
  const [eventFactor, setEventFactor] = useState(1.35);

  const patch = <K extends keyof ModelSettings>(key: K, value: ModelSettings[K]) => {
    onUpdate({ ...settings, [key]: value });
  };

  const resetDefaults = () => {
    onUpdate({
      trendMode: "linear",
      saturationCap: Math.round(historicalPeak * 1.5),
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
  };

  const addCalendarEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventLabel.trim()) return;

    const pieces = eventDate.trim().split("-");
    const normalized =
      pieces.length === 2
        ? `${pieces[0].padStart(2, "0")}-${pieces[1].padStart(2, "0")}`
        : "12-25";

    const item: CalendarEvent = {
      id: `ev-${Date.now()}`,
      label: eventLabel.trim(),
      monthDay: normalized,
      factor: eventFactor,
    };
    patch("events", [...settings.events, item]);
    setEventLabel("");
  };

  if (section === "events") {
    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Recurring Calendar Events
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Apply multiplicative lift or drop on specific annual MM-DD dates.
          </p>
        </div>

        {settings.events.length > 0 ? (
          <div className="space-y-2">
            {settings.events.map((ev) => {
              const pct = Math.round((ev.factor - 1) * 100);
              return (
                <div
                  key={ev.id}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">{ev.label}</p>
                    <p className="text-[11px] font-mono text-slate-500">Repeats {ev.monthDay}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full border ${
                        pct >= 0
                          ? "bg-teal-50 text-teal-700 border-teal-200"
                          : "bg-rose-50 text-rose-700 border-rose-200"
                      }`}
                    >
                      {pct >= 0 ? `+${pct}%` : `${pct}%`}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        patch(
                          "events",
                          settings.events.filter((x) => x.id !== ev.id)
                        )
                      }
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      aria-label={`Remove ${ev.label}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-4 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
            No active calendar modifiers.
          </div>
        )}

        <form onSubmit={addCalendarEvent} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Event Name</label>
            <input
              type="text"
              required
              placeholder="e.g., Spring Flash Sale"
              value={eventLabel}
              onChange={(e) => setEventLabel(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Month-Day</label>
              <input
                type="text"
                required
                placeholder="MM-DD"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Multiplier</label>
              <select
                value={eventFactor}
                onChange={(e) => setEventFactor(parseFloat(e.target.value))}
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              >
                <option value="1.75">1.75x (+75%)</option>
                <option value="1.5">1.50x (+50%)</option>
                <option value="1.35">1.35x (+35%)</option>
                <option value="1.15">1.15x (+15%)</option>
                <option value="0.85">0.85x (-15%)</option>
                <option value="0.7">0.70x (-30%)</option>
                <option value="0.5">0.50x (-50%)</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Event Modifier</span>
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Model Parameters
        </h3>
        <button
          type="button"
          onClick={resetDefaults}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-indigo-600 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      {/* Trend Mode */}
      <div className="space-y-1.5">
        <span className="block text-xs font-medium text-slate-700">Trend Trajectory</span>
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
          {(["linear", "logistic", "exponential"] as TrendMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => patch("trendMode", mode)}
              className={`py-1.5 rounded-md text-xs font-semibold capitalize transition-all cursor-pointer ${
                settings.trendMode === mode
                  ? "bg-white text-indigo-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-slate-500">
          {settings.trendMode === "linear" && "Constant rate of change fitted by least squares."}
          {settings.trendMode === "exponential" && "Compounding percentage growth for scaling businesses."}
          {settings.trendMode === "logistic" && "S-curve bounded below a defined saturation cap."}
        </p>
      </div>

      {settings.trendMode === "logistic" && (
        <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-1.5">
          <label className="block text-xs font-semibold text-indigo-900">
            Market Saturation Cap
          </label>
          <input
            type="number"
            min={10}
            value={settings.saturationCap}
            onChange={(e) => patch("saturationCap", Math.max(10, parseInt(e.target.value, 10) || 10))}
            className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-indigo-200 rounded-lg focus:outline-none focus:border-indigo-500"
          />
          <p className="text-[11px] text-indigo-700">
            Historical peak is ${Math.round(historicalPeak)}. Cap must sit above typical values.
          </p>
        </div>
      )}

      {/* Slope Sensitivity */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-700">Slope Adjustment</span>
          <span className="font-mono font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
            {settings.slopeBias >= 0 ? "+" : ""}
            {Math.round(settings.slopeBias * 100)}%
          </span>
        </div>
        <input
          type="range"
          min="-0.5"
          max="0.5"
          step="0.05"
          value={settings.slopeBias}
          onChange={(e) => patch("slopeBias", parseFloat(e.target.value))}
          className="w-full accent-indigo-600 cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-slate-400">
          <span>-50% Dampened</span>
          <span>0% Fitted</span>
          <span>+50% Steeper</span>
        </div>
      </div>

      {/* Projection Horizon */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-700">Forecast Horizon</span>
          <span className="font-mono text-slate-600">{settings.projectionDays} days</span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {[30, 90, 180, 365, 730].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => patch("projectionDays", d)}
              className={`py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                settings.projectionDays === d
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
              }`}
            >
              {d === 365 ? "1y" : d === 730 ? "2y" : `${d}d`}
            </button>
          ))}
        </div>
      </div>

      {/* Seasonality Controls */}
      <div className="pt-3 border-t border-slate-200 space-y-3">
        <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
          Seasonality &amp; Uncertainty
        </span>

        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50/60 cursor-pointer hover:bg-slate-100/70">
            <input
              type="checkbox"
              checked={settings.enableWeeklyPattern}
              onChange={(e) => patch("enableWeeklyPattern", e.target.checked)}
              className="accent-indigo-600 w-4 h-4"
            />
            <span className="text-xs font-medium text-slate-800">Weekly Cycle</span>
          </label>

          <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50/60 cursor-pointer hover:bg-slate-100/70">
            <input
              type="checkbox"
              checked={settings.enableAnnualPattern}
              onChange={(e) => patch("enableAnnualPattern", e.target.checked)}
              className="accent-indigo-600 w-4 h-4"
            />
            <span className="text-xs font-medium text-slate-800">Annual Cycle</span>
          </label>
        </div>

        {(settings.enableWeeklyPattern || settings.enableAnnualPattern) && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-700">Seasonal Amplitude</span>
              <span className="font-mono text-slate-600">{settings.seasonalGain.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={settings.seasonalGain}
              onChange={(e) => patch("seasonalGain", parseFloat(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
          </div>
        )}

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-slate-700">Prediction Interval</span>
          <div className="grid grid-cols-2 gap-2">
            {([80, 95] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => patch("intervalLevel", lvl)}
                className={`py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                  settings.intervalLevel === lvl
                    ? "bg-teal-50 border-teal-500 text-teal-800"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {lvl}% Band ({lvl === 80 ? "1.28σ" : "1.96σ"})
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
