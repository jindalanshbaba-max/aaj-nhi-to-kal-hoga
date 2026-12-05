import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { RenderTask } from 'pdfjs-dist';
import {
  BarChart3,
  Check,
  Compass,
  Copy,
  Eye,
  EyeOff,
  FileUp,
  History,
  Lock,
  Pencil,
  Ruler,
  Scissors,
  Sparkles,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import {
  isDarkBoardTemplate,
  type BoardImage,
  type BoardTemplate,
  type BoardText,
  type BrushType,
  type CircleFeatureState,
  type EraserMode,
  type GeometryToolKind,
  type PageData,
  type PalmSensitivity,
  type Point,
  type ShapeType,
  type Stroke,
  type ToolType,
  type TriangleFeatureState,
} from '../types/board';
import {
  doesStrokeMatchPolygon,
  drawPulseFadeStroke,
  drawStrokes,
  drawTemplate,
  findStrokeAtPoint,
  getPageContentBounds,
  getStrokeBounds,
  liveSegment,
  loadImageElement,
  pointInPolygon,
  renderPdfViewportToCtx,
} from '../utils/drawing';
import { playRevealChime } from '../utils/soundFx';
import { analyzeAndSnapStroke } from '../utils/smartInk';
import { cleanBookPhotoToBoard } from '../utils/stemApparatus';
import { GeometryOverlay } from './GeometryOverlay';
import { MiniMapRadar } from './MiniMapRadar';
import { RadialPieMenu } from './RadialPieMenu';

export interface BoardCanvasHandles {
  pdfCanvas: HTMLCanvasElement | null;
  drawCanvas: HTMLCanvasElement | null;
  liveCanvas: HTMLCanvasElement | null;
}

interface BoardCanvasProps {
  page: PageData | null;
  zoom: number;
  autoFit: boolean;
  onZoomChange: (newZoom: number, isAutoFit: boolean) => void;
  onPanChange?: (pageId: string, panX: number, panY: number) => void;
  hasNextPage?: boolean;
  onNextPage?: () => void;
  handedness?: 'left' | 'right';
  onDrawingActiveChange?: (active: boolean) => void;
  tool: ToolType;
  shapeType: ShapeType;
  color: string;
  brushSize: number;
  brushType: BrushType;
  eraserMode?: EraserMode;
  eraserSize: number;
  palmEraseOn: boolean;
  palmSensitivity: PalmSensitivity;
  smartInkOn?: boolean;
  onSmartInkSnap?: (label: string) => void;
  geometryTools: GeometryToolKind[];
  onToggleGeometryTool: (t: GeometryToolKind) => void;
  logoSrc: string;
  academyName?: string;
  splitMode?: boolean;
  hasSavedSession: boolean;
  onResumeSession: () => void;
  onAddBlank: (template: BoardTemplate) => void;
  onTriggerOpenPdf: () => void;
  onTriggerSplitMcqPdf?: () => void;
  canvasLocked?: boolean;
  onUpdatePageMeta?: (pageId: string, patch: Partial<PageData>) => void;
  onPushHistory: (pageId: string) => void;
  onPopHistory: (pageId: string) => void;
  onCommitStroke: (pageId: string, stroke: Stroke) => void;
  onAddTextDirect?: (pageId: string, txt: Omit<BoardText, 'id'>) => void;
  onSnipRegion: (page: PageData, rect: { x: number; y: number; w: number; h: number }) => void;
  onUpdateBoardItems?: (
    pageId: string,
    patch: { strokes?: Stroke[]; images?: BoardImage[]; texts?: BoardText[] },
    recordHistory: boolean
  ) => void;
  onQuickStartMcqPoll?: (durationSec: number) => void;
  onOpenTextModal: (x: number, y: number, existing: BoardText | null) => void;
  onUpdateImage: (pageId: string, imgId: string, patch: Partial<BoardImage>, recordHistory: boolean) => void;
  onDeleteImage: (pageId: string, imgId: string) => void;
  onUpdateTextPos: (pageId: string, txtId: string, x: number, y: number, recordHistory: boolean) => void;
  onDeleteText: (pageId: string, txtId: string) => void;
  onBoardInteraction: () => void;
  onSelectTool?: (t: ToolType) => void;
  onSelectBrush?: (b: BrushType) => void;
  onSelectColor?: (c: string) => void;
  canvasRefsHandle?: React.MutableRefObject<BoardCanvasHandles>;
}

interface PointerEntry {
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
  pressure: number;
  downAt: number;
}

interface LaserPoint {
  x: number;
  y: number;
  t: number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export const BoardCanvas: React.FC<BoardCanvasProps> = ({
  page,
  zoom,
  autoFit,
  onZoomChange,
  onPanChange,
  hasNextPage = false,
  onNextPage,
  handedness = 'right',
  onDrawingActiveChange,
  tool,
  shapeType,
  color,
  brushSize,
  brushType,
  eraserMode = 'area',
  eraserSize,
  palmEraseOn,
  palmSensitivity,
  smartInkOn = false,
  onSmartInkSnap,
  geometryTools,
  onToggleGeometryTool,
  logoSrc,
  academyName,
  splitMode,
  hasSavedSession,
  onResumeSession,
  onAddBlank,
  onTriggerOpenPdf,
  onTriggerSplitMcqPdf,
  canvasLocked = false,
  onUpdatePageMeta,
  onPushHistory,
  onPopHistory,
  onCommitStroke,
  onAddTextDirect,
  onSnipRegion,
  onUpdateBoardItems,
  onQuickStartMcqPoll,
  onOpenTextModal,
  onUpdateImage,
  onDeleteImage,
  onUpdateTextPos,
  onDeleteText,
  onBoardInteraction,
  onSelectTool,
  onSelectBrush,
  onSelectColor,
  canvasRefsHandle,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const centererRef = useRef<HTMLDivElement>(null);
  const pdfCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const liveCanvasRef = useRef<HTMLCanvasElement>(null);
  const eraserCursorRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = React.useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? Math.max(400, window.innerHeight - 58) : 720,
  });

  useEffect(() => {
    if (canvasRefsHandle) {
      canvasRefsHandle.current = {
        pdfCanvas: pdfCanvasRef.current,
        drawCanvas: drawCanvasRef.current,
        liveCanvas: liveCanvasRef.current,
      };
    }
  });

  const isInfinite = !!(page && page.infinite && page.type === 'blank');
  const viewX = isInfinite ? page?.panX || 0 : 0;
  const viewY = isInfinite ? page?.panY || 0 : 0;

  const stateRef = useRef({
    page,
    zoom,
    isInfinite,
    viewX,
    viewY,
    viewportSize,
    tool,
    shapeType,
    color,
    brushSize,
    brushType,
    eraserMode,
    eraserSize,
    palmEraseOn,
    palmSensitivity,
    smartInkOn,
    canvasLocked,
  });
  stateRef.current = {
    page,
    zoom,
    isInfinite,
    viewX,
    viewY,
    viewportSize,
    tool,
    shapeType,
    color,
    brushSize,
    brushType,
    eraserMode,
    eraserSize,
    palmEraseOn,
    palmSensitivity,
    smartInkOn,
    canvasLocked,
  };

  const pointersRef = useRef<Map<number, PointerEntry>>(new Map());
  const drawingRef = useRef(false);
  const activePointerRef = useRef<number | null>(null);
  const activePointerTypeRef = useRef<string>('');
  const curStrokeRef = useRef<Stroke | null>(null);
  const palmStrokeRef = useRef<{ stroke: Stroke; multi: boolean } | null>(null);
  const strokeEraseSessionRef = useRef<{
    pageId: string;
    active: boolean;
    pushed: boolean;
    strokes: Stroke[];
  }>({ pageId: '', active: false, pushed: false, strokes: [] });
  const bgImgCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [cleaningImgId, setCleaningImgId] = useState<string | null>(null);
  const [ansEditOpen, setAnsEditOpen] = useState(false);
  const [ansKeyDraft, setAnsKeyDraft] = useState('A');
  const [ansHintDraft, setAnsHintDraft] = useState('');
  const snipRectRef = useRef<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const lassoPathRef = useRef<Point[] | null>(null);
  const [lassoSel, setLassoSel] = useState<{
    pageId: string;
    strokeIndices: number[];
    imageIds: string[];
    textIds: string[];
    box: { minX: number; minY: number; maxX: number; maxY: number };
  } | null>(null);
  const [selectedStroke, setSelectedStroke] = useState<{
    pageId: string;
    index: number;
  } | null>(null);
  const laserTrailRef = useRef<LaserPoint[]>([]);
  const laserRafRef = useRef<number | null>(null);
  const pulseFadeStrokesRef = useRef<Array<{ stroke: Stroke; createdAt: number }>>([]);
  const [radialMenu, setRadialMenu] = useState<{ open: boolean; x: number; y: number }>({
    open: false,
    x: 0,
    y: 0,
  });
  const longPressRef = useRef<{
    timer: number | null;
    id: number;
    sx: number;
    sy: number;
  } | null>(null);
  const rightClickTapRef = useRef<{
    id: number;
    sx: number;
    sy: number;
    moved: boolean;
  } | null>(null);

  const panRef = useRef<{
    id: number;
    x: number;
    y: number;
    sl: number;
    st: number;
    vx: number;
    vy: number;
  } | null>(null);
  const pinchRef = useRef<{
    id1: number;
    id2: number;
    startDist: number;
    startZoom: number;
    curZoom: number;
    zooming: boolean;
    lx0: number;
    ly0: number;
    worldX0: number;
    worldY0: number;
  } | null>(null);
  const pendingPinchAnchorRef = useRef<{
    lx: number;
    ly: number;
    mx: number;
    my: number;
  } | null>(null);
  const spaceDownRef = useRef(false);
  const [spacePanActive, setSpacePanActive] = useState(false);
  const suppressDrawRef = useRef(false);
  const pdfRenderTaskRef = useRef<RenderTask | null>(null);
  const pdfSnapshotRef = useRef<{ key: string; canvas: HTMLCanvasElement } | null>(null);
  const pdfZoomRenderTimerRef = useRef<number | null>(null);
  const bgTokenRef = useRef(0);
  const lastTouchGeomRef = useRef<Array<{ x: number; y: number; w: number; h: number; t: number }>>([]);
  const fingerBaselineRef = useRef<{
    dim: number;
    area: number;
    pressure: number;
    pressureCount: number;
    count: number;
  }>({
    dim: 0,
    area: 0,
    pressure: 0,
    pressureCount: 0,
    count: 0,
  });

  const pixelScale = (w: number, h: number) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    return Math.min(dpr, 8192 / Math.max(w, h, 1));
  };

  const onTouchGeomRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const update = () => {
      if (!el) return;
      const w = Math.max(120, Math.round(el.clientWidth));
      const h = Math.max(120, Math.round(el.clientHeight));
      setViewportSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);

    const recordTouchGeom = (ev: TouchEvent) => {
      const now = performance.now();
      const arr: Array<{ x: number; y: number; w: number; h: number; t: number }> = [];
      for (let i = 0; i < ev.touches.length; i++) {
        const t = ev.touches[i] as Touch & { radiusX?: number; radiusY?: number };
        const rx = typeof t.radiusX === 'number' && t.radiusX > 0 ? t.radiusX * 2 : 0;
        const ry = typeof t.radiusY === 'number' && t.radiusY > 0 ? t.radiusY * 2 : 0;
        arr.push({ x: t.clientX, y: t.clientY, w: rx, h: ry, t: now });
      }
      lastTouchGeomRef.current = arr;
      onTouchGeomRef.current?.();
    };

    el.addEventListener('touchstart', recordTouchGeom, { passive: true });
    el.addEventListener('touchmove', recordTouchGeom, { passive: true });

    return () => {
      ro.disconnect();
      el.removeEventListener('touchstart', recordTouchGeom);
      el.removeEventListener('touchmove', recordTouchGeom);
    };
  }, [page?.id]);

  const showEraser = (cx: number, cy: number, sizePx: number, palm: boolean) => {
    const el = eraserCursorRef.current;
    if (!el) return;
    el.style.display = 'block';
    el.classList.toggle('is-palm', palm);
    el.style.width = `${sizePx}px`;
    el.style.height = `${sizePx}px`;
    el.style.left = `${cx - sizePx / 2}px`;
    el.style.top = `${cy - sizePx / 2}px`;
  };

  const hideEraser = () => {
    const el = eraserCursorRef.current;
    if (!el) return;
    el.style.display = 'none';
    el.classList.remove('is-palm');
  };

  const clearLive = useCallback(() => {
    const lc = liveCanvasRef.current;
    if (!lc) return;
    const ctx = lc.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, lc.width, lc.height);
  }, []);

  const getCanvasTransform = (canvas: HTMLCanvasElement) => {
    const { page: p, zoom: z, isInfinite: inf, viewX: vx, viewY: vy, viewportSize: vs } =
      stateRef.current;
    if (!p) return { sx: 1, sy: 1, ox: 0, oy: 0 };
    if (inf) {
      const sx = (canvas.width / Math.max(1, vs.w)) * z;
      const sy = (canvas.height / Math.max(1, vs.h)) * z;
      return { sx, sy, ox: -vx * sx, oy: -vy * sy };
    }
    return { sx: canvas.width / p.boardW, sy: canvas.height / p.boardH, ox: 0, oy: 0 };
  };

  const redrawStrokes = useCallback(() => {
    const p = stateRef.current.page;
    const dc = drawCanvasRef.current;
    if (!p || !dc) return;
    const ctx = dc.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, dc.width, dc.height);
    const { sx, sy, ox, oy } = getCanvasTransform(dc);
    drawStrokes(ctx, p.strokes, sx, sy, ox, oy);
    clearLive();
  }, [clearLive]);

  const renderBackground = useCallback(async () => {
    const { page: p, isInfinite: inf, zoom: z, viewX: vx, viewY: vy, viewportSize: vs } =
      stateRef.current;
    const pc = pdfCanvasRef.current;
    if (!p || !pc) return;
    const ctx = pc.getContext('2d');
    if (!ctx) return;

    const token = ++bgTokenRef.current;
    if (pdfRenderTaskRef.current) {
      try {
        pdfRenderTaskRef.current.cancel();
      } catch {
        // ignore
      }
      pdfRenderTaskRef.current = null;
    }

    const isDarkSurface = isDarkBoardTemplate(p.template) || (p.type === 'pdf' && !!p.darkPdf);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, pc.width, pc.height);
    ctx.fillStyle =
      p.template === 'green'
        ? '#134e34'
        : isDarkSurface
        ? '#16181e'
        : p.template === 'cream'
        ? '#f7f4eb'
        : '#ffffff';
    ctx.fillRect(0, 0, pc.width, pc.height);

    if (p.type === 'pdf' && p.pdfDoc && p.pageNum) {
      const snapKey = `${p.id}:${p.pageNum}:${!!p.darkPdf}:${p.boardW}x${p.boardH}`;
      const snap = pdfSnapshotRef.current;
      if (snap && snap.key === snapKey && snap.canvas.width > 0 && snap.canvas.height > 0) {
        ctx.drawImage(snap.canvas, 0, 0, pc.width, pc.height);
      }

      // While actively 2-finger pinching, keep the smooth scaled snapshot visible and defer heavy vector PDF re-render until settled
      if (pinchRef.current) {
        if (pdfZoomRenderTimerRef.current) clearTimeout(pdfZoomRenderTimerRef.current);
        pdfZoomRenderTimerRef.current = window.setTimeout(() => {
          pdfZoomRenderTimerRef.current = null;
          renderBackground();
        }, 110);
        return;
      }

      try {
        const pdfPage = await p.pdfDoc.getPage(p.pageNum);
        if (token !== bgTokenRef.current) return;
        const off = document.createElement('canvas');
        off.width = pc.width;
        off.height = pc.height;
        const octx = off.getContext('2d');
        if (!octx) return;
        octx.fillStyle = isDarkSurface ? '#16181e' : '#ffffff';
        octx.fillRect(0, 0, off.width, off.height);

        const vp = pdfPage.getViewport({ scale: pc.width / p.boardW });
        await renderPdfViewportToCtx(
          pdfPage,
          octx,
          off,
          vp,
          !!p.darkPdf,
          (task) => {
            pdfRenderTaskRef.current = task;
          },
          () => token !== bgTokenRef.current
        );
        pdfRenderTaskRef.current = null;
        if (token !== bgTokenRef.current) return;

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, pc.width, pc.height);
        ctx.drawImage(off, 0, 0);
        pdfSnapshotRef.current = { key: snapKey, canvas: off };
      } catch (err: unknown) {
        if (
          err &&
          typeof err === 'object' &&
          'name' in err &&
          (err as { name: string }).name === 'RenderingCancelledException'
        ) {
          return;
        }
      }
    } else if (inf) {
      const unit = (pc.width / Math.max(1, vs.w)) * z;
      drawTemplate(ctx, p.template, pc.width, pc.height, unit, vx, vy);
    } else {
      drawTemplate(ctx, p.template, pc.width, pc.height, pc.width / p.boardW);
    }

    if (p.type !== 'pdf' && p.bgImage) {
      const bgEl = await loadImageElement(p.bgImage, bgImgCacheRef.current);
      if (token === bgTokenRef.current && bgEl && bgEl.naturalWidth > 0) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        const scale = Math.max(pc.width / bgEl.naturalWidth, pc.height / bgEl.naturalHeight);
        const dw = bgEl.naturalWidth * scale;
        const dh = bgEl.naturalHeight * scale;
        ctx.drawImage(bgEl, (pc.width - dw) / 2, (pc.height - dh) / 2, dw, dh);
      }
    }
  }, []);

  const syncCanvasDimensions = useCallback(() => {
    const { page: p, zoom: z, isInfinite: inf, viewportSize: vs } = stateRef.current;
    const pc = pdfCanvasRef.current;
    const dc = drawCanvasRef.current;
    const lc = liveCanvasRef.current;
    const centerer = centererRef.current;
    if (!p || !pc || !dc || !lc || !centerer) return;

    const w = inf ? Math.max(120, vs.w) : Math.max(50, Math.round(p.boardW * z));
    const h = inf ? Math.max(120, vs.h) : Math.max(50, Math.round(p.boardH * z));
    const sc = pixelScale(w, h);
    const pw = Math.max(1, Math.round(w * sc));
    const ph = Math.max(1, Math.round(h * sc));

    [pc, dc, lc].forEach((c) => {
      if (c.width !== pw || c.height !== ph) {
        c.width = pw;
        c.height = ph;
      }
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
    });

    centerer.style.width = `${w}px`;
    centerer.style.height = `${h}px`;
  }, []);

  useLayoutEffect(() => {
    if (!page) return;
    syncCanvasDimensions();

    const pending = pendingPinchAnchorRef.current;
    if (pending && !isInfinite) {
      const sc = scrollRef.current;
      const c = centererRef.current;
      if (sc && c) {
        const nr = c.getBoundingClientRect();
        sc.scrollLeft += nr.left + pending.lx * zoom - pending.mx;
        sc.scrollTop += nr.top + pending.ly * zoom - pending.my;
      }
      pendingPinchAnchorRef.current = null;
    }

    renderBackground();
    redrawStrokes();
  }, [
    page?.id,
    page?.type,
    page?.template,
    page?.bgImage,
    page?.darkPdf,
    page?.boardW,
    page?.boardH,
    page?.infinite,
    page?.panX,
    page?.panY,
    viewportSize.w,
    viewportSize.h,
    zoom,
    isInfinite,
    syncCanvasDimensions,
    renderBackground,
    redrawStrokes,
  ]);

  useEffect(() => {
    if (!page) return;
    redrawStrokes();
  }, [page?.id, page?.strokes, redrawStrokes]);

  // Fit on resize if autoFit enabled (only for fixed-aspect PDF/standard boards)
  useEffect(() => {
    if (!page || isInfinite) return;
    let rzTimer: number | null = null;
    const onResize = () => {
      if (rzTimer) clearTimeout(rzTimer);
      rzTimer = window.setTimeout(() => {
        const sc = scrollRef.current;
        const p = stateRef.current.page;
        if (!sc || !p || p.infinite) return;
        if (autoFit) {
          const aw = Math.max(120, sc.clientWidth - 12);
          const ah = Math.max(120, sc.clientHeight - 12);
          const fitted = clamp(Math.min(aw / p.boardW, ah / p.boardH), 0.2, 4);
          onZoomChange(fitted, true);
        }
      }, 150);
    };
    window.addEventListener('resize', onResize);
    return () => {
      if (rzTimer) clearTimeout(rzTimer);
      window.removeEventListener('resize', onResize);
    };
  }, [page, isInfinite, autoFit, onZoomChange]);

  // Refit canvas when 50/50 split board toggles or Full Page zoom activates
  useEffect(() => {
    if (!page || !autoFit || isInfinite) return;
    const t = window.setTimeout(() => {
      const sc = scrollRef.current;
      const p = stateRef.current.page;
      if (!sc || !p || p.infinite) return;
      const aw = Math.max(120, sc.clientWidth - 12);
      const ah = Math.max(120, sc.clientHeight - 12);
      const fitted = clamp(Math.min(aw / p.boardW, ah / p.boardH), 0.2, 4);
      sc.scrollLeft = 0;
      sc.scrollTop = 0;
      onZoomChange(fitted, true);
    }, 40);
    return () => clearTimeout(t);
  }, [splitMode, page?.id, isInfinite, autoFit, onZoomChange]);

  // Clear active lasso / single-stroke selection when switching tools or pages
  useEffect(() => {
    if (tool !== 'lasso' || !page) {
      setLassoSel(null);
      lassoPathRef.current = null;
    } else if (lassoSel && lassoSel.pageId !== page.id) {
      setLassoSel(null);
      lassoPathRef.current = null;
    }
  }, [tool, page?.id, lassoSel]);

  useEffect(() => {
    if (
      !page ||
      (tool !== 'select' && tool !== 'shape' && tool !== 'pen')
    ) {
      setSelectedStroke(null);
      return;
    }
    if (
      selectedStroke &&
      (selectedStroke.pageId !== page.id ||
        selectedStroke.index < 0 ||
        selectedStroke.index >= page.strokes.length ||
        page.strokes[selectedStroke.index]?.erase)
    ) {
      setSelectedStroke(null);
    }
  }, [tool, page, selectedStroke]);

  // Clean up any stale pointers, Space-pan key, & laser loop on blur / unmount
  useEffect(() => {
    const clearAllPointers = () => {
      pointersRef.current.clear();
      panRef.current = null;
      pinchRef.current = null;
      pendingPinchAnchorRef.current = null;
      palmStrokeRef.current = null;
      snipRectRef.current = null;
      lassoPathRef.current = null;
      suppressDrawRef.current = false;
      spaceDownRef.current = false;
      setSpacePanActive(false);
      hideEraser();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement)
      ) {
        if (!stateRef.current.canvasLocked) {
          e.preventDefault();
          if (!spaceDownRef.current) {
            spaceDownRef.current = true;
            setSpacePanActive(true);
          }
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        spaceDownRef.current = false;
        setSpacePanActive(false);
      }
    };
    window.addEventListener('blur', clearAllPointers);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('blur', clearAllPointers);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (laserRafRef.current) cancelAnimationFrame(laserRafRef.current);
      if (pdfZoomRenderTimerRef.current) clearTimeout(pdfZoomRenderTimerRef.current);
    };
  }, []);

  // Unified FX loop: Laser Pointer fade + Pulsing "lup-ghup" fade-out pencil
  const runLaserLoop = useCallback(() => {
    const lc = liveCanvasRef.current;
    const p = stateRef.current.page;
    if (!lc || !p) {
      laserRafRef.current = null;
      return;
    }
    const ctx = lc.getContext('2d');
    if (!ctx) {
      laserRafRef.current = null;
      return;
    }

    const now = performance.now();
    const LIFE_MS = 1350;
    const PULSE_LIFE_MS = 4200;
    laserTrailRef.current = laserTrailRef.current.filter((pt) => now - pt.t < LIFE_MS);
    pulseFadeStrokesRef.current = pulseFadeStrokesRef.current.filter(
      (item) => now - item.createdAt < PULSE_LIFE_MS
    );

    const activePulse =
      curStrokeRef.current &&
      !curStrokeRef.current.erase &&
      !curStrokeRef.current.shape &&
      curStrokeRef.current.brush === 'pulseFade'
        ? curStrokeRef.current
        : null;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, lc.width, lc.height);

    const pts = laserTrailRef.current;
    const pulseItems = pulseFadeStrokesRef.current;
    if (!pts.length && !pulseItems.length && !activePulse) {
      laserRafRef.current = null;
      return;
    }

    const { sx, sy, ox, oy } = getCanvasTransform(lc);

    // 1. Render active + fading pulseFade strokes
    if (pulseItems.length || activePulse) {
      ctx.save();
      ctx.setTransform(sx, 0, 0, sy, ox, oy);
      for (const item of pulseItems) {
        drawPulseFadeStroke(ctx, item.stroke, now - item.createdAt, PULSE_LIFE_MS);
      }
      if (activePulse) {
        drawPulseFadeStroke(ctx, activePulse, 0, PULSE_LIFE_MS);
      }
      ctx.restore();
    }

    // 2. Render laser pointer trail
    if (pts.length) {
      ctx.save();
      ctx.setTransform(sx, 0, 0, sy, ox, oy);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        // Break segments if pointer lifted (>120ms gap)
        if (b.t - a.t > 120) continue;
        const age = (now - b.t) / LIFE_MS;
        const alpha = Math.max(0, 1 - age);
        const width = Math.max(3, (1 - age * 0.65) * 11);

        ctx.globalAlpha = alpha * 0.55;
        ctx.strokeStyle = '#ff2a4b';
        ctx.shadowColor = '#ff2a4b';
        ctx.shadowBlur = 18;
        ctx.lineWidth = width * 1.9;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#ffffff';
        ctx.shadowBlur = 6;
        ctx.lineWidth = width * 0.65;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // Glowing tip dot at latest point
      const tip = pts[pts.length - 1];
      const tipAlpha = Math.max(0, 1 - (now - tip.t) / LIFE_MS);
      if (tipAlpha > 0.15) {
        ctx.globalAlpha = tipAlpha;
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#ff2a4b';
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    laserRafRef.current = requestAnimationFrame(runLaserLoop);
  }, []);

  const drawSnipOverlay = (
    rect: { x1: number; y1: number; x2: number; y2: number },
    accentColor = '#00c4ff'
  ) => {
    const lc = liveCanvasRef.current;
    const p = stateRef.current.page;
    if (!lc || !p) return;
    const ctx = lc.getContext('2d');
    if (!ctx) return;

    const { sx, sy, ox, oy } = getCanvasTransform(lc);
    const x = Math.min(rect.x1, rect.x2) * sx + ox;
    const y = Math.min(rect.y1, rect.y2) * sy + oy;
    const w = Math.abs(rect.x2 - rect.x1) * sx;
    const h = Math.abs(rect.y2 - rect.y1) * sy;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, lc.width, lc.height);

    // Dimmed surrounding area
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.fillRect(0, 0, lc.width, lc.height);
    ctx.clearRect(x, y, w, h);

    // Crisp dashed selection border
    ctx.save();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  };

  const drawLassoOverlay = (pts: Point[]) => {
    const lc = liveCanvasRef.current;
    const p = stateRef.current.page;
    if (!lc || !p || pts.length < 2) return;
    const ctx = lc.getContext('2d');
    if (!ctx) return;

    const { sx, sy, ox, oy } = getCanvasTransform(lc);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, lc.width, lc.height);

    ctx.save();
    ctx.setTransform(sx, 0, 0, sy, ox, oy);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(0, 196, 255, 0.1)';
    ctx.fill();
    ctx.strokeStyle = '#00c4ff';
    ctx.lineWidth = Math.max(2, 2.5 / Math.max(0.25, stateRef.current.zoom));
    ctx.setLineDash([8 / Math.max(0.25, stateRef.current.zoom), 6 / Math.max(0.25, stateRef.current.zoom)]);
    ctx.stroke();
    ctx.restore();
  };

  const clientToLogical = (cx: number, cy: number): Point => {
    const dc = drawCanvasRef.current;
    if (!dc) return { x: 0, y: 0 };
    const r = dc.getBoundingClientRect();
    const { zoom: z, isInfinite: inf, viewX: vx, viewY: vy } = stateRef.current;
    return {
      x: (inf ? vx : 0) + (cx - r.left) / z,
      y: (inf ? vy : 0) + (cy - r.top) / z,
    };
  };

  const getTouchPoints = (): PointerEntry[] => {
    const arr: PointerEntry[] = [];
    pointersRef.current.forEach((v) => {
      if (v.type === 'touch') arr.push(v);
    });
    return arr;
  };

  const resolveTouchDims = (e: React.PointerEvent<HTMLDivElement>) => {
    let w = e.width || 1;
    let h = e.height || 1;
    const now = performance.now();
    let bestDist = 42;
    for (const tg of lastTouchGeomRef.current) {
      if (now - tg.t > 140) continue;
      const d = Math.hypot(tg.x - e.clientX, tg.y - e.clientY);
      if (d < bestDist) {
        bestDist = d;
        if (tg.w > w) w = tg.w;
        if (tg.h > h) h = tg.h;
      }
    }
    return { w, h };
  };

  const getTouchMetrics = () => {
    const ps = getTouchPoints();
    if (!ps.length) return { x: 0, y: 0, n: 0, span: 0 };
    let x = 0;
    let y = 0;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let maxDim = 0;
    for (const p of ps) {
      x += p.x;
      y += p.y;
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
      maxDim = Math.max(maxDim, p.w || 1, p.h || 1);
    }
    const clusterSpan = ps.length >= 2 ? Math.hypot(maxX - minX, maxY - minY) + maxDim : maxDim;
    return { x: x / ps.length, y: y / ps.length, n: ps.length, span: clusterSpan };
  };

  const isPalmDetected = (pts: PointerEntry[]): boolean => {
    const { palmEraseOn: on, palmSensitivity: sens } = stateRef.current;
    if (!on || pts.length === 0) return false;
    // 3+ touches always trigger palm erase cleanly
    if (pts.length >= 3) return true;
    if (sens === 'threePlus') return false;

    // With 2 fingers down, treat as palm ONLY if one contact has wide flat-palm geometry;
    // two normal slim fingertips are reserved for 2-finger pinch-zoom & PDF pan!
    if (pts.length === 2) {
      return pts.some((pt) => {
        const w = pt.w || 1;
        const h = pt.h || 1;
        const maxDim = Math.max(w, h);
        const area = w * h;
        return sens === 'wide' ? area >= 180 || maxDim >= 15 : area >= 240 || maxDim >= 19;
      });
    }

    const pt = pts[0];
    const w = pt.w || 1;
    const h = pt.h || 1;
    const maxDim = Math.max(w, h);
    const area = w * h;
    const base = fingerBaselineRef.current;

    const highAdaptivePressure =
      base.pressureCount >= 2 &&
      base.pressure > 0.05 &&
      base.pressure < 0.62 &&
      pt.pressure >= Math.max(0.62, base.pressure * 1.28);

    if (sens === 'wide') {
      return area >= 130 || maxDim >= 13 || highAdaptivePressure;
    }

    // Balanced ('auto'): easy, natural single-palm detection + adaptive finger baseline
    const adaptiveDim =
      base.count >= 2 && base.dim > 2 ? Math.max(16, base.dim * 1.38) : 17;
    const adaptiveArea =
      base.count >= 2 && base.area > 4 ? Math.max(185, base.area * 1.7) : 200;
    return area >= adaptiveArea || maxDim >= adaptiveDim || highAdaptivePressure;
  };

  const clearLongPress = () => {
    if (longPressRef.current?.timer) {
      window.clearTimeout(longPressRef.current.timer);
    }
    longPressRef.current = null;
  };

  const cancelCurrentStroke = (popHistoryEntry: boolean) => {
    clearLongPress();
    const p = stateRef.current.page;
    if (!curStrokeRef.current) return;
    const wasPulse = curStrokeRef.current.brush === 'pulseFade' && !curStrokeRef.current.erase && !curStrokeRef.current.shape;
    curStrokeRef.current = null;
    drawingRef.current = false;
    onDrawingActiveChange?.(false);
    activePointerRef.current = null;
    activePointerTypeRef.current = '';
    clearLive();
    redrawStrokes();
    if (popHistoryEntry && !wasPulse && p) {
      onPopHistory(p.id);
    }
  };

  const startPalmErase = () => {
    if (palmStrokeRef.current) return;
    const p = stateRef.current.page;
    if (!p) return;

    panRef.current = null;
    snipRectRef.current = null;
    cancelCurrentStroke(true);

    onPushHistory(p.id);
    const c = getTouchMetrics();
    const z = stateRef.current.zoom;
    const minLogical = 68 / clamp(z, 0.5, 2.2);
    const spanLogical = c.span > 20 ? (c.span * 0.85) / Math.max(0.2, z) : 0;
    const w = clamp(Math.max(stateRef.current.eraserSize * 1.35, minLogical, spanLogical), 60, 150);
    const stroke: Stroke = {
      color: stateRef.current.color,
      width: w,
      erase: true,
      brush: 'normal',
      pts: [clientToLogical(c.x, c.y)],
    };
    palmStrokeRef.current = { stroke, multi: c.n >= 2 };
    suppressDrawRef.current = true;
    onDrawingActiveChange?.(true);
    showEraser(c.x, c.y, w * z, true);

    const dc = drawCanvasRef.current;
    if (dc) {
      const ctx = dc.getContext('2d');
      const { sx, sy, ox, oy } = getCanvasTransform(dc);
      if (ctx) liveSegment(ctx, stroke, sx, sy, undefined, ox, oy);
    }
  };

  onTouchGeomRef.current = () => {
    if (
      palmStrokeRef.current ||
      (drawingRef.current && activePointerTypeRef.current === 'pen') ||
      pointersRef.current.size === 0
    ) {
      return;
    }
    const now = performance.now();
    let updated = false;
    pointersRef.current.forEach((ptr) => {
      if (ptr.type !== 'touch') return;
      for (const tg of lastTouchGeomRef.current) {
        if (now - tg.t > 140) continue;
        if (Math.hypot(tg.x - ptr.x, tg.y - ptr.y) < 42) {
          if (tg.w > ptr.w) {
            ptr.w = tg.w;
            updated = true;
          }
          if (tg.h > ptr.h) {
            ptr.h = tg.h;
            updated = true;
          }
        }
      }
    });
    if (updated && isPalmDetected(getTouchPoints())) {
      pinchRef.current = null;
      startPalmErase();
    }
  };

  const applyZoomAnchored = (nz: number, anchor?: Point) => {
    const sc = scrollRef.current;
    const c = centererRef.current;
    const { page: p, zoom: oldZ, isInfinite: inf, viewX: vx, viewY: vy } = stateRef.current;
    if (!sc || !p) return;
    const clamped = clamp(nz, 0.2, 4);
    if (Math.abs(clamped - oldZ) < 0.001) return;

    const scRect = sc.getBoundingClientRect();
    const clientAnchorX = anchor ? anchor.x : scRect.left + scRect.width / 2;
    const clientAnchorY = anchor ? anchor.y : scRect.top + scRect.height / 2;
    const ax = clientAnchorX - scRect.left;
    const ay = clientAnchorY - scRect.top;

    if (inf) {
      const worldX = vx + ax / oldZ;
      const worldY = vy + ay / oldZ;
      onZoomChange(clamped, false);
      onPanChange?.(p.id, worldX - ax / clamped, worldY - ay / clamped);
      return;
    }

    if (c) {
      const cr = c.getBoundingClientRect();
      pendingPinchAnchorRef.current = {
        lx: (clientAnchorX - cr.left) / oldZ,
        ly: (clientAnchorY - cr.top) / oldZ,
        mx: clientAnchorX,
        my: clientAnchorY,
      };
    }

    onZoomChange(clamped, false);
  };

  const drawShapePreview = (stroke: Stroke) => {
    const p = stateRef.current.page;
    const lc = liveCanvasRef.current;
    if (!p || !lc) return;
    const ctx = lc.getContext('2d');
    if (!ctx) return;
    clearLive();
    const { sx, sy, ox, oy } = getCanvasTransform(lc);
    drawStrokes(ctx, [stroke], sx, sy, ox, oy);

    // Subtle center dot & dashed radius guide while dragging out a Circle
    if (stroke.shape === 'circle' && stroke.pts.length >= 2) {
      const a = stroke.pts[0];
      const b = stroke.pts[1];
      const r = Math.hypot(b.x - a.x, b.y - a.y);
      ctx.save();
      ctx.setTransform(sx, 0, 0, sy, ox, oy);
      ctx.strokeStyle = '#00c4ff';
      ctx.fillStyle = '#00c4ff';
      ctx.lineWidth = Math.max(1.5, stroke.width * 0.5);
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(a.x, a.y, Math.max(4, stroke.width * 0.9), 0, Math.PI * 2);
      ctx.fill();

      if (r >= 24) {
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2 - 12;
        ctx.font = "700 13px 'Plus Jakarta Sans', sans-serif";
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(11, 14, 20, 0.85)';
        const lbl = `r = ${Math.round(r)}`;
        ctx.strokeText(lbl, mx, my);
        ctx.fillStyle = '#7fe3ff';
        ctx.fillText(lbl, mx, my);
      }
      ctx.restore();
    }
  };

  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = stateRef.current.page;
    if (!p) return;
    onBoardInteraction();

    const target = e.target as HTMLElement;
    const isItemControl = !!target.closest(
      '.item-del, .resize-handle, .img-item.selected, .text-item.interactive'
    );

    if (e.pointerType === 'touch') {
      const { w, h } = resolveTouchDims(e);
      pointersRef.current.set(e.pointerId, {
        type: e.pointerType,
        x: e.clientX,
        y: e.clientY,
        w,
        h,
        pressure: e.pressure || 0,
        downAt: performance.now(),
      });

      if (drawingRef.current && activePointerTypeRef.current === 'pen') {
        return;
      }

      if (palmStrokeRef.current) {
        e.preventDefault();
        return;
      }

      const touchPts = getTouchPoints();
      if (isPalmDetected(touchPts)) {
        e.preventDefault();
        pinchRef.current = null;
        startPalmErase();
        return;
      }

      if (touchPts.length >= 2) {
        clearLongPress();
        e.preventDefault();
        cancelCurrentStroke(true);
        suppressDrawRef.current = true;

        if (touchPts.length === 2 && !stateRef.current.canvasLocked && scrollRef.current) {
          const touchIds: number[] = [];
          pointersRef.current.forEach((v, id) => {
            if (v.type === 'touch') touchIds.push(id);
          });
          if (touchIds.length === 2) {
            const p1 = pointersRef.current.get(touchIds[0])!;
            const p2 = pointersRef.current.get(touchIds[1])!;
            const dist = Math.max(12, Math.hypot(p2.x - p1.x, p2.y - p1.y));
            const mx = (p1.x + p2.x) / 2;
            const my = (p1.y + p2.y) / 2;
            const z0 = stateRef.current.zoom;
            const scRect = scrollRef.current.getBoundingClientRect();
            const cr = centererRef.current?.getBoundingClientRect();
            pinchRef.current = {
              id1: touchIds[0],
              id2: touchIds[1],
              startDist: dist,
              startZoom: z0,
              curZoom: z0,
              zooming: false,
              lx0: cr ? (mx - cr.left) / z0 : 0,
              ly0: cr ? (my - cr.top) / z0 : 0,
              worldX0: stateRef.current.viewX + (mx - scRect.left) / z0,
              worldY0: stateRef.current.viewY + (my - scRect.top) / z0,
            };
          }
        } else {
          pinchRef.current = null;
        }
        return;
      }
    }

    // Stylus barrel button or Mouse right-click tap -> open Radial Pie Menu on release if stationary
    if ((e.pointerType === 'mouse' || e.pointerType === 'pen') && e.button === 2) {
      e.preventDefault();
      rightClickTapRef.current = {
        id: e.pointerId,
        sx: e.clientX,
        sy: e.clientY,
        moved: false,
      };
      if (e.pointerType === 'pen') {
        cancelCurrentStroke(true);
        setRadialMenu({ open: true, x: e.clientX, y: e.clientY });
        rightClickTapRef.current = null;
        return;
      }
    }

    if (
      scrollRef.current &&
      !stateRef.current.canvasLocked &&
      ((e.pointerType === 'mouse' && (e.button === 1 || e.button === 2)) ||
        (e.button === 0 && spaceDownRef.current))
    ) {
      e.preventDefault();
      cancelCurrentStroke(true);
      panRef.current = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        sl: scrollRef.current.scrollLeft,
        st: scrollRef.current.scrollTop,
        vx: stateRef.current.viewX,
        vy: stateRef.current.viewY,
      };
      return;
    }

    if (isItemControl) return;
    if (suppressDrawRef.current) return;

    const currentTool = stateRef.current.tool;

    if (currentTool === 'pan' && scrollRef.current) {
      if (stateRef.current.canvasLocked) return;
      e.preventDefault();
      panRef.current = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        sl: scrollRef.current.scrollLeft,
        st: scrollRef.current.scrollTop,
        vx: stateRef.current.viewX,
        vy: stateRef.current.viewY,
      };
      if (onSelectTool && onSelectBrush && onSelectColor) {
        clearLongPress();
        const cx = e.clientX;
        const cy = e.clientY;
        const pid = e.pointerId;
        longPressRef.current = {
          id: pid,
          sx: cx,
          sy: cy,
          timer: window.setTimeout(() => {
            panRef.current = null;
            setRadialMenu({ open: true, x: cx, y: cy });
            longPressRef.current = null;
          }, 430),
        };
      }
      return;
    }

    if (currentTool === 'text') {
      if (target === drawCanvasRef.current || target === centererRef.current || target.id === 'textLayer') {
        e.preventDefault();
        const pos = clientToLogical(e.clientX, e.clientY);
        onOpenTextModal(pos.x, pos.y, null);
      }
      return;
    }

    if (currentTool === 'select') {
      const pos = clientToLogical(e.clientX, e.clientY);
      const tol = 16 / Math.max(0.4, stateRef.current.zoom);
      const hitIdx = findStrokeAtPoint(p.strokes, pos, tol);
      if (hitIdx !== null) {
        e.preventDefault();
        setSelectedStroke({ pageId: p.id, index: hitIdx });
        beginStrokeMoveGesture(e.pointerId, e.clientX, e.clientY, p, hitIdx);
      } else {
        setSelectedStroke(null);
      }
      return;
    }

    if (
      currentTool !== 'pen' &&
      currentTool !== 'eraser' &&
      currentTool !== 'shape' &&
      currentTool !== 'laser' &&
      currentTool !== 'snip' &&
      currentTool !== 'lasso'
    ) {
      return;
    }
    if (activePointerRef.current !== null) return;
    if (e.pointerType === 'touch' && !e.isPrimary) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (target !== drawCanvasRef.current) return;

    // Starting a new stroke outside the selection box auto-deselects cleanly
    setSelectedStroke(null);

    e.preventDefault();
    activePointerRef.current = e.pointerId;
    activePointerTypeRef.current = e.pointerType;
    try {
      drawCanvasRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    drawingRef.current = true;
    onDrawingActiveChange?.(true);

    // Arm stationary long-press (~430ms with <8px movement) to pop Radial Pie Menu cleanly
    if (onSelectTool && onSelectBrush && onSelectColor) {
      clearLongPress();
      const cx = e.clientX;
      const cy = e.clientY;
      const pid = e.pointerId;
      longPressRef.current = {
        id: pid,
        sx: cx,
        sy: cy,
        timer: window.setTimeout(() => {
          cancelCurrentStroke(true);
          try {
            drawCanvasRef.current?.releasePointerCapture(pid);
          } catch {
            // ignore
          }
          setRadialMenu({ open: true, x: cx, y: cy });
          longPressRef.current = null;
        }, 430),
      };
    }

    const rawPos = clientToLogical(e.clientX, e.clientY);
    const pos: Point = {
      x: rawPos.x,
      y: rawPos.y,
      p: e.pointerType === 'pen' ? clamp(e.pressure || 0.5, 0.08, 1) : 0,
      t: performance.now(),
    };

    if (currentTool === 'laser') {
      laserTrailRef.current.push({ x: pos.x, y: pos.y, t: performance.now() });
      if (!laserRafRef.current) laserRafRef.current = requestAnimationFrame(runLaserLoop);
      return;
    }

    if (currentTool === 'lasso') {
      setLassoSel(null);
      lassoPathRef.current = [pos];
      clearLive();
      return;
    }

    if (currentTool === 'snip') {
      snipRectRef.current = { x1: pos.x, y1: pos.y, x2: pos.x, y2: pos.y };
      drawSnipOverlay(snipRectRef.current, '#00c4ff');
      return;
    }

    if (currentTool === 'eraser' && stateRef.current.eraserMode === 'stroke') {
      const tol = Math.max(14, (stateRef.current.eraserSize * 0.48) / Math.max(0.35, stateRef.current.zoom));
      strokeEraseSessionRef.current = {
        pageId: p.id,
        active: true,
        pushed: false,
        strokes: [...p.strokes],
      };
      const hitIdx = findStrokeAtPoint(strokeEraseSessionRef.current.strokes, pos, tol);
      if (hitIdx !== null && onUpdateBoardItems) {
        onPushHistory(p.id);
        strokeEraseSessionRef.current.pushed = true;
        strokeEraseSessionRef.current.strokes = strokeEraseSessionRef.current.strokes.filter(
          (_, idx) => idx !== hitIdx
        );
        onUpdateBoardItems(p.id, { strokes: strokeEraseSessionRef.current.strokes }, false);
      }
      showEraser(e.clientX, e.clientY, Math.max(24, stateRef.current.eraserSize * 0.7 * stateRef.current.zoom), false);
      return;
    }

    const isPulseFade = currentTool === 'pen' && stateRef.current.brushType === 'pulseFade';
    if (!isPulseFade) {
      onPushHistory(p.id);
    }

    if (currentTool === 'shape') {
      const stroke: Stroke = {
        shape: stateRef.current.shapeType,
        color: stateRef.current.color,
        width: stateRef.current.brushSize,
        erase: false,
        brush: stateRef.current.brushType,
        pts: [pos, { x: pos.x, y: pos.y }],
      };
      curStrokeRef.current = stroke;
      drawShapePreview(stroke);
    } else {
      const isErase = currentTool === 'eraser';
      const stroke: Stroke = {
        color: stateRef.current.color,
        width: isErase ? stateRef.current.eraserSize : stateRef.current.brushSize,
        erase: isErase,
        brush: isErase ? 'normal' : stateRef.current.brushType,
        pts: [pos],
      };
      curStrokeRef.current = stroke;
      if (isPulseFade) {
        if (!laserRafRef.current) laserRafRef.current = requestAnimationFrame(runLaserLoop);
      } else {
        const dc = drawCanvasRef.current;
        const lc = liveCanvasRef.current;
        if (dc) {
          const ctx = dc.getContext('2d');
          const lctx = lc?.getContext('2d') || undefined;
          const { sx, sy, ox, oy } = getCanvasTransform(dc);
          if (ctx) liveSegment(ctx, stroke, sx, sy, lctx, ox, oy);
        }
        if (isErase) {
          showEraser(e.clientX, e.clientY, stateRef.current.eraserSize * stateRef.current.zoom, false);
        }
      }
    }
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = stateRef.current.page;
    if (!p) return;

    if (
      longPressRef.current &&
      longPressRef.current.id === e.pointerId &&
      Math.hypot(e.clientX - longPressRef.current.sx, e.clientY - longPressRef.current.sy) >= 8
    ) {
      clearLongPress();
    }
    if (
      rightClickTapRef.current &&
      rightClickTapRef.current.id === e.pointerId &&
      Math.hypot(e.clientX - rightClickTapRef.current.sx, e.clientY - rightClickTapRef.current.sy) >= 6
    ) {
      rightClickTapRef.current.moved = true;
    }

    if (e.pointerType === 'touch' && pointersRef.current.has(e.pointerId)) {
      const prev = pointersRef.current.get(e.pointerId)!;
      const { w, h } = resolveTouchDims(e);
      pointersRef.current.set(e.pointerId, {
        ...prev,
        x: e.clientX,
        y: e.clientY,
        w: Math.max(w, prev.w > 2 ? prev.w * 0.9 : 1),
        h: Math.max(h, prev.h > 2 ? prev.h * 0.9 : 1),
        pressure: Math.max(e.pressure || 0, prev.pressure * 0.92),
      });

      if (!palmStrokeRef.current && !(drawingRef.current && activePointerTypeRef.current === 'pen')) {
        const pts = getTouchPoints();
        if (isPalmDetected(pts)) {
          e.preventDefault();
          pinchRef.current = null;
          startPalmErase();
          return;
        }
      }

      if (pinchRef.current && !stateRef.current.canvasLocked && scrollRef.current) {
        const pinch = pinchRef.current;
        const p1 = pointersRef.current.get(pinch.id1);
        const p2 = pointersRef.current.get(pinch.id2);
        if (p1 && p2) {
          e.preventDefault();
          const dist = Math.max(12, Math.hypot(p2.x - p1.x, p2.y - p1.y));
          const mx = (p1.x + p2.x) / 2;
          const my = (p1.y + p2.y) / 2;

          if (!pinch.zooming && Math.abs(dist - pinch.startDist) > 8) {
            pinch.zooming = true;
            pinch.startDist = dist;
            pinch.startZoom = pinch.curZoom;
          }

          const nz = pinch.zooming
            ? clamp(pinch.startZoom * (dist / pinch.startDist), 0.2, 4)
            : pinch.curZoom;
          pinch.curZoom = nz;

          const sc = scrollRef.current;
          const scRect = sc.getBoundingClientRect();

          if (stateRef.current.isInfinite) {
            const nextVx = pinch.worldX0 - (mx - scRect.left) / nz;
            const nextVy = pinch.worldY0 - (my - scRect.top) / nz;
            if (Math.abs(nz - stateRef.current.zoom) > 0.002) {
              onZoomChange(nz, false);
            }
            onPanChange?.(p.id, nextVx, nextVy);
          } else {
            if (Math.abs(nz - stateRef.current.zoom) > 0.002) {
              pendingPinchAnchorRef.current = {
                lx: pinch.lx0,
                ly: pinch.ly0,
                mx,
                my,
              };
              onZoomChange(nz, false);
            } else if (centererRef.current) {
              const cr = centererRef.current.getBoundingClientRect();
              sc.scrollLeft += cr.left + pinch.lx0 * stateRef.current.zoom - mx;
              sc.scrollTop += cr.top + pinch.ly0 * stateRef.current.zoom - my;
            }
          }
          return;
        }
      }
    }

    if (palmStrokeRef.current && e.pointerType === 'touch') {
      const c = getTouchMetrics();
      if (c.n >= 1) {
        const pos = clientToLogical(c.x, c.y);
        const stroke = palmStrokeRef.current.stroke;
        const last = stroke.pts[stroke.pts.length - 1];
        if (Math.hypot(pos.x - last.x, pos.y - last.y) > 0.5) {
          stroke.pts.push(pos);
          const dc = drawCanvasRef.current;
          if (dc) {
            const ctx = dc.getContext('2d');
            const { sx, sy, ox, oy } = getCanvasTransform(dc);
            if (ctx) liveSegment(ctx, stroke, sx, sy, undefined, ox, oy);
          }
        }
        showEraser(c.x, c.y, stroke.width * stateRef.current.zoom, true);
      }
      e.preventDefault();
      return;
    }

    if (panRef.current && e.pointerId === panRef.current.id && scrollRef.current) {
      if (stateRef.current.isInfinite) {
        const z = stateRef.current.zoom;
        onPanChange?.(
          p.id,
          panRef.current.vx - (e.clientX - panRef.current.x) / z,
          panRef.current.vy - (e.clientY - panRef.current.y) / z
        );
      } else {
        scrollRef.current.scrollLeft = panRef.current.sl - (e.clientX - panRef.current.x);
        scrollRef.current.scrollTop = panRef.current.st - (e.clientY - panRef.current.y);
      }
      return;
    }

    if (drawingRef.current && e.pointerId === activePointerRef.current) {
      const rawPos = clientToLogical(e.clientX, e.clientY);
      const pos: Point = {
        x: rawPos.x,
        y: rawPos.y,
        p: e.pointerType === 'pen' ? clamp(e.pressure || 0.5, 0.08, 1) : 0,
        t: performance.now(),
      };

      if (stateRef.current.tool === 'laser') {
        laserTrailRef.current.push({ x: pos.x, y: pos.y, t: performance.now() });
        if (!laserRafRef.current) laserRafRef.current = requestAnimationFrame(runLaserLoop);
        return;
      }

      if (stateRef.current.tool === 'lasso' && lassoPathRef.current) {
        const last = lassoPathRef.current[lassoPathRef.current.length - 1];
        if (!last || Math.hypot(pos.x - last.x, pos.y - last.y) >= 4) {
          lassoPathRef.current.push(pos);
          drawLassoOverlay(lassoPathRef.current);
        }
        return;
      }

      if (stateRef.current.tool === 'snip' && snipRectRef.current) {
        snipRectRef.current.x2 = pos.x;
        snipRectRef.current.y2 = pos.y;
        drawSnipOverlay(snipRectRef.current, '#00c4ff');
        return;
      }

      if (
        stateRef.current.tool === 'eraser' &&
        stateRef.current.eraserMode === 'stroke' &&
        strokeEraseSessionRef.current.active
      ) {
        const sess = strokeEraseSessionRef.current;
        const tol = Math.max(14, (stateRef.current.eraserSize * 0.48) / Math.max(0.35, stateRef.current.zoom));
        const hitIdx = findStrokeAtPoint(sess.strokes, pos, tol);
        if (hitIdx !== null && onUpdateBoardItems) {
          if (!sess.pushed) {
            onPushHistory(p.id);
            sess.pushed = true;
          }
          sess.strokes = sess.strokes.filter((_, idx) => idx !== hitIdx);
          onUpdateBoardItems(p.id, { strokes: sess.strokes }, false);
        }
        showEraser(e.clientX, e.clientY, Math.max(24, stateRef.current.eraserSize * 0.7 * stateRef.current.zoom), false);
        return;
      }

      if (curStrokeRef.current) {
        const stroke = curStrokeRef.current;
        if (stroke.shape) {
          stroke.pts[1] = pos;
          drawShapePreview(stroke);
        } else {
          const last = stroke.pts[stroke.pts.length - 1];
          if (Math.hypot(pos.x - last.x, pos.y - last.y) < 0.6) return;
          stroke.pts.push(pos);
          if (stroke.brush === 'pulseFade' && !stroke.erase) {
            if (!laserRafRef.current) laserRafRef.current = requestAnimationFrame(runLaserLoop);
            return;
          }
          const dc = drawCanvasRef.current;
          const lc = liveCanvasRef.current;
          if (dc) {
            const ctx = dc.getContext('2d');
            const lctx = lc?.getContext('2d') || undefined;
            const { sx, sy, ox, oy } = getCanvasTransform(dc);
            if (ctx) liveSegment(ctx, stroke, sx, sy, lctx, ox, oy);
          }
          if (stroke.erase) {
            showEraser(e.clientX, e.clientY, stroke.width * stateRef.current.zoom, false);
          }
        }
        return;
      }
    }

    if (stateRef.current.tool === 'eraser' && !palmStrokeRef.current) {
      const sz =
        stateRef.current.eraserMode === 'stroke'
          ? Math.max(24, stateRef.current.eraserSize * 0.7)
          : stateRef.current.eraserSize;
      showEraser(e.clientX, e.clientY, sz * stateRef.current.zoom, false);
    } else if (!palmStrokeRef.current) {
      hideEraser();
    }
  };

  const handleViewportPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    clearLongPress();
    const p = stateRef.current.page;
    const endedPtr = pointersRef.current.get(e.pointerId);
    pointersRef.current.delete(e.pointerId);
    const remainingTouches = getTouchPoints().length;

    if (rightClickTapRef.current && rightClickTapRef.current.id === e.pointerId) {
      const rc = rightClickTapRef.current;
      rightClickTapRef.current = null;
      if (!rc.moved && onSelectTool && onSelectBrush && onSelectColor) {
        panRef.current = null;
        setRadialMenu({ open: true, x: e.clientX, y: e.clientY });
        if (remainingTouches === 0) suppressDrawRef.current = false;
        return;
      }
    }

    if (palmStrokeRef.current) {
      if (remainingTouches === 0) {
        const finished = palmStrokeRef.current.stroke;
        palmStrokeRef.current = null;
        hideEraser();
        onDrawingActiveChange?.(false);
        if (p) onCommitStroke(p.id, finished);
        suppressDrawRef.current = false;
      }
      return;
    }

    if (
      pinchRef.current &&
      (e.pointerId === pinchRef.current.id1 ||
        e.pointerId === pinchRef.current.id2 ||
        remainingTouches < 2)
    ) {
      pinchRef.current = null;
      if (pdfZoomRenderTimerRef.current) {
        clearTimeout(pdfZoomRenderTimerRef.current);
        pdfZoomRenderTimerRef.current = null;
      }
      renderBackground();
      if (remainingTouches === 0) suppressDrawRef.current = false;
      return;
    }

    if (panRef.current && e.pointerId === panRef.current.id) {
      panRef.current = null;
      if (remainingTouches === 0) suppressDrawRef.current = false;
      return;
    }

    if (!drawingRef.current || e.pointerId !== activePointerRef.current) {
      if (remainingTouches === 0) suppressDrawRef.current = false;
      return;
    }

    drawingRef.current = false;
    onDrawingActiveChange?.(false);
    activePointerRef.current = null;
    activePointerTypeRef.current = '';
    strokeEraseSessionRef.current.active = false;
    try {
      drawCanvasRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    if (stateRef.current.tool === 'laser') {
      if (remainingTouches === 0) suppressDrawRef.current = false;
      return;
    }

    if (stateRef.current.tool === 'lasso' && lassoPathRef.current && p) {
      const poly = lassoPathRef.current;
      lassoPathRef.current = null;
      clearLive();
      if (poly.length >= 4) {
        const strokeIndices: number[] = [];
        const imageIds: string[] = [];
        const textIds: string[] = [];
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;

        p.strokes.forEach((s, idx) => {
          if (doesStrokeMatchPolygon(s, poly)) {
            strokeIndices.push(idx);
            const sb = getStrokeBounds(s);
            if (sb) {
              minX = Math.min(minX, sb.minX);
              minY = Math.min(minY, sb.minY);
              maxX = Math.max(maxX, sb.maxX);
              maxY = Math.max(maxY, sb.maxY);
            }
          }
        });

        p.images.forEach((im) => {
          const cx = im.x + im.w / 2;
          const cy = im.y + im.h / 2;
          if (
            pointInPolygon({ x: cx, y: cy }, poly) ||
            pointInPolygon({ x: im.x + 8, y: im.y + 8 }, poly) ||
            pointInPolygon({ x: im.x + im.w - 8, y: im.y + im.h - 8 }, poly)
          ) {
            imageIds.push(im.id);
            minX = Math.min(minX, im.x);
            minY = Math.min(minY, im.y);
            maxX = Math.max(maxX, im.x + im.w);
            maxY = Math.max(maxY, im.y + im.h);
          }
        });

        p.texts.forEach((t) => {
          const tw = Math.max(80, Math.min(600, t.text.length * t.size * 0.58));
          const th = Math.max(t.size * 1.3, t.text.split('\n').length * t.size * 1.25);
          if (
            pointInPolygon({ x: t.x + tw / 2, y: t.y + th / 2 }, poly) ||
            pointInPolygon({ x: t.x + 8, y: t.y + 8 }, poly)
          ) {
            textIds.push(t.id);
            minX = Math.min(minX, t.x);
            minY = Math.min(minY, t.y);
            maxX = Math.max(maxX, t.x + tw);
            maxY = Math.max(maxY, t.y + th);
          }
        });

        if (strokeIndices.length || imageIds.length || textIds.length) {
          setLassoSel({
            pageId: p.id,
            strokeIndices,
            imageIds,
            textIds,
            box: {
              minX: minX - 10,
              minY: minY - 10,
              maxX: maxX + 10,
              maxY: maxY + 10,
            },
          });
        }
      }
      if (remainingTouches === 0) suppressDrawRef.current = false;
      return;
    }

    if (stateRef.current.tool === 'snip' && snipRectRef.current && p) {
      const r = snipRectRef.current;
      snipRectRef.current = null;
      clearLive();
      const x = stateRef.current.isInfinite ? Math.min(r.x1, r.x2) : clamp(Math.min(r.x1, r.x2), 0, p.boardW);
      const y = stateRef.current.isInfinite ? Math.min(r.y1, r.y2) : clamp(Math.min(r.y1, r.y2), 0, p.boardH);
      const w = stateRef.current.isInfinite ? Math.abs(r.x2 - r.x1) : Math.min(p.boardW - x, Math.abs(r.x2 - r.x1));
      const h = stateRef.current.isInfinite ? Math.abs(r.y2 - r.y1) : Math.min(p.boardH - y, Math.abs(r.y2 - r.y1));
      if (w >= 24 && h >= 24) {
        onSnipRegion(p, { x, y, w, h });
      }
      if (remainingTouches === 0) suppressDrawRef.current = false;
      return;
    }

    if (curStrokeRef.current && p) {
      let stroke = curStrokeRef.current;
      const isPulseFade = !stroke.erase && !stroke.shape && stroke.brush === 'pulseFade';
      if (isPulseFade) {
        curStrokeRef.current = null;
        if (stroke.pts.length >= 1) {
          pulseFadeStrokesRef.current.push({ stroke, createdAt: performance.now() });
          if (!laserRafRef.current) laserRafRef.current = requestAnimationFrame(runLaserLoop);
        }
        hideEraser();
        if (remainingTouches === 0) suppressDrawRef.current = false;
        return;
      }

      let keep = true;
      if (stroke.shape) {
        const a = stroke.pts[0];
        const b = stroke.pts[1] || a;
        if (Math.hypot(b.x - a.x, b.y - a.y) < 3) keep = false;
      } else if (!stroke.erase && stateRef.current.smartInkOn) {
        const res = analyzeAndSnapStroke(stroke);
        stroke = res.stroke;
        if (res.snappedLabel) {
          onSmartInkSnap?.(res.snappedLabel);
        }
      }
      curStrokeRef.current = null;
      if (pulseFadeStrokesRef.current.length || laserTrailRef.current.length) {
        if (!laserRafRef.current) laserRafRef.current = requestAnimationFrame(runLaserLoop);
      } else {
        clearLive();
      }
      if (keep) {
        if (e.pointerType === 'touch' && !stroke.erase && endedPtr) {
          const b = fingerBaselineRef.current;
          if (endedPtr.w > 2 && endedPtr.h > 2) {
            const d = Math.max(endedPtr.w, endedPtr.h);
            const ar = endedPtr.w * endedPtr.h;
            if (d < 16 && ar < 185) {
              const n = Math.min(8, b.count + 1);
              b.dim = b.count === 0 ? d : (b.dim * (n - 1) + d) / n;
              b.area = b.count === 0 ? ar : (b.area * (n - 1) + ar) / n;
              b.count = n;
            }
          }
          if (endedPtr.pressure > 0.05 && endedPtr.pressure < 0.72) {
            const pn = Math.min(8, b.pressureCount + 1);
            b.pressure =
              b.pressureCount === 0
                ? endedPtr.pressure
                : (b.pressure * (pn - 1) + endedPtr.pressure) / pn;
            b.pressureCount = pn;
          }
        }
        const committedIdx = p.strokes.length;
        onCommitStroke(p.id, stroke);
        // Immediately expose instant drag/resize & Circle Geometry right after drawing a shape
        // (and when Smart Ink snaps a circle), without forcing the user to switch to Lasso.
        if (
          !stroke.erase &&
          stroke.shape &&
          (stateRef.current.tool === 'shape' || stroke.shape === 'circle')
        ) {
          setSelectedStroke({ pageId: p.id, index: committedIdx });
        }
      } else {
        onPopHistory(p.id);
        redrawStrokes();
      }
    }

    hideEraser();
    if (remainingTouches === 0) suppressDrawRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (stateRef.current.canvasLocked) {
      e.preventDefault();
      return;
    }
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      applyZoomAnchored(zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12), { x: e.clientX, y: e.clientY });
      return;
    }
    if (isInfinite && page) {
      e.preventDefault();
      onPanChange?.(page.id, viewX + e.deltaX / zoom, viewY + e.deltaY / zoom);
    }
  };

  const startImageDrag = (e: React.PointerEvent, im: BoardImage) => {
    if (!page || tool !== 'select' || im.locked) return;
    e.stopPropagation();
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    const sx = e.clientX;
    const sy = e.clientY;
    const ox = im.x;
    const oy = im.y;
    let moved = false;
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const mv = (me: PointerEvent) => {
      const dx = (me.clientX - sx) / zoom;
      const dy = (me.clientY - sy) / zoom;
      if (!moved && Math.hypot(dx, dy) < 1.5) return;
      if (!moved) {
        moved = true;
        onUpdateImage(page.id, im.id, { x: ox + dx, y: oy + dy }, true);
      } else {
        onUpdateImage(page.id, im.id, { x: ox + dx, y: oy + dy }, false);
      }
    };
    const up = () => {
      target.removeEventListener('pointermove', mv);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
    };
    target.addEventListener('pointermove', mv);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
  };

  const startImageResize = (
    e: React.PointerEvent,
    im: BoardImage,
    pos: 'tl' | 'tr' | 'bl' | 'br'
  ) => {
    if (!page || tool !== 'select' || im.locked) return;
    e.stopPropagation();
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    const sx = e.clientX;
    const sy = e.clientY;
    const s0 = { x: im.x, y: im.y, w: im.w, h: im.h };
    let resized = false;
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const mv = (me: PointerEvent) => {
      const dx = (me.clientX - sx) / zoom;
      const dy = (me.clientY - sy) / zoom;
      if (!resized && Math.hypot(dx, dy) < 1.5) return;
      let nx = s0.x;
      let ny = s0.y;
      let nw = s0.w;
      let nh = s0.h;
      if (pos.includes('r')) nw = Math.max(36, s0.w + dx);
      if (pos.includes('l')) {
        nw = Math.max(36, s0.w - dx);
        nx = s0.x + (s0.w - nw);
      }
      if (pos.includes('b')) nh = Math.max(36, s0.h + dy);
      if (pos.includes('t')) {
        nh = Math.max(36, s0.h - dy);
        ny = s0.y + (s0.h - nh);
      }
      if (!resized) {
        resized = true;
        onUpdateImage(page.id, im.id, { x: nx, y: ny, w: nw, h: nh }, true);
      } else {
        onUpdateImage(page.id, im.id, { x: nx, y: ny, w: nw, h: nh }, false);
      }
    };
    const up = () => {
      target.removeEventListener('pointermove', mv);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
    };
    target.addEventListener('pointermove', mv);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
  };

  const startTextDrag = (e: React.PointerEvent, t: BoardText) => {
    if (!page) return;
    if (tool === 'text') {
      e.stopPropagation();
      e.preventDefault();
      onOpenTextModal(t.x, t.y, t);
      return;
    }
    if (tool !== 'select') return;
    e.stopPropagation();
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    const sx = e.clientX;
    const sy = e.clientY;
    const ox = t.x;
    const oy = t.y;
    let moved = false;
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const mv = (me: PointerEvent) => {
      const dx = (me.clientX - sx) / zoom;
      const dy = (me.clientY - sy) / zoom;
      if (!moved && Math.hypot(dx, dy) < 1.5) return;
      if (!moved) {
        moved = true;
        onUpdateTextPos(page.id, t.id, ox + dx, oy + dy, true);
      } else {
        onUpdateTextPos(page.id, t.id, ox + dx, oy + dy, false);
      }
    };
    const up = () => {
      target.removeEventListener('pointermove', mv);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
    };
    target.addEventListener('pointermove', mv);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
  };

  const startLassoMove = (e: React.PointerEvent) => {
    if (!page || !lassoSel || !onUpdateBoardItems) return;
    e.stopPropagation();
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    const sx = e.clientX;
    const sy = e.clientY;
    const origBox = { ...lassoSel.box };
    const strokeSet = new Set(lassoSel.strokeIndices);
    const imgSet = new Set(lassoSel.imageIds);
    const txtSet = new Set(lassoSel.textIds);
    const origStrokes = page.strokes.map((s) => ({ ...s, pts: s.pts.map((pt) => ({ ...pt })) }));
    const origImages = page.images.map((im) => ({ ...im }));
    const origTexts = page.texts.map((t) => ({ ...t }));
    let moved = false;
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const mv = (me: PointerEvent) => {
      const dx = (me.clientX - sx) / zoom;
      const dy = (me.clientY - sy) / zoom;
      if (!moved && Math.hypot(dx, dy) < 1.5) return;
      if (!moved) {
        moved = true;
        onPushHistory(page.id);
      }
      const nextStrokes = origStrokes.map((s, idx) =>
        strokeSet.has(idx) ? { ...s, pts: s.pts.map((pt) => ({ x: pt.x + dx, y: pt.y + dy })) } : s
      );
      const nextImages = origImages.map((im) =>
        imgSet.has(im.id) ? { ...im, x: im.x + dx, y: im.y + dy } : im
      );
      const nextTexts = origTexts.map((t) =>
        txtSet.has(t.id) ? { ...t, x: t.x + dx, y: t.y + dy } : t
      );
      onUpdateBoardItems(page.id, { strokes: nextStrokes, images: nextImages, texts: nextTexts }, false);
      setLassoSel((prev) =>
        prev
          ? {
              ...prev,
              box: {
                minX: origBox.minX + dx,
                minY: origBox.minY + dy,
                maxX: origBox.maxX + dx,
                maxY: origBox.maxY + dy,
              },
            }
          : null
      );
    };
    const up = () => {
      target.removeEventListener('pointermove', mv);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
    };
    target.addEventListener('pointermove', mv);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
  };

  const startLassoResize = (e: React.PointerEvent, corner: 'tl' | 'tr' | 'bl' | 'br') => {
    if (!page || !lassoSel || !onUpdateBoardItems) return;
    e.stopPropagation();
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    const sx = e.clientX;
    const sy = e.clientY;
    const origBox = { ...lassoSel.box };
    const ow = Math.max(24, origBox.maxX - origBox.minX);
    const oh = Math.max(24, origBox.maxY - origBox.minY);
    const ax = corner === 'tl' || corner === 'bl' ? origBox.maxX : origBox.minX;
    const ay = corner === 'tl' || corner === 'tr' ? origBox.maxY : origBox.minY;
    const strokeSet = new Set(lassoSel.strokeIndices);
    const imgSet = new Set(lassoSel.imageIds);
    const txtSet = new Set(lassoSel.textIds);
    const origStrokes = page.strokes.map((s) => ({ ...s, pts: s.pts.map((pt) => ({ ...pt })) }));
    const origImages = page.images.map((im) => ({ ...im }));
    const origTexts = page.texts.map((t) => ({ ...t }));
    let resized = false;
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const mv = (me: PointerEvent) => {
      const dx = (me.clientX - sx) / zoom;
      const dy = (me.clientY - sy) / zoom;
      if (!resized && Math.hypot(dx, dy) < 1.5) return;
      if (!resized) {
        resized = true;
        onPushHistory(page.id);
      }
      const rawW = corner === 'tl' || corner === 'bl' ? ow - dx : ow + dx;
      const rawH = corner === 'tl' || corner === 'tr' ? oh - dy : oh + dy;
      const scaleX = clamp(rawW / ow, 0.25, 4);
      const scaleY = clamp(rawH / oh, 0.25, 4);
      const avgScale = (scaleX + scaleY) / 2;

      const nextStrokes = origStrokes.map((s, idx) => {
        if (!strokeSet.has(idx)) return s;
        if (s.shape === 'circle' && s.pts.length >= 2) {
          const a = s.pts[0];
          const b = s.pts[1];
          const na = { x: ax + (a.x - ax) * avgScale, y: ay + (a.y - ay) * avgScale };
          const r = Math.hypot(b.x - a.x, b.y - a.y) * avgScale;
          return {
            ...s,
            width: clamp(s.width * avgScale, 1, 60),
            pts: [na, { x: na.x + r, y: na.y }],
          };
        }
        return {
          ...s,
          width: clamp(s.width * avgScale, 1, 60),
          pts: s.pts.map((pt) => ({
            x: ax + (pt.x - ax) * scaleX,
            y: ay + (pt.y - ay) * scaleY,
          })),
        };
      });
      const nextImages = origImages.map((im) =>
        imgSet.has(im.id)
          ? {
              ...im,
              x: ax + (im.x - ax) * scaleX,
              y: ay + (im.y - ay) * scaleY,
              w: Math.max(24, im.w * scaleX),
              h: Math.max(24, im.h * scaleY),
            }
          : im
      );
      const nextTexts = origTexts.map((t) =>
        txtSet.has(t.id)
          ? {
              ...t,
              x: ax + (t.x - ax) * scaleX,
              y: ay + (t.y - ay) * scaleY,
              size: clamp(Math.round(t.size * avgScale), 12, 120),
            }
          : t
      );
      onUpdateBoardItems(page.id, { strokes: nextStrokes, images: nextImages, texts: nextTexts }, false);
      const nMinX = corner === 'tl' || corner === 'bl' ? ax - ow * scaleX : ax;
      const nMaxX = corner === 'tl' || corner === 'bl' ? ax : ax + ow * scaleX;
      const nMinY = corner === 'tl' || corner === 'tr' ? ay - oh * scaleY : ay;
      const nMaxY = corner === 'tl' || corner === 'tr' ? ay : ay + oh * scaleY;
      setLassoSel((prev) =>
        prev ? { ...prev, box: { minX: nMinX, minY: nMinY, maxX: nMaxX, maxY: nMaxY } } : null
      );
    };
    const up = () => {
      target.removeEventListener('pointermove', mv);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
    };
    target.addEventListener('pointermove', mv);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
  };

  const duplicateLassoSelection = () => {
    if (!page || !lassoSel || !onUpdateBoardItems) return;
    const shift = 28;
    const strokeSet = new Set(lassoSel.strokeIndices);
    const imgSet = new Set(lassoSel.imageIds);
    const txtSet = new Set(lassoSel.textIds);

    const extraStrokes: Stroke[] = [];
    const newStrokeIndices: number[] = [];
    page.strokes.forEach((s, idx) => {
      if (strokeSet.has(idx)) {
        newStrokeIndices.push(page.strokes.length + extraStrokes.length);
        extraStrokes.push({
          ...s,
          pts: s.pts.map((pt) => ({ x: pt.x + shift, y: pt.y + shift })),
        });
      }
    });

    const newImageIds: string[] = [];
    const extraImages: BoardImage[] = [];
    page.images.forEach((im) => {
      if (imgSet.has(im.id)) {
        const nid = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
        newImageIds.push(nid);
        extraImages.push({ ...im, id: nid, x: im.x + shift, y: im.y + shift });
      }
    });

    const newTextIds: string[] = [];
    const extraTexts: BoardText[] = [];
    page.texts.forEach((t) => {
      if (txtSet.has(t.id)) {
        const nid = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
        newTextIds.push(nid);
        extraTexts.push({ ...t, id: nid, x: t.x + shift, y: t.y + shift });
      }
    });

    onUpdateBoardItems(
      page.id,
      {
        strokes: [...page.strokes, ...extraStrokes],
        images: [...page.images, ...extraImages],
        texts: [...page.texts, ...extraTexts],
      },
      true
    );
    setLassoSel({
      pageId: page.id,
      strokeIndices: newStrokeIndices,
      imageIds: newImageIds,
      textIds: newTextIds,
      box: {
        minX: lassoSel.box.minX + shift,
        minY: lassoSel.box.minY + shift,
        maxX: lassoSel.box.maxX + shift,
        maxY: lassoSel.box.maxY + shift,
      },
    });
  };

  const recolorLassoSelection = (newColor: string) => {
    if (!page || !lassoSel || !onUpdateBoardItems) return;
    const strokeSet = new Set(lassoSel.strokeIndices);
    const txtSet = new Set(lassoSel.textIds);
    onUpdateBoardItems(
      page.id,
      {
        strokes: page.strokes.map((s, idx) => (strokeSet.has(idx) ? { ...s, color: newColor } : s)),
        texts: page.texts.map((t) => (txtSet.has(t.id) ? { ...t, color: newColor } : t)),
      },
      true
    );
  };

  const deleteLassoSelection = () => {
    if (!page || !lassoSel || !onUpdateBoardItems) return;
    const strokeSet = new Set(lassoSel.strokeIndices);
    const imgSet = new Set(lassoSel.imageIds);
    const txtSet = new Set(lassoSel.textIds);
    onUpdateBoardItems(
      page.id,
      {
        strokes: page.strokes.filter((_, idx) => !strokeSet.has(idx)),
        images: page.images.filter((im) => !imgSet.has(im.id)),
        texts: page.texts.filter((t) => !txtSet.has(t.id)),
      },
      true
    );
    setLassoSel(null);
  };

  // Single-shape / stroke instant drag, resize & Circle Geometry controls
  const beginStrokeMoveGesture = (
    pointerId: number,
    startClientX: number,
    startClientY: number,
    targetPage: PageData,
    strokeIndex: number
  ) => {
    if (!onUpdateBoardItems) return;
    const origStrokes = targetPage.strokes.map((s) => ({
      ...s,
      pts: s.pts.map((pt) => ({ ...pt })),
      circleMeta: s.circleMeta ? { ...s.circleMeta } : undefined,
    }));
    const origTarget = origStrokes[strokeIndex];
    if (!origTarget) return;
    let moved = false;

    const mv = (me: PointerEvent) => {
      if (me.pointerId !== pointerId) return;
      const z = stateRef.current.zoom;
      const dx = (me.clientX - startClientX) / z;
      const dy = (me.clientY - startClientY) / z;
      if (!moved && Math.hypot(dx, dy) < 2) return;
      if (!moved) {
        moved = true;
        onPushHistory(targetPage.id);
      }
      const nextStrokes = origStrokes.map((s, idx) =>
        idx === strokeIndex
          ? { ...s, pts: s.pts.map((pt) => ({ x: pt.x + dx, y: pt.y + dy })) }
          : s
      );
      onUpdateBoardItems(targetPage.id, { strokes: nextStrokes }, false);
    };

    const up = (ue: PointerEvent) => {
      if (ue.pointerId !== pointerId) return;
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };

    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const startSelectedStrokeMove = (e: React.PointerEvent) => {
    if (!page || !selectedStroke || selectedStroke.pageId !== page.id) return;
    e.stopPropagation();
    e.preventDefault();
    beginStrokeMoveGesture(e.pointerId, e.clientX, e.clientY, page, selectedStroke.index);
  };

  const startSelectedStrokeResize = (
    e: React.PointerEvent,
    corner: 'tl' | 'tr' | 'bl' | 'br'
  ) => {
    if (!page || !selectedStroke || selectedStroke.pageId !== page.id || !onUpdateBoardItems) return;
    const targetStroke = page.strokes[selectedStroke.index];
    if (!targetStroke) return;
    const origBox = getStrokeBounds(targetStroke);
    if (!origBox) return;

    e.stopPropagation();
    e.preventDefault();
    const pointerId = e.pointerId;
    const sx = e.clientX;
    const sy = e.clientY;
    const ow = Math.max(24, origBox.maxX - origBox.minX);
    const oh = Math.max(24, origBox.maxY - origBox.minY);
    const ax = corner === 'tl' || corner === 'bl' ? origBox.maxX : origBox.minX;
    const ay = corner === 'tl' || corner === 'tr' ? origBox.maxY : origBox.minY;
    const origStrokes = page.strokes.map((s) => ({
      ...s,
      pts: s.pts.map((pt) => ({ ...pt })),
      circleMeta: s.circleMeta ? { ...s.circleMeta } : undefined,
    }));
    const idx = selectedStroke.index;
    let resized = false;

    const mv = (me: PointerEvent) => {
      if (me.pointerId !== pointerId) return;
      const z = stateRef.current.zoom;
      const dx = (me.clientX - sx) / z;
      const dy = (me.clientY - sy) / z;
      if (!resized && Math.hypot(dx, dy) < 2) return;
      if (!resized) {
        resized = true;
        onPushHistory(page.id);
      }
      const rawW = corner === 'tl' || corner === 'bl' ? ow - dx : ow + dx;
      const rawH = corner === 'tl' || corner === 'tr' ? oh - dy : oh + dy;
      const scaleX = clamp(rawW / ow, 0.2, 5);
      const scaleY = clamp(rawH / oh, 0.2, 5);
      const uniScale = clamp(Math.max(scaleX, scaleY), 0.2, 5);

      const nextStrokes = origStrokes.map((s, i) => {
        if (i !== idx) return s;
        if (s.shape === 'circle' && s.pts.length >= 2) {
          const a = s.pts[0];
          const b = s.pts[1];
          const na = { x: ax + (a.x - ax) * uniScale, y: ay + (a.y - ay) * uniScale };
          const nr = Math.max(8, Math.hypot(b.x - a.x, b.y - a.y) * uniScale);
          return {
            ...s,
            pts: [na, { x: na.x + nr, y: na.y }],
          };
        }
        return {
          ...s,
          width: s.shape ? s.width : clamp(s.width * ((scaleX + scaleY) / 2), 1, 60),
          pts: s.pts.map((pt) => ({
            x: ax + (pt.x - ax) * scaleX,
            y: ay + (pt.y - ay) * scaleY,
          })),
        };
      });
      onUpdateBoardItems(page.id, { strokes: nextStrokes }, false);
    };

    const up = (ue: PointerEvent) => {
      if (ue.pointerId !== pointerId) return;
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };

    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  type CircleBoolKey =
    | 'showRadius'
    | 'showDiameter'
    | 'showCircumference'
    | 'showSector'
    | 'showSegment'
    | 'showTangent'
    | 'showChord'
    | 'showArc'
    | 'showSecant'
    | 'showInscribed'
    | 'showConcentric'
    | 'showQuadrants'
    | 'showFormulas';

  const toggleCircleFeature = (key: CircleBoolKey) => {
    if (!page || !selectedStroke || selectedStroke.pageId !== page.id || !onUpdateBoardItems) return;
    const idx = selectedStroke.index;
    const s = page.strokes[idx];
    if (!s || s.shape !== 'circle') return;
    const prevMeta: CircleFeatureState = s.circleMeta || {};
    const nextMeta: CircleFeatureState = {
      radiusAngle: prevMeta.radiusAngle ?? -Math.PI / 6,
      sectorStart: prevMeta.sectorStart ?? -Math.PI / 3,
      sectorEnd: prevMeta.sectorEnd ?? Math.PI / 6,
      segmentStart: prevMeta.segmentStart ?? Math.PI * 0.18,
      segmentEnd: prevMeta.segmentEnd ?? Math.PI * 0.82,
      tangentAngle: prevMeta.tangentAngle ?? Math.PI * 0.25,
      chordStart: prevMeta.chordStart ?? Math.PI * 0.68,
      chordEnd: prevMeta.chordEnd ?? Math.PI * 1.18,
      arcStart: prevMeta.arcStart ?? -Math.PI * 0.85,
      arcEnd: prevMeta.arcEnd ?? -Math.PI * 0.4,
      secantStart: prevMeta.secantStart ?? -Math.PI * 0.92,
      secantEnd: prevMeta.secantEnd ?? -Math.PI * 0.12,
      inscribedA: prevMeta.inscribedA ?? Math.PI * 0.72,
      inscribedB: prevMeta.inscribedB ?? Math.PI * 0.22,
      inscribedP: prevMeta.inscribedP ?? -Math.PI * 0.55,
      concentricRatio: prevMeta.concentricRatio ?? 0.58,
      ...prevMeta,
      [key]: !prevMeta[key],
    };
    const nextStrokes = page.strokes.map((st, i) =>
      i === idx ? { ...st, circleMeta: nextMeta } : st
    );
    onUpdateBoardItems(page.id, { strokes: nextStrokes }, true);
  };

  const cycleCirclePieSplit = () => {
    if (!page || !selectedStroke || selectedStroke.pageId !== page.id || !onUpdateBoardItems) return;
    const idx = selectedStroke.index;
    const s = page.strokes[idx];
    if (!s || s.shape !== 'circle') return;
    const cycle = [0, 4, 6, 8, 12];
    const curr = s.circleMeta?.pieParts ?? 0;
    const nextParts = cycle[(cycle.indexOf(curr) + 1) % cycle.length];
    const nextMeta: CircleFeatureState = {
      ...(s.circleMeta || {}),
      pieParts: nextParts,
    };
    const nextStrokes = page.strokes.map((st, i) =>
      i === idx ? { ...st, circleMeta: nextMeta } : st
    );
    onUpdateBoardItems(page.id, { strokes: nextStrokes }, true);
  };

  const resetCircleFeatures = () => {
    if (!page || !selectedStroke || selectedStroke.pageId !== page.id || !onUpdateBoardItems) return;
    const idx = selectedStroke.index;
    const nextStrokes = page.strokes.map((st, i) =>
      i === idx ? { ...st, circleMeta: undefined } : st
    );
    onUpdateBoardItems(page.id, { strokes: nextStrokes }, true);
  };

  const toggleTriangleFeature = (key: keyof TriangleFeatureState) => {
    if (!page || !selectedStroke || selectedStroke.pageId !== page.id || !onUpdateBoardItems) return;
    const idx = selectedStroke.index;
    const s = page.strokes[idx];
    if (!s || (s.shape !== 'tri' && s.shape !== 'rightTri')) return;
    const prevMeta: TriangleFeatureState = s.triMeta || {};
    const nextMeta: TriangleFeatureState = {
      ...prevMeta,
      [key]: !prevMeta[key],
    };
    const nextStrokes = page.strokes.map((st, i) =>
      i === idx ? { ...st, triMeta: nextMeta } : st
    );
    onUpdateBoardItems(page.id, { strokes: nextStrokes }, true);
  };

  const toggleSelectedShapeFill = () => {
    if (!page || !selectedStroke || selectedStroke.pageId !== page.id || !onUpdateBoardItems) return;
    const idx = selectedStroke.index;
    const s = page.strokes[idx];
    if (!s || !s.shape) return;
    const nextAlpha = s.fillAlpha && s.fillAlpha > 0 ? undefined : 0.2;
    const nextStrokes = page.strokes.map((st, i) =>
      i === idx ? { ...st, fillAlpha: nextAlpha } : st
    );
    onUpdateBoardItems(page.id, { strokes: nextStrokes }, true);
  };

  type CircleAngleKey =
    | 'radiusAngle'
    | 'sectorStart'
    | 'sectorEnd'
    | 'segmentStart'
    | 'segmentEnd'
    | 'tangentAngle'
    | 'chordStart'
    | 'chordEnd'
    | 'arcStart'
    | 'arcEnd'
    | 'secantStart'
    | 'secantEnd'
    | 'inscribedA'
    | 'inscribedB'
    | 'inscribedP';

  const startCircleAngleDrag = (e: React.PointerEvent, handleKey: CircleAngleKey) => {
    if (!page || !selectedStroke || selectedStroke.pageId !== page.id || !onUpdateBoardItems) return;
    const idx = selectedStroke.index;
    const s = page.strokes[idx];
    if (!s || s.shape !== 'circle' || !s.pts[0]) return;
    const center = s.pts[0];
    e.stopPropagation();
    e.preventDefault();

    const pointerId = e.pointerId;
    const origStrokes = page.strokes.map((st) => ({
      ...st,
      pts: st.pts.map((pt) => ({ ...pt })),
      circleMeta: st.circleMeta ? { ...st.circleMeta } : undefined,
    }));
    let started = false;

    const mv = (me: PointerEvent) => {
      if (me.pointerId !== pointerId) return;
      if (!started) {
        started = true;
        onPushHistory(page.id);
      }
      const pos = clientToLogical(me.clientX, me.clientY);
      const ang = Math.atan2(pos.y - center.y, pos.x - center.x);
      const nextStrokes = origStrokes.map((st, i) => {
        if (i !== idx) return st;
        const meta: CircleFeatureState = { ...(st.circleMeta || {}), [handleKey]: ang };
        return { ...st, circleMeta: meta };
      });
      onUpdateBoardItems(page.id, { strokes: nextStrokes }, false);
    };

    const up = (ue: PointerEvent) => {
      if (ue.pointerId !== pointerId) return;
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };

    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const startCircleConcentricDrag = (e: React.PointerEvent) => {
    if (!page || !selectedStroke || selectedStroke.pageId !== page.id || !onUpdateBoardItems) return;
    const idx = selectedStroke.index;
    const s = page.strokes[idx];
    if (!s || s.shape !== 'circle' || !s.pts[0]) return;
    const center = s.pts[0];
    const edge = s.pts[1] || center;
    const outerR = Math.max(12, Math.hypot(edge.x - center.x, edge.y - center.y));
    e.stopPropagation();
    e.preventDefault();

    const pointerId = e.pointerId;
    const origStrokes = page.strokes.map((st) => ({
      ...st,
      pts: st.pts.map((pt) => ({ ...pt })),
      circleMeta: st.circleMeta ? { ...st.circleMeta } : undefined,
    }));
    let started = false;

    const mv = (me: PointerEvent) => {
      if (me.pointerId !== pointerId) return;
      if (!started) {
        started = true;
        onPushHistory(page.id);
      }
      const pos = clientToLogical(me.clientX, me.clientY);
      const dist = Math.hypot(pos.x - center.x, pos.y - center.y);
      const ratio = Math.min(0.88, Math.max(0.2, dist / outerR));
      const nextStrokes = origStrokes.map((st, i) => {
        if (i !== idx) return st;
        const meta: CircleFeatureState = { ...(st.circleMeta || {}), concentricRatio: ratio };
        return { ...st, circleMeta: meta };
      });
      onUpdateBoardItems(page.id, { strokes: nextStrokes }, false);
    };

    const up = (ue: PointerEvent) => {
      if (ue.pointerId !== pointerId) return;
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };

    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const duplicateSelectedStroke = () => {
    if (!page || !selectedStroke || selectedStroke.pageId !== page.id || !onUpdateBoardItems) return;
    const s = page.strokes[selectedStroke.index];
    if (!s) return;
    const shift = 32;
    const clone: Stroke = {
      ...s,
      pts: s.pts.map((pt) => ({ x: pt.x + shift, y: pt.y + shift })),
      circleMeta: s.circleMeta ? { ...s.circleMeta } : undefined,
    };
    const nextIdx = page.strokes.length;
    onUpdateBoardItems(page.id, { strokes: [...page.strokes, clone] }, true);
    setSelectedStroke({ pageId: page.id, index: nextIdx });
  };

  const recolorSelectedStroke = (newColor: string) => {
    if (!page || !selectedStroke || selectedStroke.pageId !== page.id || !onUpdateBoardItems) return;
    const idx = selectedStroke.index;
    onUpdateBoardItems(
      page.id,
      { strokes: page.strokes.map((s, i) => (i === idx ? { ...s, color: newColor } : s)) },
      true
    );
  };

  const deleteSelectedStroke = () => {
    if (!page || !selectedStroke || selectedStroke.pageId !== page.id || !onUpdateBoardItems) return;
    const idx = selectedStroke.index;
    onUpdateBoardItems(
      page.id,
      { strokes: page.strokes.filter((_, i) => i !== idx) },
      true
    );
    setSelectedStroke(null);
  };

  if (!page) {
    const studioBoards: Array<{
      id: BoardTemplate;
      title: string;
      subtitle: string;
      surface: React.ReactNode;
    }> = [
      {
        id: 'black',
        title: 'Black Slate',
        subtitle: 'High-contrast OLED',
        surface: (
          <div className="w-full h-16 rounded-lg bg-[#16181e] border border-white/15 relative overflow-hidden p-2 flex flex-col justify-between">
            <div className="w-12 h-1 rounded-full bg-[#38bdf8]/80" />
            <div className="text-[10px] font-bold text-white/80 font-serif italic">E = mc²</div>
          </div>
        ),
      },
      {
        id: 'green',
        title: 'Green Chalkboard',
        subtitle: 'Classic studio matte',
        surface: (
          <div className="w-full h-16 rounded-lg bg-gradient-to-br from-[#165b3d] to-[#0f3d28] border border-emerald-400/25 relative overflow-hidden p-2 flex flex-col justify-between">
            <div className="w-14 h-1 rounded-full bg-[#fde047]/80" />
            <div className="text-[10px] font-bold text-emerald-50/90">a² + b² = c²</div>
          </div>
        ),
      },
      {
        id: 'white',
        title: 'White Ceramic',
        subtitle: 'Crisp marker board',
        surface: (
          <div className="w-full h-16 rounded-lg bg-white border border-slate-300 relative overflow-hidden p-2 flex flex-col justify-between shadow-inner">
            <div className="w-10 h-1 rounded-full bg-[#0284c7]" />
            <div className="text-[10px] font-bold text-slate-700">sin²θ + cos²θ = 1</div>
          </div>
        ),
      },
      {
        id: 'graph',
        title: 'Graph Grid',
        subtitle: 'Math & coordinate axis',
        surface: (
          <div
            className="w-full h-16 rounded-lg bg-white border border-slate-300 relative overflow-hidden p-2 flex items-center justify-center"
            style={{
              backgroundImage:
                'linear-gradient(#e2e8f0 1px, transparent 1px), linear-gradient(90deg, #e2e8f0 1px, transparent 1px)',
              backgroundSize: '10px 10px',
            }}
          >
            <div className="w-8 h-8 rounded-full border-2 border-[#0284c7]" />
          </div>
        ),
      },
      {
        id: 'ruled',
        title: 'Ruled Notebook',
        subtitle: 'Clean lined writing',
        surface: (
          <div
            className="w-full h-16 rounded-lg bg-[#fcfdff] border border-slate-300 relative overflow-hidden pl-4 pr-2 py-1.5"
            style={{
              backgroundImage: 'repeating-linear-gradient(transparent, transparent 10px, #cbd5e1 10px, #cbd5e1 11px)',
            }}
          >
            <div className="absolute top-0 bottom-0 left-3 w-[1.5px] bg-[#fca5a5]" />
            <div className="text-[10px] font-bold text-slate-600 mt-0.5">Lecture Notes</div>
          </div>
        ),
      },
      {
        id: 'cream',
        title: 'Warm Paper',
        subtitle: 'Eye-comfort cream',
        surface: (
          <div className="w-full h-16 rounded-lg bg-[#f7f4eb] border border-amber-200 relative overflow-hidden p-2 flex flex-col justify-between">
            <div className="w-11 h-1 rounded-full bg-[#ea580c]/75" />
            <div className="text-[10px] font-bold text-amber-950/75">Key Formula</div>
          </div>
        ),
      },
    ];

    return (
      <main className="flex-1 relative bg-[radial-gradient(circle_at_top,#182131_0%,#0d1119_65%)] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
        <div className="max-w-4xl w-full flex flex-col items-center text-center gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            {logoSrc && (
              <div
                className={`rounded-2xl shadow-2xl shadow-black/50 shrink-0 ${
                  logoSrc === '/academy-logo.png'
                    ? 'bg-[#0b0e14] border border-[#24324a] p-2'
                    : 'bg-white p-3'
                }`}
              >
                <img
                  src={logoSrc}
                  alt="Academy logo"
                  className="max-h-20 w-auto object-contain mx-auto rounded-xl"
                />
              </div>
            )}
            <div className="text-center sm:text-left space-y-1">
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
                {academyName || 'Aaj to Kal Academy'}
              </h2>
              <p className="text-xs sm:text-sm text-[#94a3b8]">
                Pick a studio board surface or turn any MCQ PDF into individual slides
              </p>
            </div>
          </div>

          {/* Primary PDF Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
            <button
              type="button"
              onClick={onTriggerOpenPdf}
              className="n3-tap-pop rounded-2xl bg-gradient-to-b from-[#253144] to-[#192231] hover:brightness-110 border border-white/[0.14] p-3.5 flex items-center gap-3.5 text-left shadow-xl"
            >
              <div className="w-12 h-12 rounded-xl bg-[#00c4ff]/18 border border-[#00c4ff]/40 flex items-center justify-center shrink-0">
                <FileUp className="w-6 h-6 text-[#7fe3ff]" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-white">Open PDF</div>
                <div className="text-[11px] text-[#94a3b8]">Standard scrolling pages</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => (onTriggerSplitMcqPdf ? onTriggerSplitMcqPdf() : onTriggerOpenPdf())}
              className="n3-tap-pop rounded-2xl bg-gradient-to-b from-[#1a3c4d] to-[#122938] hover:brightness-110 border border-[#38bdf8]/45 p-3.5 flex items-center gap-3.5 text-left shadow-xl"
            >
              <div className="w-12 h-12 rounded-xl bg-[#10d47a]/20 border border-[#10d47a]/45 flex items-center justify-center shrink-0">
                <Scissors className="w-6 h-6 text-[#6ee7b7]" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-white">Split PDF → MCQs</div>
                <div className="text-[11px] text-[#bae6fd]">Auto 1 MCQ per normal slide</div>
              </div>
            </button>

            {hasSavedSession ? (
              <button
                type="button"
                onClick={onResumeSession}
                className="n3-tap-pop rounded-2xl bg-gradient-to-b from-[#332d18] to-[#231f11] hover:brightness-110 border border-[#facc15]/45 p-3.5 flex items-center gap-3.5 text-left shadow-xl"
              >
                <div className="w-12 h-12 rounded-xl bg-[#facc15]/20 border border-[#facc15]/45 flex items-center justify-center shrink-0">
                  <History className="w-6 h-6 text-[#fde047]" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-[#fef08a]">Resume Last Class</div>
                  <div className="text-[11px] text-[#cbd5e1]">Restore saved boards</div>
                </div>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onAddBlank('black')}
                className="n3-tap-pop rounded-2xl bg-gradient-to-b from-[#253144] to-[#192231] hover:brightness-110 border border-white/[0.14] p-3.5 flex items-center gap-3.5 text-left shadow-xl"
              >
                <div className="w-12 h-12 rounded-xl bg-[#a855f7]/20 border border-[#a855f7]/45 flex items-center justify-center shrink-0">
                  <Sparkles className="w-6 h-6 text-[#d8b4fe]" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-white">Quick Blank Board</div>
                  <div className="text-[11px] text-[#94a3b8]">Instant infinite canvas</div>
                </div>
              </button>
            )}
          </div>

          {/* Note 3 Studio Visual Board Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 w-full">
            {studioBoards.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => onAddBlank(b.id)}
                className="n3-tap-pop rounded-2xl bg-[#1a2231]/90 hover:bg-[#222d40] border border-white/[0.1] hover:border-[#38bdf8]/60 p-2.5 flex flex-col gap-2 text-left shadow-lg transition-colors"
              >
                {b.surface}
                <div>
                  <div className="text-xs font-extrabold text-white truncate">{b.title}</div>
                  <div className="text-[10px] text-[#94a3b8] truncate">{b.subtitle}</div>
                </div>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[#78849a]">
            <span>1 finger / stylus = draw</span>
            <span aria-hidden="true">·</span>
            <span>2 fingers = zoom &amp; move PDF</span>
            <span aria-hidden="true">·</span>
            <span>3+ fingers or flat palm = erase</span>
          </div>
        </div>
      </main>
    );
  }

  const canDraw =
    tool === 'pen' ||
    tool === 'eraser' ||
    tool === 'shape' ||
    tool === 'laser' ||
    tool === 'snip' ||
    tool === 'lasso' ||
    tool === 'pan';

  const handleFitAllInfinite = () => {
    if (!page || !isInfinite) return;
    const b = getPageContentBounds(page);
    if (!b.hasContent) {
      onZoomChange(1, false);
      onPanChange?.(page.id, 0, 0);
      return;
    }
    const pad = 100;
    const cw = Math.max(400, b.maxX - b.minX + pad * 2);
    const ch = Math.max(300, b.maxY - b.minY + pad * 2);
    const nz = clamp(Math.min(viewportSize.w / cw, viewportSize.h / ch), 0.2, 2);
    const cx = (b.minX + b.maxX) / 2;
    const cy = (b.minY + b.maxY) / 2;
    onZoomChange(nz, false);
    onPanChange?.(page.id, cx - viewportSize.w / (2 * nz), cy - viewportSize.h / (2 * nz));
  };

  const boardCentererContent = (
    <div
      ref={centererRef}
      className={`relative shrink-0 ${
        isInfinite
          ? 'w-full h-full overflow-hidden'
          : 'bg-white shadow-[0_12px_48px_rgba(0,0,0,0.65)]'
      }`}
      style={{
        width: isInfinite ? viewportSize.w : Math.max(50, Math.round(page.boardW * zoom)),
        height: isInfinite ? viewportSize.h : Math.max(50, Math.round(page.boardH * zoom)),
      }}
    >
      <canvas ref={pdfCanvasRef} className="absolute top-0 left-0 z-0 bg-white block" />

      {/* Subtle Note 3 Paper / Slate Chalk Sheen Overlay */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 z-0 pointer-events-none ${
          page.type === 'blank'
            ? isDarkBoardTemplate(page.template)
              ? 'n3-slate-grain'
              : 'n3-paper-grain'
            : 'shadow-[inset_0_0_24px_rgba(15,23,42,0.06)]'
        }`}
      />

          {/* Text Layer */}
          <div
            id="textLayer"
            className={`absolute top-0 left-0 w-full h-full z-[1] overflow-visible ${
              tool === 'text' ? 'pointer-events-auto cursor-text' : 'pointer-events-none'
            }`}
          >
            {page.texts.map((t) => (
              <div
                key={t.id}
                onPointerDown={(e) => startTextDrag(e, t)}
                className={`text-item absolute whitespace-pre-wrap leading-[1.25] font-semibold break-words ${
                  tool === 'select' || tool === 'text'
                    ? 'interactive pointer-events-auto cursor-move'
                    : 'pointer-events-none'
                } ${tool === 'select' ? 'ring-1 ring-dashed ring-[#00c4ff]/70 rounded px-1' : ''}`}
                style={{
                  left: `${(t.x - viewX) * zoom}px`,
                  top: `${(t.y - viewY) * zoom}px`,
                  fontSize: `${t.size * zoom}px`,
                  color: t.color,
                  maxWidth: `${
                    isInfinite ? 1100 * zoom : Math.max(60, (page.boardW - t.x) * zoom)
                  }px`,
                }}
              >
                {t.text}
                {tool === 'select' && (
                  <button
                    type="button"
                    aria-label="Delete text"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteText(page.id, t.id);
                    }}
                    className="item-del absolute -top-4 -right-4 w-9 h-9 rounded-full bg-[#ff5468] text-white border-2 border-white text-sm font-bold flex items-center justify-center shadow-lg z-20"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Image Layer */}
          <div
            id="imageLayer"
            className="absolute top-0 left-0 w-full h-full z-[2] overflow-visible pointer-events-none"
          >
            {page.images.map((im) => (
              <div
                key={im.id}
                onPointerDown={(e) => startImageDrag(e, im)}
                className={`img-item absolute ${
                  tool === 'select'
                    ? im.locked
                      ? 'selected pointer-events-auto border-2 border-solid border-[#facc15]/85 cursor-default'
                      : 'selected pointer-events-auto border-2 border-dashed border-[#00c4ff] cursor-move'
                    : 'pointer-events-none border-2 border-transparent'
                }`}
                style={{
                  left: `${(im.x - viewX) * zoom}px`,
                  top: `${(im.y - viewY) * zoom}px`,
                  width: `${im.w * zoom}px`,
                  height: `${im.h * zoom}px`,
                }}
              >
                <img
                  src={im.src}
                  alt="Inserted board asset"
                  draggable={false}
                  className="w-full h-full block pointer-events-none select-none"
                />
                {tool === 'select' && (
                  <>
                    {/* Note 3 Ceramic Floating Action Strip */}
                    <div
                      onPointerDown={(e) => e.stopPropagation()}
                      className="item-del absolute -bottom-11 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-[#f4f7fc] text-[#1e293b] border border-white/80 rounded-xl px-1.5 py-1 shadow-[0_10px_28px_rgba(0,0,0,0.45)] whitespace-nowrap z-20"
                    >
                      <button
                        type="button"
                        disabled={cleaningImgId === im.id}
                        onClick={async (e) => {
                          e.stopPropagation();
                          setCleaningImgId(im.id);
                          try {
                            const darkBg = isDarkBoardTemplate(page.template) || !!page.darkPdf;
                            const cleaned = await cleanBookPhotoToBoard(im.src, darkBg);
                            onUpdateImage(page.id, im.id, { src: cleaned, whiteCleaned: true }, true);
                          } finally {
                            setCleaningImgId(null);
                          }
                        }}
                        title="Remove white paper background"
                        className="h-7 px-2 rounded-lg bg-[#e0f2fe] hover:bg-[#bae6fd] text-[#0369a1] text-[11px] font-extrabold flex items-center gap-1"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{cleaningImgId === im.id ? 'Cleaning...' : 'Clean BG'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateImage(page.id, im.id, { locked: !im.locked }, true);
                        }}
                        title={im.locked ? 'Unlock image position & size' : 'Lock image in place'}
                        className={`h-7 px-2 rounded-lg text-[11px] font-extrabold flex items-center gap-1 ${
                          im.locked
                            ? 'bg-[#fef3c7] text-[#b45309]'
                            : 'bg-slate-200/80 hover:bg-slate-300 text-slate-700'
                        }`}
                      >
                        {im.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                        <span>{im.locked ? 'Locked' : 'Lock'}</span>
                      </button>

                      {onUpdateBoardItems && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const copyImg: BoardImage = {
                              ...im,
                              id: 'img_' + Math.random().toString(36).slice(2, 9),
                              x: im.x + 28,
                              y: im.y + 28,
                              locked: false,
                            };
                            onUpdateBoardItems(page.id, { images: [...page.images, copyImg] }, true);
                          }}
                          title="Duplicate image"
                          className="h-7 px-2 rounded-lg bg-slate-200/80 hover:bg-slate-300 text-slate-700 text-[11px] font-extrabold flex items-center gap-1"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </button>
                      )}

                      <button
                        type="button"
                        aria-label="Delete image"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteImage(page.id, im.id);
                        }}
                        className="h-7 w-7 rounded-lg bg-[#fee2e2] hover:bg-[#fecaca] text-[#dc2626] flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {im.locked && (
                      <div className="absolute -top-3 left-2 px-1.5 py-0.5 rounded bg-[#facc15] text-[#1c1300] text-[9px] font-black flex items-center gap-0.5 shadow z-20 pointer-events-none">
                        <Lock className="w-2.5 h-2.5" />
                        <span>LOCKED</span>
                      </div>
                    )}

                    {!im.locked &&
                      (['tl', 'tr', 'bl', 'br'] as const).map((pos) => (
                        <div
                          key={pos}
                          onPointerDown={(e) => startImageResize(e, im, pos)}
                          className={`resize-handle absolute w-5 h-5 bg-[#00c4ff] border-[3px] border-white rounded-full z-20 shadow-md ${
                            pos === 'tl'
                              ? '-top-2.5 -left-2.5 cursor-nwse-resize'
                              : pos === 'tr'
                              ? '-top-2.5 -right-2.5 cursor-nesw-resize'
                              : pos === 'bl'
                              ? '-bottom-2.5 -left-2.5 cursor-nesw-resize'
                              : '-bottom-2.5 -right-2.5 cursor-nwse-resize'
                          }`}
                        />
                      ))}
                  </>
                )}
              </div>
            ))}
          </div>

          <canvas
            ref={drawCanvasRef}
            className="absolute top-0 left-0 z-[3] touch-none"
            style={{
              pointerEvents: canDraw ? 'auto' : 'none',
              cursor:
                spacePanActive || tool === 'pan'
                  ? 'grab'
                  : tool === 'eraser'
                  ? 'none'
                  : tool === 'laser'
                  ? 'crosshair'
                  : 'crosshair',
            }}
          />
          <canvas ref={liveCanvasRef} className="absolute top-0 left-0 z-[4] pointer-events-none" />

          {/* Active Lasso Selection Frame & Floating Quick Actions */}
          {tool === 'lasso' && lassoSel && lassoSel.pageId === page.id && (
            <div
              onPointerDown={startLassoMove}
              style={{
                left: `${(lassoSel.box.minX - viewX) * zoom}px`,
                top: `${(lassoSel.box.minY - viewY) * zoom}px`,
                width: `${Math.max(24, (lassoSel.box.maxX - lassoSel.box.minX) * zoom)}px`,
                height: `${Math.max(24, (lassoSel.box.maxY - lassoSel.box.minY) * zoom)}px`,
              }}
              className="absolute z-[15] border-2 border-dashed border-[#00c4ff] bg-[#00c4ff]/5 rounded-lg cursor-move touch-none"
            >
              {/* Floating Action Bar */}
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute -top-12 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-[#0e141f]/95 border border-[#2a3852] rounded-xl p-1 shadow-2xl backdrop-blur-md whitespace-nowrap"
              >
                <button
                  type="button"
                  onClick={duplicateLassoSelection}
                  title="Duplicate selection"
                  className="h-8 px-2 rounded-lg bg-[#161e2e] hover:bg-[#1e2940] text-[#7fe3ff] text-xs font-bold flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </button>
                <div className="w-px h-5 bg-[#243047] mx-0.5" />
                {[
                  isDarkBoardTemplate(page.template) ? '#ffffff' : '#0f172a',
                  '#00c4ff',
                  '#facc15',
                  '#f43f5e',
                  '#10d47a',
                ].map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Recolor ${c}`}
                    onClick={() => recolorLassoSelection(c)}
                    style={{ backgroundColor: c }}
                    className="w-5 h-5 rounded-full border border-white/60 hover:scale-110 transition-transform"
                  />
                ))}
                <div className="w-px h-5 bg-[#243047] mx-0.5" />
                <button
                  type="button"
                  onClick={deleteLassoSelection}
                  title="Delete selection"
                  aria-label="Delete selection"
                  className="w-8 h-8 rounded-lg bg-[#2c151b] hover:bg-[#3d1c25] text-[#ff6b7d] flex items-center justify-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setLassoSel(null)}
                  title="Done"
                  aria-label="Clear selection"
                  className="w-8 h-8 rounded-lg text-[#94a3b8] hover:text-white flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* 4 Corner Resize Handles */}
              {(['tl', 'tr', 'bl', 'br'] as const).map((pos) => (
                <div
                  key={pos}
                  onPointerDown={(e) => startLassoResize(e, pos)}
                  className={`absolute w-5 h-5 bg-[#00c4ff] border-[3px] border-white rounded-full shadow-md ${
                    pos === 'tl'
                      ? '-top-2.5 -left-2.5 cursor-nwse-resize'
                      : pos === 'tr'
                      ? '-top-2.5 -right-2.5 cursor-nesw-resize'
                      : pos === 'bl'
                      ? '-bottom-2.5 -left-2.5 cursor-nesw-resize'
                      : '-bottom-2.5 -right-2.5 cursor-nwse-resize'
                  }`}
                />
              ))}
            </div>
          )}

          {/* Instant Single-Shape / Stroke Selection Box & Non-Annoying Circle Geometry Controls */}
          {(() => {
            if (
              !selectedStroke ||
              selectedStroke.pageId !== page.id ||
              (tool !== 'select' && tool !== 'shape' && tool !== 'pen')
            ) {
              return null;
            }
            const activeStroke = page.strokes[selectedStroke.index];
            if (!activeStroke || activeStroke.erase) return null;
            const rawBox = getStrokeBounds(activeStroke);
            if (!rawBox) return null;
            const box = {
              minX: rawBox.minX - 8,
              minY: rawBox.minY - 8,
              maxX: rawBox.maxX + 8,
              maxY: rawBox.maxY + 8,
            };
            const isCircle = activeStroke.shape === 'circle';
            const isTriangle = activeStroke.shape === 'tri' || activeStroke.shape === 'rightTri';
            const canFillShape =
              activeStroke.shape === 'rect' ||
              activeStroke.shape === 'oval' ||
              activeStroke.shape === 'circle' ||
              activeStroke.shape === 'tri' ||
              activeStroke.shape === 'rightTri' ||
              activeStroke.shape === 'cube3d' ||
              activeStroke.shape === 'cylinder3d' ||
              activeStroke.shape === 'cone3d' ||
              activeStroke.shape === 'benzene';
            const placeBarBelow = (box.minY - viewY) * zoom < (isCircle ? 156 : isTriangle ? 116 : 68);
            const cMeta = activeStroke.circleMeta || {};
            const tMeta = activeStroke.triMeta || {};
            const cCenter = isCircle ? activeStroke.pts[0] : null;
            const cEdge = isCircle ? activeStroke.pts[1] || cCenter : null;
            const cRadius =
              cCenter && cEdge ? Math.max(1, Math.hypot(cEdge.x - cCenter.x, cEdge.y - cCenter.y)) : 0;

            let sectorDeg = 0;
            if (isCircle && cMeta.showSector) {
              const sA = cMeta.sectorStart ?? -Math.PI / 3;
              const eA = cMeta.sectorEnd ?? Math.PI / 6;
              let sw = (eA - sA) % (Math.PI * 2);
              if (sw <= 0) sw += Math.PI * 2;
              sectorDeg = Math.round((sw * 180) / Math.PI);
            }

            let inscribedDeg = 0;
            if (isCircle && cMeta.showInscribed && cCenter && cRadius > 1) {
              const iA = cMeta.inscribedA ?? Math.PI * 0.72;
              const iB = cMeta.inscribedB ?? Math.PI * 0.22;
              const iP = cMeta.inscribedP ?? -Math.PI * 0.55;
              const vPAx = Math.cos(iA) - Math.cos(iP);
              const vPAy = Math.sin(iA) - Math.sin(iP);
              const vPBx = Math.cos(iB) - Math.cos(iP);
              const vPBy = Math.sin(iB) - Math.sin(iP);
              const dPA = Math.max(0.001, Math.hypot(vPAx, vPAy));
              const dPB = Math.max(0.001, Math.hypot(vPBx, vPBy));
              const cosV = Math.max(-1, Math.min(1, (vPAx * vPBx + vPAy * vPBy) / (dPA * dPB)));
              inscribedDeg = Math.round((Math.acos(cosV) * 180) / Math.PI);
            }

            const hasAnyCircleOverlay = Boolean(
              cMeta.showRadius ||
                cMeta.showDiameter ||
                cMeta.showCircumference ||
                cMeta.showSector ||
                cMeta.showSegment ||
                cMeta.showTangent ||
                cMeta.showChord ||
                cMeta.showArc ||
                cMeta.showSecant ||
                cMeta.showInscribed ||
                cMeta.showConcentric ||
                cMeta.showQuadrants ||
                cMeta.showFormulas ||
                (cMeta.pieParts && cMeta.pieParts >= 2)
            );

            const rimHandles: Array<{
              key: CircleAngleKey;
              ang: number;
              bg: string;
              title: string;
            }> = [];
            if (isCircle && cCenter && cRadius > 10) {
              if (cMeta.showRadius) {
                rimHandles.push({
                  key: 'radiusAngle',
                  ang: cMeta.radiusAngle ?? -Math.PI / 6,
                  bg: '#fb7185',
                  title: 'Drag to rotate Radius',
                });
              }
              if (cMeta.showTangent) {
                rimHandles.push({
                  key: 'tangentAngle',
                  ang: cMeta.tangentAngle ?? Math.PI * 0.25,
                  bg: '#fb923c',
                  title: 'Drag to move Tangent point',
                });
              }
              if (cMeta.showSector) {
                rimHandles.push(
                  {
                    key: 'sectorStart',
                    ang: cMeta.sectorStart ?? -Math.PI / 3,
                    bg: '#00c4ff',
                    title: 'Drag Sector angle start',
                  },
                  {
                    key: 'sectorEnd',
                    ang: cMeta.sectorEnd ?? Math.PI / 6,
                    bg: '#00c4ff',
                    title: 'Drag Sector angle end',
                  }
                );
              }
              if (cMeta.showSegment) {
                rimHandles.push(
                  {
                    key: 'segmentStart',
                    ang: cMeta.segmentStart ?? Math.PI * 0.18,
                    bg: '#facc15',
                    title: 'Drag Segment chord point 1',
                  },
                  {
                    key: 'segmentEnd',
                    ang: cMeta.segmentEnd ?? Math.PI * 0.82,
                    bg: '#facc15',
                    title: 'Drag Segment chord point 2',
                  }
                );
              }
              if (cMeta.showChord) {
                rimHandles.push(
                  {
                    key: 'chordStart',
                    ang: cMeta.chordStart ?? Math.PI * 0.68,
                    bg: '#38bdf8',
                    title: 'Drag Chord start point',
                  },
                  {
                    key: 'chordEnd',
                    ang: cMeta.chordEnd ?? Math.PI * 1.18,
                    bg: '#38bdf8',
                    title: 'Drag Chord end point',
                  }
                );
              }
              if (cMeta.showArc) {
                rimHandles.push(
                  {
                    key: 'arcStart',
                    ang: cMeta.arcStart ?? -Math.PI * 0.85,
                    bg: '#f472b6',
                    title: 'Drag Arc start',
                  },
                  {
                    key: 'arcEnd',
                    ang: cMeta.arcEnd ?? -Math.PI * 0.4,
                    bg: '#f472b6',
                    title: 'Drag Arc end',
                  }
                );
              }
              if (cMeta.showSecant) {
                rimHandles.push(
                  {
                    key: 'secantStart',
                    ang: cMeta.secantStart ?? -Math.PI * 0.92,
                    bg: '#60a5fa',
                    title: 'Drag Secant point 1',
                  },
                  {
                    key: 'secantEnd',
                    ang: cMeta.secantEnd ?? -Math.PI * 0.12,
                    bg: '#60a5fa',
                    title: 'Drag Secant point 2',
                  }
                );
              }
              if (cMeta.showInscribed) {
                rimHandles.push(
                  {
                    key: 'inscribedA',
                    ang: cMeta.inscribedA ?? Math.PI * 0.72,
                    bg: '#4ade80',
                    title: 'Drag point A on rim',
                  },
                  {
                    key: 'inscribedB',
                    ang: cMeta.inscribedB ?? Math.PI * 0.22,
                    bg: '#4ade80',
                    title: 'Drag point B on rim',
                  },
                  {
                    key: 'inscribedP',
                    ang: cMeta.inscribedP ?? -Math.PI * 0.55,
                    bg: '#f43f5e',
                    title: 'Drag apex P along circle (Theorem: ∠AOB = 2∠APB)',
                  }
                );
              }
            }

            return (
              <>
                <div
                  onPointerDown={startSelectedStrokeMove}
                  style={{
                    left: `${(box.minX - viewX) * zoom}px`,
                    top: `${(box.minY - viewY) * zoom}px`,
                    width: `${Math.max(28, (box.maxX - box.minX) * zoom)}px`,
                    height: `${Math.max(28, (box.maxY - box.minY) * zoom)}px`,
                  }}
                  className="absolute z-[14] border-2 border-dashed border-[#00c4ff]/90 bg-[#00c4ff]/[0.03] rounded-xl cursor-move touch-none"
                >
                  {/* Floating Action Bar (+ Circle / Triangle Geometry strip) */}
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className={`absolute left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 z-20 w-max max-w-[92vw] ${
                      placeBarBelow
                        ? 'top-[calc(100%+12px)]'
                        : cMeta.showCircumference
                        ? 'bottom-[calc(100%+42px)]'
                        : 'bottom-[calc(100%+12px)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-center gap-1 bg-[#0e141f]/95 border border-[#2a3852] rounded-xl p-1 shadow-2xl backdrop-blur-md">
                      <button
                        type="button"
                        onClick={duplicateSelectedStroke}
                        title="Duplicate"
                        className="h-8 px-2 rounded-lg bg-[#161e2e] hover:bg-[#1e2940] text-[#7fe3ff] text-xs font-bold flex items-center gap-1 shrink-0"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </button>
                      {canFillShape && (
                        <button
                          type="button"
                          onClick={toggleSelectedShapeFill}
                          title="Toggle translucent shape fill (Venn diagrams / solids)"
                          className={`h-8 px-2 rounded-lg text-xs font-bold flex items-center gap-1 shrink-0 transition-colors ${
                            activeStroke.fillAlpha && activeStroke.fillAlpha > 0
                              ? 'bg-[#00c4ff] text-[#041822]'
                              : 'bg-[#161e2e] hover:bg-[#1e2940] text-[#cbd5e1]'
                          }`}
                        >
                          <span>Fill</span>
                        </button>
                      )}
                      <div className="w-px h-5 bg-[#243047] mx-0.5" />
                      {[
                        isDarkBoardTemplate(page.template) ? '#ffffff' : '#0f172a',
                        '#00c4ff',
                        '#facc15',
                        '#f43f5e',
                        '#10d47a',
                      ].map((c) => (
                        <button
                          key={c}
                          type="button"
                          aria-label={`Recolor ${c}`}
                          onClick={() => recolorSelectedStroke(c)}
                          style={{ backgroundColor: c }}
                          className={`w-5 h-5 rounded-full border transition-transform shrink-0 ${
                            activeStroke.color.toLowerCase() === c.toLowerCase()
                              ? 'border-white ring-2 ring-[#00c4ff] scale-110'
                              : 'border-white/60 hover:scale-110'
                          }`}
                        />
                      ))}
                      <div className="w-px h-5 bg-[#243047] mx-0.5" />
                      <button
                        type="button"
                        onClick={deleteSelectedStroke}
                        title="Delete"
                        aria-label="Delete selected shape"
                        className="w-8 h-8 rounded-lg bg-[#2c151b] hover:bg-[#3d1c25] text-[#ff6b7d] flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedStroke(null)}
                        title="Done"
                        aria-label="Done"
                        className="w-8 h-8 rounded-lg text-[#94a3b8] hover:text-white flex items-center justify-center shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {isCircle && (
                      <div className="flex flex-col items-center gap-1 bg-[#0e141f]/95 border border-[#24324a] rounded-xl p-1.5 shadow-2xl backdrop-blur-md">
                        {/* Row 1: Core Circle Parts + Readout */}
                        <div className="flex flex-wrap items-center justify-center gap-1">
                          <span className="font-mono-num text-[11px] font-bold text-[#7fe3ff] px-1.5">
                            r={Math.round(cRadius)}
                            {cMeta.showSector ? ` · θ=${sectorDeg}°` : ''}
                            {cMeta.showInscribed ? ` · ∠P=${inscribedDeg}°` : ''}
                          </span>
                          {(
                            [
                              { key: 'showRadius', label: 'Radius (r)', dot: '#fb7185' },
                              { key: 'showDiameter', label: 'Diameter (d)', dot: '#c084fc' },
                              { key: 'showCircumference', label: 'Circumference', dot: '#10d47a' },
                              { key: 'showChord', label: 'Chord (⊥)', dot: '#38bdf8' },
                              { key: 'showArc', label: 'Arc', dot: '#f472b6' },
                              { key: 'showSector', label: 'Sector', dot: '#00c4ff' },
                              { key: 'showSegment', label: 'Segment', dot: '#facc15' },
                            ] as const
                          ).map((item) => {
                            const on = !!cMeta[item.key];
                            return (
                              <button
                                key={item.key}
                                type="button"
                                onClick={() => toggleCircleFeature(item.key)}
                                className={`h-7 px-2 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                                  on
                                    ? 'bg-[#0b3d52] text-[#7fe3ff] ring-1 ring-[#00c4ff]/70'
                                    : 'bg-[#161e2e] text-[#cbd5e1] hover:bg-[#1e2940]'
                                }`}
                              >
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: item.dot }}
                                />
                                <span>{item.label}</span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Row 2: Circle Theorems, Unit Circle, Pie Split & Formulas */}
                        <div className="flex flex-wrap items-center justify-center gap-1 pt-1 border-t border-white/[0.07]">
                          {(
                            [
                              { key: 'showTangent', label: 'Tangent (90°)', dot: '#fb923c' },
                              { key: 'showSecant', label: 'Secant', dot: '#60a5fa' },
                              { key: 'showInscribed', label: 'Inscribed ∠ (2θ)', dot: '#4ade80' },
                              { key: 'showConcentric', label: 'Concentric Ring', dot: '#2dd4bf' },
                              { key: 'showQuadrants', label: 'Unit Axes', dot: '#94a3b8' },
                              { key: 'showFormulas', label: 'Formulas', dot: '#e2e8f0' },
                            ] as const
                          ).map((item) => {
                            const on = !!cMeta[item.key];
                            return (
                              <button
                                key={item.key}
                                type="button"
                                onClick={() => toggleCircleFeature(item.key)}
                                className={`h-7 px-2 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                                  on
                                    ? 'bg-[#0b3d52] text-[#7fe3ff] ring-1 ring-[#00c4ff]/70'
                                    : 'bg-[#161e2e] text-[#cbd5e1] hover:bg-[#1e2940]'
                                }`}
                              >
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: item.dot }}
                                />
                                <span>{item.label}</span>
                              </button>
                            );
                          })}

                          <button
                            type="button"
                            onClick={cycleCirclePieSplit}
                            title="Split circle into equal fractional sectors (4, 6, 8, 12)"
                            className={`h-7 px-2 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                              cMeta.pieParts && cMeta.pieParts >= 2
                                ? 'bg-[#0b3d52] text-[#7fe3ff] ring-1 ring-[#00c4ff]/70'
                                : 'bg-[#161e2e] text-[#cbd5e1] hover:bg-[#1e2940]'
                            }`}
                          >
                            <span>
                              {cMeta.pieParts && cMeta.pieParts >= 2
                                ? `Pie: 1/${cMeta.pieParts}`
                                : 'Pie Split'}
                            </span>
                          </button>

                          {hasAnyCircleOverlay && (
                            <button
                              type="button"
                              onClick={resetCircleFeatures}
                              title="Clear all circle overlays"
                              className="h-7 px-2 rounded-lg text-[11px] font-bold bg-[#2c151b] hover:bg-[#3d1c25] text-[#ff8a97] transition-colors whitespace-nowrap shrink-0"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {isTriangle && (
                      <div className="flex flex-wrap items-center justify-center gap-1 bg-[#0e141f]/95 border border-[#24324a] rounded-xl p-1 shadow-2xl backdrop-blur-md">
                        {(
                          [
                            { key: 'showAngles', label: 'Angles (°)', dot: '#fda4af' },
                            { key: 'showMedian', label: 'Median (G)', dot: '#c084fc' },
                            { key: 'showAltitude', label: 'Altitude (h)', dot: '#fb923c' },
                            { key: 'showIncircle', label: 'Incircle', dot: '#10d47a' },
                            { key: 'showCircumcircle', label: 'Circumcircle', dot: '#00c4ff' },
                          ] as const
                        ).map((item) => {
                          const on = !!tMeta[item.key];
                          return (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() => toggleTriangleFeature(item.key)}
                              className={`h-8 px-2 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                                on
                                  ? 'bg-[#0b3d52] text-[#7fe3ff] ring-1 ring-[#00c4ff]/70'
                                  : 'bg-[#161e2e] text-[#cbd5e1] hover:bg-[#1e2940]'
                              }`}
                            >
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: item.dot }}
                              />
                              <span>{item.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* 4 Corner Resize Handles */}
                  {(['tl', 'tr', 'bl', 'br'] as const).map((pos) => (
                    <div
                      key={pos}
                      onPointerDown={(e) => startSelectedStrokeResize(e, pos)}
                      className={`absolute w-5 h-5 bg-[#00c4ff] border-[3px] border-white rounded-full shadow-md ${
                        pos === 'tl'
                          ? '-top-2.5 -left-2.5 cursor-nwse-resize'
                          : pos === 'tr'
                          ? '-top-2.5 -right-2.5 cursor-nesw-resize'
                          : pos === 'bl'
                          ? '-bottom-2.5 -left-2.5 cursor-nesw-resize'
                          : '-bottom-2.5 -right-2.5 cursor-nwse-resize'
                      }`}
                    />
                  ))}
                </div>

                {/* Draggable Circle Rim Handles & Inner Concentric Handle */}
                {isCircle &&
                  cCenter &&
                  rimHandles.map((rh) => {
                    const hx = (cCenter.x + Math.cos(rh.ang) * cRadius - viewX) * zoom;
                    const hy = (cCenter.y + Math.sin(rh.ang) * cRadius - viewY) * zoom;
                    return (
                      <div
                        key={rh.key}
                        title={rh.title}
                        onPointerDown={(e) => startCircleAngleDrag(e, rh.key)}
                        style={{ left: `${hx}px`, top: `${hy}px` }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 z-[16] w-9 h-9 flex items-center justify-center cursor-grab active:cursor-grabbing touch-none"
                      >
                        <span
                          style={{ backgroundColor: rh.bg }}
                          className="w-4 h-4 rounded-full border-2 border-white shadow-[0_2px_10px_rgba(0,0,0,0.65)]"
                        />
                      </div>
                    );
                  })}

                {isCircle && cCenter && cMeta.showConcentric && cRadius > 14 && (
                  <div
                    title="Drag to resize inner Concentric circle"
                    onPointerDown={startCircleConcentricDrag}
                    style={{
                      left: `${
                        (cCenter.x +
                          cRadius * Math.min(0.88, Math.max(0.2, cMeta.concentricRatio ?? 0.58)) -
                          viewX) *
                        zoom
                      }px`,
                      top: `${(cCenter.y - viewY) * zoom}px`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 z-[16] w-9 h-9 flex items-center justify-center cursor-ew-resize touch-none"
                  >
                    <span className="w-4 h-4 rounded-full bg-[#2dd4bf] border-2 border-white shadow-[0_2px_10px_rgba(0,0,0,0.65)]" />
                  </div>
                )}
              </>
            );
          })()}

          {/* Geometry Instruments (Scale, Protractor, Compass) when toggled from Toolbox */}
          {geometryTools.length > 0 && (
            <GeometryOverlay
              activeTools={geometryTools}
              boardTemplate={page.template}
              boardW={page.boardW}
              boardH={page.boardH}
              viewX={viewX}
              viewY={viewY}
              isInfinite={isInfinite}
              zoom={zoom}
              penColor={color}
              penSize={brushSize}
              onCommitStroke={(s) => {
                onPushHistory(page.id);
                onCommitStroke(page.id, s);
              }}
              onAddText={(txt) => onAddTextDirect?.(page.id, txt)}
              onToggleTool={onToggleGeometryTool}
            />
          )}
          {/* Interactive Note 3 Bottom-Right Page Corner Curl */}
          {!isInfinite && hasNextPage && onNextPage && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onNextPage();
              }}
              title="Flip to Next Slide"
              aria-label="Flip to next slide"
              className="n3-page-curl group absolute bottom-0 right-0 z-[18] w-11 h-11 sm:w-12 sm:h-12 pointer-events-auto focus-visible:outline-none"
            >
              <svg viewBox="0 0 48 48" className="w-full h-full block" aria-hidden="true">
                <defs>
                  <linearGradient id="n3CurlFlap" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="55%" stopColor="#e2e8f0" />
                    <stop offset="100%" stopColor="#94a3b8" />
                  </linearGradient>
                  <linearGradient id="n3CurlUnder" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#334155" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#0f172a" stopOpacity="0.65" />
                  </linearGradient>
                </defs>
                {/* Exposed corner backing beneath folded page */}
                <path d="M 48 0 L 48 48 L 0 48 Z" fill="url(#n3CurlUnder)" />
                {/* Folded triangular paper curl */}
                <path
                  d="M 48 0 C 33 14, 24 22, 0 48 L 28 32 C 34 28, 41 18, 48 0 Z"
                  fill="url(#n3CurlFlap)"
                  stroke="#cbd5e1"
                  strokeWidth="0.9"
                />
                <path d="M 48 0 L 14 34 L 0 48 C 18 32, 34 18, 48 0 Z" fill="rgba(255,255,255,0.55)" />
              </svg>
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-1.5 right-1.5 text-[9px] font-extrabold tracking-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                Next
              </span>
            </button>
          )}
    </div>
  );

  return (
    <main className="flex-1 relative bg-[#0c0f16] overflow-hidden min-h-0">
      <div
        ref={scrollRef}
        id="boardScroll"
        onPointerDown={handleViewportPointerDown}
        onPointerMove={handleViewportPointerMove}
        onPointerUp={handleViewportPointerEnd}
        onPointerCancel={handleViewportPointerEnd}
        onWheel={handleWheel}
        onContextMenu={(e) => {
          if (tool !== 'text') e.preventDefault();
        }}
        className={`board-scroll absolute inset-0 touch-none ${
          isInfinite
            ? 'flex overflow-hidden p-0'
            : canvasLocked
            ? 'overflow-hidden p-1'
            : 'overflow-auto p-1'
        }`}
      >
        {isInfinite ? (
          boardCentererContent
        ) : (
          <div className="min-w-full min-h-full flex items-center justify-center p-1 sm:p-2">
            <div className="n3-studio-bezel shrink-0">{boardCentererContent}</div>
          </div>
        )}
      </div>

      {/* Infinite 2D Canvas Mini-Map Radar */}
      {isInfinite && (
        <MiniMapRadar
          page={page}
          panX={viewX}
          panY={viewY}
          viewportW={viewportSize.w}
          viewportH={viewportSize.h}
          zoom={zoom}
          handedness={handedness}
          onPanTo={(nx, ny) => onPanChange?.(page.id, nx, ny)}
          onFitAll={handleFitAllInfinite}
          onResetOrigin={() => {
            onZoomChange(1, false);
            onPanChange?.(page.id, 0, 0);
          }}
        />
      )}

      {/* Active Geometry Quick Strip (shown only when a geometry tool is open) */}
      {geometryTools.length > 0 && (
        <div className="fixed top-[66px] left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 bg-[#0e141f]/95 border border-[#24324a] rounded-xl p-1 shadow-xl backdrop-blur-md">
          <button
            type="button"
            onClick={() => onToggleGeometryTool('ruler')}
            className={`h-9 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
              geometryTools.includes('ruler')
                ? 'bg-[#facc15] text-[#1c1300]'
                : 'text-[#cbd5e1] hover:bg-[#1a2436]'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            <span>Scale</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleGeometryTool('protractor')}
            className={`h-9 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
              geometryTools.includes('protractor')
                ? 'bg-[#00c4ff] text-[#041822]'
                : 'text-[#cbd5e1] hover:bg-[#1a2436]'
            }`}
          >
            <span>◠</span>
            <span>Protractor</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleGeometryTool('compass')}
            className={`h-9 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
              geometryTools.includes('compass')
                ? 'bg-[#10d47a] text-[#031d14]'
                : 'text-[#cbd5e1] hover:bg-[#1a2436]'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Compass</span>
          </button>
          <button
            type="button"
            onClick={() => geometryTools.forEach((gt) => onToggleGeometryTool(gt))}
            title="Hide geometry tools"
            aria-label="Hide geometry tools"
            className="w-8 h-9 rounded-lg text-[#ff6b7d] hover:bg-[#2c161d] flex items-center justify-center"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Quick MCQ Poll Trigger + Tap-to-Reveal Answer Sticker */}
      {(page.hasMcqPoll || page.mcqAnswer) && geometryTools.length === 0 && (
        <div className="fixed top-[66px] left-1/2 -translate-x-1/2 z-40 flex flex-wrap items-center justify-center gap-1.5 bg-[#121824]/95 border border-white/[0.14] rounded-xl px-2.5 py-1 shadow-2xl backdrop-blur-md">
          {page.hasMcqPoll && onQuickStartMcqPoll && (
            <>
              <BarChart3 className="w-3.5 h-3.5 text-[#38bdf8]" />
              <span className="text-[11px] font-bold text-[#cbd5e1] hidden sm:inline">Poll:</span>
              {[30, 45, 60].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onQuickStartMcqPoll(sec)}
                  className="h-7 px-2 rounded-lg bg-[#0b3d52] hover:bg-[#0e4d69] border border-[#00c4ff]/50 font-mono-num text-[11px] font-extrabold text-[#7fe3ff] transition-colors"
                >
                  {sec}s
                </button>
              ))}
              <div className="w-px h-5 bg-white/15 mx-0.5" />
            </>
          )}

          {/* Tap-to-Reveal Answer Sticker */}
          {page.mcqAnswer?.key ? (
            <div className="flex items-center gap-1 relative">
              <button
                type="button"
                onClick={() => {
                  const willReveal = !page.mcqAnswer?.revealed;
                  if (willReveal) playRevealChime();
                  onUpdatePageMeta?.(page.id, {
                    mcqAnswer: {
                      ...page.mcqAnswer!,
                      revealed: willReveal,
                    },
                  });
                }}
                title="Tap to reveal / hide correct answer"
                className={`n3-tap-pop h-7 px-2.5 rounded-lg border text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                  page.mcqAnswer.revealed
                    ? 'bg-[#10d47a] border-[#6ee7b7] text-[#052e16] shadow-[0_0_16px_rgba(16,212,122,0.45)]'
                    : 'bg-[#1e293b] hover:bg-[#26344b] border-[#facc15]/60 text-[#fde047]'
                }`}
              >
                {page.mcqAnswer.revealed ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
                <span>
                  {page.mcqAnswer.revealed
                    ? `Ans: ${page.mcqAnswer.key}`
                    : 'Ans: ?'}
                </span>
                {page.mcqAnswer.revealed && page.mcqAnswer.hint && (
                  <span className="text-[10px] font-bold opacity-85 max-w-[140px] truncate">
                    · {page.mcqAnswer.hint}
                  </span>
                )}
              </button>
              {onUpdatePageMeta && (
                <button
                  type="button"
                  onClick={() => {
                    setAnsKeyDraft(page.mcqAnswer?.key || 'A');
                    setAnsHintDraft(page.mcqAnswer?.hint || '');
                    setAnsEditOpen((v) => !v);
                  }}
                  title="Edit answer key"
                  aria-label="Edit answer key"
                  className="w-7 h-7 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[#94a3b8] hover:text-white flex items-center justify-center"
                >
                  <Pencil className="w-3 h-3" />
                </button>
              )}
            </div>
          ) : (
            onUpdatePageMeta && (
              <button
                type="button"
                onClick={() => {
                  setAnsKeyDraft('A');
                  setAnsHintDraft('');
                  setAnsEditOpen((v) => !v);
                }}
                className="h-7 px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-[11px] font-bold text-[#fde047] flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>+ Ans Sticker</span>
              </button>
            )
          )}

          {ansEditOpen && onUpdatePageMeta && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-[calc(100%+8px)] right-0 w-64 bg-[#161c28] border border-white/[0.14] rounded-xl p-2.5 shadow-2xl space-y-2 z-50"
            >
              <div className="flex items-center justify-between text-[11px] font-bold text-[#cbd5e1]">
                <span>Set Tap-to-Reveal Answer</span>
                <button
                  type="button"
                  onClick={() => setAnsEditOpen(false)}
                  className="text-[#94a3b8] hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {['A', 'B', 'C', 'D'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAnsKeyDraft(opt)}
                    className={`h-8 rounded-lg text-xs font-black border ${
                      ansKeyDraft === opt
                        ? 'bg-[#10d47a] border-[#6ee7b7] text-[#052e16]'
                        : 'bg-white/[0.05] border-white/[0.1] text-[#cbd5e1]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={ansHintDraft}
                onChange={(e) => setAnsHintDraft(e.target.value)}
                placeholder="Optional short explanation..."
                maxLength={80}
                className="w-full h-8 px-2.5 rounded-lg bg-[#0d121c] border border-white/[0.12] text-xs text-white placeholder-[#64748b] outline-none focus:border-[#38bdf8]"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onUpdatePageMeta(page.id, {
                      mcqAnswer: {
                        key: ansKeyDraft,
                        hint: ansHintDraft.trim() || undefined,
                        revealed: false,
                      },
                    });
                    setAnsEditOpen(false);
                  }}
                  className="flex-1 h-8 rounded-lg bg-[#0284c7] hover:bg-[#0ea5e9] text-white text-xs font-extrabold flex items-center justify-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" />
                  Save Sticker
                </button>
                {page.mcqAnswer && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdatePageMeta(page.id, { mcqAnswer: undefined });
                      setAnsEditOpen(false);
                    }}
                    className="h-8 px-2 rounded-lg bg-[#2c151b] text-[#ff8796] text-xs font-bold"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Snip / Lasso Helper Prompt */}
      {tool === 'snip' && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-xl bg-[#0b3d52]/95 border border-[#00c4ff] text-xs sm:text-sm font-bold text-[#7fe3ff] shadow-xl pointer-events-none">
          Drag a rectangle around any question to send it to a new board
        </div>
      )}
      {tool === 'lasso' && !lassoSel && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-xl bg-[#0b3d52]/95 border border-[#00c4ff] text-xs sm:text-sm font-bold text-[#7fe3ff] shadow-xl pointer-events-none">
          Circle any handwritten ink, text, or diagram to move, resize, copy, or recolour
        </div>
      )}

      {/* Radial Quick Pie Menu (Long-Press or Right-Click) */}
      {onSelectTool && onSelectBrush && onSelectColor && (
        <RadialPieMenu
          open={radialMenu.open}
          x={radialMenu.x}
          y={radialMenu.y}
          isDarkSurface={isDarkBoardTemplate(page.template) || (page.type === 'pdf' && !!page.darkPdf)}
          activeTool={tool}
          activeBrush={brushType}
          activeColor={color}
          onSelectPen={(b) => {
            onSelectBrush(b);
            onSelectTool('pen');
          }}
          onSelectEraser={() => onSelectTool('eraser')}
          onSelectHand={() => onSelectTool('pan')}
          onSelectColor={(hex) => onSelectColor(hex)}
          onClose={() => setRadialMenu((prev) => ({ ...prev, open: false }))}
        />
      )}

      {/* Floating Eraser / Palm Indicator */}
      <div
        ref={eraserCursorRef}
        className="fixed rounded-full pointer-events-none z-[9999] hidden border-[3px] border-white bg-white/10 shadow-[0_0_0_2px_rgba(0,0,0,0.4),inset_0_0_14px_rgba(255,255,255,0.2)] [&.is-palm]:border-[#00c4ff] [&.is-palm]:bg-[#00c4ff]/10 [&.is-palm]:shadow-[0_0_0_3px_rgba(0,0,0,0.4),0_0_28px_rgba(0,196,255,0.55)]"
      />
    </main>
  );
};
