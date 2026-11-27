import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

const STATUS_COLORS = {
  PASS: "#10b981", // emerald-500
  FAIL: "#f43f5e", // rose-500
  INFO: "#38bdf8", // sky-400
};

/**
 * CanvasOverlay
 * -------------
 * Renders the source image with an absolutely-positioned SVG overlay of
 * color-coded bounding boxes on top. Boxes are drawn in image-pixel space
 * and rescaled to the rendered image size via a ResizeObserver, so the
 * overlay stays aligned across responsive layouts.
 *
 * Props:
 *  - imageUrl: string
 *  - elements: Array<{ type, bbox: [x,y,w,h], status, extracted_text, violation_reason }>
 *  - onSelectElement(element): optional click handler for a box
 *  - naturalWidth / naturalHeight: pixel dimensions the bbox coordinates are expressed in
 */
export default function CanvasOverlay({
  imageUrl,
  elements = [],
  onSelectElement,
  naturalWidth,
  naturalHeight,
}) {
  const containerRef = useRef(null);
  const [renderSize, setRenderSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!containerRef.current) return undefined;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setRenderSize({ width, height });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const scaleX = naturalWidth ? renderSize.width / naturalWidth : 1;
  const scaleY = naturalHeight ? renderSize.height / naturalHeight : 1;

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden rounded-2xl bg-black/30"
      style={{ aspectRatio: naturalWidth && naturalHeight ? `${naturalWidth} / ${naturalHeight}` : "4 / 3" }}
    >
      <img
        src={imageUrl}
        alt="Scanned label with compliance overlay"
        className="absolute inset-0 h-full w-full object-contain select-none"
        draggable={false}
      />

      <svg
        className="absolute inset-0 h-full w-full"
        preserveAspectRatio="none"
        viewBox={`0 0 ${renderSize.width || 1} ${renderSize.height || 1}`}
      >
        {elements.map((el, index) => {
          const [x, y, w, h] = el.bbox || [];
          if ([x, y, w, h].some((v) => v === undefined)) return null;

          const color = STATUS_COLORS[el.status] || STATUS_COLORS.INFO;
          const rx = x * scaleX;
          const ry = y * scaleY;
          const rw = w * scaleX;
          const rh = h * scaleY;

          return (
            <g key={`${el.type}-${index}`}>
              <motion.rect
                x={rx}
                y={ry}
                width={rw}
                height={rh}
                fill="transparent"
                stroke={color}
                strokeWidth={2}
                rx={4}
                className="cursor-pointer"
                onClick={() => onSelectElement?.(el)}
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.5, delay: index * 0.15, ease: "easeOut" }}
              />
              <motion.foreignObject
                x={rx}
                y={Math.max(ry - 22, 0)}
                width={Math.max(rw, 90)}
                height={20}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.15 + 0.15 }}
              >
                <div
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold text-white"
                  style={{ backgroundColor: color }}
                >
                  {el.type} · {el.status}
                </div>
              </motion.foreignObject>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
