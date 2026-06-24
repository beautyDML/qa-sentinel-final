import React, { useState, useEffect } from "react";
import { api } from "../api.js";

export default function RunPanel({ onRunStarted }) {
  const [username, setUsername] = useState("");
const [password, setPassword] = useState("");
  const [url, setUrl] = useState("");
  const [suites, setSuites] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [documentFile, setDocumentFile] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .getSuites()
      .then((data) => {
        setSuites(data);
        setSelected(new Set(data.map((s) => s.id)));
      })
      .catch((e) => setError(e.message));
  }, []);

  function toggleSuite(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelected(selected.size === suites.length ? new Set() : new Set(suites.map((s) => s.id)));
  }

  async function handleRun(e) {
    e.preventDefault();
    setError(null);
    if (!url.trim()) {
      setError("Enter a website URL to scan.");
      return;
    }
    if (selected.size === 0) {
      setError("Select at least one test suite.");
      return;
    }
    if (
  selected.has("contentMatch") &&
  !documentFile
) {
  setError(
    "Please upload a DOCX file for Content Match testing."
  );
  return;
}
    setSubmitting(true);
    try {
    const { runId } = await api.runTests(
  url.trim(),
  Array.from(selected),
  username,
  password,
  documentFile
);
      onRunStarted(runId);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleRun} className="space-y-6">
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
            placeholder="https://example.com"
            className="flex-1 bg-transparent outline-none text-mist font-mono text-sm placeholder:text-steel/50"
          />
          
        </div>
      </div>
<div>
  <label className="block text-xs font-mono uppercase tracking-widest text-steel mb-2">
    Username (Optional)
  </label>

  <input
    type="text"
    value={username}
    onChange={(e) => setUsername(e.target.value)}
    placeholder="Enter username"
    className="w-full bg-panel border border-panelborder rounded-md px-4 py-3 text-mist outline-none"
  />
</div>

<div>
  <label className="block text-xs font-mono uppercase tracking-widest text-steel mb-2">
    Password (Optional)
  </label>

  <input
    type="password"
    value={password}
    onChange={(e) => setPassword(e.target.value)}
    placeholder="Enter password"
    className="w-full bg-panel border border-panelborder rounded-md px-4 py-3 text-mist outline-none"
  />
</div>
<div>
  <label className="block text-xs font-mono uppercase tracking-widest text-steel mb-2">
    Content Match Document (.docx)
  </label>

  <input
    type="file"
    accept=".docx"
    onChange={(e) =>
      setDocumentFile(e.target.files?.[0] || null)
    }
    className="w-full bg-panel border border-panelborder rounded-md px-4 py-3 text-mist outline-none"
  />

  {documentFile && (
    <div className="mt-2 text-xs text-signal-pass font-mono">
      ✓ {documentFile.name}
    </div>
  )}
</div>
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-xs font-mono uppercase tracking-widest text-steel">
            Test Suites · {selected.size}/{suites.length} selected
          </label>
          <button
            type="button"
            onClick={toggleAll}
            className="text-xs font-mono text-signal-run hover:underline"
          >
            {selected.size === suites.length ? "deselect all" : "select all"}
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {suites.map((s) => {
            const active = selected.has(s.id);
            return (
              <button
                type="button"
                key={s.id}
                onClick={() => toggleSuite(s.id)}
                className={`text-left px-3 py-2.5 rounded-md border font-mono text-xs transition-colors flex items-center gap-2 ${
                  active
                    ? "border-signal-run/60 bg-signal-run/10 text-mist"
                    : "border-panelborder bg-panel text-steel hover:border-steel/60"
                }`}
              >
                <span className={`w-3 h-3 rounded-sm border flex-shrink-0 ${active ? "bg-signal-run border-signal-run" : "border-steel"}`} />
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="text-signal-fail font-mono text-xs border border-signal-fail/40 bg-signal-fail/10 rounded-md px-3 py-2">
          ✗ {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-signal-run text-ink font-sans font-semibold text-sm rounded-md py-3 hover:bg-signal-run/90 disabled:opacity-50 transition-colors"
      >
        {submitting ? "Queuing run…" : "Run Tests"}
      </button>
    </form>
  );
}
