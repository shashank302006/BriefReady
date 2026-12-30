import mockData from "../mock.json";
import type { AnalysisResult, ApiErrorShape } from "../types/brief";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function analyzeRequest(
  requestText: string,
  options?: { useMock?: boolean }
): Promise<AnalysisResult> {
  if (options?.useMock) {
    await new Promise((resolve) => setTimeout(resolve, 350));
    return structuredClone(mockData as AnalysisResult);
  }

  const res = await fetch(`${API_URL}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ request_text: requestText }),
  });

  let data: (AnalysisResult & ApiErrorShape) | null = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok || !data) {
    throw new Error(
      data?.error?.message || "The analysis failed. Please try again."
    );
  }

  return data;
}