import React, { useEffect, useState } from 'react';
import { Maximize2, Minus, Trash2, X } from 'lucide-react';
import type { BoardTemplate, GeometryToolKind, Handedness, ShapeType } from '../types/board';
import {
  STEM_APPARATUS,
  renderStemItemToDataUrl,
  type StemApparatusItem,
  type StemCategory,
} from '../utils/stemApparatus';
import {
  N3BoardThemeArt,
  N3CompassCardIcon,
  N3DisciplineBookIcon,
  N3ProtractorCardIcon,
  N3RulerCardIcon,
  N3ShapeTileIcon,
  N3SubjectIcon,
  N3ThemesIcon,
  N3ToolCardArt,
  N3ToolboxIcon,
} from './Note3Icons';

export type TreasureTab = 'subject' | 'discipline' | 'tools' | 'themes';

interface TreasureBoxDrawerProps {
  open: boolean;
  minimized: boolean;
  handedness: Handedness;
  activeTemplate: BoardTemplate;
  isBlankPage: boolean;
  isPdfPage: boolean;
  isDarkPdf: boolean;
  isInfinite: boolean;
  hasCustomBg: boolean;
  tvMode: boolean;
  splitMode: boolean;
  recordingClass: boolean;
  solveTimerOpen: boolean;
  geometryTools: GeometryToolKind[];
  activeShape: ShapeType;
  onToggleMinimize: () => void;
  onClose: () => void;
  onStampDataUrl: (dataUrl: string, label: string) => void;
  onOpenLab: (tab: 'graph' | 'periodic') => void;
  onToggleGeometryTool: (tool: GeometryToolKind) => void;
  onSelectShape: (shape: ShapeType) => void;
  onChangeTemplate: (tpl: BoardTemplate) => void;
  onUploadBgImage: (file: File) => void;
  onClearBgImage: () => void;
  onToggleDarkPdf: () => void;
  onToggleInfinite: () => void;
  onToggleSolveTimer: () => void;
  onToggleTvMode: () => void;
  onToggleSplitMode: () => void;
  onStartSnip: () => void;
  onTogglePoll: () => void;
  onToggleRecording: () => void;
  onShareNotesQr: () => void;
  onOpenOpticsCircuitLab: (tab: 'optics' | 'circuit') => void;
  onOpenGkMap: () => void;
  onOpenSchoolWheel: () => void;
  ytChatOpen?: boolean;
  onToggleYtChat?: () => void;
  onOpenSplitPdf?: () => void;
}

const thumbCache = new Map<string, string>();

const StemThumb: React.FC<{ item: StemApparatusItem }> = ({ item }) => {
  const cacheKey = `v2_${item.id}`;
  const [url, setUrl] = useState<string>(() => thumbCache.get(cacheKey) || '');

  useEffect(() => {
    let active = true;
    if (thumbCache.has(cacheKey)) {
      setUrl(thumbCache.get(cacheKey)!);
      return;
    }
    void renderStemItemToDataUrl(item).then((png) => {
      thumbCache.set(cacheKey, png);
      if (active) setUrl(png);
    });
    return () => {
      active = false;
    };
  }, [item, cacheKey]);

  if (!url) {
    return <div className="w-11 h-11 rounded-lg bg-white/40 animate-pulse" />;
  }
  return (
    <img
      src={url}
      alt={item.name}
      className="w-12 h-12 object-contain select-none n3-icon-3d transition-transform duration-150 group-hover:scale-105"
      draggable={false}
    />
  );
};

interface Note3PictureCardProps {
  label: string;
  active?: boolean;
  badge?: string;
  onClick?: () => void;
  children: React.ReactNode;
}

