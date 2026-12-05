import React, { useEffect, useRef, useState } from 'react';
import {
  Atom,
  BarChart3,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eraser,
  GripVertical,
  Highlighter,
  LayoutGrid,
  LineChart,
  Maximize2,
  Minus,
  Moon,
  MoreHorizontal,
  Pipette,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import {
  isDarkBoardTemplate,
  PRESET_COLORS,
  type BoardTemplate,
  type BrushType,
  type EraserMode,
  type Handedness,
  type PageData,
  type ShapeType,
  type ToolType,
} from '../types/board';
import { renderPageBitmap } from '../utils/drawing';
import {
  N3BrushThumb,
  N3EraserIcon,
  N3HandIcon,
  N3LaserIcon,
  N3LassoIcon,
  N3LockIcon,
  N3MaxAreaIcon,
  N3NewSlideIcon,
  N3PenIcon,
  N3RedoIcon,
  N3SelectIcon,
  N3ShapesDockIcon,
  N3ShapeTileIcon,
  N3SlidesIcon,
  N3SnipIcon,
  N3StarImpIcon,
  N3TextAIcon,
  N3ToolboxIcon,
  N3UndoIcon,
  N3ZoomIcon,
} from './Note3Icons';
import { SlideScrubberRail } from './SlideScrubberRail';

export interface QuickPenPreset {
  color: string;
  width: number;
  brush: BrushType;
}

interface FloatingDockProps {
  hasPages: boolean;
  curIndex: number;
  totalPages: number;
  currentTemplate: BoardTemplate;
  isPdfPage: boolean;
  isDarkPdf: boolean;
  currentStarred: boolean;
  zoom: number;
  canUndo: boolean;
  canRedo: boolean;
  tool: ToolType;
  brushType: BrushType;
  shapeType: ShapeType;
  color: string;
  brushSize: number;
  eraserMode: EraserMode;
  eraserSize: number;
  quickPens: [QuickPenPreset, QuickPenPreset];
  activeQuickPen: 0 | 1;
  tvMode: boolean;
  treasureOpen: boolean;
  handedness: Handedness;
  sidebarOpen: boolean;
  drawingActive?: boolean;
  onSelectTool: (t: ToolType) => void;
  onSelectBrush: (b: BrushType) => void;
  onSelectShape: (s: ShapeType) => void;
  onSelectColor: (c: string) => void;
  onBrushSizeChange: (n: number) => void;
  onSelectEraserMode: (m: EraserMode) => void;
  onEraserSizeChange: (n: number) => void;
  onSelectQuickPen: (idx: 0 | 1) => void;
  onClearInkOnly: () => void;
  onOpenColorPicker: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onAskClear: () => void;
  onTogglePoll: () => void;
  onToggleDarkPdf: () => void;
  onToggleStarPage: () => void;
  onOpenSlidesGrid: () => void;
  onToggleSlidesDrawer: () => void;
  onToggleTreasure: () => void;
  onToggleTvMode: () => void;
  onOpenLab: (tab: 'graph' | 'periodic') => void;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onFitZoom: () => void;
  onPrevPage: () => void;
  onNextPage: () => void;
  onAddPageMatching: () => void;
  smartInkOn: boolean;
  onToggleSmartInk: (v: boolean) => void;
  pages?: PageData[];
  imgCache?: Map<string, HTMLImageElement>;
  onSelectPage?: (idx: number) => void;
  canvasLocked?: boolean;
  onToggleCanvasLock?: () => void;
}

const FilmstripThumb: React.FC<{
  page: PageData;
  imgCache: Map<string, HTMLImageElement>;
}> = ({ page, imgCache }) => {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    void renderPageBitmap(page, 144, imgCache).then((canvas) => {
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
      className="w-[104px] h-[62px] rounded-md bg-[#111827] overflow-hidden flex items-center justify-center text-[10px] text-[#64748b]"
    >
      ...
    </div>
  );
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

const POPOVER_SHAPE_LIST: Array<{ id: ShapeType; label: string }> = [
  { id: 'circle', label: 'Circle' },
  { id: 'oval', label: 'Oval' },
  { id: 'rect', label: 'Rect' },
  { id: 'tri', label: 'Triangle' },
  { id: 'rightTri', label: 'Right △' },
  { id: 'line', label: 'Line' },
  { id: 'dashedLine', label: 'Dashed' },
  { id: 'arrow', label: 'Arrow' },
  { id: 'axesNum', label: 'Axes' },
  { id: 'cube3d', label: 'Cube' },
  { id: 'cylinder3d', label: 'Cylinder' },
  { id: 'cone3d', label: 'Cone' },
];

export const FloatingDock: React.FC<FloatingDockProps> = ({
  hasPages,
  curIndex,
  totalPages,
  currentTemplate,
  isPdfPage,
  isDarkPdf,
  currentStarred,
  zoom,
  canUndo,
  canRedo,
  tool,
  brushType,
  shapeType,
  color,
  brushSize,
  eraserMode,
  eraserSize,
  quickPens,
  activeQuickPen,
  tvMode,
  treasureOpen,
  handedness,
  sidebarOpen,
  drawingActive = false,
  onSelectTool,
  onSelectBrush,
  onSelectShape,
  onSelectColor,
  onBrushSizeChange,
  onSelectEraserMode,
  onEraserSizeChange,
  onSelectQuickPen,
  onClearInkOnly,
  onOpenColorPicker,
  onUndo,
  onRedo,
  onAskClear,
  onTogglePoll,
  onToggleDarkPdf,
  onToggleStarPage,
  onOpenSlidesGrid,
  onToggleSlidesDrawer,
  onToggleTreasure,
  onToggleTvMode,
  onOpenLab,
  onZoomOut,
  onZoomIn,
  onFitZoom,
  onPrevPage,
  onNextPage,
  onAddPageMatching,
  smartInkOn,
  onToggleSmartInk,
  pages = [],
  imgCache,
  onSelectPage,
  canvasLocked = false,
  onToggleCanvasLock,
}) => {
  const [dockOpen, setDockOpen] = useState(false);
  const [dockMinimized, setDockMinimized] = useState(false);
  const [popoverMinimized, setPopoverMinimized] = useState(false);
  const [filmstripOpen, setFilmstripOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [cleanDockMode, setCleanDockMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('atk_clean_dock_mode') === 'true';
    } catch {
      return false;
    }
  });
  const [sPenStripOpen, setSPenStripOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem('atk_spen_strip_open') !== 'false';
    } catch {
      return true;
    }
  });
  const [fabPos, setFabPos] = useState<{ left: number; top: number } | null>(null);
  const fabWrapRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef(false);
  const localImgCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const effectiveImgCache = imgCache || localImgCacheRef.current;

  const toggleCleanDockMode = () => {
    setCleanDockMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('atk_clean_dock_mode', String(next));
      } catch {
        // ignore
      }
      return next;
    });
    setMoreMenuOpen(false);
  };

  const toggleSPenStrip = () => {
    setSPenStripOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('atk_spen_strip_open', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    const handleResize = () => {
      setFabPos((prev) => {
        if (!prev) return null;
        return {
          left: clamp(prev.left, 10, window.innerWidth - 260),
          top: clamp(prev.top, 60, window.innerHeight - 60),
        };
      });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (drawingActive && dockOpen && !popoverMinimized) {
      setPopoverMinimized(true);
    }
    if (drawingActive && moreMenuOpen) {
      setMoreMenuOpen(false);
    }
  }, [drawingActive, dockOpen, popoverMinimized, moreMenuOpen]);

  const startBarDrag = (e: React.PointerEvent<HTMLElement>) => {
    e.preventDefault();
    const wrap = fabWrapRef.current;
    if (!wrap) return;
    const sx = e.clientX;
    const sy = e.clientY;
    const rect = wrap.getBoundingClientRect();
    dragRef.current = false;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    const mv = (ev: PointerEvent) => {
      const dx = ev.clientX - sx;
      const dy = ev.clientY - sy;
      if (!dragRef.current && Math.hypot(dx, dy) < 8) return;
      dragRef.current = true;
      setFabPos({
        left: clamp(rect.left + dx, 10, window.innerWidth - rect.width - 10),
        top: clamp(rect.top + dy, 60, window.innerHeight - rect.height - 10),
      });
    };

    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (!dragRef.current && !dockMinimized) {
        setDockOpen((o) => !o);
        setMoreMenuOpen(false);
        setPopoverMinimized(false);
      }
    };

    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const openBelow = fabPos ? fabPos.top < window.innerHeight * 0.48 : false;
  const fabCenterX = fabPos
    ? fabPos.left + 190
    : typeof window !== 'undefined'
    ? window.innerWidth / 2
    : 720;
  const dockShiftX =
    typeof window !== 'undefined'
      ? fabCenterX < 215
        ? Math.min(200, 215 - fabCenterX)
        : fabCenterX > window.innerWidth - 215
        ? -Math.min(200, fabCenterX - (window.innerWidth - 215))
        : 0
      : 0;

  const ghostClass = sidebarOpen
    ? 'opacity-0 pointer-events-none'
    : drawingActive
    ? 'opacity-20 pointer-events-none'
    : 'opacity-100';

  const popoverTitle =
    tool === 'eraser'
      ? 'Eraser Options'
      : tool === 'shape'
      ? 'Shapes & Geometry'
      : 'Hard-Tipped Pen & Brushes';

  const minimizedPopoverLabel =
    tool === 'eraser'
      ? eraserMode === 'stroke'
        ? 'Stroke Eraser'
        : `Area Eraser · ${eraserSize}px`
      : tool === 'shape'
      ? `Shape: ${shapeType}`
      : `Pen · ${brushSize}px`;

  const isDarkBoard = isDarkBoardTemplate(currentTemplate);
  const barShellClass = isDarkBoard
    ? 'n3-dock-shell-dark text-slate-100'
    : 'n3-ceramic-bar text-[#0f172a]';
  const keycapClass = isDarkBoard
    ? 'n3-keycap-dark text-slate-100'
    : 'n3-keycap text-[#0f172a]';
  const dividerClass = isDarkBoard ? 'bg-slate-500/45' : 'bg-[#94a3b8]/60';
  const subtleIconText = isDarkBoard
    ? 'text-slate-300 hover:text-white hover:bg-white/10'
    : 'text-[#475569] hover:text-[#0f172a] hover:bg-white/80';

  const activeTabClass = isDarkBoard
    ? '-translate-y-1.5 bg-gradient-to-b from-[#334155] to-[#1e293b] border-2 border-[#38bdf8] border-b-[3px] border-b-[#0284c7] text-white shadow-[0_-4px_14px_rgba(56,189,248,0.45),0_0_12px_rgba(56,189,248,0.3)] rounded-t-xl rounded-b-lg z-10'
    : '-translate-y-1.5 bg-gradient-to-b from-white to-[#e8f3fc] border-2 border-[#0284c7] border-b-[3px] border-b-[#0369a1] text-[#0f172a] shadow-[0_-4px_14px_rgba(2,132,199,0.42),0_0_10px_rgba(56,189,248,0.28)] rounded-t-xl rounded-b-lg z-10';
  const idleTabClass = `${keycapClass} rounded-xl`;

  // ZONE 1: Bottom-Left Adaptive Note 3 Utility Island
  const leftUtilityIsland = hasPages && (
    <div
      className={`pointer-events-auto h-11 flex items-center gap-1 ${barShellClass} rounded-2xl px-1.5 shrink-0 ${
        !fabPos
          ? handedness === 'left'
            ? 'order-3 min-[960px]:order-3 min-[960px]:justify-self-end'
            : 'order-2 min-[960px]:order-1 min-[960px]:justify-self-start'
          : handedness === 'left'
          ? 'order-2'
          : 'order-1'
      }`}
    >
      <button
        type="button"
        onClick={onToggleSlidesDrawer}
        title="Slides & PDF Drawer"
        aria-label="Slides drawer"
        className={`${keycapClass} h-8 px-1.5 sm:px-2 rounded-xl flex items-center gap-1.5 text-[11px] font-bold whitespace-nowrap shrink-0`}
      >
        <N3SlidesIcon className="w-5 h-5" />
        <span className="hidden 2xl:inline">Slides</span>
      </button>

      <button
        type="button"
        onClick={onToggleTreasure}
        title="Treasure Box (Science Diagrams, Instruments, Tools, Themes)"
        aria-label="Open Treasure Box"
        className={`h-8 px-1.5 sm:px-2 rounded-xl flex items-center gap-1.5 text-[11px] font-extrabold transition-all whitespace-nowrap shrink-0 ${
          treasureOpen
            ? 'bg-gradient-to-b from-[#0ea5e9] to-[#0284c7] border border-[#7dd3fc] border-b-[2.5px] border-b-[#0369a1] text-white shadow-[0_0_12px_rgba(56,189,248,0.45)]'
            : keycapClass
        }`}
      >
        <N3ToolboxIcon className="w-5 h-5" />
        <span className="hidden xl:inline">Treasure</span>
      </button>

      <button
        type="button"
        onClick={onToggleTvMode}
        title={tvMode ? 'Show Top Header' : 'Hide Top Header (Max Writing Area)'}
        aria-label={tvMode ? 'Show header' : 'Hide header'}
        className={`h-8 px-1.5 sm:px-2 rounded-xl flex items-center gap-1 text-[11px] font-bold transition-all whitespace-nowrap shrink-0 ${
          tvMode
            ? 'bg-gradient-to-b from-[#22c55e] to-[#16a34a] border border-[#86efac] border-b-[2.5px] border-b-[#15803d] text-white shadow-[0_0_12px_rgba(34,197,94,0.4)]'
            : keycapClass
        }`}
      >
        <N3MaxAreaIcon className="w-5 h-5" active={tvMode} />
        <span className="hidden 2xl:inline">{tvMode ? 'Header' : 'Max Area'}</span>
      </button>
    </div>
  );

  // ZONE 3: Bottom-Right Note 3 Ceramic Slide Nav + Filmstrip Peek + IMP + Add Slide + Zoom
  const rightSlideIsland = hasPages && (
    <div
      className={`pointer-events-auto relative flex flex-col shrink-0 ${
        handedness === 'left' ? 'items-start' : 'items-end'
      } ${
        !fabPos
          ? handedness === 'left'
            ? 'order-2 min-[960px]:order-1 min-[960px]:justify-self-start'
            : 'order-3 min-[960px]:order-3 min-[960px]:justify-self-end'
          : handedness === 'left'
          ? 'order-1'
          : 'order-2'
      }`}
    >
      {/* Floating Slide Filmstrip Peek */}
      {filmstripOpen && pages.length > 0 && (
        <div
          className={`absolute bottom-[54px] z-[60] w-[min(520px,calc(100vw-20px))] rounded-2xl overflow-hidden border-2 border-[#334155] bg-[#161c26]/96 backdrop-blur-xl shadow-[0_20px_54px_rgba(0,0,0,0.72)] ${
            handedness === 'left' ? 'left-0' : 'right-0'
          }`}
        >
          <div className="px-3 py-1.5 bg-gradient-to-b from-[#364154] to-[#262f3f] border-b border-white/[0.12] flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold text-white">
              Slide Filmstrip · {curIndex + 1} / {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setFilmstripOpen(false);
                  onOpenSlidesGrid();
                }}
                className="h-6 px-2 rounded-md bg-[#0284c7] hover:bg-[#0ea5e9] text-white text-[10.5px] font-extrabold flex items-center gap-1"
              >
                <LayoutGrid className="w-3 h-3" />
                <span>Full Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setFilmstripOpen(false)}
                aria-label="Close filmstrip"
                className="w-6 h-6 rounded-md bg-white/10 hover:bg-white/20 text-white flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-2 flex items-center gap-2 overflow-x-auto n3-filmstrip-scroll">
            {pages.map((p, idx) => {
              const active = idx === curIndex;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onSelectPage?.(idx);
                    setFilmstripOpen(false);
                  }}
                  className={`n3-tap-pop shrink-0 rounded-xl p-1 border transition-all text-left relative ${
                    active
                      ? 'bg-[#1c3247] border-[#38bdf8] ring-2 ring-[#38bdf8]/45'
                      : 'bg-[#1e2636] border-white/[0.1] hover:border-white/30'
                  }`}
                >
                  <FilmstripThumb page={p} imgCache={effectiveImgCache} />
                  <div className="mt-1 px-0.5 flex items-center justify-between gap-1 text-[10px] font-bold">
                    <span className={active ? 'text-[#7fe3ff]' : 'text-[#cbd5e1]'}>
                      #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      {p.pollStats && (
                        <span className="px-1 rounded bg-[#10d47a]/20 text-[#6ee7b7] text-[9px] font-extrabold">
                          {p.pollStats.rightPct}%
                        </span>
                      )}
                      {p.starred && <Star className="w-2.5 h-2.5 fill-[#facc15] text-[#facc15]" />}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className={`h-11 flex items-center gap-0.5 ${barShellClass} rounded-2xl px-1`}>
        <button
          type="button"
          onClick={onAddPageMatching}
          aria-label="Add new slide"
          title="New Slide (+)"
          className={`${keycapClass} w-8 h-8 rounded-xl flex items-center justify-center shrink-0`}
        >
          <N3NewSlideIcon className="w-5 h-5" />
        </button>

        <button
          type="button"
          disabled={curIndex <= 0}
          onClick={onPrevPage}
          aria-label="Previous slide"
          className={`${keycapClass} w-6 sm:w-7 h-8 rounded-lg disabled:opacity-30 flex items-center justify-center shrink-0`}
        >
          <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
        </button>

        <button
          type="button"
          onClick={() => (pages.length > 0 && onSelectPage ? setFilmstripOpen((v) => !v) : onOpenSlidesGrid())}
          title="Slide Filmstrip & Overview"
          className={`h-8 px-1.5 rounded-lg font-mono-num text-[11px] font-extrabold flex items-center gap-1 transition-all whitespace-nowrap shrink-0 ${
            filmstripOpen
              ? 'bg-gradient-to-b from-[#0ea5e9] to-[#0284c7] border border-[#7dd3fc] border-b-[2.5px] border-b-[#0369a1] text-white shadow-[0_0_12px_rgba(56,189,248,0.45)]'
              : keycapClass
          }`}
        >
          <LayoutGrid className={`w-3.5 h-3.5 ${filmstripOpen ? 'text-white' : 'text-[#38bdf8]'}`} />
          <span>
            {curIndex + 1}/{totalPages}
          </span>
        </button>

        <button
          type="button"
          disabled={curIndex >= totalPages - 1}
          onClick={onNextPage}
          aria-label="Next slide"
          className={`${keycapClass} w-6 sm:w-7 h-8 rounded-lg disabled:opacity-30 flex items-center justify-center shrink-0`}
        >
          <ChevronRight className="w-4 h-4 stroke-[2.5]" />
        </button>

        <button
          type="button"
          onClick={onToggleStarPage}
          title={currentStarred ? 'Remove IMP ★' : 'Mark slide IMP ★'}
          aria-label={currentStarred ? 'Unmark slide IMP' : 'Mark slide IMP'}
          className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all shrink-0 ${
            currentStarred
              ? 'bg-gradient-to-b from-[#fef08a] to-[#fde047] border border-[#facc15] border-b-[2.5px] border-b-[#ca8a04] shadow-[0_0_12px_rgba(250,204,21,0.45)]'
              : keycapClass
          }`}
        >
          <N3StarImpIcon className="w-5 h-5" active={currentStarred} />
        </button>

        <span aria-hidden="true" className={`w-px h-5 ${dividerClass} mx-0.5 shrink-0`} />

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onZoomOut}
            title="Zoom Out"
            aria-label="Zoom out"
            className={`${keycapClass} w-7 h-8 rounded-lg flex items-center justify-center`}
          >
            <N3ZoomIcon dir="out" className="w-4.5 h-4.5" />
          </button>
          <button
            type="button"
            onClick={onFitZoom}
            title={`Zoom Full Page (${Math.round(zoom * 100)}%)`}
            aria-label="Zoom full page"
            className={`${keycapClass} flex h-8 px-1.5 rounded-lg font-mono-num text-[10.5px] font-extrabold items-center justify-center gap-0.5 whitespace-nowrap`}
          >
            <Maximize2 className="w-3 h-3 text-[#38bdf8] shrink-0" />
            <span>Full</span>
            <span className="hidden xl:inline text-[9.5px] opacity-75">
              {Math.round(zoom * 100)}%
            </span>
          </button>
          <button
            type="button"
            onClick={onZoomIn}
            title="Zoom In"
            aria-label="Zoom in"
            className={`${keycapClass} w-7 h-8 rounded-lg flex items-center justify-center`}
          >
            <N3ZoomIcon dir="in" className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>
    </div>
  );

  const centerDockNode = hasPages && (
    <div
      ref={fabWrapRef}
      style={
        fabPos
          ? { left: `${fabPos.left}px`, top: `${fabPos.top}px`, bottom: 'auto', transform: 'none' }
          : undefined
      }
      className={
        fabPos
          ? `fixed z-50 flex items-center touch-none transition-opacity duration-200 ${ghostClass}`
          : 'relative pointer-events-auto flex items-center touch-none shrink-0 max-w-full order-1 min-[960px]:order-2 min-[960px]:justify-self-center'
      }
    >
          {/* Minimized Popover Chip */}
          {!dockMinimized && dockOpen && popoverMinimized && (
            <div
              style={{
                transform: 'translateX(-50%)',
                ...(openBelow ? { top: '56px', bottom: 'auto' } : { bottom: '56px', top: 'auto' }),
              }}
              className="absolute left-1/2 flex items-center gap-1.5 bg-[#252c38] border-2 border-[#38bdf8] rounded-full px-2.5 py-1 shadow-2xl whitespace-nowrap"
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/80"
                style={{ backgroundColor: tool === 'eraser' ? '#94a3b8' : color }}
              />
              <span className="text-[11px] font-bold text-white">{minimizedPopoverLabel}</span>
              <button
                type="button"
                onClick={() => setPopoverMinimized(false)}
                title="Expand options"
                className="h-6 px-2 rounded-full bg-[#0284c7] hover:bg-[#0369a1] text-white text-[10px] font-bold flex items-center gap-1"
              >
                <Maximize2 className="w-3 h-3" />
                <span>Open</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDockOpen(false);
                  setPopoverMinimized(false);
                }}
                aria-label="Close popover"
                className="w-6 h-6 rounded-full hover:bg-white/10 text-[#cbd5e1] hover:text-white flex items-center justify-center"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Note 3 Framed Popover Panel (Charcoal Titlebar + Pearl Tray + Dark Swatch Matrix) */}
          {!dockMinimized && dockOpen && !popoverMinimized && (
            <div
              style={{
                transform: `translateX(calc(-50% + ${dockShiftX}px))`,
                ...(openBelow ? { top: '56px', bottom: 'auto' } : { bottom: '56px', top: 'auto' }),
              }}
              className="absolute left-1/2 w-[420px] max-w-[95vw] rounded-2xl overflow-hidden border-2 border-[#334155] shadow-[0_24px_60px_rgba(0,0,0,0.72),0_0_0_1px_rgba(56,189,248,0.2)] bg-[#eef4f9]"
            >
              {/* Note 3 Dark Charcoal Window Titlebar */}
              <div className="bg-gradient-to-r from-[#2c3442] to-[#1e2530] px-3 py-1.5 flex items-center justify-between gap-2 border-b border-[#0f172a]">
                <span className="text-xs font-extrabold tracking-wide text-white truncate">
                  {popoverTitle}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleCleanDockMode}
                    title={
                      cleanDockMode
                        ? 'Switch to Full Studio Toolbar'
                        : 'Switch to Clean Teaching Mode (essential tools only)'
                    }
                    className={`h-6 px-2 rounded text-[10px] font-extrabold flex items-center gap-1 transition-colors ${
                      cleanDockMode
                        ? 'bg-[#0284c7] text-white'
                        : 'bg-white/10 hover:bg-white/20 text-[#cbd5e1] hover:text-white'
                    }`}
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>{cleanDockMode ? 'Clean Bar' : 'Full Bar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPopoverMinimized(true)}
                    title="Minimize panel while keeping it active"
                    aria-label="Minimize tool options"
                    className="w-6 h-6 rounded bg-white/10 hover:bg-white/20 text-white flex items-center justify-center"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDockOpen(false)}
                    title="Close panel"
                    aria-label="Close tool options"
                    className="w-6 h-6 rounded bg-white/15 hover:bg-[#ef4444] text-white flex items-center justify-center transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {tool === 'eraser' ? (
                <div className="p-3 space-y-3 text-[#0f172a]">
                  {/* Area vs Stroke Eraser Segmented Control */}
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#dce6f0] border border-[#cbd5e1]">
                    <button
                      type="button"
                      onClick={() => onSelectEraserMode('area')}
                      className={`h-9 rounded-lg text-xs font-extrabold transition-colors ${
                        eraserMode === 'area'
                          ? 'bg-[#0284c7] text-white shadow-sm'
                          : 'text-[#334155] hover:bg-white/60'
                      }`}
                    >
                      Area Eraser
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectEraserMode('stroke')}
                      className={`h-9 rounded-lg text-xs font-extrabold transition-colors ${
                        eraserMode === 'stroke'
                          ? 'bg-[#0284c7] text-white shadow-sm'
                          : 'text-[#334155] hover:bg-white/60'
                      }`}
                    >
                      Stroke Eraser (1-Tap)
                    </button>
                  </div>

                  {/* Eraser Radius Slider + Checkered Circle Preview */}
                  <div className="flex items-center gap-2.5 bg-white border border-[#cbd5e1] rounded-xl px-2.5 py-2 shadow-inner">
                    <span className="text-[11px] font-bold text-[#334155] whitespace-nowrap">
                      {eraserMode === 'stroke' ? 'Touch' : 'Size'}
                    </span>
                    <input
                      type="range"
                      min={12}
                      max={120}
                      value={clamp(eraserSize, 12, 120)}
                      onChange={(e) => onEraserSizeChange(Number(e.target.value))}
                      aria-label="Eraser size"
                      className="note3-range flex-1"
                    />
                    <div className="w-9 h-9 rounded-full note3-checker border border-[#94a3b8] flex items-center justify-center shrink-0">
                      <span
                        className="rounded-full border-2 border-[#2563eb] bg-[#93c5fd]/45"
                        style={{
                          width: `${clamp(Math.round(eraserSize * 0.26), 8, 28)}px`,
                          height: `${clamp(Math.round(eraserSize * 0.26), 8, 28)}px`,
                        }}
                      />
                    </div>
                    <span className="font-mono-num text-[11px] font-extrabold text-[#0f172a] min-w-[36px] text-right">
                      {eraserSize}px
                    </span>
                  </div>

                  {/* Clear Ink Only vs Clear Entire Page */}
                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClearInkOnly();
                        setDockOpen(false);
                      }}
                      title="Delete handwritten ink only (keeps images & questions)"
                      className="h-9 px-2.5 rounded-xl bg-white hover:bg-[#e0f2fe] border border-[#94a3b8] text-xs font-extrabold text-[#0369a1] flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <Eraser className="w-3.5 h-3.5" />
                      <span>Clear Ink Only</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onAskClear();
                        setDockOpen(false);
                      }}
                      className="h-9 px-2.5 rounded-xl bg-[#fee2e2] hover:bg-[#fecaca] border border-[#f87171] text-xs font-extrabold text-[#b91c1c] flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear Page</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-2.5 space-y-2 text-[#0f172a]">
                  {/* Two-Pane Note 3 Body: Left Slider+Tools, Right Dark 3x4 Swatch Tray */}
                  <div className="flex items-stretch gap-2.5">
                    {/* LEFT PANE */}
                    <div className="flex-1 min-w-0 flex flex-col gap-2">
                      {/* Quick Pen 1 & Pen 2 + Smart Ink */}
                      <div className="flex items-center gap-1">
                        {quickPens.map((qp, idx) => {
                          const presetIdx = idx as 0 | 1;
                          const active = activeQuickPen === presetIdx && tool === 'pen';
                          return (
                            <button
                              key={presetIdx}
                              type="button"
                              onClick={() => {
                                onSelectQuickPen(presetIdx);
                                if (tool !== 'pen') onSelectTool('pen');
                              }}
                              className={`flex-1 h-7 px-1.5 rounded-lg text-[10.5px] font-extrabold flex items-center justify-center gap-1 transition-all whitespace-nowrap ${
                                active
                                  ? 'bg-gradient-to-b from-[#dbeafe] to-[#bfdbfe] border border-[#0284c7] border-b-[2.5px] border-b-[#0369a1] text-[#0369a1] shadow-sm'
                                  : 'n3-keycap text-[#334155]'
                              }`}
                            >
                              <span
                                className="n3-ink-droplet rounded-full shrink-0"
                                style={{
                                  backgroundColor: qp.color,
                                  width: `${clamp(qp.width * 0.65 + 6, 8, 14)}px`,
                                  height: `${clamp(qp.width * 0.65 + 6, 8, 14)}px`,
                                }}
                              />
                              <span>Pen {presetIdx + 1}</span>
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() => onToggleSmartInk(!smartInkOn)}
                          title="Smart Ink Auto-Shape"
                          aria-label="Toggle Smart Ink"
                          className={`h-7 px-2 rounded-lg flex items-center gap-1 text-[10px] font-extrabold transition-all whitespace-nowrap shrink-0 ${
                            smartInkOn
                              ? 'bg-gradient-to-b from-[#dbeafe] to-[#bfdbfe] border border-[#0284c7] border-b-[2.5px] border-b-[#0369a1] text-[#0369a1] shadow-sm'
                              : 'n3-keycap text-[#64748b] hover:text-[#0f172a]'
                          }`}
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Smart</span>
                        </button>
                      </div>

                      {/* Note 3 Slider + Checkered Live Dot Preview */}
                      <div className="flex items-center gap-2 bg-white border border-[#cbd5e1] rounded-xl px-2 py-1.5 shadow-inner">
                        <input
                          type="range"
                          min={1}
                          max={34}
                          value={clamp(brushSize, 1, 34)}
                          onChange={(e) => onBrushSizeChange(Number(e.target.value))}
                          aria-label="Stroke thickness"
                          className="note3-range flex-1 min-w-0"
                        />
                        <div className="w-8 h-8 rounded-full note3-checker border border-[#94a3b8] flex items-center justify-center shrink-0">
                          <span
                            className="n3-ink-droplet rounded-full"
                            style={{
                              width: `${clamp(brushSize * 0.72 + 2, 4, 22)}px`,
                              height: `${clamp(brushSize * 0.72 + 2, 4, 22)}px`,
                              backgroundColor: color,
                            }}
                          />
                        </div>
                        <span className="font-mono-num text-[10.5px] font-extrabold text-[#0f172a] min-w-[26px] text-right">
                          {brushSize}
                        </span>
                      </div>

                      {/* White Recessed Tray: Either 5 Illustrated Brushes OR 12 3D Shape Tiles */}
                      <div className="bg-white border border-[#cbd5e1] rounded-xl p-1.5 shadow-inner flex-1 flex flex-col justify-center">
                        {tool === 'shape' ? (
                          <div className="grid grid-cols-4 gap-1">
                            {POPOVER_SHAPE_LIST.map((sh) => {
                              const active = shapeType === sh.id;
                              return (
                                <button
                                  key={sh.id}
                                  type="button"
                                  onClick={() => {
                                    onSelectShape(sh.id);
                                    onSelectTool('shape');
                                    setDockOpen(false);
                                  }}
                                  className={`h-12 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-bold transition-all ${
                                    active
                                      ? 'bg-gradient-to-b from-[#e0f2fe] to-[#bae6fd] border border-[#0284c7] border-b-[2.5px] border-b-[#0369a1] text-[#1e3a8a] shadow-sm'
                                      : 'n3-keycap text-[#334155]'
                                  }`}
                                >
                                  <N3ShapeTileIcon shape={sh.id} className="w-6 h-6" />
                                  <span className="leading-none">{sh.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="grid grid-cols-6 gap-1">
                            {(
                              [
                                { id: 'normal', label: 'Pen' },
                                { id: 'pulseFade', label: 'Pulse' },
                                { id: 'highlighter', label: 'Mark' },
                                { id: 'neon', label: 'Neon' },
                                { id: 'dashed', label: 'Dash' },
                                { id: 'emojiStar', label: 'Star' },
                              ] as const
                            ).map(({ id, label }) => {
                              const active = brushType === id;
                              return (
                                <button
                                  key={id}
                                  type="button"
                                  onClick={() => {
                                    onSelectBrush(id);
                                    if (tool !== 'pen') onSelectTool('pen');
                                  }}
                                  className={`py-1.5 px-0.5 rounded-lg flex flex-col items-center justify-center gap-1 text-[9px] font-bold transition-all ${
                                    active
                                      ? 'bg-gradient-to-b from-[#e0f2fe] to-[#bae6fd] border border-[#0284c7] border-b-[2.5px] border-b-[#0369a1] text-[#0369a1] shadow-sm'
                                      : 'n3-keycap text-[#475569]'
                                  }`}
                                >
                                  <N3BrushThumb brush={id} inkColor={color} className="w-5 h-8" />
                                  <span className="leading-none">{label}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* RIGHT PANE: Note 3 Dark Slate 3x4 3D Glossy Ink Droplet Tray + Pipette */}
                    <div className="w-[106px] shrink-0 bg-gradient-to-b from-[#2c3545] to-[#1e2633] rounded-xl p-2 border border-[#0f172a] shadow-inner flex flex-col justify-between gap-2">
                      <div className="grid grid-cols-3 gap-1.5">
                        {PRESET_COLORS.map((c) => {
                          const active = color.toLowerCase() === c.toLowerCase();
                          return (
                            <button
                              key={c}
                              type="button"
                              aria-label={`Color ${c}`}
                              onClick={() => {
                                onSelectColor(c);
                                if (tool === 'laser') onSelectTool('pen');
                              }}
                              className={`h-6.5 rounded-full bg-[#111827]/75 border border-white/10 flex items-center justify-center transition-transform ${
                                active ? 'ring-2 ring-[#38bdf8] scale-110' : 'hover:scale-108'
                              }`}
                            >
                              <span
                                className="n3-ink-droplet w-5 h-5 rounded-full border border-white/40 block"
                                style={{ backgroundColor: c }}
                              />
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onOpenColorPicker();
                          setDockOpen(false);
                        }}
                        title="Custom Colour Picker"
                        aria-label="Custom colour picker"
                        className="n3-keycap-dark h-7 rounded-lg px-1.5 flex items-center justify-center gap-1.5 text-[10px] font-bold text-white"
                      >
                        <span
                          className="n3-ink-droplet w-3.5 h-3.5 rounded-full border border-white/80 shrink-0"
                          style={{
                            background:
                              'conic-gradient(#ff2d2d,#facc15,#22c55e,#00c4ff,#a855f7,#ff2d2d)',
                          }}
                        />
                        <Pipette className="w-3 h-3 text-[#7dd3fc]" />
                      </button>
                    </div>
                  </div>

                  {/* Quick Classroom Actions Footer */}
                  <div className="grid grid-cols-5 gap-1 pt-1 border-t border-[#cbd5e1]">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTool('snip');
                        setDockOpen(false);
                      }}
                      className={`h-9 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-bold transition-all ${
                        tool === 'snip'
                          ? 'bg-gradient-to-b from-[#0ea5e9] to-[#0284c7] border border-[#7dd3fc] border-b-[2.5px] border-b-[#0369a1] text-white'
                          : 'n3-keycap text-[#1e293b]'
                      }`}
                    >
                      <N3SnipIcon className="w-4 h-4" />
                      <span>Snip</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onSelectTool('pan');
                        setDockOpen(false);
                      }}
                      className={`h-9 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-bold transition-all ${
                        tool === 'pan'
                          ? 'bg-gradient-to-b from-[#0ea5e9] to-[#0284c7] border border-[#7dd3fc] border-b-[2.5px] border-b-[#0369a1] text-white'
                          : 'n3-keycap text-[#1e293b]'
                      }`}
                    >
                      <N3HandIcon className="w-4 h-4" />
                      <span>Drag</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onOpenLab('graph');
                        setDockOpen(false);
                      }}
                      className="n3-keycap h-9 rounded-lg text-[#1e293b] flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-bold"
                    >
                      <LineChart className="w-3.5 h-3.5 text-[#0284c7]" />
                      <span>Graph</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onOpenLab('periodic');
                        setDockOpen(false);
                      }}
                      className="n3-keycap h-9 rounded-lg text-[#1e293b] flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-bold"
                    >
                      <Atom className="w-3.5 h-3.5 text-[#059669]" />
                      <span>Elements</span>
                    </button>

                    {isPdfPage ? (
                      <button
                        type="button"
                        onClick={() => {
                          onToggleDarkPdf();
                          setDockOpen(false);
                        }}
                        title="Toggle Studio Dark PDF"
                        className={`h-9 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-bold transition-all ${
                          isDarkPdf
                            ? 'bg-gradient-to-b from-[#fef08a] to-[#fde047] border border-[#facc15] border-b-[2.5px] border-b-[#ca8a04] text-[#854d0e]'
                            : 'n3-keycap text-[#1e293b]'
                        }`}
                      >
                        {isDarkPdf ? (
                          <Sun className="w-3.5 h-3.5" />
                        ) : (
                          <Moon className="w-3.5 h-3.5 text-[#b45309]" />
                        )}
                        <span>{isDarkPdf ? 'Light' : 'Dark PDF'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onTogglePoll();
                          setDockOpen(false);
                        }}
                        className="n3-keycap h-9 rounded-lg text-[#1e293b] flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-bold"
                      >
                        <BarChart3 className="w-3.5 h-3.5 text-[#d97706]" />
                        <span>Poll</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Idea #1: Floating S-Pen Style Dual-Pen & Quick Ink Capsule (hugging above center dock) */}
          {!dockMinimized && !dockOpen && !moreMenuOpen && (
            <div
              style={{
                transform: 'translateX(-50%)',
                ...(openBelow ? { top: '50px', bottom: 'auto' } : { bottom: '50px', top: 'auto' }),
              }}
              className="absolute left-1/2 z-20 pointer-events-auto"
            >
              {sPenStripOpen ? (
                <div className={`h-8 flex items-center gap-1 ${barShellClass} rounded-full px-1.5 shadow-[0_8px_22px_rgba(0,0,0,0.42)] whitespace-nowrap`}>
                  {quickPens.map((qp, idx) => {
                    const presetIdx = idx as 0 | 1;
                    const active = activeQuickPen === presetIdx && tool === 'pen' && brushType !== 'highlighter';
                    return (
                      <button
                        key={presetIdx}
                        type="button"
                        onClick={() => {
                          onSelectQuickPen(presetIdx);
                          if (tool !== 'pen') onSelectTool('pen');
                        }}
                        title={`Quick Pen ${presetIdx + 1}`}
                        className={`h-6 px-2 rounded-full text-[10.5px] font-extrabold flex items-center gap-1 transition-all ${
                          active
                            ? 'bg-gradient-to-b from-[#0ea5e9] to-[#0284c7] border border-[#7dd3fc] border-b-[2px] border-b-[#0369a1] text-white shadow-[0_0_10px_rgba(56,189,248,0.45)]'
                            : keycapClass
                        }`}
                      >
                        <span
                          className="n3-ink-droplet rounded-full shrink-0"
                          style={{
                            backgroundColor: qp.color,
                            width: `${clamp(qp.width * 0.45 + 6, 8, 13)}px`,
                            height: `${clamp(qp.width * 0.45 + 6, 8, 13)}px`,
                          }}
                        />
                        <span>P{presetIdx + 1}</span>
                      </button>
                    );
                  })}

                  <span aria-hidden="true" className={`w-px h-4 ${dividerClass} mx-0.5 shrink-0`} />

                  {[
                    isDarkBoard ? '#ffffff' : '#0f172a',
                    '#facc15',
                    '#00c4ff',
                    '#f43f5e',
                  ].map((qc) => {
                    const isSel = color.toLowerCase() === qc.toLowerCase() && tool === 'pen';
                    return (
                      <button
                        key={qc}
                        type="button"
                        onClick={() => {
                          onSelectColor(qc);
                          if (tool !== 'pen' && tool !== 'shape') onSelectTool('pen');
                        }}
                        title={`Quick ink ${qc}`}
                        aria-label={`Quick ink ${qc}`}
                        style={{ backgroundColor: qc }}
                        className={`n3-ink-droplet n3-tap-pop w-4.5 h-4.5 rounded-full border transition-transform shrink-0 ${
                          isSel
                            ? 'border-white ring-2 ring-[#38bdf8] scale-120'
                            : 'border-white/40 hover:scale-110'
                        }`}
                      />
                    );
                  })}

                  <span aria-hidden="true" className={`w-px h-4 ${dividerClass} mx-0.5 shrink-0`} />

                  <button
                    type="button"
                    onClick={() => {
                      if (tool === 'pen' && brushType === 'highlighter') {
                        onSelectBrush('normal');
                      } else {
                        onSelectBrush('highlighter');
                        onSelectTool('pen');
                      }
                    }}
                    title="1-Tap Highlighter Marker"
                    aria-label="1-Tap Highlighter"
                    className={`h-6 px-2 rounded-full text-[10.5px] font-extrabold flex items-center gap-1 transition-all ${
                      tool === 'pen' && brushType === 'highlighter'
                        ? 'bg-gradient-to-b from-[#fef08a] to-[#fde047] border border-[#facc15] border-b-[2px] border-b-[#ca8a04] text-[#854d0e] shadow-[0_0_10px_rgba(250,204,21,0.45)]'
                        : keycapClass
                    }`}
                  >
                    <Highlighter className="w-3 h-3" />
                    <span className="hidden sm:inline">Mark</span>
                  </button>

                  <button
                    type="button"
                    onClick={toggleSPenStrip}
                    title="Collapse S-Pen Quick Strip"
                    aria-label="Collapse quick pen strip"
                    className={`w-5 h-6 rounded-full flex items-center justify-center shrink-0 ${subtleIconText}`}
                  >
                    {openBelow ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={toggleSPenStrip}
                  title="Expand S-Pen Quick Strip (Pen 1 / Pen 2 / Colors)"
                  className={`n3-tap-pop h-6 px-2.5 ${barShellClass} rounded-full text-[10px] font-extrabold flex items-center gap-1 shadow-md whitespace-nowrap`}
                >
                  <span
                    className="n3-ink-droplet w-2.5 h-2.5 rounded-full border border-white/50 shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <span>S-Pen</span>
                  {openBelow ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
                </button>
              )}
            </div>
          )}

          {/* Clean Teaching Mode Secondary Tools Tray (•••) */}
          {!dockMinimized && !dockOpen && cleanDockMode && moreMenuOpen && (
            <div
              style={{
                transform: `translateX(calc(-50% + ${dockShiftX}px))`,
                ...(openBelow ? { top: '52px', bottom: 'auto' } : { bottom: '52px', top: 'auto' }),
              }}
              className="absolute left-1/2 z-30 rounded-2xl overflow-hidden n3-dock-shell-dark border border-[#38bdf8]/35 p-2 flex items-center gap-1.5 whitespace-nowrap"
            >
              <button
                type="button"
                onClick={() => {
                  onSelectTool('select');
                  setMoreMenuOpen(false);
                }}
                title="Select & Move"
                className={`h-10 px-2.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-bold transition-all ${
                  tool === 'select'
                    ? 'bg-gradient-to-b from-[#0ea5e9] to-[#0284c7] border border-[#7dd3fc] border-b-[2.5px] border-b-[#0369a1] text-white shadow-[0_0_12px_rgba(56,189,248,0.45)]'
                    : 'n3-keycap-dark text-slate-100'
                }`}
              >
                <N3SelectIcon className="w-4.5 h-4.5" />
                <span>Select</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectTool('text');
                  setMoreMenuOpen(false);
                }}
                title="Add / Edit Text"
                className={`h-10 px-2.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-bold transition-all ${
                  tool === 'text'
                    ? 'bg-gradient-to-b from-[#0ea5e9] to-[#0284c7] border border-[#7dd3fc] border-b-[2.5px] border-b-[#0369a1] text-white shadow-[0_0_12px_rgba(56,189,248,0.45)]'
                    : 'n3-keycap-dark text-slate-100'
                }`}
              >
                <N3TextAIcon className="w-4.5 h-4.5" />
                <span>Text</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectTool('lasso');
                  setMoreMenuOpen(false);
                }}
                title="Lasso Multi-Select"
                className={`h-10 px-2.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-bold transition-all ${
                  tool === 'lasso'
                    ? 'bg-gradient-to-b from-[#0ea5e9] to-[#0284c7] border border-[#7dd3fc] border-b-[2.5px] border-b-[#0369a1] text-white shadow-[0_0_12px_rgba(56,189,248,0.45)]'
                    : 'n3-keycap-dark text-slate-100'
                }`}
              >
                <N3LassoIcon className="w-4.5 h-4.5" />
                <span>Lasso</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectTool('laser');
                  setMoreMenuOpen(false);
                }}
                title="Laser Pointer"
                className={`h-10 px-2.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-bold transition-all ${
                  tool === 'laser'
                    ? 'bg-gradient-to-b from-[#f43f5e] to-[#e11d48] border border-[#fda4af] border-b-[2.5px] border-b-[#9f1239] text-white shadow-[0_0_12px_rgba(244,63,94,0.45)]'
                    : 'n3-keycap-dark text-slate-100'
                }`}
              >
                <N3LaserIcon className="w-4.5 h-4.5" />
                <span>Laser</span>
              </button>

              {onToggleCanvasLock && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleCanvasLock();
                    setMoreMenuOpen(false);
                  }}
                  title={canvasLocked ? 'Unlock Canvas' : 'Lock Canvas'}
                  className={`h-10 px-2.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-bold transition-all ${
                    canvasLocked
                      ? 'bg-gradient-to-b from-[#fef08a] to-[#fde047] border border-[#facc15] border-b-[2.5px] border-b-[#ca8a04] text-[#854d0e]'
                      : 'n3-keycap-dark text-slate-100'
                  }`}
                >
                  <N3LockIcon className="w-4.5 h-4.5" locked={canvasLocked} />
                  <span>{canvasLocked ? 'Locked' : 'Lock'}</span>
                </button>
              )}

              <span aria-hidden="true" className="w-px h-7 bg-white/15 mx-0.5" />

              <button
                type="button"
                onClick={toggleCleanDockMode}
                title="Show Full Studio Toolbar"
                className="h-10 px-2.5 rounded-xl bg-gradient-to-b from-[#0ea5e9] to-[#0284c7] border border-[#7dd3fc] border-b-[2.5px] border-b-[#0369a1] text-white flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-extrabold shadow-[0_0_10px_rgba(56,189,248,0.4)]"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Full Bar</span>
              </button>
            </div>
          )}

          {/* Minimized Main Dock Pill */}
          {dockMinimized ? (
            <div className={`h-10 flex items-center gap-1.5 ${barShellClass} px-2 rounded-full`}>
              <button
                type="button"
                onPointerDown={startBarDrag}
                title="Drag to move"
                aria-label="Drag toolbar"
                className={`w-6 h-7 rounded-full flex items-center justify-center cursor-grab active:cursor-grabbing ${subtleIconText}`}
              >
                <GripVertical className="w-3.5 h-3.5" />
              </button>
              <span
                className="n3-ink-droplet w-3 h-3 rounded-full border border-white/50 shrink-0"
                style={{ backgroundColor: tool === 'eraser' ? '#94a3b8' : color }}
              />
              <span className="text-[11px] font-extrabold capitalize whitespace-nowrap">
                {tool}
              </span>
              <button
                type="button"
                onClick={() => setDockMinimized(false)}
                title="Restore full toolbar"
                className="h-7 px-2.5 rounded-full bg-gradient-to-b from-[#0ea5e9] to-[#0284c7] border border-[#7dd3fc] border-b-[2px] border-b-[#0369a1] text-white text-[11px] font-extrabold flex items-center gap-1 whitespace-nowrap shadow-sm"
              >
                <Maximize2 className="w-3 h-3" />
                <span>Tools</span>
              </button>
            </div>
          ) : (
            /* Expanded Adaptive Note 3 Center Dock (Clean Mode OR Full Mode — Redo ALWAYS visible) */
            <div
              className={`h-11 flex items-center gap-1 ${barShellClass} px-1.5 rounded-2xl ${
                handedness === 'left' ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              <button
                type="button"
                onPointerDown={startBarDrag}
                aria-label={dockOpen ? 'Close tools menu' : 'Drag dock or tap for options'}
                title="Tap for options · Drag to move"
                className={`w-5 sm:w-6 h-8 rounded-xl flex items-center justify-center cursor-grab active:cursor-grabbing transition-colors shrink-0 ${
                  dockOpen ? 'bg-[#0284c7]/25 text-[#38bdf8]' : subtleIconText
                }`}
              >
                <GripVertical className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setDockMinimized(true);
                  setDockOpen(false);
                  setMoreMenuOpen(false);
                }}
                title="Minimize Toolbar"
                aria-label="Minimize toolbar"
                className={`w-6 sm:w-7 h-8 rounded-xl flex items-center justify-center transition-colors shrink-0 ${subtleIconText}`}
              >
                <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>

              {!cleanDockMode && (
                <button
                  type="button"
                  onClick={() => onSelectTool('select')}
                  title="Select & Move Any Shape/Text"
                  aria-label="Select and Move"
                  className={`w-7 min-[1024px]:w-8 min-[1180px]:w-9 h-9 flex items-center justify-center transition-all shrink-0 ${
                    tool === 'select' ? activeTabClass : idleTabClass
                  }`}
                >
                  <N3SelectIcon className="w-5.5 h-5.5 min-[1100px]:w-6 min-[1100px]:h-6" />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  onSelectTool(tool === 'pan' ? 'pen' : 'pan');
                }}
                title={
                  tool === 'pan'
                    ? 'Move PDF active (tap again to switch back to Pen)'
                    : 'Move / Drag PDF (or use 2 fingers anytime while in Pen)'
                }
                aria-label="Move PDF Hand tool"
                className={`w-7 min-[1024px]:w-8 min-[1180px]:w-9 h-9 flex items-center justify-center transition-all shrink-0 ${
                  tool === 'pan' ? activeTabClass : idleTabClass
                }`}
              >
                <N3HandIcon className="w-5.5 h-5.5 min-[1100px]:w-6 min-[1100px]:h-6" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  if (tool !== 'pen') {
                    if (cleanDockMode && brushType === 'highlighter') onSelectBrush('normal');
                    onSelectTool('pen');
                  } else if (cleanDockMode && brushType === 'highlighter') {
                    onSelectBrush('normal');
                  } else {
                    setDockOpen((o) => !o);
                    setPopoverMinimized(false);
                  }
                }}
                title="Pen (tap again for brushes & presets)"
                aria-label="Pen"
                className={`relative w-7 min-[1024px]:w-8 min-[1180px]:w-9 h-9 flex items-center justify-center transition-all shrink-0 ${
                  tool === 'pen' && (!cleanDockMode || brushType !== 'highlighter')
                    ? activeTabClass
                    : idleTabClass
                }`}
              >
                <N3PenIcon className="w-5.5 h-5.5 min-[1100px]:w-6 min-[1100px]:h-6" inkColor={color} />
                {tool === 'pen' && (!cleanDockMode || brushType !== 'highlighter') && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0.5 left-1.5 right-1.5 h-[2.5px] rounded-full pointer-events-none"
                    style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
                  />
                )}
              </button>

              {cleanDockMode && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    if (tool === 'pen' && brushType === 'highlighter') {
                      setDockOpen((o) => !o);
                      setPopoverMinimized(false);
                    } else {
                      onSelectBrush('highlighter');
                      onSelectTool('pen');
                    }
                  }}
                  title="Highlighter Marker (1-tap)"
                  aria-label="Highlighter Marker"
                  className={`relative w-8 h-9 flex items-center justify-center transition-all shrink-0 ${
                    tool === 'pen' && brushType === 'highlighter'
                      ? '-translate-y-1.5 bg-gradient-to-b from-[#fef08a] to-[#fde047] border-2 border-[#eab308] border-b-[3px] border-b-[#ca8a04] text-[#854d0e] shadow-[0_-4px_14px_rgba(234,179,8,0.45)] rounded-t-xl rounded-b-lg z-10'
                      : `${keycapClass} text-[#eab308] rounded-xl`
                  }`}
                >
                  <Highlighter className="w-5 h-5 stroke-[2.2]" />
                  {tool === 'pen' && brushType === 'highlighter' && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0.5 left-1.5 right-1.5 h-[2.5px] rounded-full pointer-events-none"
                      style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
                    />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  if (tool !== 'eraser') {
                    onSelectTool('eraser');
                    setDockOpen(true);
                    setPopoverMinimized(false);
                  } else {
                    setDockOpen((o) => !o);
                    setPopoverMinimized(false);
                  }
                }}
                title="Eraser (Area / 1-Tap Stroke / Clear Ink)"
                aria-label="Eraser"
                className={`w-7 min-[1024px]:w-8 min-[1180px]:w-9 h-9 flex items-center justify-center transition-all shrink-0 ${
                  tool === 'eraser' ? activeTabClass : idleTabClass
                }`}
              >
                <N3EraserIcon className="w-5.5 h-5.5 min-[1100px]:w-6 min-[1100px]:h-6" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  if (tool !== 'shape') {
                    onSelectTool('shape');
                    setDockOpen(true);
                    setPopoverMinimized(false);
                  } else {
                    setDockOpen((o) => !o);
                    setPopoverMinimized(false);
                  }
                }}
                title="Shapes (Circle, Line, Rect, Triangles...)"
                aria-label="Shapes"
                className={`w-7 min-[1024px]:w-8 min-[1180px]:w-9 h-9 flex items-center justify-center transition-all shrink-0 ${
                  tool === 'shape' ? activeTabClass : idleTabClass
                }`}
              >
                <N3ShapesDockIcon className="w-5.5 h-5.5 min-[1100px]:w-6 min-[1100px]:h-6" />
              </button>

              {!cleanDockMode && (
                <>
                  <button
                    type="button"
                    onClick={() => onSelectTool('text')}
                    title="Add / Edit Text"
                    aria-label="Text tool"
                    className={`hidden lg:flex w-8 min-[1180px]:w-9 h-9 items-center justify-center transition-all shrink-0 ${
                      tool === 'text' ? activeTabClass : idleTabClass
                    }`}
                  >
                    <N3TextAIcon className="w-6 h-6" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectTool('lasso')}
                    title="Lasso Multi-Select"
                    aria-label="Lasso Select"
                    className={`w-7 min-[1024px]:w-8 min-[1180px]:w-9 h-9 flex items-center justify-center transition-all shrink-0 ${
                      tool === 'lasso' ? activeTabClass : idleTabClass
                    }`}
                  >
                    <N3LassoIcon className="w-5.5 h-5.5 min-[1100px]:w-6 min-[1100px]:h-6" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectTool('laser')}
                    title="Laser Pointer"
                    aria-label="Laser Pointer"
                    className={`w-7 min-[1024px]:w-8 min-[1180px]:w-9 h-9 flex items-center justify-center transition-all shrink-0 ${
                      tool === 'laser'
                        ? '-translate-y-1.5 bg-gradient-to-b from-[#ffe4e6] to-[#fecdd3] border-2 border-[#e11d48] border-b-[3px] border-b-[#9f1239] shadow-[0_-4px_14px_rgba(225,29,72,0.45)] rounded-t-xl rounded-b-lg z-10'
                        : idleTabClass
                    }`}
                  >
                    <N3LaserIcon className="w-5.5 h-5.5 min-[1100px]:w-6 min-[1100px]:h-6" />
                  </button>
                </>
              )}

              <span aria-hidden="true" className={`w-px h-5 ${dividerClass} mx-0.5 shrink-0`} />

              <button
                type="button"
                disabled={!canUndo}
                onClick={onUndo}
                title="Undo"
                aria-label="Undo"
                className={`${keycapClass} w-7 min-[1024px]:w-8 min-[1180px]:w-9 h-9 rounded-xl flex items-center justify-center disabled:opacity-30 shrink-0`}
              >
                <N3UndoIcon className="w-5.5 h-5.5 min-[1100px]:w-6 min-[1100px]:h-6" />
              </button>

              {/* ALWAYS VISIBLE Redo Button in both Clean Mode & Full Mode across ALL screen sizes */}
              <button
                type="button"
                disabled={!canRedo}
                onClick={onRedo}
                title="Redo"
                aria-label="Redo"
                className={`${keycapClass} flex w-7 min-[1024px]:w-8 min-[1180px]:w-9 h-9 rounded-xl items-center justify-center disabled:opacity-30 shrink-0`}
              >
                <N3RedoIcon className="w-5.5 h-5.5 min-[1100px]:w-6 min-[1100px]:h-6" />
              </button>

              {cleanDockMode ? (
                <button
                  type="button"
                  onClick={() => {
                    setDockOpen(false);
                    setMoreMenuOpen((v) => !v);
                  }}
                  title="More Tools (Select, Text, Lasso, Laser, Lock, Full Bar)"
                  aria-label="More tools"
                  className={`w-8 h-9 rounded-xl flex items-center justify-center transition-all shrink-0 ${
                    moreMenuOpen || tool === 'select' || tool === 'text' || tool === 'lasso' || tool === 'laser'
                      ? 'bg-gradient-to-b from-[#0ea5e9] to-[#0284c7] border border-[#7dd3fc] border-b-[2.5px] border-b-[#0369a1] text-white shadow-[0_0_10px_rgba(56,189,248,0.45)]'
                      : keycapClass
                  }`}
                >
                  <MoreHorizontal className="w-5 h-5 stroke-[2.2]" />
                </button>
              ) : (
                onToggleCanvasLock && (
                  <button
                    type="button"
                    onClick={onToggleCanvasLock}
                    title={
                      canvasLocked
                        ? 'Canvas Locked (Zoom & Pan frozen — tap to unlock)'
                        : 'Canvas Lock (Prevent accidental zoom/pan while writing)'
                    }
                    aria-label={canvasLocked ? 'Unlock canvas' : 'Lock canvas'}
                    className={`w-7 min-[1024px]:w-8 h-9 rounded-xl flex items-center justify-center transition-all shrink-0 ${
                      canvasLocked
                        ? 'bg-gradient-to-b from-[#fef08a] to-[#fde047] border border-[#facc15] border-b-[2.5px] border-b-[#ca8a04] shadow-[0_0_10px_rgba(250,204,21,0.45)]'
                        : keycapClass
                    }`}
                  >
                    <N3LockIcon className="w-4.5 h-4.5 min-[1100px]:w-5 min-[1100px]:h-5" locked={canvasLocked} />
                  </button>
                )
              )}

              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  setDockOpen((o) => !o);
                  setPopoverMinimized(false);
                }}
                title={`Color, Brushes, Toolbar Mode & Stroke Size (${brushSize}px)`}
                aria-label="Colors, Brushes and More Tools"
                className={`w-8 sm:w-9 h-9 rounded-xl flex items-center justify-center transition-all shrink-0 relative ${
                  dockOpen
                    ? 'bg-gradient-to-b from-[#0ea5e9] to-[#0284c7] border border-[#7dd3fc] border-b-[2.5px] border-b-[#0369a1] shadow-[0_0_12px_rgba(56,189,248,0.45)]'
                    : keycapClass
                }`}
              >
                <span
                  className="n3-ink-droplet rounded-full border-2 border-white"
                  style={{
                    backgroundColor: color,
                    width: `${clamp(Math.round(brushSize * 0.45 + 11), 14, 24)}px`,
                    height: `${clamp(Math.round(brushSize * 0.45 + 11), 14, 24)}px`,
                  }}
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-0.5 left-1.5 right-1.5 h-[2.5px] rounded-full pointer-events-none"
                  style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
                />
              </button>
            </div>
          )}
    </div>
  );

  return (
    <>
      {hasPages && (
        <div
          className={`fixed bottom-2.5 inset-x-2.5 z-40 pointer-events-none transition-opacity duration-200 ${
            fabPos
              ? 'flex items-end justify-between gap-2'
              : 'flex flex-wrap-reverse items-end justify-center gap-1.5 min-[960px]:grid min-[960px]:grid-cols-[1fr_auto_1fr] min-[960px]:items-end min-[960px]:gap-2'
          } ${ghostClass}`}
        >
          {leftUtilityIsland}
          {!fabPos && centerDockNode}
          {rightSlideIsland}
        </div>
      )}
      {fabPos && centerDockNode}

      {/* Idea #4: Right-Edge Vertical Slide Scrubber Rail */}
      {hasPages && onSelectPage && (
        <SlideScrubberRail
          pages={pages}
          curIndex={curIndex}
          imgCache={effectiveImgCache}
          handedness={handedness}
          sidebarOpen={sidebarOpen}
          drawingActive={drawingActive}
          isDarkBoard={isDarkBoard}
          onSelectPage={onSelectPage}
          onPrevPage={onPrevPage}
          onNextPage={onNextPage}
        />
      )}
    </>
  );
};
