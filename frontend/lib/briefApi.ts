export interface AnalyzePayload {
request_text: string;
}

const DEFAULT_API_BASE = "http://localhost:8000";

export async function analyzeBrief(brief: string) {
const trimmed = brief.trim();
if (!trimmed) {
throw new Error("EMPTY_REQUEST: Please enter a client brief before analyzing.");
}

const baseUrl = (process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_BASE).replace(/\/+$/, "");
let res: Response;

try {
res = await fetch(`${baseUrl}/api/analyze`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ request_text: trimmed }),
});
} catch {
throw new Error(
  `NETWORK_ERROR: Could not reach ${baseUrl}. Check FastAPI server, CORS, or switch to mock data.`
);
}

if (!res.ok) {
const detail = await res.text().catch(() => "");
throw new Error(`API_${res.status}: ${detail || "Request failed."}`);
}

return res.json();
}