const Note3PictureCard: React.FC<Note3PictureCardProps> = ({
  label,
  active = false,
  badge,
  onClick,
  children,
}) => (
  <button
    type="button"
    onClick={onClick}
    className="group flex flex-col items-center gap-1.5 text-center transition-transform duration-150 active:translate-y-[2px] active:scale-[0.97]"
  >
    <div
      className={`relative w-full p-1 rounded-xl border border-b-[3px] transition-all shadow-[0_6px_14px_rgba(0,0,0,0.42)] ${
        active
          ? 'bg-gradient-to-b from-[#e0f2fe] to-[#bae6fd] border-[#38bdf8] border-b-[#0284c7] ring-2 ring-[#38bdf8]/70 shadow-[0_6px_18px_rgba(56,189,248,0.38)]'
          : 'bg-gradient-to-b from-[#ffffff] to-[#dce7f3] border-white/95 border-b-[#94a3b8] group-hover:border-[#7dd3fc] group-hover:shadow-[0_8px_18px_rgba(56,189,248,0.25)]'
      }`}
    >
      <div className="w-full h-[60px] rounded-lg bg-gradient-to-b from-[#bae6fd] via-[#e0f2fe] to-[#f8fafc] shadow-inner border border-[#93c5fd]/45 flex items-center justify-center overflow-hidden">
        {children}
      </div>
      {badge && (
        <span className="absolute -top-1.5 -right-1 px-1.5 py-0.5 rounded-full bg-gradient-to-b from-[#38bdf8] to-[#0284c7] border border-white/80 text-white text-[8.5px] font-extrabold shadow-md">
          {badge}
        </span>
      )}
    </div>
    <span
      className={`text-[10.5px] leading-tight line-clamp-2 px-0.5 ${
        active ? 'font-bold text-[#7dd3fc]' : 'font-medium text-[#e2e8f0] group-hover:text-white'
      }`}
    >
      {label}
    </span>
  </button>
);

