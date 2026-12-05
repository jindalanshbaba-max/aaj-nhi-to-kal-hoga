import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowLeftRight,
  Atom,
  Award,
  BarChart3,
  Compass,
  Copy,
  Crop,
  Eraser,
  FilePlus2,
  FileUp,
  Grid3X3,
  Hand,
  ImagePlus,
  Infinity as InfinityIcon,
  Lasso,
  LayoutGrid,
  LineChart,
  Maximize2,
  Moon,
  MousePointer2,
  NotebookPen,
  Pencil,
  QrCode,
  Radio,
  Redo2,
  Ruler,
  Save,
  Scissors,
  Shapes,
  Sparkles,
  Square,
  Star,
  Sun,
  Trash2,
  Type,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  PRESET_COLORS,
  type BoardTemplate,
  type BrushType,
  type GeometryToolKind,
  type Handedness,
  type PageData,
  type PalmSensitivity,
  type ShapeType,
  type ToolType,
} from '../types/board';
import { renderPageBitmap } from '../utils/drawing';
import {
  N3BrushThumb,
  N3CompassCardIcon,
  N3EraserIcon,
  N3HandIcon,
  N3LaserIcon,
  N3LassoIcon,
  N3PenIcon,
  N3ProtractorCardIcon,
  N3RulerCardIcon,
  N3SelectIcon,
  N3ShapesDockIcon,
  N3ShapeTileIcon,
  N3SlidesDrawerIcon,
  N3SnipIcon,
  N3TextAIcon,
  N3ToolsGearIcon,
} from './Note3Icons';

interface LazyThumbCanvasProps {
  page: PageData;
  imgCache: Map<string, HTMLImageElement>;
}

const LazyThumbCanvas: React.FC<LazyThumbCanvasProps> = ({ page, imgCache }) => {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let rendered = false;

    const renderNow = async () => {
      if (rendered || cancelled) return;
      rendered = true;
      const canvas = await renderPageBitmap(page, 210, imgCache);
      if (cancelled || !hostRef.current) return;
      canvas.className = 'w-full h-auto rounded-lg bg-white block pointer-events-none';
      hostRef.current.innerHTML = '';
      hostRef.current.appendChild(canvas);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          renderNow();
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(host);

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [page, page.strokes, page.images, page.texts, page.template, page.darkPdf, imgCache]);

  const aspect = `${page.boardW} / ${page.boardH}`;
  return (
    <div
      ref={hostRef}
      style={{ aspectRatio: aspect }}
      className="w-full rounded-lg bg-[#1e2533] overflow-hidden flex items-center justify-center text-xs text-[#64748b]"
    >
      Loading...
    </div>
  );
};

interface SidebarsProps {
  leftOpen: boolean;
  rightOpen: boolean;
  handedness: Handedness;
  onToggleHandedness: () => void;
  onCloseSidebars: () => void;
  pages: PageData[];
  curIndex: number;
  currentPage: PageData | null;
  imgCache: Map<string, HTMLImageElement>;
  onSelectPage: (i: number) => void;
  onClonePage: (i: number, keepInk: boolean) => void;
  onOpenSlidesGrid: () => void;
  onToggleInfinite: () => void;
  onOpenLab: (tab: 'graph' | 'periodic') => void;
  onMovePage: (i: number, dir: -1 | 1) => void;
  onAskDeletePage: (i: number) => void;
  onOpenPdf: () => void;
  onAddPdf: () => void;
  onOpenSplitPdf?: () => void;
  onInsertImage: () => void;
  onSavePdf: () => void;
  onShareNotesQr: () => void;
  sharingNotesQr?: boolean;
  onAddBlank: (t: BoardTemplate) => void;
  onChangeTemplate: (t: BoardTemplate) => void;
  onAskCloseAll: () => void;
  tool: ToolType;
  shapeType: ShapeType;
  brushType: BrushType;
  brushSize: number;
  eraserSize: number;
  palmEraseOn: boolean;
  palmSensitivity: PalmSensitivity;
  smartInkOn: boolean;
  onToggleSmartInk: (v: boolean) => void;
  geometryTools: GeometryToolKind[];
  onToggleGeometryTool: (t: GeometryToolKind) => void;
  color: string;
  canUndo: boolean;
  canRedo: boolean;
  onSelectTool: (t: ToolType) => void;
  onSelectShape: (s: ShapeType) => void;
  onSelectBrush: (b: BrushType) => void;
  onBrushSizeChange: (n: number) => void;
  onEraserSizeChange: (n: number) => void;
  onPalmToggle: (v: boolean) => void;
  onPalmSensitivityChange: (v: PalmSensitivity) => void;
  onSelectColor: (c: string) => void;
  onOpenColorPicker: () => void;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onFitZoom: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onAskClear: () => void;
  onTogglePoll: () => void;
  onToggleDarkPdf: () => void;
  onOpenClassWrap: () => void;
  academyName: string;
  onAcademyNameChange: (name: string) => void;
}

