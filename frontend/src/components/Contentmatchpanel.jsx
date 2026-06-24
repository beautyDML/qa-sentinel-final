import React, { useState, useRef } from "react";

const BASE = "/api";

async function runContentMatch(file, url, username, password) {
  const form = new FormData();
  form.append("docx", file);
  form.append("url", url);
  if (username) form.append("username", username);
  if (password) form.append("password", password);

  const res = await fetch(`${BASE}/content-match`, {
    method: "POST",
    body: form,
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Request failed: ${res.status}`);
  return data;
}

export default function ContentMatchPanel() {
  const [file, setFile] = useState(null);
  const [url, setUrl] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [report, setReport] = useState(null);
  const [activeTab, setActiveTab] = useState("matched");
  const fileRef = useRef();

  function handleFileDrop(e) {
    e.preventDefault();
    const dropped = e.dataTransfer?.files?.[0];
    if (dropped?.name.endsWith(".docx")) setFile(dropped);
    else setError("Only .docx files are supported.");
  }

  async function handleRun(e) {
    e.preventDefault();
    setError(null);
    setReport(null);
    if (!file) { setError("Upload a .docx file."); return; }
    if (!url.trim()) { setError("Enter a website URL."); return; }
    setLoading(true);
    try {
      const result = await runContentMatch(file, url.trim(), username, password);
      setReport(result);
      setActiveTab("matched");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const scoreColor =
    !report ? ""
    : report.score >= 80 ? "text-signal-pass"
    : report.score >= 50 ? "text-yellow-400"
    : "text-signal-fail";

  return (
    <div className="space-y-6">
      <div className="mb-2">
        <h2 className="font-sans text-xl font-semibold text-mist mb-1">Content Match Engine</h2>
        <p className="text-steel text-sm">
          Upload a <span className="font-mono text-mist">.docx</span> and enter a URL — we'll compare
          what's in the document against what's live on the page.
        </p>
      </div>

      <form onSubmit={handleRun} className="space-y-4">
        {/* File drop zone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleFileDrop}
          onClick={() => fileRef.current?.click()}
          className={`cursor-pointer border-2 border-dashed rounded-md px-6 py-8 text-center transition-colors ${
            file
              ? "border-signal-pass/50 bg-signal-pass/5"
              : "border-panelborder hover:border-steel/60"
          }`}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".docx"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) { setFile(f); setError(null); }
            }}
          />
          {file ? (
            <div className="flex items-center justify-center gap-2">
              <span className="text-signal-pass font-mono text-sm">✓</span>
              <span className="font-mono text-sm text-mist">{file.name}</span>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setFile(null); setReport(null); }}
                className="font-mono text-[10px] text-steel hover:text-signal-fail ml-2"
              >
                ✕ remove
              </button>
            </div>
          ) : (
            <div>
              <div className="font-mono text-steel text-sm mb-1">Drop .docx here or click to browse</div>
              <div className="font-mono text-[10px] text-steel/50">Max 10 MB</div>
            </div>
          )}
        </div>

        {/* URL */}
        <div>
          <label className="block text-xs font-mono uppercase tracking-widest text-steel mb-2">
            Target URL
          </label>
          <div className="flex items-center gap-2 bg-panel border border-panelborder rounded-md px-4 py-3 focus-within:border-signal-run transition-colors">
            <span className="text-signal-run font-mono text-sm">$</span>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/page"
              className="flex-1 bg-transparent outline-none text-mist font-mono text-sm placeholder:text-steel/50"
            />
          </div>
        </div>

        {/* Optional auth */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-mono uppercase tracking-widest text-steel mb-2">
              Username <span className="text-steel/40">(optional)</span>
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="username"
              className="w-full bg-panel border border-panelborder rounded-md px-4 py-3 text-mist font-mono text-sm outline-none focus:border-signal-run transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase tracking-widest text-steel mb-2">
              Password <span className="text-steel/40">(optional)</span>
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-panel border border-panelborder rounded-md px-4 py-3 text-mist font-mono text-sm outline-none focus:border-signal-run transition-colors"
            />
          </div>
        </div>

        {error && (
          <div className="text-signal-fail font-mono text-xs border border-signal-fail/40 bg-signal-fail/10 rounded-md px-3 py-2">
            ✗ {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-signal-run text-ink font-sans font-semibold text-sm rounded-md py-3 hover:bg-signal-run/90 disabled:opacity-50 transition-colors"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-2 h-2 rounded-full bg-ink pulse-dot" />
              Comparing…
            </span>
          ) : (
            "Run Content Match"
          )}
        </button>
      </form>

      {/* Report */}
      {report && <MatchReport report={report} activeTab={activeTab} setActiveTab={setActiveTab} scoreColor={scoreColor} />}
    </div>
  );
}

function MatchReport({ report, activeTab, setActiveTab, scoreColor }) {
  const tabs = [
    { id: "matched", label: `Matched`, count: report.summary.matched, color: "text-signal-pass" },
    { id: "missing", label: `Missing`, count: report.summary.missing, color: "text-signal-fail" },
    { id: "extra",   label: `Extra on web`, count: report.summary.extra, color: "text-signal-skip" },
  ];

  return (
    <div className="space-y-4 border-t border-panelborder pt-6">
      {/* Score header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="font-mono text-[10px] text-steel tracking-widest mb-1">CONTENT MATCH SCORE</div>
          <div className={`font-mono text-4xl font-bold ${scoreColor}`}>{report.score}%</div>
        </div>
        <div className="text-right">
          <div className="font-mono text-[10px] text-steel mb-2">{report.filename} → {report.url}</div>
          <div className="flex gap-3 justify-end">
            <span className="font-mono text-[10px] text-signal-pass">{report.summary.matched} matched</span>
            <span className="font-mono text-[10px] text-signal-fail">{report.summary.missing} missing</span>
            <span className="font-mono text-[10px] text-signal-skip">{report.summary.extra} extra</span>
          </div>
        </div>
      </div>

      {/* Score bar */}
      <div className="h-1.5 bg-panelborder rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${
            report.score >= 80 ? "bg-signal-pass" : report.score >= 50 ? "bg-yellow-400" : "bg-signal-fail"
          }`}
          style={{ width: `${report.score}%` }}
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-panelborder">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`font-mono text-xs px-3 py-2 border-b-2 transition-colors ${
              activeTab === t.id
                ? `border-signal-run ${t.color}`
                : "border-transparent text-steel hover:text-mist"
            }`}
          >
            {t.label}
            <span className={`ml-1.5 font-mono text-[10px] ${t.color}`}>{t.count}</span>
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="space-y-2">
        {activeTab === "matched" && (
          report.matched.length === 0
            ? <Empty message="No matches found." />
            : report.matched.map((m, i) => (
                <MatchedBlock key={i} block={m} />
              ))
        )}
        {activeTab === "missing" && (
          report.missing.length === 0
            ? <Empty message="Nothing missing — all document content found on page." icon="✓" good />
            : report.missing.map((m, i) => (
                <MissingBlock key={i} block={m} />
              ))
        )}
        {activeTab === "extra" && (
          report.extra.length === 0
            ? <Empty message="No extra content on the web page." icon="✓" good />
            : report.extra.map((m, i) => (
                <ExtraBlock key={i} block={m} />
              ))
        )}
      </div>
    </div>
  );
}

function TypeBadge({ type }) {
  return (
    <span className={`font-mono text-[9px] px-1.5 py-0.5 rounded border ${
      type === "heading"
        ? "border-signal-run/40 text-signal-run/70"
        : "border-steel/30 text-steel/50"
    }`}>
      {type === "heading" ? "H" : "P"}
    </span>
  );
}

function MatchedBlock({ block }) {
  const [expanded, setExpanded] = useState(false);
  const isDiff = !block.exact;

  return (
    <div className={`bg-panel border rounded-md p-3 ${isDiff ? "border-yellow-400/20" : "border-signal-pass/20"}`}>
      <div className="flex items-start gap-2">
        <span className="text-signal-pass font-mono text-xs mt-0.5">✓</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <TypeBadge type={block.type} />
            <span className="font-mono text-[10px] text-signal-pass">{block.score}% match</span>
            {isDiff && (
              <span className="font-mono text-[10px] text-yellow-400/80 border border-yellow-400/30 px-1 rounded">
                ~fuzzy
              </span>
            )}
          </div>
          <div className="font-mono text-xs text-mist break-words">{block.docText}</div>
          {isDiff && (
            <>
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="font-mono text-[10px] text-steel hover:text-mist mt-1"
              >
                {expanded ? "▾ hide web version" : "▸ show web version"}
              </button>
              {expanded && (
                <div className="mt-2 pl-3 border-l border-yellow-400/30 font-mono text-xs text-steel/70 break-words">
                  {block.webText}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function MissingBlock({ block }) {
  return (
    <div className="bg-signal-fail/5 border border-signal-fail/20 rounded-md p-3">
      <div className="flex items-start gap-2">
        <span className="text-signal-fail font-mono text-xs mt-0.5">✗</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <TypeBadge type={block.type} />
            <span className="font-mono text-[10px] text-steel/60">
              best web match: {block.bestScore}%
            </span>
          </div>
          <div className="font-mono text-xs text-mist break-words">{block.docText}</div>
        </div>
      </div>
    </div>
  );
}

function ExtraBlock({ block }) {
  return (
    <div className="bg-panel border border-panelborder rounded-md p-3 opacity-70">
      <div className="flex items-start gap-2">
        <span className="text-signal-skip font-mono text-xs mt-0.5">+</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <TypeBadge type={block.type} />
            <span className="font-mono text-[10px] text-steel/50">only on web</span>
          </div>
          <div className="font-mono text-xs text-steel/70 break-words">{block.webText}</div>
        </div>
      </div>
    </div>
  );
}

function Empty({ message, icon = "—", good = false }) {
  return (
    <div className={`text-center py-8 font-mono text-sm ${good ? "text-signal-pass" : "text-steel/50"}`}>
      <div className="text-2xl mb-2">{icon}</div>
      {message}
    </div>
  );
}