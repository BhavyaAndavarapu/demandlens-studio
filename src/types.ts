export type TrendMode = "linear" | "logistic" | "exponential";

export interface TimeSeriesPoint {
  date: string; // YYYY-MM-DD
  sales: number;
  isForecast?: boolean;
  lowerBound?: number;
  upperBound?: number;
  baselineTrend?: number;
  weekdayEffect?: number;
  annualEffect?: number;
  eventLift?: number;
}

export interface CalendarEvent {
  id: string;
  label: string;
  monthDay: string; // MM-DD
  factor: number; // e.g., 1.35 for +35%, 0.75 for -25%
}

export interface ModelSettings {
  trendMode: TrendMode;
  saturationCap: number;
  slopeBias: number; // -0.5 to +0.5
  projectionDays: number;
  enableWeeklyPattern: boolean;
  enableAnnualPattern: boolean;
  seasonalGain: number; // 0 to 2
  intervalLevel: 80 | 95;
  events: CalendarEvent[];
}

export interface FitDiagnostics {
  mae: number;
  rmse: number;
  mape: number;
  observationCount: number;
}

export interface BriefFinding {
  title: string;
  detail: string;
  severity: "high" | "medium" | "low";
}

export interface HorizonWindow {
  windowLabel: string;
  projectedHigh: number;
  projectedLow: number;
  actionNote: string;
}

export interface ExecutiveBrief {
  overview: string;
  diagnosticFindings: BriefFinding[];
  horizonWindows: HorizonWindow[];
  departmentActions: {
    supplyChain: string;
    workforce: string;
    demandGen: string;
  };
  contingencyPlans: {
    cautious: string;
    baseline: string;
    expansion: string;
  };
}

export interface SampleCatalogItem {
  id: string;
  title: string;
  sector: string;
  summary: string;
  spanLabel: string;
  series: TimeSeriesPoint[];
}
