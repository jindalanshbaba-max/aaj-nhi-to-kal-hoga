import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Star } from 'lucide-react';
import type { Handedness, PageData } from '../types/board';
import { renderPageBitmap } from '../utils/drawing';

interface SlideScrubberRailProps {
  pages: PageData[];
  curIndex: number;
  imgCache: Map<string, HTMLImageElement>;
  handedness: Handedness;
  sidebarOpen: boolean;
  drawingActive: boolean;
  isDarkBoard?: boolean;
  onSelectPage: (idx: number) => void;
  onPrevPage: () => void;
  onNextPage: () => void;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

const ScrubberMiniThumb: React.FC<{
  page: PageData;
  imgCache: Map<string, HTMLImageElement>;
}> = ({ page, imgCache }) => {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    void renderPageBitmap(page, 132, imgCache).then((canvas) => {
      if (cancelled || !hostRef.current) return;
      canvas.className = 'w-full h-full object-contain block pointer-events-none';
      hostRef.current.innerHTML = '';
      hostRef.current.appendChild(canvas);
    });
    return () => {
      cancelled = true;
    };
  }, [page, page.strokes, page.images, page.texts, page.template, page.darkPdf, imgCache]);

  return (
    <div
      ref={hostRef}
      className="w-[108px] h-[64px] rounded-lg bg-[#0f172a] overflow-hidden flex items-center justify-center text-[10px] text-[#64748b] border border-white/10"
    >
      ...
    </div>
  );
};

