import React, { useRef, useState } from "react";
import { SampleCatalogItem, TimeSeriesPoint } from "../types";
import { getSampleCatalog } from "../engine/timeSeriesModel";
import { UploadCloud, FileSpreadsheet, CheckCircle2, AlertCircle } from "lucide-react";

interface DataSourcePanelProps {
  activeTitle: string;
  onLoadDataset: (title: string, series: TimeSeriesPoint[], sector: string) => void;
}

function splitDelimitedLine(line: string, sep: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === sep && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export default function DataSourcePanel({ activeTitle, onLoadDataset }: DataSourcePanelProps) {
  const catalog = getSampleCatalog();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [notice, setNotice] = useState<{ kind: "idle" | "ok" | "err"; text: string }>({
    kind: "idle",
    text: "",
  });

  const parseCsvContent = (raw: string, fileName: string) => {
    try {
      const lines = raw
        .split(/\r?\n/)
        .map((r) => r.trim())
        .filter(Boolean);

      if (lines.length < 6) {
        throw new Error("Provide a header row and at least 5 data rows.");
      }

      const headerLine = lines[0];
      const sep = headerLine.includes(";") ? ";" : headerLine.includes("\t") ? "\t" : ",";
      const headers = splitDelimitedLine(headerLine, sep).map((h) => h.toLowerCase());

      const dateKeys = ["ds", "date", "day", "time", "period", "timestamp"];
      const valueKeys = ["y", "sales", "revenue", "value", "amount", "turnover"];

      let dateCol = headers.findIndex((h) => dateKeys.includes(h));
      let valCol = headers.findIndex((h) => valueKeys.includes(h));

      if (dateCol === -1) dateCol = headers.findIndex((h) => h.includes("date") || h.includes("time"));
      if (valCol === -1) {
        valCol = headers.findIndex(
          (h) => h.includes("sale") || h.includes("rev") || h.includes("amount") || h.includes("y")
        );
      }

      if (dateCol === -1) dateCol = 0;
      if (valCol === -1) valCol = headers.length > 1 ? 1 : 0;

      if (dateCol === valCol) {
        throw new Error("Date and numeric value columns could not be separated.");
      }

      const parsed: TimeSeriesPoint[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = splitDelimitedLine(lines[i], sep);
        if (cols.length <= Math.max(dateCol, valCol)) continue;

        const ts = Date.parse(cols[dateCol]);
        const numericVal = parseFloat(cols[valCol].replace(/[$€£,\s]/g, ""));
        if (Number.isNaN(ts) || Number.isNaN(numericVal)) continue;

        parsed.push({
          date: new Date(ts).toISOString().split("T")[0],
          sales: Math.max(0, numericVal),
        });
      }

      if (parsed.length < 5) {
        throw new Error("Fewer than 5 valid rows found. Use YYYY-MM-DD dates and numeric values.");
      }

      parsed.sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
      const cleanName = fileName.replace(/\.[^/.]+$/, "");
      setNotice({
        kind: "ok",
        text: `Imported ${parsed.length} rows from "${fileName}".`,
      });
      onLoadDataset(cleanName, parsed, "Custom CSV Import");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Could not parse CSV.";
      setNotice({ kind: "err", text: message });
    }
  };

  const readSelectedFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      parseCsvContent(String(ev.target?.result ?? ""), file.name);
    };
    reader.readAsText(file);
  };

  const chooseSample = (item: SampleCatalogItem) => {
    setNotice({ kind: "idle", text: "" });
    onLoadDataset(item.title, item.series, item.sector);
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Benchmark Datasets
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Select a built-in time series or import your own CSV below.
        </p>
      </div>

      <div className="space-y-2">
        {catalog.map((item) => {
          const selected = activeTitle === item.title;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => chooseSample(item)}
              className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                selected
                  ? "bg-indigo-50/70 border-indigo-500 ring-1 ring-indigo-500/20"
                  : "bg-slate-50/60 border-slate-200 hover:bg-slate-100/70 hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">{item.title}</span>
                <span className="text-[11px] font-mono text-slate-500 shrink-0">{item.spanLabel}</span>
              </div>
              <span className="inline-block mt-1 text-[10px] font-medium px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600">
                {item.sector}
              </span>
              <p className="mt-1.5 text-xs text-slate-600 leading-snug">{item.summary}</p>
            </button>
          );
        })}
      </div>

      <div
        onDragEnter={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) readSelectedFile(file);
        }}
        onClick={() => inputRef.current?.click()}
        className={`p-4 rounded-xl border-2 border-dashed transition-colors cursor-pointer text-center ${
          isDragging
            ? "border-indigo-500 bg-indigo-50"
            : "border-slate-300 bg-slate-50/70 hover:border-indigo-400 hover:bg-indigo-50/30"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) readSelectedFile(file);
            e.target.value = "";
          }}
        />
        <UploadCloud className="w-6 h-6 text-indigo-600 mx-auto" />
        <p className="mt-2 text-xs font-medium text-slate-800">
          Drop a CSV file here or <span className="text-indigo-600 underline">choose file</span>
        </p>
        <p className="mt-1 text-[11px] font-mono text-slate-500 flex items-center justify-center gap-1">
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>Columns: date/ds + sales/y/revenue</span>
        </p>
      </div>

      {notice.kind === "ok" && (
        <div className="p-3 rounded-lg bg-teal-50 border border-teal-200 flex items-start gap-2 text-xs text-teal-800">
          <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
          <span>{notice.text}</span>
        </div>
      )}

      {notice.kind === "err" && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{notice.text}</span>
        </div>
      )}
    </div>
  );
}
