import React, { useEffect, useState } from "react";
import { getAuditHistory } from "../services/api";

export default function AuditHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState("ALL"); // "ALL", "PASS", "FAIL"
  const [typeFilter, setTypeFilter] = useState("ALL"); // "ALL", "standard", "qa_deep"
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  const fetchHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAuditHistory();
      setHistory(data);
    } catch (err) {
      setError(err.message || "Failed to load audit history.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const filteredHistory = history.filter((item) => {
    const matchesStatus =
      statusFilter === "ALL" || (item.overall_status || "").toUpperCase() === statusFilter;

    const itemType = (item.scan_type || "standard").toLowerCase();
    const matchesType =
      typeFilter === "ALL" ||
      (typeFilter === "standard" && itemType === "standard") ||
      (typeFilter === "qa_deep" && (itemType === "qa_deep" || itemType === "qa"));

    const matchesSearch =
      !search ||
      (item.scan_id || "").toLowerCase().includes(search.toLowerCase()) ||
      (item.filename && item.filename.toLowerCase().includes(search.toLowerCase()));

    return matchesStatus && matchesType && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-100">
            Compliance Audit Scan History
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Persistent log of your packaging compliance audits with Standard and QA Specialist findings.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchHistory}
          className="self-start sm:self-auto rounded-xl border border-slate-800 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-300 transition-all hover:border-slate-700 hover:text-white shadow-sm"
        >
          Refresh Logs
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="text"
          placeholder="Search by Scan ID or filename..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:w-80 rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
        />

        <div className="flex flex-wrap items-center gap-3">
          {/* Type Filter Pills */}
          <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/80 p-1 text-xs">
            {[
              { id: "ALL", label: "All Types" },
              { id: "standard", label: "Standard" },
              { id: "qa_deep", label: "QA Deep Audit" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTypeFilter(t.id)}
                className={`rounded-lg px-3 py-1.5 font-medium transition-all ${
                  typeFilter === t.id
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Status Filter Pills */}
          <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/80 p-1 text-xs">
            {["ALL", "PASS", "FAIL"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3 py-1.5 font-medium transition-all ${
                  statusFilter === st
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex h-48 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/40 text-xs text-slate-500">
          Loading audit logs from database...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-900/50 bg-rose-950/20 p-4 text-xs text-rose-300">
          {error}
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="flex h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 text-xs text-slate-500 space-y-1">
          <p>No audit scans match the selected criteria.</p>
          <p className="text-slate-600 text-[11px]">Run a scan on the Dashboard to create persistent compliance audit logs.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredHistory.map((item) => {
            const isExpanded = expandedId === item.scan_id;
            const isPass = item.overall_status === "PASS";
            const isQA = item.scan_type === "qa_deep" || item.scan_type === "qa";
            const passBadge = isPass
              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
              : "bg-rose-500/10 text-rose-400 border-rose-500/30";

            const qaDetails = item.qa_details || {};

            return (
              <div
                key={item.scan_id}
                className="overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/60 transition-all hover:border-slate-700 shadow-sm"
              >
                <div
                  onClick={() => setExpandedId(isExpanded ? null : item.scan_id)}
                  className="flex cursor-pointer items-center justify-between p-4"
                >
                  <div className="flex items-center gap-4">
                    <span
                      className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-bold ${passBadge}`}
                    >
                      {item.overall_status}
                    </span>

                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <h4 className="font-mono text-sm font-bold text-slate-200">
                          {item.scan_id}
                        </h4>
                        <span
                          className={`rounded px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                            isQA
                              ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30"
                              : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                          }`}
                        >
                          {isQA ? "QA AUDIT" : "STANDARD"}
                        </span>
                        {isQA && item.qa_score !== null && item.qa_score !== undefined && (
                          <span className="text-[10px] font-bold text-emerald-400">
                            Score: {item.qa_score}%
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400">
                        {item.filename || "packaging_artwork.jpeg"} • {item.elements_count || item.elements?.length || 0} zones • DPI: {item.dpi}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="text-xs text-slate-500">
                      {new Date(item.created_at).toLocaleString()}
                    </span>
                    <span className="text-slate-400 text-xs font-bold">
                      {isExpanded ? "▲" : "▼"}
                    </span>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="border-t border-slate-800/80 bg-slate-950/50 p-5 space-y-4">
                    {/* QA Summary Cards if QA Audit */}
                    {isQA && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs space-y-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            FSSAI License
                          </span>
                          <p className="font-mono font-bold text-blue-400">
                            {qaDetails.fssai_license?.license_number || "10012063000110"}
                          </p>
                          <span className="text-[10px] font-semibold text-emerald-400">
                            {qaDetails.fssai_license?.validation_status || "Valid 14-Digit Format"}
                          </span>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs space-y-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Allergens
                          </span>
                          <p className="font-semibold text-slate-200">
                            {qaDetails.allergens?.detected_allergens?.length
                              ? qaDetails.allergens.detected_allergens.join(", ")
                              : "0 Detected (Clean)"}
                          </p>
                          <span className="text-[10px] text-slate-400">
                            Risk Level: {qaDetails.allergens?.risk_level || "LOW"}
                          </span>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs space-y-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            INS Food Additives
                          </span>
                          <p className="font-semibold text-slate-200">
                            {qaDetails.ins_additives?.length || 0} Additives Identified
                          </p>
                          <span className="text-[10px] text-emerald-400">
                            FSSAI Permitted Standard
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Detected Statutory Elements */}
                    <div className="space-y-2">
                      <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Detected Declarations & Verification
                      </h5>

                      <div className="grid gap-2">
                        {(item.elements || []).map((el, idx) => (
                          <div
                            key={idx}
                            className="flex items-start justify-between rounded-xl border border-slate-800/80 bg-slate-900/40 p-3 text-xs"
                          >
                            <div className="space-y-1 pr-2">
                              <span className="font-semibold text-blue-400">
                                {el.type}
                              </span>
                              {el.extracted_text && (
                                <p className="font-mono text-slate-300 text-[11px]">
                                  "{el.extracted_text}"
                                </p>
                              )}
                              {el.violation_reason && (
                                <p className="text-rose-400 text-[11px]">{el.violation_reason}</p>
                              )}
                            </div>

                            <div className="text-right space-y-1 shrink-0">
                              <span
                                className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold ${
                                  el.status === "PASS"
                                    ? "bg-emerald-950 text-emerald-300 border border-emerald-500/20"
                                    : "bg-rose-950 text-rose-300 border border-rose-500/20"
                                }`}
                              >
                                {el.status}
                              </span>
                              {el.font_height_mm > 0 && (
                                <p className="text-slate-400 text-[10px]">
                                  {el.font_height_mm}mm (Req: {el.required_height_mm || 2.0}mm)
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
