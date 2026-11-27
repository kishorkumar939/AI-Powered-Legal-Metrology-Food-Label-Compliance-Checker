import React from "react";

const TONE_STYLES = {
  pass: "border-emerald-500/40 bg-emerald-500/10 text-emerald-400",
  fail: "border-rose-500/40 bg-rose-500/10 text-rose-400",
  neutral: "border-slate-700 bg-slate-900/60 text-slate-200",
};

export default function MetricCard({ label, value, tone = "neutral" }) {
  return (
    <div className={`rounded-xl border p-3 ${TONE_STYLES[tone] || TONE_STYLES.neutral}`}>
      <p className="text-[11px] uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}
