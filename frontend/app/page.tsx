"use client";

import { useState } from "react";
import mockData from "../mock.json";

type Label = "confirmed" | "unclear" | "missing";

interface Point {
  id: string;
  label: Label;
  category: string;
  text: string;
  quote: string | null;
  reason: string | null;
}

interface Deliverable {
  id: string;
  text: string;
  point_id: string;
}

interface Question {
  id: string;
  text: string;
  point_id: string;
}

interface AnalysisResult {
  summary: string;
  points: Point[];
  deliverables: Deliverable[];
  questions: Question[];
}

const MAX_CHARS = 10000;

export default function Home() {
  const [requestText, setRequestText] = useState(
    "Build a modern portfolio site with a photo gallery by 20 January."
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const handleAnalyze = async () => {
    setError(null);
    if (!requestText.trim()) {
      setError("Please paste a client request first.");
      return;
    }
    if (requestText.length > MAX_CHARS) {
      setError("This request is too long. Please shorten it.");
      return;
    }

    setLoading(true);
    try {
      await new Promise((res) => setTimeout(res, 400));
      setResult(structuredClone(mockData as AnalysisResult));

      /*
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const res = await fetch(`${apiUrl}/api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request_text: requestText }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error?.message || "The analysis failed. Please try again.");
      }
      setResult(data);
      */
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "The analysis failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const copyText = async (text: string, tag: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(tag);
    setTimeout(() => setCopied(null), 1500);
  };

  const buildBriefMarkdown = () => {
    if (!result) return "";
    const confirmed = result.points.filter((p) => p.label === "confirmed");
    const unclear = result.points.filter((p) => p.label === "unclear");
    const missing = result.points.filter((p) => p.label === "missing");

    return [
      "# Project Brief (BriefReady)",
      "",
      "## Summary",
      result.summary,
      "",
      "## Confirmed Requirements",
      ...confirmed.map((p) => `- ${p.text}${p.quote ? ` ("${p.quote}")` : ""}`),
      "",
      "## Unclear / Ambiguous (To be confirmed)",
      ...unclear.map(
        (p) => `- ${p.text}${p.quote ? ` ("${p.quote}")` : ""} — ${p.reason ?? ""}`
      ),
      "",
      "## Missing Decisions (To be confirmed)",
      ...missing.map((p) => `- ${p.text} — ${p.reason ?? ""}`),
      "",
      "## Deliverables Checklist",
      ...result.deliverables.map((d) => `- [ ] ${d.text}`),
      "",
      "## Questions for the Client",
      ...result.questions.map((q, i) => `${i + 1}. ${q.text}`),
    ].join("\n");
  };

  const labelStyle: Record<Label, string> = {
    confirmed: "bg-green-100 text-green-800 border-green-300",
    unclear: "bg-amber-100 text-amber-800 border-amber-300",
    missing: "bg-red-100 text-red-800 border-red-300",
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-6">
        <header>
          <h1 className="text-3xl font-bold tracking-tight">BriefReady</h1>
          <p className="text-slate-600 mt-1">
            Clarity before commitment — turn a vague client request into a structured, editable brief.
          </p>
        </header>

        <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex justify-between items-center">
            <label htmlFor="req" className="font-semibold text-sm">
              Paste client project request
            </label>
            <span className="text-xs text-slate-500">
              {requestText.length} / {MAX_CHARS}
            </span>
          </div>
          <textarea
            id="req"
            rows={4}
            value={requestText}
            onChange={(e) => setRequestText(e.target.value)}
            placeholder="Paste an email, WhatsApp, or chat message from your client..."
            className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Requests are processed via Gemini API and not stored permanently. Please remove confidential details first.
            </p>
            <button
              onClick={handleAnalyze}
              disabled={loading}
              className="px-5 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-50"
            >
              {loading ? "Analyzing..." : "Analyze Request"}
            </button>
          </div>
          {error && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
        </section>

        {result && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <aside className="space-y-4">
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                <h2 className="font-semibold text-sm text-slate-700 mb-2">
                  Original Request
                </h2>
                <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {requestText}
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                <h2 className="font-semibold text-sm text-slate-700 mb-2">
                  Brief Summary (Editable)
                </h2>
                <textarea
                  rows={3}
                  value={result.summary}
                  onChange={(e) =>
                    setResult({ ...result, summary: e.target.value })
                  }
                  className="w-full text-sm border border-slate-200 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <button
                onClick={() => copyText(buildBriefMarkdown(), "brief")}
                className="w-full py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
              >
                {copied === "brief" ? "Copied Full Brief!" : "Copy Full Brief"}
              </button>
            </aside>

            <section className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
                <h2 className="font-semibold text-lg">Extracted Points</h2>
                {result.points.map((p) => (
                  <div
                    key={p.id}
                    className={`rounded-lg border p-3 text-sm space-y-1 ${labelStyle[p.label]}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold uppercase text-xs tracking-wide">
                        {p.label} • {p.category}
                      </span>
                    </div>
                    <p className="font-medium">{p.text}</p>
                    {p.quote && (
                      <p className="text-xs italic opacity-90">
                        Quote: &ldquo;{p.quote}&rdquo;
                      </p>
                    )}
                    {p.reason && <p className="text-xs opacity-90">{p.reason}</p>}
                  </div>
                ))}
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
                <h2 className="font-semibold text-lg">Deliverables Checklist</h2>
                {result.deliverables.map((d, idx) => (
                  <div key={d.id} className="flex items-center gap-2">
                    <input type="checkbox" className="h-4 w-4" />
                    <input
                      value={d.text}
                      onChange={(e) => {
                        const updated = [...result.deliverables];
                        updated[idx] = { ...d, text: e.target.value };
                        setResult({ ...result, deliverables: updated });
                      }}
                      className="flex-1 text-sm border border-slate-200 rounded-lg px-3 py-1.5"
                    />
                  </div>
                ))}
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-lg">Questions for Client</h2>
                  <button
                    onClick={() =>
                      copyText(
                        result.questions
                          .map((q, i) => `${i + 1}. ${q.text}`)
                          .join("\n"),
                        "questions"
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-100"
                  >
                    {copied === "questions" ? "Copied!" : "Copy Questions"}
                  </button>
                </div>
                {result.questions.map((q, idx) => (
                  <input
                    key={q.id}
                    value={q.text}
                    onChange={(e) => {
                      const updated = [...result.questions];
                      updated[idx] = { ...q, text: e.target.value };
                      setResult({ ...result, questions: updated });
                    }}
                    className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2"
                  />
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
