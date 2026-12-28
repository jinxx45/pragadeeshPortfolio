"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { resume } from "./data";

export function DownloadIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M8 2.5v7.5M4.8 7L8 10.2 11.2 7M3 13.2h10" />
    </svg>
  );
}

// Pages are images because phone browsers can't show a PDF inside a page reliably.
export default function ResumeView() {
  const reduce = useReducedMotion();
  const [zoom, setZoom] = useState(false);
  return (
    <div className="p-6 md:p-7">
      <h3 className="title text-[2.4rem] md:text-[3rem] pb-1 pr-12">Resume</h3>
      <div className="mt-4 flex flex-wrap gap-2">
        <a
          href={resume.pdf}
          download
          className="inline-flex items-center gap-2 rounded-full bg-[var(--bone)] text-black px-4 py-2 text-sm font-medium hover:bg-[var(--signal)] transition-colors"
        >
          <DownloadIcon />
          Download PDF
        </a>
        <a
          href={resume.pdf}
          target="_blank"
          rel="noreferrer"
          className="rounded-full border border-[var(--panel-edge)] px-4 py-2 text-sm hover:border-[var(--bone)] transition-colors"
        >
          Open in new tab
        </a>
        <button
          type="button"
          onClick={() => setZoom((z) => !z)}
          className="rounded-full border border-[var(--panel-edge)] px-4 py-2 text-sm hover:border-[var(--bone)] transition-colors"
        >
          {zoom ? "Zoom out" : "Zoom in"}
        </button>
      </div>
      <div className="mt-6 overflow-x-auto" style={{ perspective: 1400 }}>
        <div className="space-y-4" style={{ width: zoom ? "200%" : "100%" }}>
          {resume.pages.map((src, i) => (
            <motion.img
              key={src}
              src={src}
              alt={`Resume, page ${i + 1} of ${resume.pages.length}. Download the PDF for selectable text.`}
              width={resume.width}
              height={resume.height}
              onClick={() => setZoom((z) => !z)}
              className={`block w-full h-auto rounded-lg bg-white ${zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`}
              style={{ transformOrigin: "50% 0%" }}
              initial={reduce ? false : { opacity: 0, rotateX: -28, y: 50 }}
              animate={{ opacity: 1, rotateX: 0, y: 0 }}
              transition={{ duration: 0.8, delay: 0.12 + i * 0.12, ease: [0.16, 1, 0.3, 1] }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
