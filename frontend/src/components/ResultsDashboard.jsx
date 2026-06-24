import React, { useEffect, useState, useRef } from "react";
import { api } from "../api.js";

const STATUS_STYLES = {
  pass: { dot: "bg-signal-pass", text: "text-signal-pass", label: "PASS", row: "" },
  fail: { dot: "bg-signal-fail", text: "text-signal-fail", label: "FAIL", row: "bg-signal-fail/5" },
  skipped: { dot: "bg-signal-skip", text: "text-signal-skip", label: "SKIP", row: "" },
};

const SUITE_LABELS = {
  pageLoad: "Page Load",
  navigation: "Navigation",
  footer: "Footer",
  links: "Link Validation",
  cta: "CTA",
  forms: "Forms",
  images: "Images",
  accessibility: "Accessibility",
  content: "Content",
  social: "Social Media",
  performance: "Performance",
  security: "Security",
  mobile: "Mobile Responsive",
  errorPage: "Error Page",
};

const MAX_ERROR_LENGTH = 160;

function TruncatedError({ message }) {
  const [expanded, setExpanded] = useState(false);
  if (!message) return null;
  const isLong = message.length > MAX_ERROR_LENGTH;
  const display = isLong && !expanded ? message.slice(0, MAX_ERROR_LENGTH) + "…" : message;
  return (
    <div className="mt-1.5">
      <span className="font-mono text-xs text-steel break-words">{display}</span>
      {isLong && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="ml-2 font-mono text-[10px] text-signal-run hover:underline"
        >
          {expanded ? "show less" : "show more"}
        </button>
      )}
    </div>
  );
}

function SuiteSummary({ results }) {
  if (!results) return null;
  const passed = results.filter((r) => r.status === "pass").length;
  const failed = results.filter((r) => r.status === "fail").length;
  const skipped = results.filter((r) => r.status === "skipped").length;
  return (
    <div className="flex items-center gap-3 font-mono text-[10px]">
      {passed > 0 && <span className="text-signal-pass">{passed} passed</span>}
      {failed > 0 && <span className="text-signal-fail">{failed} failed</span>}
      {skipped > 0 && <span className="text-signal-skip">{skipped} skipped</span>}
    </div>
  );
}

