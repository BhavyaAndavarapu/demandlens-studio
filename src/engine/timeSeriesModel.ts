import {
  CalendarEvent,
  FitDiagnostics,
  ModelSettings,
  SampleCatalogItem,
  TimeSeriesPoint,
} from "../types";

const MS_PER_DAY = 86_400_000;

/**
 * Computes simple ordinary least squares slope and intercept for (x, y) pairs.
 */
function ordinaryLeastSquares(xs: number[], ys: number[]): { slope: number; intercept: number } {
  const count = xs.length;
  if (count === 0) return { slope: 0, intercept: 0 };

  let meanX = 0;
  let meanY = 0;
  for (let i = 0; i < count; i++) {
    meanX += xs[i];
    meanY += ys[i];
  }
  meanX /= count;
  meanY /= count;

  let covXX = 0;
  let covXY = 0;
  for (let i = 0; i < count; i++) {
    const dx = xs[i] - meanX;
    covXX += dx * dx;
    covXY += dx * (ys[i] - meanY);
  }

  if (Math.abs(covXX) < 1e-9) {
    return { slope: 0, intercept: meanY };
  }

  const slope = covXY / covXX;
  const intercept = meanY - slope * meanX;
  return { slope, intercept };
}

function matchesMonthDay(isoDate: string, monthDay: string): boolean {
  return isoDate.length >= 10 && isoDate.slice(5, 10) === monthDay;
}

function computeEventFactor(isoDate: string, events: CalendarEvent[]): number {
  let factor = 1;
  for (const ev of events) {
    if (matchesMonthDay(isoDate, ev.monthDay)) {
      factor *= ev.factor;
    }
  }
  return factor;
}

function createTrendEvaluator(
  dayIndices: number[],
  values: number[],
  settings: ModelSettings
): (dayIndex: number) => number {
  const peakObserved = Math.max(...values);
  const ceiling = Math.max(settings.saturationCap, peakObserved * 1.1);
  const biasMultiplier = 1 + settings.slopeBias;

  if (settings.trendMode === "exponential") {
    const logVals = values.map((v) => Math.log(v > 0 ? v : 0.01));
    const { slope, intercept } = ordinaryLeastSquares(dayIndices, logVals);
    const rate = slope * biasMultiplier;
    const scale = Math.exp(intercept);
    return (t: number) => {
      const y = scale * Math.exp(rate * t);
      return Number.isFinite(y) ? Math.max(0, y) : 0;
    };
  }

  if (settings.trendMode === "logistic") {
    const transformed = values.map((v) => {
      const bounded = Math.min(ceiling - 1e-4, Math.max(1e-4, v));
      return Math.log(bounded / (ceiling - bounded));
    });
    const { slope, intercept } = ordinaryLeastSquares(dayIndices, transformed);
    const k = slope * biasMultiplier;
    return (t: number) => ceiling / (1 + Math.exp(-(k * t + intercept)));
  }

  const { slope, intercept } = ordinaryLeastSquares(dayIndices, values);
  const adjustedSlope = slope * biasMultiplier;
  return (t: number) => Math.max(0, adjustedSlope * t + intercept);
}

function centerSeasonalBuckets(sums: number[], counts: number[], gain: number): number[] {
  const means = counts.map((n, idx) => (n > 0 ? sums[idx] / n : 0));
  const avg = means.reduce((acc, v) => acc + v, 0) / means.length;
  return means.map((v) => (v - avg) * gain);
}

/**
 * Fits an additive decomposition model (trend + weekly cycle + annual cycle + events)
 * and projects future intervals along with historical fit diagnostics.
 */
