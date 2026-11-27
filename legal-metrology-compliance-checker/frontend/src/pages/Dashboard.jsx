import React, { useCallback, useMemo, useRef, useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import ImageUploader from "../components/ImageUploader";
import CanvasOverlay from "../components/CanvasOverlay";
import MetricCard from "../components/MetricCard";
import ComplianceReport from "../components/ComplianceReport";
import QADashboard from "../components/QADashboard";
import { scanLabel, qaDeepScan } from "../services/api";
import { useAuth } from "../context/AuthContext";

/**
 * Dashboard
 * ---------
 * Main audit workplace supporting both:
 * 1. Standard Layout (Legal Metrology CV & Rule Engine)
 * 2. QA Deep NLP Layout (Deep Statutory FSSAI INS Additives, Allergens, 14-Digit License, Shelf-Life)
 */
export default function Dashboard() {
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState("qa_deep"); // "standard" or "qa_deep"
  const [fileItems, setFileItems] = useState([]);
  const [activeFileId, setActiveFileId] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [selectedElement, setSelectedElement] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const fileInputRef = useRef(null);

  // Set default view mode based on user role
  useEffect(() => {
    if (user?.role?.toUpperCase() === "QA") {
      setViewMode("qa_deep");
    }
  }, [user]);

  const activeItem = useMemo(() => {
    return fileItems.find((item) => item.id === activeFileId) || fileItems[0] || null;
  }, [fileItems, activeFileId]);

  const triggerBrowse = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFilesSelected = useCallback((newFiles) => {
    if (!newFiles || newFiles.length === 0) return;

    const newItems = newFiles.map((file, idx) => {
      const objectUrl = URL.createObjectURL(file);
      const id = `${file.name}-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 7)}`;
      
      const item = {
        id,
        file,
        previewUrl: objectUrl,
        naturalWidth: 0,
        naturalHeight: 0,
        isScanning: false,
        scanResult: null,
        error: null,
      };

      const img = new Image();
      img.onload = () => {
        setFileItems((prev) =>
          prev.map((it) => (it.id === id ? { ...it, naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight } : it))
        );
      };
      img.src = objectUrl;

      return item;
    });

    setFileItems((prev) => {
      const updated = [...prev, ...newItems];
      if (!activeFileId && updated.length > 0) {
        setActiveFileId(updated[0].id);
      }
      return updated;
    });
    setErrorMessage(null);
  }, [activeFileId]);

  const handleRemoveFile = useCallback((idToRemove) => {
    setFileItems((prev) => {
      const target = prev.find((it) => it.id === idToRemove);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      const filtered = prev.filter((it) => it.id !== idToRemove);
      if (activeFileId === idToRemove) {
        setActiveFileId(filtered.length > 0 ? filtered[0].id : null);
      }
      return filtered;
    });
    setSelectedElement(null);
  }, [activeFileId]);

  const handleClearAllAndBrowse = useCallback(() => {
    fileItems.forEach((it) => {
      if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
    });
    setFileItems([]);
    setActiveFileId(null);
    setSelectedElement(null);
    setErrorMessage(null);

    setTimeout(() => {
      triggerBrowse();
    }, 50);
  }, [fileItems, triggerBrowse]);

  // Scan single active image or scan all images
  const handleRunScan = useCallback(async (scanAll = false, forceQAMode = null) => {
    if (fileItems.length === 0) return;
    setIsScanning(true);
    setErrorMessage(null);

    const isQA = forceQAMode !== null ? forceQAMode : viewMode === "qa_deep";
    const scanFn = isQA ? qaDeepScan : scanLabel;

    const itemsToScan = scanAll
      ? fileItems
      : activeItem
      ? [activeItem]
      : fileItems;

    for (const item of itemsToScan) {
      setFileItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, isScanning: true, error: null } : it))
      );

      try {
        const result = await scanFn(item.file);
        setFileItems((prev) =>
          prev.map((it) => (it.id === item.id ? { ...it, isScanning: false, scanResult: result } : it))
        );
      } catch (err) {
        const errorMsg = err.message || `Failed to scan ${item.file.name}`;
        setFileItems((prev) =>
          prev.map((it) => (it.id === item.id ? { ...it, isScanning: false, error: errorMsg } : it))
        );
        setErrorMessage(errorMsg);
      }
    }

    setIsScanning(false);
  }, [fileItems, activeItem, viewMode]);

  const activeScanResult = activeItem?.scanResult || null;

  const activeSummaryMetrics = useMemo(() => {
    if (!activeScanResult) return null;
    const total = activeScanResult.elements_detected?.length || 0;
    const passCount = activeScanResult.elements_detected?.filter((e) => e.status === "PASS").length || 0;
    const failCount = activeScanResult.elements_detected?.filter((e) => e.status === "FAIL").length || 0;
    return { total, passCount, failCount };
  }, [activeScanResult]);

  const batchMetrics = useMemo(() => {
    if (fileItems.length <= 1) return null;
    const scanned = fileItems.filter((it) => it.scanResult);
    const passed = scanned.filter((it) => it.scanResult?.overall_status === "PASS").length;
    const failed = scanned.filter((it) => it.scanResult?.overall_status === "FAIL").length;
    return { total: fileItems.length, scannedCount: scanned.length, passed, failed };
  }, [fileItems]);

  return (
    <div className="min-h-screen bg-slate-950 px-6 py-6 text-slate-100">
      {/* Hidden global file input for browsing */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png, image/jpeg, image/jpg"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            handleFilesSelected(Array.from(e.target.files));
            e.target.value = "";
          }
        }}
      />

      <div className="mx-auto max-w-6xl space-y-6">
        {/* Authenticated Account Bar & View Mode Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border border-slate-800/80 bg-slate-900/60 px-4 py-3 text-xs shadow-md backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-600 font-bold text-[10px] text-white">
              {user?.role?.toUpperCase() === "QA" ? "QA" : "LM"}
            </span>
            <span className="font-medium text-slate-300">
              Authenticated Account: <strong className="text-white">{user?.username || "Guest"}</strong>
            </span>
            <span className="rounded bg-indigo-500/20 px-2 py-0.5 font-bold text-indigo-400 text-[10px] border border-indigo-500/30 uppercase">
              {user?.role || "Standard"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-medium">View Mode:</span>
            <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/80 p-1">
              <button
                type="button"
                onClick={() => setViewMode("standard")}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-all ${
                  viewMode === "standard"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Standard Layout
              </button>
              <button
                type="button"
                onClick={() => setViewMode("qa_deep")}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-all ${
                  viewMode === "qa_deep"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                QA Deep NLP
              </button>
            </div>
          </div>
        </div>

        {/* Render View Mode */}
        {viewMode === "qa_deep" ? (
          <QADashboard
            fileItems={fileItems}
            activeFileId={activeFileId}
            activeItem={activeItem}
            onSelectActive={(id) => {
              setActiveFileId(id);
              setSelectedElement(null);
            }}
            onFilesSelected={handleFilesSelected}
            onRemoveFile={handleRemoveFile}
            onClearAllAndBrowse={handleClearAllAndBrowse}
            triggerBrowse={triggerBrowse}
            isScanning={isScanning}
            onRunQAScan={() => handleRunScan(false, true)}
            selectedElement={selectedElement}
            setSelectedElement={setSelectedElement}
          />
        ) : (
          /* Standard Layout */
          <div>
            <header className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">
                  Legal Metrology Compliance Checker
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  Upload packaging artwork images to audit statutory declarations, font-height minimums, and unit price math.
                </p>
              </div>

              {fileItems.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAllAndBrowse}
                  className="self-start sm:self-auto flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-300 hover:border-slate-700 hover:text-white transition-all shadow-sm"
                >
                  <svg className="h-4 w-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                  Upload New Files
                </button>
              )}
            </header>

            {batchMetrics && (
              <div className="mb-6 flex flex-wrap items-center justify-between rounded-xl border border-blue-900/40 bg-blue-950/20 px-4 py-3 text-xs">
                <div className="flex items-center gap-4">
                  <span className="font-semibold text-blue-400">
                    Batch Progress: {batchMetrics.scannedCount} / {batchMetrics.total} Audited
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-emerald-500/10 px-2 py-0.5 font-bold text-emerald-400 border border-emerald-500/20">
                      {batchMetrics.passed} PASS
                    </span>
                    <span className="rounded bg-rose-500/10 px-2 py-0.5 font-bold text-rose-400 border border-rose-500/20">
                      {batchMetrics.failed} FAIL
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isScanning}
                  onClick={() => handleRunScan(true, false)}
                  className="mt-2 sm:mt-0 rounded-lg bg-blue-600 px-3 py-1.5 font-semibold text-white hover:bg-blue-500 disabled:opacity-50 transition-all"
                >
                  {isScanning ? "Scanning Batch…" : "Scan All Images"}
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
              <div className="lg:col-span-3 space-y-4">
                {activeScanResult ? (
                  <div className="space-y-4">
                    <ImageUploader
                      fileItems={fileItems}
                      activeFileId={activeFileId}
                      onFilesSelected={handleFilesSelected}
                      onSelectActive={(id) => {
                        setActiveFileId(id);
                        setSelectedElement(null);
                      }}
                      onRemoveFile={handleRemoveFile}
                      onClearAllAndBrowse={handleClearAllAndBrowse}
                      onTriggerBrowse={triggerBrowse}
                      isScanning={isScanning}
                    />

                    <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-2">
                      <div className="mb-2 px-2 pt-1 flex items-center justify-between text-xs text-slate-400">
                        <span className="font-medium text-slate-300">
                          Interactive Bounding Overlay: {activeItem?.file?.name}
                        </span>
                        <span>Click any box to inspect text</span>
                      </div>
                      <CanvasOverlay
                        imageUrl={activeItem.previewUrl}
                        elements={activeScanResult.elements_detected}
                        onSelectElement={setSelectedElement}
                        naturalWidth={activeItem.naturalWidth}
                        naturalHeight={activeItem.naturalHeight}
                      />
                    </div>
                  </div>
                ) : (
                  <ImageUploader
                    fileItems={fileItems}
                    activeFileId={activeFileId}
                    onFilesSelected={handleFilesSelected}
                    onSelectActive={(id) => {
                      setActiveFileId(id);
                      setSelectedElement(null);
                    }}
                    onRemoveFile={handleRemoveFile}
                    onClearAllAndBrowse={handleClearAllAndBrowse}
                    onTriggerBrowse={triggerBrowse}
                    isScanning={isScanning}
                  />
                )}

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {fileItems.length > 0 && (
                    <>
                      <button
                        type="button"
                        disabled={isScanning}
                        onClick={() => handleRunScan(false, false)}
                        className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
                      >
                        {isScanning ? (
                          <>
                            <svg className="h-4 w-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                            </svg>
                            Scanning…
                          </>
                        ) : activeScanResult ? (
                          "Re-run scan on active image"
                        ) : (
                          "Run compliance scan"
                        )}
                      </button>

                      {fileItems.length > 1 && (
                        <button
                          type="button"
                          disabled={isScanning}
                          onClick={() => handleRunScan(true, false)}
                          className="rounded-xl border border-blue-500/40 bg-blue-950/40 px-4 py-2.5 text-sm font-semibold text-blue-300 transition-all hover:bg-blue-900/50 hover:text-white disabled:opacity-50"
                        >
                          Scan All ({fileItems.length} Images)
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleClearAllAndBrowse}
                        className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-300 transition-all hover:border-slate-500 hover:text-white"
                      >
                        Upload a different file
                      </button>
                    </>
                  )}
                </div>

                {errorMessage && (
                  <p className="mt-3 text-sm text-rose-400" role="alert">
                    {errorMessage}
                  </p>
                )}
              </div>

              <div className="lg:col-span-2">
                <AnimatePresence mode="wait">
                  {activeScanResult ? (
                    <motion.div
                      key={`results-${activeItem?.id}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="space-y-4"
                    >
                      <div className="flex items-center justify-between px-1">
                        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                          Audit Results ({activeItem?.file?.name})
                        </span>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded border ${
                          activeScanResult.overall_status === "PASS"
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                        }`}>
                          {activeScanResult.overall_status}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <MetricCard
                          label="Overall status"
                          value={activeScanResult.overall_status}
                          tone={activeScanResult.overall_status === "PASS" ? "pass" : "fail"}
                        />
                        <MetricCard label="Elements checked" value={activeSummaryMetrics.total} tone="neutral" />
                        <MetricCard label="Violations" value={activeSummaryMetrics.failCount} tone="fail" />
                      </div>

                      <ComplianceReport
                        elements={activeScanResult.elements_detected}
                        selectedElement={selectedElement}
                        onSelectElement={setSelectedElement}
                        dpi={activeScanResult.dpi}
                      />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="placeholder"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex h-full min-h-[18rem] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 p-6 text-center text-sm text-slate-500 space-y-2"
                    >
                      <svg className="h-10 w-10 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <p className="font-medium text-slate-400">
                        {fileItems.length > 0
                          ? "Ready to scan active image."
                          : "Compliance results will appear here after a scan."}
                      </p>
                      <p className="text-xs text-slate-600">
                        {fileItems.length > 0
                          ? "Click 'Run compliance scan' to audit statutory declarations, font height minimums, and MRP."
                          : "Upload single or multiple artwork images on the left to begin."}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