export default function ResultsDashboard({ runId }) {
  const [run, setRun] = useState(null);
  const [error, setError] = useState(null);
  const [lightbox, setLightbox] = useState(null);
  const [collapsed, setCollapsed] = useState({});
  const pollRef = useRef(null);

  useEffect(() => {
    let stopped = false;
    async function poll() {
      try {
        const data = await api.getRun(runId);
        if (stopped) return;
        setRun(data);
        if (data.status === "queued" || data.status === "running") {
          pollRef.current = setTimeout(poll, 1200);
        }
      } catch (err) {
        if (!stopped) setError(err.message);
      }
    }
    poll();
    return () => {
      stopped = true;
      clearTimeout(pollRef.current);
    };
  }, [runId]);

  if (error) return <div className="text-signal-fail font-mono text-sm">✗ {error}</div>;
  if (!run) return <div className="text-steel font-mono text-sm animate-pulse">Loading run…</div>;

  const isLive = run.status === "queued" || run.status === "running";
  const grouped = run.results.reduce((acc, r) => {
    (acc[r.suite_id] = acc[r.suite_id] || []).push(r);
    return acc;
  }, {});

  function toggleCollapse(suiteId) {
    setCollapsed((prev) => ({ ...prev, [suiteId]: !prev[suiteId] }));
  }

  return (
    <div className="space-y-5">
      {/* Run header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-panelborder pb-4">
        <div className="min-w-0">
          <div className="font-mono text-[10px] text-steel mb-1 tracking-widest">RUN · {run.id}</div>
          <div
            className="font-mono text-sm text-mist break-all"
            title={run.url}
          >
            {run.url}
          </div>
        </div>
        <StatusBadge status={run.status} />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Passed" value={run.passed} color="text-signal-pass" border="border-signal-pass/20" />
        <Stat label="Failed" value={run.failed} color="text-signal-fail" border="border-signal-fail/20" />
        <Stat label="Skipped" value={run.skipped} color="text-signal-skip" border="border-signal-skip/20" />
      </div>

      {isLive && (
        <div className="font-mono text-xs text-signal-run flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-signal-run pulse-dot" />
          executing suites… results stream in as they complete
        </div>
      )}

      {/* Suite blocks */}
      {run.suites.map((suiteId) => {
        const results = grouped[suiteId];
        const label = SUITE_LABELS[suiteId] || suiteId;
        const isCollapsed = collapsed[suiteId];
        const hasFail = results?.some((r) => r.status === "fail");

        return (
          <div
            key={suiteId}
            className={`bg-panel border rounded-md overflow-hidden transition-colors ${
              hasFail ? "border-signal-fail/30" : "border-panelborder"
            }`}
          >
            {/* Suite header — clickable to collapse */}
            <button
              type="button"
              onClick={() => results && toggleCollapse(suiteId)}
              className="w-full px-4 py-3 border-b border-panelborder flex items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                {hasFail && <span className="w-1.5 h-1.5 rounded-full bg-signal-fail flex-shrink-0" />}
                <span className="font-mono text-xs uppercase tracking-widest text-mist">{label}</span>
                {results && (
                  <span className="font-mono text-[10px] text-steel/60">{results.length} checks</span>
                )}
              </div>
              <div className="flex items-center gap-4 flex-shrink-0">
                <SuiteSummary results={results} />
                {results ? (
                  <span className="font-mono text-[10px] text-steel/40">{isCollapsed ? "▸" : "▾"}</span>
                ) : (
                  <span className="font-mono text-[10px] text-signal-run">running…</span>
                )}
              </div>
            </button>

            {/* Loading bar */}
            {!results && (
              <div className="h-0.5 bg-panelborder relative overflow-hidden">
                <div
                  className="absolute inset-y-0 w-1/3 bg-signal-run/60"
                  style={{ animation: "scan 1.2s linear infinite" }}
                />
              </div>
            )}

            {/* Results rows */}
            {results && !isCollapsed && (
              <ul className="divide-y divide-panelborder">
                {results.map((r) => {
                  const s = STATUS_STYLES[r.status] || STATUS_STYLES.skipped;
                  return (
                    <li key={r.id} className={`px-4 py-3 flex items-start gap-3 ${s.row}`}>
                      <span className={`mt-[5px] w-1.5 h-1.5 rounded-full flex-shrink-0 ${s.dot}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-[10px] text-steel/60 tracking-wider">{r.test_id}</span>
                          <span className="font-sans text-sm text-mist">{r.test_name}</span>
                          <span className={`font-mono text-[10px] tracking-widest font-semibold ${s.text}`}>
                            {s.label}
                          </span>
                        </div>
                        {r.error_message && <TruncatedError message={r.error_message} />}
                        {r.screenshot_path && (
                          <button
                            onClick={() => setLightbox(r.screenshot_path)}
                            className="text-[10px] font-mono text-signal-run hover:underline mt-1"
                          >
                            view screenshot →
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center p-6 z-50"
          onClick={() => setLightbox(null)}
        >
          <img
            src={lightbox}
            alt="failure screenshot"
            className="max-h-full max-w-full rounded-md border border-panelborder"
          />
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, color, border }) {
  return (
    <div className={`bg-panel border ${border} rounded-md px-4 py-3 text-center`}>
      <div className={`text-2xl font-mono font-semibold ${color}`}>{value}</div>
      <div className="text-[10px] font-mono uppercase tracking-widest text-steel mt-1">{label}</div>
    </div>
  );
}

function StatusBadge({ status }) {
  const map = {
    queued: { text: "QUEUED", color: "text-signal-skip border-signal-skip/40 bg-signal-skip/10" },
    running: { text: "RUNNING", color: "text-signal-run border-signal-run/40 bg-signal-run/10" },
    completed: { text: "COMPLETED", color: "text-signal-pass border-signal-pass/40 bg-signal-pass/10" },
    failed: { text: "FAILED", color: "text-signal-fail border-signal-fail/40 bg-signal-fail/10" },
  };
  const s = map[status] || map.queued;
  return (
    <span className={`font-mono text-xs px-3 py-1.5 rounded-md border ${s.color}`}>{s.text}</span>
  );
}