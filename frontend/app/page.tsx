"use client";

import { useMemo, useState } from "react";
import { analyzeRequest } from "../lib/api";
import { analyzeBrief } from "../lib/briefApi";
import { AnalysisErrorBanner } from "../components/AnalysisErrorBanner";
import type { AnalysisResult, PointLabel } from "../types/brief";

const MAX_CHARS = 10000;

const LABEL_BADGE: Record<PointLabel, string> = {
  confirmed: "bg-green-100 text-green-900 border-green-300",
  unclear: "bg-amber-100 text-amber-900 border-amber-300",
  missing: "bg-red-100 text-red-900 border-red-300",
};

export default function Home() {
  const [requestText, setRequestText] = useState(
    "Build a modern portfolio site with a photo gallery by 20 January."
  );
  const [useMock, setUseMock] = useState(true);
  const [filter, setFilter] = useState<"all" | PointLabel>("all");
  const [newDeliverable, setNewDeliverable] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const runAnalysis = async (forceMock: boolean) => {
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
      const data = forceMock
        ? await analyzeRequest(requestText, { useMock: true })
        : ((await analyzeBrief(requestText)) as AnalysisResult);
      setResult(data);
      setFilter("all");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "The analysis failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = async () => {
    await runAnalysis(useMock);
  };

  const handleSwitchToMock = async () => {
    setUseMock(true);
    await runAnalysis(true);
  };

  const copyText = async (text: string, tag: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(tag);
    setTimeout(() => setCopied(null), 1500);
  };

  const filteredPoints = useMemo(() => {
    if (!result) return [];
    if (filter === "all") return result.points;
    return result.points.filter((p) => p.label === filter);
  }, [result, filter]);

  const addDeliverable = () => {
    if (!result || !newDeliverable.trim()) return;
    setResult({
      ...result,
      deliverables: [
        ...result.deliverables,
        {
          id: `d${result.deliverables.length + 1}`,
          text: newDeliverable.trim(),
          point_id: "manual",
        },
      ],
    });
    setNewDeliverable("");
  };

  const removeDeliverable = (id: string) => {
    if (!result) return;
    setResult({
      ...result,
      deliverables: result.deliverables.filter((d) => d.id !== id),
    });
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
      result.summary || "To be confirmed",
      "",
      "## Confirmed Requirements",
      ...(confirmed.length
        ? confirmed.map((p) => `- ${p.text}${p.quote ? ` ("${p.quote}")` : ""}`)
        : ["- None listed"]),
      "",
      "## Unclear (To be confirmed)",
      ...(unclear.length
        ? unclear.map(
            (p) =>
              `- ${p.text}${p.quote ? ` ("${p.quote}")` : ""} — To be confirmed${
                p.reason ? ` (${p.reason})` : ""
              }`
          )
        : ["- None"]),
      "",
      "## Missing Decisions (To be confirmed)",
      ...(missing.length
        ? missing.map(
            (p) => `- ${p.text} — To be confirmed${p.reason ? ` (${p.reason})` : ""}`
          )
        : ["- None"]),
      "",
      "## Deliverables Checklist",
      ...(result.deliverables.length
        ? result.deliverables.map((d) => `- [ ] ${d.text}`)
        : ["- To be confirmed"]),
      "",
      "## Questions for the Client",
      ...(result.questions.length
        ? result.questions.map((q, i) => `${i + 1}. ${q.text}`)
        : ["- None"]),
    ].join("\n");
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">BriefReady</h1>
            <p className="text-slate-600 mt-1">
              Clarity before commitment — separate confirmed scope from unclear and missing decisions.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium bg-white border border-slate-300 rounded-lg px-3 py-2">
            <input
              type="checkbox"
              checked={useMock}
              onChange={(e) => setUseMock(e.target.checked)}
            />
            Use mock data (off = POST /api/analyze)
          </label>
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
            placeholder="Paste an email, chat, or message from your client..."
            className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Processed via Gemini API without permanent storage. Remove confidential info before pasting.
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
            <AnalysisErrorBanner
              message={error}
              onRetry={handleAnalyze}
              onUseMock={handleSwitchToMock}
            />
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
                  Editable Brief Summary
                </h2>
                <textarea
                  rows={3}
                  value={result.summary}
                  onChange={(e) => setResult({ ...result, summary: e.target.value })}
                  className="w-full text-sm border border-slate-200 rounded-lg p-2"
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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold text-lg">Extracted Points</h2>
                  <div className="flex flex-wrap gap-1.5">
                    {(["all", "confirmed", "unclear", "missing"] as const).map((tab) => (
                      <button
                        key={tab}
                        onClick={() => setFilter(tab)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                          filter === tab
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-white text-slate-700 border-slate-300"
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredPoints.map((p) => (
                  <div
                    key={p.id}
                    className={`rounded-lg border p-3 text-sm space-y-1 ${LABEL_BADGE[p.label]}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold uppercase text-xs tracking-wide">
                        {p.label} • {p.category}
                      </span>
                      {p.label !== "confirmed" && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-white/70">
                          To be confirmed
                        </span>
                      )}
                    </div>
                    <p className="font-medium">{p.text}</p>
                    {p.quote && <p className="text-xs italic">Quote: &ldquo;{p.quote}&rdquo;</p>}
                    {p.reason && <p className="text-xs">{p.reason}</p>}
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
                    <button
                      onClick={() => removeDeliverable(d.id)}
                      className="px-2.5 py-1.5 text-xs rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                <div className="flex gap-2 pt-1">
                  <input
                    value={newDeliverable}
                    onChange={(e) => setNewDeliverable(e.target.value)}
                    placeholder="Add deliverable item..."
                    className="flex-1 text-sm border border-slate-300 rounded-lg px-3 py-1.5"
                  />
                  <button
                    onClick={addDeliverable}
                    className="px-4 py-1.5 text-sm rounded-lg bg-slate-900 text-white"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-lg">Questions for Client</h2>
                  <button
                    onClick={() =>
                      copyText(
                        result.questions.map((q, i) => `${i + 1}. ${q.text}`).join("\n"),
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