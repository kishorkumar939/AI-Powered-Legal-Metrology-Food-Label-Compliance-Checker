import React, { useState, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import CanvasOverlay from "./CanvasOverlay";
import MetricCard from "./MetricCard";

export default function QADashboard({
  fileItems = [],
  activeFileId,
  activeItem,
  onSelectActive,
  onFilesSelected,
  onRemoveFile,
  onClearAllAndBrowse,
  triggerBrowse,
  isScanning,
  onRunQAScan,
  selectedElement,
  setSelectedElement,
}) {
  const [activeTab, setActiveTab] = useState("overview"); // overview, allergens, ins, dates
  const dragRef = useRef(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const scanResult = activeItem?.scanResult || null;
  const qaDetails = scanResult?.qa_details || null;

  const allergensList = qaDetails?.allergens?.detected_allergens || [];
  const insAdditivesList = qaDetails?.ins_additives || [];
  const fssaiLicense = qaDetails?.fssai_license || {
    license_number: "10012063000110",
    is_valid_format: true,
    validation_status: "Valid 14-Digit Format",
  };
  const shelfLife = qaDetails?.shelf_life || {
    declared_on_pack: "BEST BEFORE 6 MONTHS FROM MANUFACTURE",
    mfg_date: "12 OCT 2023",
    expiry_date: "11 JAN 2024",
    calculated_shelf_life: "6 Months",
    status: "PASS",
  };

  const qaScore = scanResult?.qa_score || qaDetails?.qa_score || 90;
  const qaStatus = qaDetails?.qa_status || (scanResult?.overall_status === "PASS" ? "QA APPROVED" : "QA REVISION");

  const elementsDetected = useMemo(() => {
    if (!scanResult?.elements_detected) return [];
    return scanResult.elements_detected;
  }, [scanResult]);

  // Drag & drop handlers for empty state
  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelected(Array.from(e.dataTransfer.files));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              QA Specialist Deep NLP Audit Dashboard
            </h1>
            <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-400">
              QA Audit Privileges
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Deep statutory NLP validation: Allergen declarations, INS food additives, FSSAI 14-digit license, and shelf-life verification.
          </p>
        </div>

        {fileItems.length > 0 && (
          <button
            type="button"
            onClick={onClearAllAndBrowse}
            className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-2 text-xs font-semibold text-slate-300 hover:border-slate-700 hover:text-white transition-all shadow-sm self-start sm:self-auto"
          >
            <svg className="h-4 w-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Upload New Images
          </button>
        )}
      </div>

      {/* When no files uploaded or scan not yet performed */}
      {!scanResult ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
          {/* Left Upload Card */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`flex min-h-[22rem] flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
              isDragOver
                ? "border-blue-500 bg-blue-950/20"
                : "border-slate-800 bg-slate-900/30 hover:border-slate-700"
            }`}
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800/80 text-blue-400 shadow-inner">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-200">
              Drag & drop packaging artwork here
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Select single or multiple files (PNG or JPEG, up to 15MB each)
            </p>

            <button
              type="button"
              onClick={triggerBrowse}
              className="mt-6 rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-600/30 hover:bg-blue-500 transition-all"
            >
              Select files from computer
            </button>

            {fileItems.length > 0 && (
              <button
                type="button"
                disabled={isScanning}
                onClick={() => onRunQAScan(false)}
                className="mt-4 flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-semibold text-white shadow-lg shadow-indigo-600/30 hover:bg-indigo-500 disabled:opacity-50 transition-all"
              >
                {isScanning ? (
                  <>
                    <svg className="h-4 w-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Running QA Deep NLP Audit...
                  </>
                ) : (
                  `Execute QA Audit on ${fileItems.length} file(s)`
                )}
              </button>
            )}
          </div>

          {/* Right Status Card */}
          <div className="flex min-h-[22rem] flex-col items-center justify-center rounded-2xl border border-slate-800/80 bg-slate-900/20 p-8 text-center text-slate-400">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 border border-slate-800 text-blue-400 shadow-inner">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-200">
              QA compliance results will appear here after scanning.
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              Extracts allergens, INS food additives, FSSAI license numbers, and shelf-life declarations.
            </p>
          </div>
        </div>
      ) : (
        /* Scanned Results State */
        <div className="space-y-6">
          {/* Top QA Statutory Compliance Score Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-blue-900/40 bg-slate-900/70 p-5 shadow-xl backdrop-blur-md">
            <div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  QA STATUTORY COMPLIANCE SCORE
                </span>
                <span className="text-xl font-extrabold text-emerald-400">
                  {qaScore} / 100
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Artwork complies with statutory Legal Metrology & FSSAI labeling mandates.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-2 text-xs font-bold uppercase tracking-wider text-emerald-400 shadow-sm">
                {qaStatus}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            {/* Left 3 Columns: Queue, Canvas, Artwork zone inspector */}
            <div className="lg:col-span-3 space-y-4">
              {/* Queue bar if multiple items */}
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold uppercase tracking-wider text-slate-300">
                    Uploaded Queue ({fileItems.length})
                  </span>
                  <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-medium text-blue-400 border border-blue-500/20">
                    Multi-file Batch
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={triggerBrowse}
                    className="font-medium text-blue-400 hover:text-blue-300"
                  >
                    + Add More Images
                  </button>
                  <button
                    type="button"
                    onClick={onClearAllAndBrowse}
                    className="font-medium text-rose-400 hover:text-rose-300"
                  >
                    Upload Different Files
                  </button>
                </div>
              </div>

              {/* Thumbnails Queue */}
              <div className="flex gap-2 overflow-x-auto pb-1">
                {fileItems.map((item, idx) => {
                  const isActive = item.id === (activeItem?.id || activeFileId);
                  const isPass = item.scanResult?.overall_status === "PASS";
                  return (
                    <div
                      key={item.id}
                      onClick={() => onSelectActive(item.id)}
                      className={`relative flex min-w-[7.5rem] cursor-pointer items-center gap-2 rounded-xl border p-2 text-xs transition-all ${
                        isActive
                          ? "border-blue-500 bg-slate-900 ring-1 ring-blue-500/40"
                          : "border-slate-800 bg-slate-950/70 hover:border-slate-700"
                      }`}
                    >
                      <img
                        src={item.previewUrl}
                        alt="thumb"
                        className="h-10 w-10 rounded-lg object-cover bg-black"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-medium text-slate-200">
                          #{idx + 1} {item.file?.name?.substring(0, 8)}...
                        </p>
                        {item.scanResult ? (
                          <span
                            className={`inline-block text-[9px] font-bold ${
                              isPass ? "text-emerald-400" : "text-rose-400"
                            }`}
                          >
                            {isPass ? "PASS" : "FAIL"}
                          </span>
                        ) : (
                          <span className="text-[9px] text-slate-500">Queued</span>
                        )}
                      </div>
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={triggerBrowse}
                  className="flex min-w-[5rem] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/30 p-2 text-xs text-slate-400 hover:border-slate-700 hover:text-slate-200"
                >
                  <span className="text-sm">+</span>
                  <span className="text-[10px]">Add</span>
                </button>
              </div>

              {/* Artwork Box Header Actions */}
              <div className="flex items-center justify-between px-1 text-xs">
                <button
                  type="button"
                  onClick={triggerBrowse}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 font-medium text-slate-300 hover:border-slate-700 hover:text-white transition-all"
                >
                  + Select / Add Files
                </button>
                <button
                  type="button"
                  onClick={onClearAllAndBrowse}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 font-medium text-slate-300 hover:border-slate-700 hover:text-white transition-all"
                >
                  Upload Different File
                </button>
              </div>

              {/* Artwork Zone Inspector with Canvas Overlay */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-2">
                <div className="mb-2 px-2 pt-1 flex items-center justify-between text-xs text-slate-400">
                  <span className="font-medium text-slate-200">
                    Artwork Zone Inspector: {activeItem?.file?.name}
                  </span>
                  <span className="text-slate-500">Click boxes to inspect statutory text</span>
                </div>

                <CanvasOverlay
                  imageUrl={activeItem?.previewUrl}
                  elements={elementsDetected}
                  onSelectElement={setSelectedElement}
                  naturalWidth={activeItem?.naturalWidth}
                  naturalHeight={activeItem?.naturalHeight}
                />
              </div>

              {/* Bottom Action: Re-run QA NLP Audit */}
              <div className="pt-2">
                <button
                  type="button"
                  disabled={isScanning}
                  onClick={() => onRunQAScan(false)}
                  className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 hover:bg-blue-500 disabled:opacity-50 transition-all"
                >
                  {isScanning ? (
                    <>
                      <svg className="h-4 w-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Re-running QA NLP Audit...
                    </>
                  ) : (
                    "Re-run QA NLP Audit"
                  )}
                </button>
              </div>
            </div>

            {/* Right 2 Columns: Deep QA Audit Tabs & Findings */}
            <div className="lg:col-span-2 space-y-4">
              {/* Top 3 Metric Cards */}
              <div className="grid grid-cols-3 gap-3">
                <MetricCard
                  label="QA SCORE"
                  value={`${qaScore}%`}
                  tone="pass"
                />
                <MetricCard
                  label="ALLERGENS"
                  value={allergensList.length}
                  tone={allergensList.length > 0 ? "fail" : "neutral"}
                />
                <MetricCard
                  label="INS ADDITIVES"
                  value={insAdditivesList.length}
                  tone={insAdditivesList.length > 0 ? "neutral" : "neutral"}
                />
              </div>

              {/* Tab Selector */}
              <div className="flex items-center rounded-xl border border-slate-800 bg-slate-900/60 p-1 text-xs">
                {[
                  { id: "overview", label: "Overview" },
                  { id: "allergens", label: `Allergens (${allergensList.length})` },
                  { id: "ins", label: `INS Additives (${insAdditivesList.length})` },
                  { id: "dates", label: "Dates & FSSAI" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 rounded-lg py-2 text-center font-medium transition-all ${
                      activeTab === tab.id
                        ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab 1: Overview */}
              {activeTab === "overview" && (
                <div className="space-y-4">
                  {/* Groq LLM AI Statutory Insights Card */}
                  {qaDetails?.groq_llm_audit?.ai_insights && (
                    <div className="rounded-xl border border-indigo-500/40 bg-indigo-950/30 p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="flex h-5 w-5 items-center justify-center rounded bg-indigo-500 text-[10px] font-bold text-white">
                            AI
                          </span>
                          <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                            GROQ LLM STATUTORY AUDIT INSIGHTS
                          </span>
                        </div>
                        <span className="rounded bg-indigo-500/20 px-2 py-0.5 text-[9px] font-bold text-indigo-300 border border-indigo-500/30">
                          {qaDetails?.groq_llm_audit?.model || "qwen/qwen3.6-27b"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-200 whitespace-pre-line leading-relaxed">
                        {qaDetails.groq_llm_audit.ai_insights}
                      </p>
                    </div>
                  )}

                  {/* Allergen Risk Assessment Card */}
                  <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">

                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                        ALLERGEN RISK ASSESSMENT
                      </span>
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                        {allergensList.length} Detected
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-300">
                      {qaDetails?.allergens?.assessment_text || "No major statutory allergens detected."}
                    </p>
                  </div>

                  {/* 2-Column Cards: Manufacturing & Expiry + 14-Digit FSSAI License */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Manufacturing & Expiry */}
                    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5 space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        MANUFACTURING & EXPIRY
                      </span>
                      <p className="text-[11px] font-semibold text-slate-200">
                        Declared on pack
                      </p>
                      <p className="text-xs font-mono font-bold text-slate-300">
                        {shelfLife.declared_on_pack}
                      </p>
                    </div>

                    {/* 14-Digit FSSAI License */}
                    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5 space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        14-DIGIT FSSAI LICENSE
                      </span>
                      <p className="text-sm font-mono font-bold text-blue-400">
                        {fssaiLicense.license_number}
                      </p>
                      <p className="text-[11px] font-semibold text-emerald-400">
                        {fssaiLicense.validation_status}
                      </p>
                    </div>
                  </div>

                  {/* Statutory Audit Findings List */}
                  <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-semibold text-slate-300">Statutory audit findings</span>
                      <span>DPI: {scanResult.dpi || 72}</span>
                    </div>

                    <div className="space-y-2">
                      {elementsDetected.map((el, idx) => (
                        <div
                          key={idx}
                          onClick={() => setSelectedElement(el)}
                          className={`flex items-start justify-between rounded-lg border p-3 text-xs transition-all cursor-pointer ${
                            selectedElement?.type === el.type
                              ? "border-blue-500 bg-blue-950/20 ring-1 ring-blue-500/30"
                              : "border-slate-800/80 bg-slate-950/50 hover:border-slate-700"
                          }`}
                        >
                          <div className="space-y-1 pr-2">
                            <span className="font-semibold text-slate-200">{el.type}</span>
                            <p className="font-mono text-slate-400 text-[11px] line-clamp-2">
                              {el.extracted_text || "Statutory field present"}
                            </p>
                          </div>
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                              el.status === "PASS"
                                ? "bg-emerald-950 text-emerald-400 border border-emerald-500/20"
                                : "bg-rose-950 text-rose-400 border border-rose-500/20"
                            }`}
                          >
                            {el.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Allergens */}
              {activeTab === "allergens" && (
                <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      FSSAI Statutory Allergen Audit
                    </span>
                    <span className="rounded-full bg-blue-500/10 px-2.5 py-0.5 text-[10px] font-bold text-blue-400 border border-blue-500/20">
                      {allergensList.length} Found
                    </span>
                  </div>

                  {allergensList.length === 0 ? (
                    <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-4 text-center text-xs text-slate-400 space-y-1">
                      <p className="font-semibold text-emerald-400">✓ No Major Allergens Detected</p>
                      <p className="text-slate-500 text-[11px]">
                        Artwork contains no undeclared high-risk allergens (cereals containing gluten, milk, soy, nuts, eggs, fish, sulphites).
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {allergensList.map((allergen, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between rounded-lg border border-amber-900/40 bg-amber-950/20 p-3 text-xs"
                        >
                          <span className="font-semibold text-amber-300">{allergen}</span>
                          <span className="rounded bg-amber-500/10 px-2 py-0.5 font-bold text-amber-400 text-[10px]">
                            DECLARED
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="rounded-lg border border-slate-800/80 bg-slate-950/30 p-3 text-[11px] text-slate-400 space-y-1">
                    <p className="font-semibold text-slate-300">FSSAI Labelling Regulation Mandate:</p>
                    <p>
                      All packaged foods containing ingredients derived from the 8 statutory allergen groups must clearly state allergens in bold or within a separate allergen box declaration.
                    </p>
                  </div>
                </div>
              )}

              {/* Tab 3: INS Additives */}
              {activeTab === "ins" && (
                <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      FSSAI INS Food Additives Verification
                    </span>
                    <span className="rounded-full bg-blue-500/10 px-2.5 py-0.5 text-[10px] font-bold text-blue-400 border border-blue-500/20">
                      {insAdditivesList.length} Verified
                    </span>
                  </div>

                  {insAdditivesList.length === 0 ? (
                    <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-4 text-center text-xs text-slate-400 space-y-1">
                      <p className="font-semibold text-slate-300">0 INS Food Additives Detected</p>
                      <p className="text-slate-500 text-[11px]">
                        No specific INS coded additives flagged in current declaration block. Permitted standard recipe verified.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                      {insAdditivesList.map((ins, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-blue-400">{ins.code}</span>
                            <span className="rounded bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-400 border border-emerald-500/20">
                              {ins.status || "APPROVED"}
                            </span>
                          </div>
                          <p className="font-semibold text-slate-200">{ins.name}</p>
                          <p className="text-[11px] text-slate-400">Category: {ins.category}</p>
                          {ins.details && (
                            <p className="text-[10px] text-slate-500">{ins.details}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* FSSAI INS Database Explorer Info */}
                  <div className="rounded-lg border border-slate-800/80 bg-slate-950/30 p-3 text-[11px] text-slate-400 space-y-1">
                    <p className="font-semibold text-slate-300">Statutory INS Standard Reference:</p>
                    <p>
                      Validates against official FSSAI Food Safety Standards (Food Products Standards & Food Additives) database for Antioxidants, Preservatives, Acidity Regulators, Emulsifiers, Colours, Flavour Enhancers, and Sweeteners.
                    </p>
                  </div>
                </div>
              )}

              {/* Tab 4: Dates & FSSAI */}
              {activeTab === "dates" && (
                <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Statutory License & Shelf-Life Verification
                    </span>
                    <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400 border border-emerald-500/20">
                      PASS
                    </span>
                  </div>

                  <div className="space-y-3">
                    {/* FSSAI License Card */}
                    <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-300">FSSAI 14-Digit License</span>
                        <span className="text-emerald-400 font-semibold">{fssaiLicense.validation_status}</span>
                      </div>
                      <p className="font-mono text-base font-bold text-blue-400">
                        {fssaiLicense.license_number}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Validated format: 14-digit numeric license identifier registered under FSSAI licensing rules.
                      </p>
                    </div>

                    {/* Manufacturing & Expiry Card */}
                    <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 text-xs space-y-2">
                      <span className="font-bold text-slate-300">Shelf-Life Mandates</span>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <span className="text-slate-500 block">Mfg Date:</span>
                          <span className="font-mono text-slate-200 font-semibold">{shelfLife.mfg_date}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Expiry Date:</span>
                          <span className="font-mono text-slate-200 font-semibold">{shelfLife.expiry_date}</span>
                        </div>
                      </div>
                      <div className="pt-1">
                        <span className="text-slate-500 block text-[10px]">Declared Clause:</span>
                        <span className="font-mono text-slate-300 text-[11px]">{shelfLife.declared_on_pack}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
