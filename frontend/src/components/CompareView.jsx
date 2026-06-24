import React, { useEffect, useState } from "react";
import { api } from "../api.js";

const SECTIONS = [
  { key: "fixed", title: "Fixed Bugs", color: "text-signal-pass", icon: "✓" },
  { key: "new", title: "New Bugs", color: "text-signal-fail", icon: "✗" },
  { key: "existing", title: "Existing Bugs", color: "text-signal-fail", icon: "✗" },
  { key: "stable", title: "Stable", color: "text-steel", icon: "·" },
];

export default function CompareView({ run1, run2 }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.compareRuns(run1, run2).then(setData).catch((e) => setError(e.message));
  }, [run1, run2]);

  if (error) return <div className="text-signal-fail font-mono text-sm">✗ {error}</div>;
  if (!data) return <div className="text-steel font-mono text-sm">Comparing runs…</div>;

  return (
    <div className="space-y-6">
      <div className="font-mono text-xs text-steel">
        Regression Report · run <span className="text-mist">{run1.slice(0, 8)}</span> → run{" "}
        <span className="text-mist">{run2.slice(0, 8)}</span>
      </div>

      <div className="grid grid-cols-4 gap-3">
        {SECTIONS.map((s) => (
          <div key={s.key} className="bg-panel border border-panelborder rounded-md px-3 py-3 text-center">
            <div className={`text-2xl font-mono font-semibold ${s.color}`}>{data.summary[s.key]}</div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-steel mt-1">{s.title}</div>
          </div>
        ))}
      </div>

      {SECTIONS.map((s) => {
        const items = data[s.key];
        if (!items || items.length === 0) return null;
        return (
          <div key={s.key} className="bg-panel border border-panelborder rounded-md overflow-hidden">
            <div className={`px-4 py-2.5 border-b border-panelborder font-mono text-xs uppercase tracking-widest ${s.color}`}>
              {s.icon} {s.title}
            </div>
            <ul className="divide-y divide-panelborder">
              {items.map((item) => (
                <li key={item.test_id} className="px-4 py-2.5 flex items-center gap-3 text-sm">
                  <span className="font-mono text-xs text-steel">{item.test_id}</span>
                  <span className="font-sans text-mist">{item.test_name}</span>
                  <span className="font-mono text-[10px] text-steel ml-auto">{item.suite_id}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      {data.removed.length > 0 && (
        <div className="font-mono text-xs text-steel">
          {data.removed.length} test(s) present in the first run were not part of the second run's selected suites.
        </div>
      )}
    </div>
  );
}
