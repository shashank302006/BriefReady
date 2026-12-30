"use client";

interface AnalysisErrorBannerProps {
message: string;
onRetry: () => void;
onUseMock: () => void;
}

export function AnalysisErrorBanner({
message,
onRetry,
onUseMock,
}: AnalysisErrorBannerProps) {
return (
<div className="rounded-lg border border-red-500/40 bg-red-950/30 p-4 text-sm text-red-200">
  <p className="font-medium">Live analysis failed</p>
  <p className="mt-1 break-words text-red-300/90">{message}</p>
  <div className="mt-3 flex flex-wrap gap-2">
    <button
      type="button"
      onClick={onRetry}
      className="rounded bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-500"
    >
      Retry
    </button>
    <button
      type="button"
      onClick={onUseMock}
      className="rounded border border-red-400/50 px-3 py-1.5 text-xs font-medium text-red-100 hover:bg-red-900/40"
    >
      Switch to Mock Data
    </button>
  </div>
</div>
);
}