export const TreasureBoxDrawer: React.FC<TreasureBoxDrawerProps> = ({
  open,
  minimized,
  handedness,
  activeTemplate,
  isBlankPage,
  isPdfPage,
  isDarkPdf,
  isInfinite,
  hasCustomBg,
  tvMode,
  splitMode,
  recordingClass,
  solveTimerOpen,
  geometryTools,
  activeShape,
  onToggleMinimize,
  onClose,
  onStampDataUrl,
  onOpenLab,
  onToggleGeometryTool,
  onSelectShape,
  onChangeTemplate,
  onUploadBgImage,
  onClearBgImage,
  onToggleDarkPdf,
  onToggleInfinite,
  onToggleSolveTimer,
  onToggleTvMode,
  onToggleSplitMode,
  onStartSnip,
  onTogglePoll,
  onToggleRecording,
  onShareNotesQr,
  onOpenOpticsCircuitLab,
  onOpenGkMap,
  onOpenSchoolWheel,
  ytChatOpen = false,
  onToggleYtChat,
  onOpenSplitPdf,
}) => {
  const [tab, setTab] = useState<TreasureTab>('subject');
  const [subjectFilter, setSubjectFilter] = useState<'all' | StemCategory>('all');

  if (!open) return null;

  const sideAlign = handedness === 'left' ? 'right-3' : 'left-3';

  // Minimized floating compact chip
  if (minimized) {
    return (
      <div
        className={`fixed bottom-14 ${sideAlign} z-[58] flex items-center gap-1.5 bg-[#232c3b]/95 backdrop-blur-2xl border border-white/20 rounded-full px-2.5 py-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.65)]`}
      >
        <button
          type="button"
          onClick={onToggleMinimize}
          className="flex items-center gap-1.5 px-1 text-xs font-bold text-white hover:text-[#7dd3fc] whitespace-nowrap shrink-0"
        >
          <N3ToolboxIcon className="w-4 h-4" />
          <span className="capitalize">Treasure · {tab}</span>
          <Maximize2 className="w-3 h-3 text-[#7dd3fc]" />
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Treasure Box"
          className="w-6 h-6 rounded-full hover:bg-white/10 text-[#cbd5e1] hover:text-white flex items-center justify-center shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  const filteredItems =
    subjectFilter === 'all' ? STEM_APPARATUS : STEM_APPARATUS.filter((it) => it.cat === subjectFilter);

  const handleStampStem = async (item: StemApparatusItem) => {
    const cacheKey = `v2_${item.id}`;
    const cached = thumbCache.get(cacheKey);
    const png = cached || (await renderStemItemToDataUrl(item));
    thumbCache.set(cacheKey, png);
    onStampDataUrl(png, `${item.name} added to board`);
  };

  return (
    <aside
      className={`fixed bottom-16 ${sideAlign} z-[58] w-[min(368px,94vw)] max-h-[min(585px,calc(100dvh-132px))] n3-dock-shell-dark rounded-2xl flex flex-col overflow-hidden`}
    >
      {/* Note 3 "Treasure box" Header with Minimize & Close */}
      <div className="bg-gradient-to-b from-[#364154] to-[#283142] px-3.5 py-2.5 border-b border-white/15 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <N3ToolboxIcon className="w-5 h-5 shrink-0" />
          <span className="text-[14px] font-bold tracking-tight text-white truncate">Treasure box</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleMinimize}
            title="Minimize Treasure Box"
            aria-label="Minimize Treasure Box"
            className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Close Treasure Box"
            aria-label="Close Treasure Box"
            className="w-7 h-7 rounded-lg bg-white/10 hover:bg-[#ef4444] text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Note 3 Illustrated Top Category Icon Bar */}
      <div className="px-3 pt-2.5 pb-2 border-b border-white/10 bg-[#1e2634]/65 shrink-0">
        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              { id: 'subject', label: 'Subject', Icon: N3SubjectIcon },
              { id: 'discipline', label: 'Geometry', Icon: N3DisciplineBookIcon },
              { id: 'tools', label: 'Tools', Icon: N3ToolboxIcon },
              { id: 'themes', label: 'Themes', Icon: N3ThemesIcon },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition-all ${
                  active
                    ? 'bg-white/15 ring-1 ring-[#38bdf8]/80 text-white shadow-inner'
                    : 'hover:bg-white/8 text-[#cbd5e1]'
                }`}
              >
                <Icon className="w-7 h-7" />
                <span className={`text-[10.5px] leading-none ${active ? 'font-bold text-[#7dd3fc]' : 'font-medium'}`}>
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Note 3 Framed Image Cards */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scroll">
        {/* TAB 1: SUBJECT */}
        {tab === 'subject' && (
          <>
            <div className="flex items-center gap-1 bg-[#161d29]/80 p-1 rounded-xl border border-white/10">
              {(
                [
                  { id: 'all', label: `All (${STEM_APPARATUS.length})` },
                  { id: 'chem', label: 'Chemistry' },
                  { id: 'phys', label: 'Physics' },
                  { id: 'bio', label: 'Biology' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSubjectFilter(cat.id)}
                  className={`flex-1 h-7 rounded-lg text-[10.5px] font-bold transition-colors whitespace-nowrap ${
                    subjectFilter === cat.id
                      ? 'bg-[#0284c7] text-white shadow-sm'
                      : 'text-[#cbd5e1] hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {filteredItems.map((item) => (
                <Note3PictureCard
                  key={item.id}
                  label={item.name}
                  onClick={() => handleStampStem(item)}
                >
                  <StemThumb item={item} />
                </Note3PictureCard>
              ))}
            </div>

            <div className="pt-2 border-t border-white/10 space-y-2">
              <div className="px-1 text-[11px] font-bold text-[#cbd5e1] uppercase tracking-wider">
                Interactive Science &amp; Atlas Labs
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <Note3PictureCard
                  label="Optics & Lens"
                  onClick={() => onOpenOpticsCircuitLab('optics')}
                >
                  <N3ToolCardArt kind="optics" className="w-11 h-11" />
                </Note3PictureCard>

                <Note3PictureCard
                  label="Circuit Lab"
                  onClick={() => onOpenOpticsCircuitLab('circuit')}
                >
                  <N3ToolCardArt kind="circuit" className="w-11 h-11" />
                </Note3PictureCard>

                <Note3PictureCard label="India & World Map" onClick={onOpenGkMap}>
                  <N3ToolCardArt kind="map" className="w-11 h-11" />
                </Note3PictureCard>

                <Note3PictureCard label="Periodic Table" onClick={() => onOpenLab('periodic')}>
                  <N3ToolCardArt kind="periodic" className="w-11 h-11" />
                </Note3PictureCard>

                <Note3PictureCard label="Equation Graph" onClick={() => onOpenLab('graph')}>
                  <N3ToolCardArt kind="graph" className="w-11 h-11" />
                </Note3PictureCard>
              </div>
            </div>
          </>
        )}

        {/* TAB 2: GEOMETRY */}
        {tab === 'discipline' && (
          <>
            <div className="space-y-2">
              <div className="px-1 text-[11px] font-bold text-[#cbd5e1] uppercase tracking-wider">
                Geometry Instruments
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <Note3PictureCard
                  label="Scale / Ruler"
                  active={geometryTools.includes('ruler')}
                  badge={geometryTools.includes('ruler') ? 'ON' : undefined}
                  onClick={() => onToggleGeometryTool('ruler')}
                >
                  <N3RulerCardIcon className="w-11 h-11" />
                </Note3PictureCard>

                <Note3PictureCard
                  label="Protractor"
                  active={geometryTools.includes('protractor')}
                  badge={geometryTools.includes('protractor') ? 'ON' : undefined}
                  onClick={() => onToggleGeometryTool('protractor')}
                >
                  <N3ProtractorCardIcon className="w-11 h-11" />
                </Note3PictureCard>

                <Note3PictureCard
                  label="Compass"
                  active={geometryTools.includes('compass')}
                  badge={geometryTools.includes('compass') ? 'ON' : undefined}
                  onClick={() => onToggleGeometryTool('compass')}
                >
                  <N3CompassCardIcon className="w-11 h-11" />
                </Note3PictureCard>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="px-1 text-[11px] font-bold text-[#cbd5e1] uppercase tracking-wider">
                Draw 2D &amp; 3D Shapes
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 'circle', label: 'Circle' },
                    { id: 'oval', label: 'Oval' },
                    { id: 'rect', label: 'Rectangle' },
                    { id: 'tri', label: 'Triangle' },
                    { id: 'rightTri', label: 'Right △' },
                    { id: 'line', label: 'Line' },
                    { id: 'dashedLine', label: 'Dashed Line' },
                    { id: 'arrow', label: 'Arrow' },
                    { id: 'axesNum', label: 'X-Y Axes' },
                    { id: 'parabola', label: 'Parabola' },
                    { id: 'cube3d', label: '3D Cube' },
                    { id: 'cylinder3d', label: 'Cylinder' },
                    { id: 'cone3d', label: 'Cone' },
                    { id: 'wave', label: 'Wave' },
                    { id: 'benzene', label: 'Benzene' },
                    { id: 'lens', label: 'Lens' },
                  ] as const
                ).map((sh) => (
                  <Note3PictureCard
                    key={sh.id}
                    label={sh.label}
                    active={activeShape === sh.id}
                    onClick={() => onSelectShape(sh.id)}
                  >
                    <N3ShapeTileIcon shape={sh.id} className="w-10 h-10" />
                  </Note3PictureCard>
                ))}
              </div>
            </div>
          </>
        )}

        {/* TAB 3: TOOLS */}
        {tab === 'tools' && (
          <div className="grid grid-cols-3 gap-2.5">
            {onToggleYtChat && (
              <Note3PictureCard
                label="YT Live Chat"
                active={ytChatOpen}
                badge={ytChatOpen ? 'ON' : 'LIVE'}
                onClick={onToggleYtChat}
              >
                <N3ToolCardArt kind="ytChat" className="w-11 h-11" />
              </Note3PictureCard>
            )}

            {onOpenSplitPdf && (
              <Note3PictureCard label="Split PDF MCQs" onClick={onOpenSplitPdf}>
                <N3ToolCardArt kind="splitPdf" className="w-11 h-11" />
              </Note3PictureCard>
            )}

            <Note3PictureCard label="YT Wheel" onClick={onOpenSchoolWheel}>
              <N3ToolCardArt kind="ytWheel" className="w-11 h-11" />
            </Note3PictureCard>

            <Note3PictureCard label="Optics & Lens" onClick={() => onOpenOpticsCircuitLab('optics')}>
              <N3ToolCardArt kind="optics" className="w-11 h-11" />
            </Note3PictureCard>

            <Note3PictureCard label="India & World Map" onClick={onOpenGkMap}>
              <N3ToolCardArt kind="map" className="w-11 h-11" />
            </Note3PictureCard>

            <Note3PictureCard
              label="Solve Timer"
              active={solveTimerOpen}
              badge={solveTimerOpen ? 'ON' : undefined}
              onClick={onToggleSolveTimer}
            >
              <N3ToolCardArt kind="timer" className="w-11 h-11" />
            </Note3PictureCard>

            <Note3PictureCard
              label={tvMode ? 'Show Header' : 'Hide Header'}
              active={tvMode}
              badge={tvMode ? 'MAX' : undefined}
              onClick={onToggleTvMode}
            >
              <N3ToolCardArt kind="hideHeader" className="w-11 h-11" />
            </Note3PictureCard>

            <Note3PictureCard
              label="50/50 Split"
              active={splitMode}
              badge={splitMode ? 'ON' : undefined}
              onClick={onToggleSplitMode}
            >
              <N3ToolCardArt kind="split" className="w-11 h-11" />
            </Note3PictureCard>

            <Note3PictureCard label="Snip MCQ" onClick={onStartSnip}>
              <N3ToolCardArt kind="snip" className="w-11 h-11" />
            </Note3PictureCard>

            <Note3PictureCard label="Live Poll" onClick={onTogglePoll}>
              <N3ToolCardArt kind="poll" className="w-11 h-11" />
            </Note3PictureCard>

            {isBlankPage && (
              <Note3PictureCard
                label="Infinite Canvas"
                active={isInfinite}
                badge={isInfinite ? 'ON' : undefined}
                onClick={onToggleInfinite}
              >
                <N3ToolCardArt kind="infinite" className="w-11 h-11" />
              </Note3PictureCard>
            )}

            <Note3PictureCard
              label={recordingClass ? 'Stop Rec' : 'Record Class'}
              active={recordingClass}
              badge={recordingClass ? 'REC' : undefined}
              onClick={onToggleRecording}
            >
              <N3ToolCardArt kind="record" className="w-11 h-11" />
            </Note3PictureCard>

            <Note3PictureCard label="Share Notes QR" onClick={onShareNotesQr}>
              <N3ToolCardArt kind="qr" className="w-11 h-11" />
            </Note3PictureCard>
          </div>
        )}

        {/* TAB 4: THEMES */}
        {tab === 'themes' && (
          <div className="space-y-3">
            {isBlankPage && (
              <>
                <div className="px-1 text-[11px] font-bold text-[#cbd5e1] uppercase tracking-wider">
                  Board Theme &amp; Paper
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: 'green', label: 'Green Board' },
                      { id: 'black', label: 'Black Board' },
                      { id: 'white', label: 'White Board' },
                      { id: 'cream', label: 'Cream Paper' },
                      { id: 'graph', label: 'Graph Grid' },
                      { id: 'ruled', label: 'Ruled Page' },
                    ] as const
                  ).map((item) => (
                    <Note3PictureCard
                      key={item.id}
                      label={item.label}
                      active={activeTemplate === item.id}
                      onClick={() => onChangeTemplate(item.id)}
                    >
                      <N3BoardThemeArt template={item.id} className="w-12 h-9" />
                    </Note3PictureCard>
                  ))}
                </div>

                <div className="pt-2 border-t border-white/10 space-y-2">
                  <div className="px-1 text-[11px] font-bold text-[#cbd5e1] uppercase tracking-wider">
                    Custom Slide Background
                  </div>
                  <div className="flex items-start gap-2.5">
                    <label className="group flex flex-col items-center gap-1.5 text-center cursor-pointer w-[102px]">
                      <div className="w-full p-1 rounded-xl bg-[#f4f7fa] border border-white group-hover:border-[#7dd3fc] shadow-[0_3px_10px_rgba(0,0,0,0.36)]">
                        <div className="w-full h-[58px] rounded-lg bg-gradient-to-b from-[#99d1f8] via-[#c7e6fc] to-[#eaf6ff] flex items-center justify-center">
                          <N3ToolCardArt kind="uploadBg" className="w-11 h-11" />
                        </div>
                      </div>
                      <span className="text-[10.5px] font-medium text-[#e2e8f0]">Upload BG Image</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) onUploadBgImage(f);
                          e.target.value = '';
                        }}
                      />
                    </label>

                    {hasCustomBg && (
                      <button
                        type="button"
                        onClick={onClearBgImage}
                        title="Remove custom background"
                        className="h-10 px-3 mt-4 rounded-xl bg-[#7f1d1d] hover:bg-[#991b1b] border border-[#f87171]/60 text-white text-xs font-bold flex items-center gap-1.5 shadow"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear BG</span>
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}

            {isPdfPage && (
              <div className="grid grid-cols-3 gap-2.5">
                <Note3PictureCard
                  label="Studio Dark PDF"
                  active={isDarkPdf}
                  badge={isDarkPdf ? 'ON' : undefined}
                  onClick={onToggleDarkPdf}
                >
                  <N3ToolCardArt kind="darkPdf" className="w-11 h-11" />
                </Note3PictureCard>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
