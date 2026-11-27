import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const STATUS_STYLES = {
  PASS: "text-emerald-400 border-emerald-500/40",
  FAIL: "text-rose-400 border-rose-500/40",
  INFO: "text-sky-400 border-sky-500/40",
};

export default function ComplianceReport({ elements = [], selectedElement, onSelectElement, dpi }) {
  const [openIndex, setOpenIndex] = useState(null);

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
      <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
        <span>Statutory audit findings</span>
        <span>DPI: {dpi}</span>
      </div>

      <ul className="space-y-2">
        {elements.map((el, index) => {
          const isOpen = openIndex === index;
          const isSelected = selectedElement && selectedElement.type === el.type;
          return (
            <li
              key={`${el.type}-${index}`}
              className={`rounded-lg border p-3 transition-colors ${STATUS_STYLES[el.status] || STATUS_STYLES.INFO} ${
                isSelected ? "ring-1 ring-white/30" : ""
              }`}
            >
              <button
                type="button"
                className="flex w-full items-center justify-between text-left"
                onClick={() => {
                  setOpenIndex(isOpen ? null : index);
                  onSelectElement?.(el);
                }}
              >
                <div>
                  <p className="text-sm font-medium text-slate-100">{el.type}</p>
                  <p className="text-xs text-slate-400">{el.extracted_text || "No text detected"}</p>
                </div>
                <span className="text-xs font-semibold">{el.status}</span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && el.violation_reason && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <p className="mt-2 border-t border-white/10 pt-2 text-xs text-slate-300">
                      {el.violation_reason}
                    </p>
                    {el.font_height_mm !== undefined && el.required_height_mm !== null && (
                      <p className="mt-1 text-xs text-slate-500">
                        Measured: {el.font_height_mm}mm · Required: {el.required_height_mm}mm
                      </p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