export function buildForecastSeries(
  observations: TimeSeriesPoint[],
  settings: ModelSettings
): {
  timeline: TimeSeriesPoint[];
  diagnostics: FitDiagnostics;
} {
  if (observations.length === 0) {
    return {
      timeline: [],
      diagnostics: { mae: 0, rmse: 0, mape: 0, observationCount: 0 },
    };
  }

  const ordered = observations
    .map((pt) => ({
      date: pt.date,
      sales: Math.max(0, pt.sales),
      isForecast: false,
    }))
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));

  const originMs = Date.parse(ordered[0].date);
  const finalMs = Date.parse(ordered[ordered.length - 1].date);

  const dayOffset = (isoDate: string) => Math.round((Date.parse(isoDate) - originMs) / MS_PER_DAY);

  const xDays = ordered.map((pt) => dayOffset(pt.date));
  const ySales = ordered.map((pt) => pt.sales);
  const evaluateTrend = createTrendEvaluator(xDays, ySales, settings);

  // Extract detrended & event-adjusted residuals for seasonal estimation
  const weekdaySums = new Array<number>(7).fill(0);
  const weekdayCounts = new Array<number>(7).fill(0);
  const monthSums = new Array<number>(12).fill(0);
  const monthCounts = new Array<number>(12).fill(0);

  for (let i = 0; i < ordered.length; i++) {
    const pt = ordered[i];
    const base = evaluateTrend(xDays[i]);
    const evLift = base * (computeEventFactor(pt.date, settings.events) - 1);
    const residual = pt.sales - base - evLift;

    const dt = new Date(pt.date);
    const dow = dt.getUTCDay();
    const mon = dt.getUTCMonth();

    weekdaySums[dow] += residual;
    weekdayCounts[dow] += 1;
    monthSums[mon] += residual;
    monthCounts[mon] += 1;
  }

  const weekdayProfile = settings.enableWeeklyPattern
    ? centerSeasonalBuckets(weekdaySums, weekdayCounts, settings.seasonalGain)
    : new Array<number>(7).fill(0);

  const monthlyProfile = settings.enableAnnualPattern
    ? centerSeasonalBuckets(monthSums, monthCounts, settings.seasonalGain)
    : new Array<number>(12).fill(0);

  const getWeekdayDelta = (isoDate: string) =>
    settings.enableWeeklyPattern ? weekdayProfile[new Date(isoDate).getUTCDay()] : 0;

  const getAnnualDelta = (isoDate: string) => {
    if (!settings.enableAnnualPattern) return 0;
    const dt = new Date(isoDate);
    const month = dt.getUTCMonth();
    const day = dt.getUTCDate();
    const daysInMonth = new Date(Date.UTC(dt.getUTCFullYear(), month + 1, 0)).getUTCDate();
    const nextMonth = (month + 1) % 12;
    const alpha = day / daysInMonth;
    return (1 - alpha) * monthlyProfile[month] + alpha * monthlyProfile[nextMonth];
  };

  let absErrSum = 0;
  let sqErrSum = 0;
  let pctErrSum = 0;
  let pctSamples = 0;

  const fittedPoints: TimeSeriesPoint[] = ordered.map((pt, idx) => {
    const base = evaluateTrend(xDays[idx]);
    const wk = getWeekdayDelta(pt.date);
    const yr = getAnnualDelta(pt.date);
    const evLift = base * (computeEventFactor(pt.date, settings.events) - 1);
    const estimate = Math.max(0, base + wk + yr + evLift);

    const err = pt.sales - estimate;
    absErrSum += Math.abs(err);
    sqErrSum += err * err;
    if (pt.sales > 1e-3) {
      pctErrSum += Math.abs(err) / pt.sales;
      pctSamples += 1;
    }

    return {
      date: pt.date,
      sales: pt.sales,
      isForecast: false,
      baselineTrend: Number(base.toFixed(2)),
      weekdayEffect: Number(wk.toFixed(2)),
      annualEffect: Number(yr.toFixed(2)),
      eventLift: Number(evLift.toFixed(2)),
    };
  });

  const n = ordered.length;
  const rmse = Math.sqrt(sqErrSum / Math.max(1, n));
  const z = settings.intervalLevel === 80 ? 1.282 : 1.96;

  const historyWithBands = fittedPoints.map((pt) => {
    const fitted =
      (pt.baselineTrend ?? 0) +
      (pt.weekdayEffect ?? 0) +
      (pt.annualEffect ?? 0) +
      (pt.eventLift ?? 0);
    return {
      ...pt,
      lowerBound: Number(Math.max(0, fitted - z * rmse).toFixed(2)),
      upperBound: Number((fitted + z * rmse).toFixed(2)),
    };
  });

  const futurePoints: TimeSeriesPoint[] = [];
  for (let step = 1; step <= settings.projectionDays; step++) {
    const isoDate = new Date(finalMs + step * MS_PER_DAY).toISOString().split("T")[0];
    const base = evaluateTrend(dayOffset(isoDate));
    const wk = getWeekdayDelta(isoDate);
    const yr = getAnnualDelta(isoDate);
    const evLift = base * (computeEventFactor(isoDate, settings.events) - 1);
    const predicted = Math.max(0, base + wk + yr + evLift);

    const horizonSpread = rmse * (1 + 0.35 * (step / 365));
    futurePoints.push({
      date: isoDate,
      sales: Number(predicted.toFixed(2)),
      isForecast: true,
      lowerBound: Number(Math.max(0, predicted - z * horizonSpread).toFixed(2)),
      upperBound: Number((predicted + z * horizonSpread).toFixed(2)),
      baselineTrend: Number(base.toFixed(2)),
      weekdayEffect: Number(wk.toFixed(2)),
      annualEffect: Number(yr.toFixed(2)),
      eventLift: Number(evLift.toFixed(2)),
    });
  }

  return {
    timeline: [...historyWithBands, ...futurePoints],
    diagnostics: {
      mae: Number((absErrSum / Math.max(1, n)).toFixed(2)),
      rmse: Number(rmse.toFixed(2)),
      mape: Number(((pctErrSum / Math.max(1, pctSamples)) * 100).toFixed(2)),
      observationCount: n,
    },
  };
}

function deterministicRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Generates built-in synthetic benchmark datasets for immediate exploration.
 */
export function getSampleCatalog(): SampleCatalogItem[] {
  const startMs = Date.parse("2025-01-01T00:00:00Z");
  const isoForDay = (offset: number) => new Date(startMs + offset * MS_PER_DAY).toISOString().split("T")[0];

  const retailRand = deterministicRng(1402);
  const retailSeries: TimeSeriesPoint[] = [];
  for (let d = 0; d < 520; d++) {
    const iso = isoForDay(d);
    const dt = new Date(iso);
    const dow = dt.getUTCDay();
    const mon = dt.getUTCMonth();

    const base = 1350 + d * 0.95;
    const dowFactor = dow === 6 ? 1.42 : dow === 5 ? 1.24 : dow === 0 ? 0.86 : 0.95;
    const monthFactor = mon === 11 ? 1.52 : mon === 0 ? 0.72 : mon === 1 ? 0.84 : mon === 6 ? 1.12 : 1.0;
    const jitter = (retailRand() - 0.5) * 75;
    retailSeries.push({ date: iso, sales: Number(Math.max(0, base * dowFactor * monthFactor + jitter).toFixed(2)) });
  }

  const saasRand = deterministicRng(2918);
  const saasSeries: TimeSeriesPoint[] = [];
  for (let d = 0; d < 520; d++) {
    const iso = isoForDay(d);
    const dt = new Date(iso);
    const dow = dt.getUTCDay();
    const dom = dt.getUTCDate();

    const base = 2900 * Math.exp(d * 0.0017);
    const dowFactor = dow === 0 || dow === 6 ? 0.9 : 1.04;
    const billingCycle = dom === 1 || dom === 15 || dom === 28 ? 1.23 : 1.0;
    const jitter = (saasRand() - 0.5) * 140;
    saasSeries.push({ date: iso, sales: Number(Math.max(0, base * dowFactor * billingCycle + jitter).toFixed(2)) });
  }

  const resortRand = deterministicRng(8841);
  const resortSeries: TimeSeriesPoint[] = [];
  for (let d = 0; d < 520; d++) {
    const iso = isoForDay(d);
    const dt = new Date(iso);
    const dow = dt.getUTCDay();
    const mon = dt.getUTCMonth();

    const base = 640 + d * 0.42;
    const dowFactor = dow === 6 || dow === 0 ? 1.52 : 0.81;
    const monthFactor =
      mon >= 5 && mon <= 7 ? 1.95 : mon === 4 || mon === 8 ? 1.25 : mon === 11 || mon <= 1 ? 0.22 : 0.85;
    const jitter = (resortRand() - 0.5) * 45;
    resortSeries.push({ date: iso, sales: Number(Math.max(0, base * dowFactor * monthFactor + jitter).toFixed(2)) });
  }

  const cafeRand = deterministicRng(5531);
  const cafeSeries: TimeSeriesPoint[] = [];
  for (let d = 0; d < 520; d++) {
    const iso = isoForDay(d);
    const dt = new Date(iso);
    const dow = dt.getUTCDay();
    const mon = dt.getUTCMonth();

    const base = 480 + d * 0.24;
    const dowFactor = dow === 6 || dow === 0 ? 1.38 : 0.86;
    const monthFactor = mon === 6 || mon === 7 ? 0.91 : 1.03;
    const jitter = (cafeRand() - 0.5) * 32;
    cafeSeries.push({ date: iso, sales: Number(Math.max(0, base * dowFactor * monthFactor + jitter).toFixed(2)) });
  }

  return [
    {
      id: "omnichannel-retail",
      title: "Metro Apparel Flagship",
      sector: "Omni-Channel Retail",
      summary: "Weekend foot-traffic spikes paired with Q4 holiday demand and post-January cool-downs.",
      spanLabel: "520d",
      series: retailSeries,
    },
    {
      id: "b2b-saas",
      title: "CloudScale B2B ARR",
      sector: "Enterprise SaaS",
      summary: "Compounding recurring revenue trajectory with mid-month and start-of-month invoice bursts.",
      spanLabel: "520d",
      series: saasSeries,
    },
    {
      id: "coastal-hospitality",
      title: "Coastal Bistro & Gelato",
      sector: "Hospitality",
      summary: "Pronounced summer high-season swings amplified by Friday-to-Sunday dining demand.",
      spanLabel: "520d",
      series: resortSeries,
    },
    {
      id: "specialty-cafe",
      title: "RoastCraft Coffee Co.",
      sector: "Food & Beverage",
      summary: "Steady organic growth featuring reliable weekday morning volume and weekend brunch surges.",
      spanLabel: "520d",
      series: cafeSeries,
    },
  ];
}
