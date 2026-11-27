import React, { useCallback, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

/**
 * ImageUploader
 * -------------
 * Drag-and-drop packaging artwork uploader supporting batch / multiple file selection.
 */
export default function ImageUploader({
  fileItems = [],
  activeFileId = null,
  onFilesSelected,
  onSelectActive,
  onRemoveFile,
  onClearAllAndBrowse,
  onTriggerBrowse,
  isScanning = false,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  const activeItem = fileItems.find((item) => item.id === activeFileId) || fileItems[0];

  const validateAndEmit = useCallback(
    (incomingFiles) => {
      if (!incomingFiles || incomingFiles.length === 0) return;
      const allowed = ["image/png", "image/jpeg", "image/jpg"];
      const validFiles = [];
      let invalidCount = 0;

      Array.from(incomingFiles).forEach((file) => {
        if (allowed.includes(file.type)) {
          validFiles.push(file);
        } else {
          invalidCount++;
        }
      });

      if (invalidCount > 0) {
        setError(`${invalidCount} file(s) ignored. Only PNG or JPEG images are supported.`);
      } else {
        setError(null);
      }

      if (validFiles.length > 0) {
        onFilesSelected(validFiles);
      }
    },
    [onFilesSelected]
  );

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setIsDragging(false);
      const droppedFiles = e.dataTransfer.files;
      validateAndEmit(droppedFiles);
    },
    [validateAndEmit]
  );

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleBrowseClick = (e) => {
    e?.stopPropagation();
    if (onTriggerBrowse) {
      onTriggerBrowse();
    } else {
      inputRef.current?.click();
    }
  };

  const handleFileInputChange = (e) => {
    const selectedFiles = e.target.files;
    validateAndEmit(selectedFiles);
    // reset input value so re-selecting same file triggers change event
    if (e.target) e.target.value = "";
  };

  return (
    <div className="w-full space-y-4">
      {/* Hidden file input supporting multiple selection */}
      <input
        ref={inputRef}
        type="file"
        accept="image/png, image/jpeg, image/jpg"
        multiple
        className="hidden"
        onChange={handleFileInputChange}
      />

      {/* Batch Thumbnail Queue Bar (shown when files exist) */}
      {fileItems.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Uploaded Queue ({fileItems.length})
              </span>
              <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-400 border border-blue-500/20">
                Multi-file Batch
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleBrowseClick}
                className="flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300 transition-colors"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add More Images
              </button>
              <span className="text-slate-700">|</span>
              <button
                type="button"
                onClick={onClearAllAndBrowse}
                className="flex items-center gap-1 text-xs font-medium text-rose-400 hover:text-rose-300 transition-colors"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Upload Different Files
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 overflow-x-auto pb-1 scrollbar-thin">
            {fileItems.map((item, idx) => {
              const isActive = item.id === (activeItem?.id);
              const hasResult = !!item.scanResult;
              const isPass = item.scanResult?.overall_status === "PASS";

              return (
                <div
                  key={item.id}
                  onClick={() => onSelectActive?.(item.id)}
                  className={`group relative flex h-20 w-24 shrink-0 cursor-pointer flex-col items-center justify-between rounded-lg border p-1.5 transition-all ${
                    isActive
                      ? "border-blue-500 bg-blue-950/40 ring-2 ring-blue-500/50"
                      : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                  }`}
                >
                  {/* Remove icon button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveFile?.(item.id);
                    }}
                    className="absolute -right-1.5 -top-1.5 z-10 hidden rounded-full bg-slate-800 p-0.5 text-slate-400 hover:bg-rose-600 hover:text-white group-hover:flex shadow-md"
                    title="Remove image"
                  >
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>

                  <div className="relative h-12 w-full overflow-hidden rounded bg-black/40">
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="h-full w-full object-cover"
                    />
                    {item.isScanning && (
                      <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70 text-[9px] font-semibold text-sky-400 animate-pulse">
                        Scanning…
                      </div>
                    )}
                  </div>

                  <div className="flex w-full items-center justify-between px-0.5 text-[10px]">
                    <span className="truncate max-w-[50px] font-medium text-slate-300" title={item.file.name}>
                      #{idx + 1} {item.file.name}
                    </span>
                    {hasResult ? (
                      <span className={`font-bold ${isPass ? "text-emerald-400" : "text-rose-400"}`}>
                        {isPass ? "PASS" : "FAIL"}
                      </span>
                    ) : (
                      <span className="text-slate-500">Ready</span>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Quick Add Card */}
            <button
              type="button"
              onClick={handleBrowseClick}
              className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-lg border border-dashed border-slate-700 bg-slate-900/30 text-slate-400 transition-colors hover:border-blue-500 hover:text-blue-400"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span className="mt-1 text-[10px] font-medium">+ Add</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Drag-and-drop / Active Image Container */}
      <motion.div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={!activeItem ? handleBrowseClick : undefined}
        className={[
          "relative overflow-hidden rounded-2xl border-2 border-dashed",
          "flex flex-col items-center justify-center text-center",
          "transition-colors duration-200",
          activeItem ? "h-96 p-0 border-slate-800" : "h-72 p-8 cursor-pointer border-slate-700 bg-slate-900/40 hover:border-slate-500",
          isDragging
            ? "border-blue-400 bg-blue-950/30"
            : !activeItem && "hover:border-slate-500",
        ].filter(Boolean).join(" ")}
        animate={
          isDragging
            ? {
                boxShadow: [
                  "0 0 0px rgba(59,130,246,0.0)",
                  "0 0 24px rgba(59,130,246,0.55)",
                  "0 0 0px rgba(59,130,246,0.0)",
                ],
              }
            : { boxShadow: "0 0 0px rgba(59,130,246,0.0)" }
        }
        transition={
          isDragging
            ? { duration: 1.4, repeat: Infinity, ease: "easeInOut" }
            : { duration: 0.3 }
        }
      >
        {activeItem ? (
          <div className="relative h-full w-full bg-slate-950">
            <img
              src={activeItem.previewUrl}
              alt={activeItem.file.name}
              className="h-full w-full object-contain bg-black/40"
            />

            {/* AI Laser Scan Animation, active only while inference is running for active image */}
            <AnimatePresence>
              {(isScanning || activeItem.isScanning) && (
                <motion.div
                  key="laser"
                  className="pointer-events-none absolute left-0 right-0 h-1"
                  style={{
                    background:
                      "linear-gradient(90deg, transparent, rgba(56,189,248,0.9), transparent)",
                    boxShadow: "0 0 16px 4px rgba(56,189,248,0.7)",
                  }}
                  initial={{ top: "0%" }}
                  animate={{ top: ["0%", "100%", "0%"] }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {(isScanning || activeItem.isScanning) && (
                <motion.div
                  key="scan-label"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="absolute bottom-3 left-3 rounded-full bg-black/70 px-3 py-1 text-xs font-medium text-sky-300 border border-sky-500/30"
                >
                  Running compliance scan…
                </motion.div>
              )}
            </AnimatePresence>

            {/* Overlay quick control panel for active image preview */}
            <div className="absolute top-3 right-3 flex items-center gap-2">
              <button
                type="button"
                onClick={handleBrowseClick}
                className="flex items-center gap-1.5 rounded-lg bg-slate-900/80 backdrop-blur-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 hover:text-white shadow-lg transition-all"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Select / Add Files
              </button>
              <button
                type="button"
                onClick={onClearAllAndBrowse}
                className="flex items-center gap-1.5 rounded-lg bg-slate-900/80 backdrop-blur-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-950/80 hover:border-rose-700 shadow-lg transition-all"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Upload Different File
              </button>
            </div>
          </div>
        ) : (
          <>
            <motion.div
              animate={isDragging ? { scale: 1.08 } : { scale: 1 }}
              className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-800"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-7 w-7 text-slate-300"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 7.5m0 0L7.5 12m4.5-4.5v13.5"
                />
              </svg>
            </motion.div>
            <p className="text-sm font-medium text-slate-200">
              Drag &amp; drop packaging artwork here
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Select single or multiple files (PNG or JPEG, up to 15MB each)
            </p>
            <button
              type="button"
              onClick={handleBrowseClick}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 shadow-md shadow-blue-600/20 transition-all"
            >
              Select files from computer
            </button>
          </>
        )}
      </motion.div>

      {error && (
        <p className="mt-2 text-sm text-rose-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