export const Sidebars: React.FC<SidebarsProps> = ({
  leftOpen,
  rightOpen,
  handedness,
  onToggleHandedness,
  onCloseSidebars,
  pages,
  curIndex,
  currentPage,
  imgCache,
  onSelectPage,
  onClonePage,
  onOpenSlidesGrid,
  onToggleInfinite,
  onOpenLab,
  onMovePage,
  onAskDeletePage,
  onOpenPdf,
  onAddPdf,
  onOpenSplitPdf,
  onInsertImage,
  onSavePdf,
  onShareNotesQr,
  sharingNotesQr = false,
  onAddBlank,
  onChangeTemplate,
  onAskCloseAll,
  tool,
  shapeType,
  brushType,
  brushSize,
  eraserSize,
  palmEraseOn,
  palmSensitivity,
  smartInkOn,
  onToggleSmartInk,
  geometryTools,
  onToggleGeometryTool,
  color,
  canUndo,
  canRedo,
  onSelectTool,
  onSelectShape,
  onSelectBrush,
  onBrushSizeChange,
  onEraserSizeChange,
  onPalmToggle,
  onPalmSensitivityChange,
  onSelectColor,
  onOpenColorPicker,
  onZoomOut,
  onZoomIn,
  onFitZoom,
  onUndo,
  onRedo,
  onAskClear,
  onTogglePoll,
  onToggleDarkPdf,
  onOpenClassWrap,
  academyName,
  onAcademyNameChange,
}) => {
  const [toolsTab, setToolsTab] = useState<'draw' | 'geo' | 'board'>('draw');
  const SHAPE_LABELS: Record<ShapeType, string> = {
    rect: 'Rectangle',
    circle: 'Circle',
    oval: 'Oval',
    line: 'Line',
    dashedLine: 'Dashed Line',
    arrow: 'Arrow',
    tri: 'Triangle',
    rightTri: 'Right △',
    axesNum: 'X-Y Axes',
    parabola: 'Parabola',
    cube3d: '3D Cube',
    cylinder3d: 'Cylinder',
    cone3d: 'Cone',
    lens: 'Convex Lens',
    resistor: 'Resistor',
    capacitor: 'Capacitor',
    wave: 'Sine Wave',
    benzene: 'Benzene',
    beaker: 'Beaker',
  };

  const TOOL_META: Record<ToolType, { title: string; subtitle: string; Icon: React.FC<{ className?: string }> }> = {
    pen: {
      title: 'Pen',
      subtitle:
        brushType === 'emojiStar'
          ? `Big Stars · ${brushSize}px`
          : brushType === 'pulseFade'
          ? `Pulse Fade · ${brushSize}px`
          : `${brushType} · ${brushSize}px`,
      Icon: Pencil,
    },
    eraser: { title: 'Eraser', subtitle: `Size ${eraserSize}px`, Icon: Eraser },
    laser: { title: 'Laser Pointer', subtitle: 'Fades after 1.3s', Icon: Radio },
    shape: { title: 'Shapes & Stamps', subtitle: SHAPE_LABELS[shapeType] || shapeType, Icon: Shapes },
    text: { title: 'Text', subtitle: 'Tap board to type', Icon: Type },
    select: { title: 'Select', subtitle: 'Move, resize or delete', Icon: MousePointer2 },
    lasso: { title: 'Lasso', subtitle: 'Circle ink to move or resize', Icon: Lasso },
    snip: { title: 'Snip to Board', subtitle: 'Crop question + MCQ poll', Icon: Crop },
    pan: { title: 'Drag Board', subtitle: 'Move canvas', Icon: Hand },
  };
  const activeMeta = TOOL_META[tool];
  const ActiveIcon = activeMeta.Icon;

  // Swap drawer edges when Left-handed mode is enabled
  const slidesOnRight = handedness === 'left';
  const toolsOnLeft = handedness === 'left';

  return (
    <>
      {/* SLIDES SIDEBAR */}
      <aside
        className={`fixed top-[48px] bottom-0 w-[min(360px,92vw)] bg-[#1d2432]/96 backdrop-blur-2xl border-white/15 flex flex-col z-40 transition-transform duration-200 ease-out shadow-2xl ${
          slidesOnRight ? 'right-0 border-l' : 'left-0 border-r'
        } ${
          leftOpen
            ? 'translate-x-0'
            : slidesOnRight
            ? 'translate-x-full'
            : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-4 py-2.5 n3-charcoal-bar shrink-0">
          <div className="flex items-center gap-2">
            <N3SlidesDrawerIcon className="w-5 h-5" active />
            <span className="text-sm font-extrabold tracking-wide text-white">Slides &amp; Pages</span>
          </div>
          <button
            type="button"
            onClick={onCloseSidebars}
            aria-label="Close slides drawer"
            className="w-11 h-11 rounded-xl bg-[#161c28] border border-[#263042] text-[#e2e8f0] flex items-center justify-center hover:bg-[#1e2636]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scroll">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenPdf}
              className="min-h-[50px] px-3 rounded-xl bg-[#161c28] hover:bg-[#1d2536] border border-[#263042] text-sm font-semibold text-[#eef2f7] flex items-center justify-center gap-2"
            >
              <FileUp className="w-4 h-4 text-[#00c4ff]" />
              Open PDF
            </button>
            <button
              type="button"
              onClick={onAddPdf}
              className="min-h-[50px] px-3 rounded-xl bg-[#161c28] hover:bg-[#1d2536] border border-[#263042] text-sm font-semibold text-[#eef2f7] flex items-center justify-center gap-2"
            >
              <FilePlus2 className="w-4 h-4 text-[#00c4ff]" />
              Append PDF
            </button>
            <button
              type="button"
              onClick={onInsertImage}
              className="min-h-[50px] px-3 rounded-xl bg-[#161c28] hover:bg-[#1d2536] border border-[#263042] text-sm font-semibold text-[#eef2f7] flex items-center justify-center gap-2"
            >
              <ImagePlus className="w-4 h-4 text-[#facc15]" />
              Add Image
            </button>
            <button
              type="button"
              onClick={onSavePdf}
              className="min-h-[50px] px-3 rounded-xl bg-[#10291e] hover:bg-[#143527] border border-[#1f5c3f] text-sm font-semibold text-[#34e38c] flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              Save PDF
            </button>
            {onOpenSplitPdf && (
              <button
                type="button"
                onClick={() => {
                  onCloseSidebars();
                  onOpenSplitPdf();
                }}
                className="col-span-2 min-h-[46px] px-3 rounded-xl bg-[#0b3d52]/80 hover:bg-[#0e4e69] border border-[#38bdf8]/50 text-xs font-extrabold text-[#7fe3ff] flex items-center justify-center gap-2"
              >
                <Scissors className="w-4 h-4" />
                Split PDF → 1 MCQ per Normal Slide
              </button>
            )}
          </div>

          {pages.length > 0 && (
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                disabled={sharingNotesQr}
                onClick={onShareNotesQr}
                className="w-full min-h-[46px] px-3 rounded-xl bg-[#0b3d52] hover:bg-[#0e4e69] border border-[#00c4ff]/60 text-sm font-bold text-[#7fe3ff] flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <QrCode className="w-4 h-4" />
                {sharingNotesQr ? 'Creating QR Link...' : 'Share Notes QR (Student PDF)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onCloseSidebars();
                  onOpenClassWrap();
                }}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#161c28] hover:bg-[#1e2636] border border-[#263042] text-xs font-bold text-[#fde047] flex items-center justify-center gap-2"
              >
                <Award className="w-4 h-4 text-[#facc15]" />
                Class Summary, Poster &amp; IMP PDF
              </button>
            </div>
          )}

          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#8c97ab]">New Page Template</div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onAddBlank('black')}
                className="min-h-[44px] px-2 rounded-xl bg-[#161c28] hover:bg-[#1d2536] border border-[#263042] text-xs font-semibold text-[#eef2f7] flex items-center justify-center gap-1.5"
              >
                <Square className="w-3.5 h-3.5 fill-[#1e2430] text-[#94a3b8]" />
                Black
              </button>
              <button
                type="button"
                onClick={() => onAddBlank('green')}
                className="min-h-[44px] px-2 rounded-xl bg-[#161c28] hover:bg-[#1d2536] border border-[#263042] text-xs font-semibold text-[#eef2f7] flex items-center justify-center gap-1.5"
              >
                <Square className="w-3.5 h-3.5 fill-[#145338] text-[#34d399]" />
                Green
              </button>
              <button
                type="button"
                onClick={() => onAddBlank('white')}
                className="min-h-[44px] px-2 rounded-xl bg-[#161c28] hover:bg-[#1d2536] border border-[#263042] text-xs font-semibold text-[#eef2f7] flex items-center justify-center gap-1.5"
              >
                <Square className="w-3.5 h-3.5 fill-white text-slate-300" />
                White
              </button>
              <button
                type="button"
                onClick={() => onAddBlank('cream')}
                className="min-h-[44px] px-2 rounded-xl bg-[#161c28] hover:bg-[#1d2536] border border-[#263042] text-xs font-semibold text-[#eef2f7] flex items-center justify-center gap-1.5"
              >
                <Square className="w-3.5 h-3.5 fill-[#f7f4eb] text-[#d6ccb4]" />
                Cream
              </button>
              <button
                type="button"
                onClick={() => onAddBlank('graph')}
                className="min-h-[44px] px-2 rounded-xl bg-[#161c28] hover:bg-[#1d2536] border border-[#263042] text-xs font-semibold text-[#eef2f7] flex items-center justify-center gap-1.5"
              >
                <Grid3X3 className="w-3.5 h-3.5 text-[#10d47a]" />
                Graph
              </button>
              <button
                type="button"
                onClick={() => onAddBlank('ruled')}
                className="min-h-[44px] px-2 rounded-xl bg-[#161c28] hover:bg-[#1d2536] border border-[#263042] text-xs font-semibold text-[#eef2f7] flex items-center justify-center gap-1.5"
              >
                <NotebookPen className="w-3.5 h-3.5 text-[#facc15]" />
                Ruled
              </button>
            </div>
          </div>

          {pages.length > 0 && (
            <button
              type="button"
              onClick={onAskCloseAll}
              className="w-full min-h-[46px] rounded-xl bg-[#27151b] hover:bg-[#351b23] border border-[#542430] text-sm font-semibold text-[#ff6b7d] flex items-center justify-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Close All Pages
            </button>
          )}

          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#8c97ab]">Pages ({pages.length})</span>
              {pages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onCloseSidebars();
                    onOpenSlidesGrid();
                  }}
                  className="text-xs font-bold text-[#00c4ff] hover:underline flex items-center gap-1"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  Grid View
                </button>
              )}
            </div>
            {pages.map((p, idx) => (
              <div
                key={p.id}
                onClick={() => onSelectPage(idx)}
                className={`p-2.5 rounded-xl bg-[#141a24] border-2 cursor-pointer transition-colors ${
                  idx === curIndex ? 'border-[#00c4ff]' : 'border-[#232b3b] hover:border-[#37445c]'
                }`}
              >
                <LazyThumbCanvas page={p} imgCache={imgCache} />
                <div className="flex items-center justify-between mt-2 gap-1">
                  <span className="font-mono-num text-xs font-bold text-[#94a3b8]">
                    Page {idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onClonePage(idx, true);
                      }}
                      title="Clone slide"
                      aria-label="Clone slide"
                      className="w-9 h-9 rounded-lg bg-[#1c2433] hover:bg-[#253044] text-[#7fe3ff] flex items-center justify-center"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        onMovePage(idx, -1);
                      }}
                      title="Move up"
                      aria-label="Move page up"
                      className="w-9 h-9 rounded-lg bg-[#1c2433] hover:bg-[#253044] disabled:opacity-30 text-[#cbd5e1] flex items-center justify-center"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === pages.length - 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        onMovePage(idx, 1);
                      }}
                      title="Move down"
                      aria-label="Move page down"
                      className="w-9 h-9 rounded-lg bg-[#1c2433] hover:bg-[#253044] disabled:opacity-30 text-[#cbd5e1] flex items-center justify-center"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAskDeletePage(idx);
                      }}
                      title="Delete page"
                      aria-label="Delete page"
                      className="w-9 h-9 rounded-lg bg-[#27151b] hover:bg-[#381d26] text-[#ff5468] flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* TOOLS SIDEBAR */}
      <aside
        className={`fixed top-[48px] bottom-0 w-[min(370px,92vw)] bg-[#1d2432]/96 backdrop-blur-2xl border-white/15 flex flex-col z-40 transition-transform duration-200 ease-out shadow-2xl ${
          toolsOnLeft ? 'left-0 border-r' : 'right-0 border-l'
        } ${
          rightOpen
            ? 'translate-x-0'
            : toolsOnLeft
            ? '-translate-x-full'
            : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-4 py-2.5 n3-charcoal-bar shrink-0">
          <div className="flex items-center gap-2">
            <N3ToolsGearIcon className="w-5 h-5" />
            <span className="text-sm font-extrabold tracking-wide text-white">Board Tools</span>
          </div>
          <button
            type="button"
            onClick={onCloseSidebars}
            aria-label="Close tools drawer"
            className="w-11 h-11 rounded-xl bg-[#161c28] border border-[#263042] text-[#e2e8f0] flex items-center justify-center hover:bg-[#1e2636]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-2 custom-scroll">
          {/* Quick Active Tool Swap Card */}
          <div className="flex items-center gap-2 p-2 rounded-xl bg-[#132634] border border-[#1d485c]">
            <button
              type="button"
              onClick={() => onSelectTool(tool === 'pen' ? 'eraser' : 'pen')}
              className="w-9 h-9 rounded-full bg-[#0b1822] border-2 border-[#00c4ff] text-[#7fe3ff] flex items-center justify-center shrink-0"
            >
              <ActiveIcon className="w-4 h-4" />
            </button>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold text-[#7fe3ff] leading-tight">{activeMeta.title}</div>
              <div className="text-[11px] text-[#94a3b8] truncate">{activeMeta.subtitle}</div>
            </div>
            <button
              type="button"
              onClick={() => onSelectTool(tool === 'pen' ? 'eraser' : 'pen')}
              title="Swap Pen / Eraser"
              aria-label="Swap Pen and Eraser"
              className="w-9 h-9 rounded-lg bg-[#0b1822] border border-[#1d485c] text-[#7fe3ff] flex items-center justify-center shrink-0 hover:bg-[#102636]"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>
          </div>

          {/* 3 Clean Toolbox Tabs to prevent overcrowding */}
          <div className="grid grid-cols-3 gap-0.5 p-0.5 rounded-xl bg-[#141a24] border border-[#232b3b]">
            {(
              [
                { id: 'draw', label: 'Draw' },
                {
                  id: 'geo',
                  label: geometryTools.length > 0 ? `Shapes (${geometryTools.length})` : 'Shapes & Geo',
                },
                { id: 'board', label: 'Board' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setToolsTab(tab.id)}
                className={`h-8 px-1.5 rounded-lg text-[11px] font-bold transition-colors truncate ${
                  toolsTab === tab.id
                    ? 'bg-[#00c4ff] text-[#041822] shadow'
                    : 'text-[#94a3b8] hover:text-white hover:bg-[#1a2232]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 1: DRAW (Pen, Ink, Brush Styles, Colors, Sizes) */}
          {toolsTab === 'draw' && (
            <div className="space-y-2">
              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-[#cbd5e1]">Writing &amp; Classroom Tools</div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'pen', label: 'Pen', node: <N3PenIcon className="w-5 h-5" inkColor={color} /> },
                      { id: 'eraser', label: 'Eraser', node: <N3EraserIcon className="w-5 h-5" /> },
                      { id: 'laser', label: 'Laser', node: <N3LaserIcon className="w-5 h-5" /> },
                      { id: 'shape', label: 'Shape', node: <N3ShapesDockIcon className="w-5 h-5" /> },
                      { id: 'text', label: 'Text', node: <N3TextAIcon className="w-5 h-5" /> },
                      { id: 'select', label: 'Select', node: <N3SelectIcon className="w-5 h-5" /> },
                      { id: 'lasso', label: 'Lasso', node: <N3LassoIcon className="w-5 h-5" /> },
                      { id: 'snip', label: 'Snip MCQ', node: <N3SnipIcon className="w-5 h-5" /> },
                      { id: 'pan', label: 'Move PDF', node: <N3HandIcon className="w-5 h-5" /> },
                    ] as const
                  ).map(({ id, label, node }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        onSelectTool(id);
                        if (id === 'shape') setToolsTab('geo');
                      }}
                      className={`min-h-[46px] p-1 rounded-xl border flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-bold transition-all ${
                        tool === id
                          ? 'bg-[#e0f2fe] border-[#0284c7] ring-2 ring-[#38bdf8] text-[#0c4a6e]'
                          : 'bg-[#f4f7fa] border-white text-[#1e293b] hover:border-[#7dd3fc]'
                      }`}
                    >
                      {node}
                      <span className="leading-tight">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Smart Ink Auto-Shape */}
              <button
                type="button"
                onClick={() => onToggleSmartInk(!smartInkOn)}
                className={`w-full p-2 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                  smartInkOn
                    ? 'bg-[#0b3d52]/70 border-[#00c4ff] text-[#eef2f7]'
                    : 'bg-[#141a24] border-[#232b3b] text-[#94a3b8]'
                }`}
              >
                <div className="flex items-center gap-2 text-left">
                  <Sparkles className={`w-4 h-4 shrink-0 ${smartInkOn ? 'text-[#00c4ff]' : 'text-[#64748b]'}`} />
                  <div>
                    <div className="text-xs font-bold text-white leading-tight">Smart Ink Auto-Shape</div>
                    <div className="text-[10.5px] text-[#94a3b8] leading-tight">Auto-snaps lines, circles &amp; rectangles</div>
                  </div>
                </div>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                    smartInkOn ? 'bg-[#00c4ff] text-[#041822]' : 'bg-[#1e2636] text-[#94a3b8]'
                  }`}
                >
                  {smartInkOn ? 'ON' : 'OFF'}
                </span>
              </button>

              {/* Brush Styles */}
              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-[#cbd5e1]">Brush Style</div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'normal', label: 'Pen' },
                      { id: 'pulseFade', label: 'Pulse' },
                      { id: 'highlighter', label: 'Marker' },
                      { id: 'neon', label: 'Neon' },
                      { id: 'dashed', label: 'Dash' },
                      { id: 'emojiStar', label: 'Stars' },
                    ] as const
                  ).map((br) => (
                    <button
                      key={br.id}
                      type="button"
                      onClick={() => {
                        onSelectBrush(br.id);
                        if (tool !== 'pen' && tool !== 'shape') onSelectTool('pen');
                      }}
                      className={`py-1 px-0.5 rounded-xl border text-[10px] font-bold flex flex-col items-center justify-center gap-0.5 transition-all ${
                        brushType === br.id
                          ? 'bg-[#e0f2fe] border-[#0284c7] ring-2 ring-[#38bdf8] text-[#0c4a6e]'
                          : 'bg-[#f4f7fa] border-white text-[#334155] hover:border-[#7dd3fc]'
                      }`}
                    >
                      <N3BrushThumb brush={br.id} inkColor={color} className="w-5 h-8" />
                      <span className="leading-tight">{br.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Pen & Eraser Sliders */}
              <div className="space-y-2">
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-[#8c97ab] mb-1.5">
                    <span>Pen / Star Size</span>
                    <span className="font-mono-num text-[#eef2f7]">{brushSize} px</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={1}
                      max={40}
                      value={brushSize}
                      onChange={(e) => onBrushSizeChange(Number(e.target.value))}
                      className="tv-range flex-1"
                    />
                    <div className="w-10 h-10 rounded-full bg-[#0a0d12] border border-[#263042] flex items-center justify-center shrink-0">
                      <div
                        className="rounded-full"
                        style={{
                          width: `${Math.min(30, brushSize)}px`,
                          height: `${Math.min(30, brushSize)}px`,
                          backgroundColor: color,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-[#8c97ab] mb-1.5">
                    <span>Eraser Size</span>
                    <span className="font-mono-num text-[#eef2f7]">{eraserSize} px</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={10}
                      max={120}
                      value={eraserSize}
                      onChange={(e) => onEraserSizeChange(Number(e.target.value))}
                      className="tv-range flex-1"
                    />
                    <div className="w-10 h-10 rounded-full bg-[#0a0d12] border border-[#263042] flex items-center justify-center shrink-0">
                      <div
                        className="rounded-full border-2 border-dashed border-[#94a3b8]"
                        style={{
                          width: `${Math.min(30, Math.round(eraserSize * 0.35))}px`,
                          height: `${Math.min(30, Math.round(eraserSize * 0.35))}px`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Ink Colour */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#8c97ab]">Ink Colour</span>
                  <button
                    type="button"
                    onClick={onOpenColorPicker}
                    className="h-7 px-2 rounded-lg bg-[#161c28] hover:bg-[#1d2536] border border-[#263042] text-[11px] font-semibold text-[#eef2f7] flex items-center gap-1.5"
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-white"
                      style={{ backgroundColor: color }}
                    />
                    Custom
                  </button>
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {PRESET_COLORS.map((c) => {
                    const active = color.toLowerCase() === c.toLowerCase();
                    return (
                      <button
                        key={c}
                        type="button"
                        aria-label={`Color ${c}`}
                        onClick={() => onSelectColor(c)}
                        style={{ backgroundColor: c }}
                        className={`aspect-square rounded-lg border-2 transition-transform ${
                          active
                            ? 'border-white ring-2 ring-[#00c4ff] scale-105'
                            : 'border-white/25 hover:scale-105'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SHAPES & GEOMETRY (Scale, Protractor, Compass + Shapes + STEM Stamps) */}
          {toolsTab === 'geo' && (
            <div className="space-y-2.5">
              {/* Geometry Instruments (Available on every board) */}
              <div className="p-2 rounded-xl bg-[#161f2e] border border-white/15 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#7dd3fc]">Geometry Box</span>
                  <span className="text-[10px] font-semibold text-[#cbd5e1]">Tap to show / hide</span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={() => onToggleGeometryTool('ruler')}
                    className={`min-h-[52px] p-1 rounded-xl border text-[10.5px] font-bold flex flex-col items-center justify-center gap-0.5 transition-all ${
                      geometryTools.includes('ruler')
                        ? 'bg-[#fef9c3] border-[#eab308] ring-2 ring-[#facc15] text-[#713f12]'
                        : 'bg-[#f4f7fa] border-white text-[#1e293b] hover:border-[#7dd3fc]'
                    }`}
                  >
                    <N3RulerCardIcon className="w-7 h-7" />
                    <span>Scale</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleGeometryTool('protractor')}
                    className={`min-h-[52px] p-1 rounded-xl border text-[10.5px] font-bold flex flex-col items-center justify-center gap-0.5 transition-all ${
                      geometryTools.includes('protractor')
                        ? 'bg-[#e0f2fe] border-[#0284c7] ring-2 ring-[#38bdf8] text-[#0c4a6e]'
                        : 'bg-[#f4f7fa] border-white text-[#1e293b] hover:border-[#7dd3fc]'
                    }`}
                  >
                    <N3ProtractorCardIcon className="w-7 h-7" />
                    <span>Protractor</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleGeometryTool('compass')}
                    className={`min-h-[52px] p-1 rounded-xl border text-[10.5px] font-bold flex flex-col items-center justify-center gap-0.5 transition-all ${
                      geometryTools.includes('compass')
                        ? 'bg-[#dcfce7] border-[#16a34a] ring-2 ring-[#22c55e] text-[#14532d]'
                        : 'bg-[#f4f7fa] border-white text-[#1e293b] hover:border-[#7dd3fc]'
                    }`}
                  >
                    <N3CompassCardIcon className="w-7 h-7" />
                    <span>Compass</span>
                  </button>
                </div>
              </div>

              {/* Basic Shapes */}
              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-[#cbd5e1]">Basic Shapes</div>
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      { id: 'circle', label: 'Circle' },
                      { id: 'oval', label: 'Oval' },
                      { id: 'rect', label: 'Rect' },
                      { id: 'tri', label: 'Triangle' },
                      { id: 'rightTri', label: 'Right △' },
                      { id: 'line', label: 'Line' },
                      { id: 'dashedLine', label: 'Dashed' },
                      { id: 'arrow', label: 'Arrow' },
                    ] as const
                  ).map((sh) => (
                    <button
                      key={sh.id}
                      type="button"
                      onClick={() => {
                        onSelectShape(sh.id);
                        onSelectTool('shape');
                      }}
                      className={`min-h-[46px] p-1 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all ${
                        tool === 'shape' && shapeType === sh.id
                          ? 'bg-[#dbeafe] border-[#0284c7] ring-2 ring-[#38bdf8] text-[#1e3a8a]'
                          : 'bg-[#f4f7fa] border-white text-[#1e293b] hover:border-[#7dd3fc]'
                      }`}
                    >
                      <N3ShapeTileIcon shape={sh.id} className="w-5 h-5" />
                      <span className="text-[10px] font-bold leading-tight">{sh.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Maths / Physics / Chem Stamps */}
              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-[#cbd5e1]">Maths / Physics / Chem Stamps</div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'tri', label: 'Triangle' },
                      { id: 'axesNum', label: 'X-Y Axes' },
                      { id: 'parabola', label: 'Parabola' },
                      { id: 'cube3d', label: '3D Cube' },
                      { id: 'cylinder3d', label: 'Cylinder' },
                      { id: 'cone3d', label: 'Cone' },
                      { id: 'lens', label: 'Lens' },
                      { id: 'resistor', label: 'Resistor' },
                      { id: 'capacitor', label: 'Capacitor' },
                      { id: 'wave', label: 'Wave' },
                      { id: 'benzene', label: 'Benzene' },
                      { id: 'beaker', label: 'Beaker' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        onSelectShape(st.id);
                        onSelectTool('shape');
                      }}
                      className={`min-h-[46px] px-1 py-0.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all ${
                        tool === 'shape' && shapeType === st.id
                          ? 'bg-[#dbeafe] border-[#0284c7] ring-2 ring-[#38bdf8] text-[#1e3a8a]'
                          : 'bg-[#f4f7fa] border-white text-[#1e293b] hover:border-[#7dd3fc]'
                      }`}
                    >
                      <N3ShapeTileIcon shape={st.id} className="w-5 h-5" />
                      <span className="text-[10px] font-bold truncate max-w-full leading-tight">{st.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: BOARD (Background, Touch/Palm Erase, Standing Side, Zoom/History, Academy Name) */}
          {toolsTab === 'board' && (
            <div className="space-y-2.5">
              {currentPage?.type === 'pdf' && (
                <button
                  type="button"
                  onClick={onToggleDarkPdf}
                  className={`w-full p-2.5 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                    currentPage.darkPdf
                      ? 'bg-[#2a2310]/85 border-[#facc15]/60 text-[#fde047]'
                      : 'bg-[#141a24] border-[#232b3b] text-[#cbd5e1]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-left">
                    {currentPage.darkPdf ? (
                      <Sun className="w-4 h-4 text-[#fde047] shrink-0" />
                    ) : (
                      <Moon className="w-4 h-4 text-[#facc15] shrink-0" />
                    )}
                    <div>
                      <div className="text-xs font-bold text-white">Studio Dark-Mode PDF</div>
                      <div className="text-[10.5px] text-[#94a3b8]">
                        Convert white PDFs to matte black board
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-extrabold text-[#fde047]">
                    {currentPage.darkPdf ? 'ON' : 'OFF'}
                  </span>
                </button>
              )}

              {currentPage?.type === 'blank' && (
                <div className="space-y-2">
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-[#8c97ab]">Board Background</div>
                    <div className="grid grid-cols-3 gap-1">
                      {(['black', 'green', 'white', 'cream', 'graph', 'ruled'] as const).map((tpl) => (
                        <button
                          key={tpl}
                          type="button"
                          onClick={() => onChangeTemplate(tpl)}
                          className={`h-9 rounded-xl border text-xs font-semibold capitalize transition-colors ${
                            currentPage.template === tpl
                              ? 'bg-[#0b3d52] border-[#00c4ff] text-[#7fe3ff]'
                              : 'bg-[#161c28] border-[#263042] text-[#94a3b8]'
                          }`}
                        >
                          {tpl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onToggleInfinite}
                    className={`w-full p-2.5 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                      currentPage.infinite
                        ? 'bg-[#0b3d52]/65 border-[#00c4ff] text-white'
                        : 'bg-[#141a24] border-[#232b3b] text-[#94a3b8]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-left">
                      <InfinityIcon
                        className={`w-4 h-4 shrink-0 ${
                          currentPage.infinite ? 'text-[#00c4ff]' : 'text-[#64748b]'
                        }`}
                      />
                      <div>
                        <div className="text-xs font-bold text-white">Infinite 2D Canvas</div>
                        <div className="text-[10.5px] text-[#94a3b8]">
                          Unlimited space in all 4 directions
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-extrabold text-[#7fe3ff]">
                      {currentPage.infinite ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </div>
              )}

              {/* Graph Plotter & Periodic Table */}
              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-[#8c97ab]">Subject Lab</div>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onCloseSidebars();
                      onOpenLab('graph');
                    }}
                    className="h-9 px-2.5 rounded-xl bg-[#161c28] hover:bg-[#1d2536] border border-[#263042] text-xs font-bold text-[#eef2f7] flex items-center justify-center gap-1.5"
                  >
                    <LineChart className="w-4 h-4 text-[#00c4ff]" />
                    <span>Graph Plotter</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onCloseSidebars();
                      onOpenLab('periodic');
                    }}
                    className="h-9 px-2.5 rounded-xl bg-[#161c28] hover:bg-[#1d2536] border border-[#263042] text-xs font-bold text-[#eef2f7] flex items-center justify-center gap-1.5"
                  >
                    <Atom className="w-4 h-4 text-[#10d47a]" />
                    <span>Periodic Table</span>
                  </button>
                </div>
              </div>

              {/* Zoom & Page Actions */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-[#8c97ab]">Board Actions</div>
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={onZoomOut}
                    title="Zoom Out"
                    aria-label="Zoom out"
                    className="h-9 rounded-xl bg-[#161c28] hover:bg-[#1d2536] border border-[#263042] text-[#eef2f7] flex items-center justify-center"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onFitZoom}
                    title="Zoom Full Page"
                    className="h-9 rounded-xl bg-[#161c28] hover:bg-[#1d2536] border border-[#263042] text-[11px] font-bold text-[#eef2f7] flex items-center justify-center gap-1"
                  >
                    <Maximize2 className="w-3.5 h-3.5 text-[#00c4ff]" />
                    <span>Full Page</span>
                  </button>
                  <button
                    type="button"
                    onClick={onZoomIn}
                    title="Zoom In"
                    aria-label="Zoom in"
                    className="h-9 rounded-xl bg-[#161c28] hover:bg-[#1d2536] border border-[#263042] text-[#eef2f7] flex items-center justify-center"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    disabled={!canUndo}
                    onClick={onUndo}
                    className="h-9 rounded-xl bg-[#161c28] hover:bg-[#1d2536] border border-[#263042] text-xs font-semibold text-[#eef2f7] disabled:opacity-35 flex items-center justify-center gap-1"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    Undo
                  </button>
                  <button
                    type="button"
                    disabled={!canRedo}
                    onClick={onRedo}
                    className="h-9 rounded-xl bg-[#161c28] hover:bg-[#1d2536] border border-[#263042] text-xs font-semibold text-[#eef2f7] disabled:opacity-35 flex items-center justify-center gap-1"
                  >
                    <Redo2 className="w-3.5 h-3.5" />
                    Redo
                  </button>
                  <button
                    type="button"
                    onClick={onAskClear}
                    className="h-9 rounded-xl bg-[#27151b] hover:bg-[#351b23] border border-[#542430] text-xs font-semibold text-[#ff6b7d] flex items-center justify-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onTogglePoll}
                  className="w-full h-9 rounded-xl bg-[#161c28] hover:bg-[#1d2536] border border-[#263042] text-xs font-semibold text-[#eef2f7] flex items-center justify-center gap-1.5"
                >
                  <BarChart3 className="w-4 h-4 text-[#00c4ff]" />
                  Live Poll
                </button>
              </div>

              {/* Palm / 2-Finger Erase & Standing Side */}
              <div className="p-2.5 rounded-xl bg-[#141a24] border border-[#232b3b] space-y-2">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <div className="text-sm font-semibold text-[#eef2f7]">Instant Palm Erase</div>
                    <div className="text-xs text-[#8c97ab]">Place flat palm or 3+ fingers to erase (2 fingers = zoom &amp; move)</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={palmEraseOn}
                    onChange={(e) => onPalmToggle(e.target.checked)}
                    className="w-6 h-6 accent-[#00c4ff] cursor-pointer"
                  />
                </label>

                {palmEraseOn && (
                  <div className="space-y-1.5 pt-2 border-t border-[#232b3b]">
                    <div className="text-xs font-semibold text-[#8c97ab]">TV Touch Detection</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'auto', label: 'Balanced' },
                          { id: 'wide', label: 'Easy Palm' },
                          { id: 'threePlus', label: '3+ Fingers' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onPalmSensitivityChange(opt.id)}
                          className={`h-9 rounded-lg border text-xs font-semibold transition-colors ${
                            palmSensitivity === opt.id
                              ? 'bg-[#0b3d52] border-[#00c4ff] text-[#7fe3ff]'
                              : 'bg-[#1a2232] border-[#263042] text-[#94a3b8]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-[#232b3b]">
                  <div>
                    <div className="text-sm font-semibold text-[#eef2f7]">Standing Side</div>
                    <div className="text-xs text-[#8c97ab]">Mirror controls Left / Right</div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleHandedness}
                    className="h-9 px-3 rounded-lg bg-[#1a2232] border border-[#263042] text-xs font-bold text-[#7fe3ff] flex items-center gap-1.5"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    {handedness === 'left' ? 'Left Side' : 'Right Side'}
                  </button>
                </div>
              </div>

              {/* White-Label Academy Name */}
              <div className="p-3.5 rounded-2xl bg-[#141a24] border border-[#232b3b] space-y-2">
                <div className="text-xs font-semibold text-[#8c97ab]">White-Label Academy Name</div>
                <input
                  type="text"
                  maxLength={60}
                  value={academyName}
                  onChange={(e) => onAcademyNameChange(e.target.value)}
                  placeholder="Your Coaching / Academy Name"
                  className="w-full h-10 px-3 rounded-xl bg-[#0e121a] border border-[#28344a] text-xs font-semibold text-white"
                />
                <div className="text-[11px] text-[#78849a]">
                  Tap the top-left logo anytime to upload your institute logo.
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
