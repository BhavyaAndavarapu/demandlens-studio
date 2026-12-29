import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "15mb" }));

let geminiClient: GoogleGenAI | null = null;
function getClient(): GoogleGenAI {
  if (!geminiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("Notice: GEMINI_API_KEY is unset; executive briefs will use offline template output.");
    }
    geminiClient = new GoogleGenAI({ apiKey: apiKey || "OFFLINE_FALLBACK" });
  }
  return geminiClient;
}

app.post("/api/brief/generate", async (req, res) => {
  try {
    const { diagnostics, extrema, settings, sector, summaryStats } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.status(200).json({
        error: "GEMINI_API_KEY_MISSING",
        message: "GEMINI_API_KEY is not configured in .env. Returning an offline sample brief.",
        fallbackBrief: {
          overview:
            "Offline Preview: Historical series indicates steady baseline momentum with recurring weekend demand surges. Add GEMINI_API_KEY to your .env file to synthesize tailored executive briefs.",
          diagnosticFindings: [
            {
              title: "Cyclic Rhythm Stability",
              detail: `Active seasonal flags (weekly: ${Boolean(settings?.enableWeeklyPattern)}, annual: ${Boolean(settings?.enableAnnualPattern)}) capture recurring demand variation across the history.`,
              severity: "medium",
            },
            {
              title: "Residual Error Profile",
              detail: `In-sample MAE stands at $${diagnostics?.mae ?? "N/A"} across ${diagnostics?.observationCount ?? 0} observations.`,
              severity: "low",
            },
          ],
          horizonWindows: [
            {
              windowLabel: "Projected Horizon Window",
              projectedHigh: extrema?.peakValue ?? 1500,
              projectedLow: extrema?.troughValue ?? 500,
              actionNote: "Align replenishment buffers ahead of peak intervals and trim variable spend near seasonal troughs.",
            },
          ],
          departmentActions: {
            supplyChain: "Hold safety stock roughly 15-20% above baseline ahead of major calendar events.",
            workforce: "Concentrate part-time shift coverage around Friday-Sunday peak throughput windows.",
            demandGen: "Front-load campaign budgets 3 to 5 days prior to scheduled promotional dates.",
          },
          contingencyPlans: {
            cautious: "Preserve working capital and defer fixed overhead commitments until conversion stabilizes.",
            baseline: "Maintain standard inventory replenishment and steady seasonal staffing ratios.",
            expansion: "Lock in supplier volume discounts early and scale acquisition channels into peak windows.",
          },
        },
      });
    }

    const ai = getClient();

    const systemInstruction = `You are a Principal FP&A Strategist and Commercial Demand Advisor.
Evaluate the supplied time-series fit statistics, model parameters, and forecast boundaries for a ${sector} business.
Respond strictly in JSON matching the declared schema with concrete, numbers-backed operational guidance.`;

    const prompt = `Summarize strategic actions from these forecasting metrics:
- Business Sector: ${sector}
- Observations: ${diagnostics?.observationCount} days
- Fit Errors: MAE $${diagnostics?.mae}, RMSE $${diagnostics?.rmse}, MAPE ${diagnostics?.mape}%
- Historical Range: Average $${summaryStats?.average ?? "N/A"} (Low $${summaryStats?.min ?? "N/A"}, High $${summaryStats?.max ?? "N/A"})
- Model Configuration: ${settings?.trendMode} trend (bias ${Math.round((settings?.slopeBias ?? 0) * 100)}%), ${settings?.projectionDays}d horizon, weekly=${settings?.enableWeeklyPattern}, annual=${settings?.enableAnnualPattern}, events=${settings?.events?.length ?? 0}
- Forecast Extrema: Peak $${extrema?.peakValue} on ${extrema?.peakDate}; Trough $${extrema?.troughValue} on ${extrema?.troughDate}`;

    const candidateModels = [
      "gemini-3.5-flash",
      "gemini-3.5-flash-lite",
      "gemini-3-flash-preview",
      "gemini-3.1-flash-lite",
      "gemini-flash-lite-latest",
      "gemini-3.6-flash",
    ];

    const requestConfig = {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overview: { type: Type.STRING },
          diagnosticFindings: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                detail: { type: Type.STRING },
                severity: { type: Type.STRING },
              },
              required: ["title", "detail", "severity"],
            },
          },
          horizonWindows: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                windowLabel: { type: Type.STRING },
                projectedHigh: { type: Type.NUMBER },
                projectedLow: { type: Type.NUMBER },
                actionNote: { type: Type.STRING },
              },
              required: ["windowLabel", "projectedHigh", "projectedLow", "actionNote"],
            },
          },
          departmentActions: {
            type: Type.OBJECT,
            properties: {
              supplyChain: { type: Type.STRING },
              workforce: { type: Type.STRING },
              demandGen: { type: Type.STRING },
            },
            required: ["supplyChain", "workforce", "demandGen"],
          },
          contingencyPlans: {
            type: Type.OBJECT,
            properties: {
              cautious: { type: Type.STRING },
              baseline: { type: Type.STRING },
              expansion: { type: Type.STRING },
            },
            required: ["cautious", "baseline", "expansion"],
          },
        },
        required: ["overview", "diagnosticFindings", "horizonWindows", "departmentActions", "contingencyPlans"],
      },
    };

    let responseText = "";
    let modelUsed = candidateModels[0];
    let lastError: unknown = null;

    for (const modelName of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            ...requestConfig,
            abortSignal: AbortSignal.timeout(15000),
          },
        });
        responseText = response.text || "{}";
        modelUsed = modelName;
        lastError = null;
        break;
      } catch (modelErr: unknown) {
        lastError = modelErr;
        const status = (modelErr as { status?: number })?.status;
        console.warn(`Model ${modelName} failed (${status ?? "error"}), trying next fallback...`);
        if (status === 401 || status === 403) {
          throw modelErr;
        }
      }
    }

    if (lastError) {
      throw lastError;
    }

    const parsed = JSON.parse(responseText);
    res.json({ brief: parsed, modelUsed });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unable to generate brief.";
    console.error("Brief generation error:", err);
    res.status(500).json({ error: "BRIEF_GENERATION_FAILED", message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("DemandLens Studio booting in development mode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("DemandLens Studio serving production build...");
    const distDir = path.join(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`DemandLens Studio listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Server initialization failed:", err);
});