export const SlideScrubberRail: React.FC<SlideScrubberRailProps> = ({
  pages,
  curIndex,
  imgCache,
  handedness,
  sidebarOpen,
  drawingActive,
  isDarkBoard = false,
  onSelectPage,
  onPrevPage,
  onNextPage,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [scrubbing, setScrubbing] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const total = pages.length;
  if (total <= 1) return null;

  const activePreviewIdx = hoverIdx !== null ? hoverIdx : scrubbing ? curIndex : null;
  const displayIdx = activePreviewIdx !== null ? activePreviewIdx : curIndex;
  const pct = total > 1 ? (displayIdx / (total - 1)) * 100 : 0;

  const indexFromClientY = (clientY: number) => {
    const el = trackRef.current;
    if (!el) return curIndex;
    const rect = el.getBoundingClientRect();
    const ratio = clamp((clientY - rect.top) / Math.max(1, rect.height), 0, 1);
    return clamp(Math.round(ratio * (total - 1)), 0, total - 1);
  };

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setScrubbing(true);
    const idx = indexFromClientY(e.clientY);
    setHoverIdx(idx);
    if (idx !== curIndex) onSelectPage(idx);
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const idx = indexFromClientY(e.clientY);
    if (scrubbing) {
      e.preventDefault();
      setHoverIdx(idx);
      if (idx !== curIndex) onSelectPage(idx);
    } else if (e.pointerType === 'mouse') {
      setHoverIdx(idx);
    }
  };

  const handleTrackPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scrubbing) {
      e.stopPropagation();
      setScrubbing(false);
    }
    if (e.pointerType !== 'mouse') {
      setHoverIdx(null);
    }
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
  };

  const visibilityClass = sidebarOpen
    ? 'opacity-0 pointer-events-none'
    : drawingActive
    ? 'opacity-15 pointer-events-none'
    : scrubbing || hoverIdx !== null
    ? 'opacity-100 pointer-events-auto'
    : 'opacity-50 hover:opacity-100 pointer-events-auto';

  const previewPage = activePreviewIdx !== null ? pages[activePreviewIdx] : null;
  const previewPct =
    activePreviewIdx !== null && total > 1 ? (activePreviewIdx / (total - 1)) * 100 : pct;

  return (
    <div
      className={`fixed top-1/2 -translate-y-1/2 z-30 flex items-center transition-opacity duration-200 select-none ${
        handedness === 'left' ? 'left-2' : 'right-2'
      } ${visibilityClass}`}
    >
      {/* Floating Slide Thumbnail & Stats Preview Bubble */}
      {previewPage && activePreviewIdx !== null && (
        <div
          style={{ top: `${clamp(previewPct, 8, 92)}%` }}
          className={`absolute -translate-y-1/2 pointer-events-none z-40 rounded-2xl border-2 border-[#334155] bg-[#161c26]/96 backdrop-blur-xl p-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.7)] ${
            handedness === 'left' ? 'left-11' : 'right-11'
          }`}
        >
          <ScrubberMiniThumb page={previewPage} imgCache={imgCache} />
          <div className="mt-1 px-0.5 flex items-center justify-between gap-1.5 text-[10px] font-extrabold">
            <span className="font-mono-num text-[#7fe3ff]">
              {activePreviewIdx + 1}/{total}
            </span>
            <div className="flex items-center gap-1">
              {previewPage.pollStats && (
                <span className="text-[#6ee7b7] font-mono-num">
                  {previewPage.pollStats.rightPct}%
                </span>
              )}
              {previewPage.starred && <Star className="w-2.5 h-2.5 fill-[#facc15] text-[#facc15]" />}
            </div>
          </div>
        </div>
      )}

      {/* Vertical Note 3 Adaptive Glass / Ceramic Scrubber Capsule */}
      <div
        className={`${
          isDarkBoard ? 'n3-dock-shell-dark' : 'n3-ceramic-bar'
        } rounded-full py-1 px-0.5 flex flex-col items-center gap-0.5 shadow-[0_10px_28px_rgba(0,0,0,0.48)]`}
      >
        <button
          type="button"
          onClick={onPrevPage}
          disabled={curIndex <= 0}
          title="Previous Slide"
          aria-label="Previous slide"
          className={`w-6 h-6 rounded-full disabled:opacity-30 flex items-center justify-center ${
            isDarkBoard ? 'n3-keycap-dark text-slate-100' : 'n3-keycap text-[#0f172a]'
          }`}
        >
          <ChevronUp className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>

        {/* Interactive Scrub Track */}
        <div
          ref={trackRef}
          onPointerDown={handleTrackPointerDown}
          onPointerMove={handleTrackPointerMove}
          onPointerUp={handleTrackPointerUp}
          onPointerCancel={handleTrackPointerUp}
          onPointerLeave={() => {
            if (!scrubbing) setHoverIdx(null);
          }}
          role="slider"
          aria-label="Slide vertical scrubber"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={curIndex + 1}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              onPrevPage();
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              onNextPage();
            }
          }}
          className="relative w-6 h-[min(210px,34vh)] flex items-center justify-center touch-none cursor-ns-resize"
        >
          {/* Recessed Track Groove */}
          <div
            className={`w-1.5 h-full rounded-full border shadow-inner relative ${
              isDarkBoard
                ? 'bg-[#0f172a]/90 border-[#475569]/80'
                : 'bg-[#cbd5e1] border-[#94a3b8]/80'
            }`}
          >
            {/* IMP Star & Poll Dots along track */}
            {total <= 45 &&
              pages.map((p, idx) => {
                if (!p.starred && !p.pollStats) return null;
                const dotPct = (idx / (total - 1)) * 100;
                return (
                  <span
                    key={p.id}
                    style={{ top: `${dotPct}%` }}
                    className={`absolute left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full pointer-events-none ${
                      p.starred ? 'bg-[#eab308]' : 'bg-[#10b981]'
                    }`}
                  />
                );
              })}
          </div>

          {/* Active Thumb Handle */}
          <div
            style={{ top: `${pct}%` }}
            className={`absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_2px_8px_rgba(2,132,199,0.55)] pointer-events-none transition-[transform] duration-100 ${
              scrubbing
                ? 'w-5 h-5 bg-[#0ea5e9] scale-110'
                : 'w-4 h-3.5 bg-gradient-to-b from-[#38bdf8] to-[#0284c7]'
            }`}
          />
        </div>

        <span
          className={`font-mono-num text-[9.5px] font-extrabold leading-none px-0.5 ${
            isDarkBoard ? 'text-slate-100' : 'text-[#1e293b]'
          }`}
        >
          {curIndex + 1}
        </span>

        <button
          type="button"
          onClick={onNextPage}
          disabled={curIndex >= total - 1}
          title="Next Slide"
          aria-label="Next slide"
          className={`w-6 h-6 rounded-full disabled:opacity-30 flex items-center justify-center ${
            isDarkBoard ? 'n3-keycap-dark text-slate-100' : 'n3-keycap text-[#0f172a]'
          }`}
        >
          <ChevronDown className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
};
