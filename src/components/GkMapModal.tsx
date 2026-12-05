import React, { useMemo, useRef, useState } from 'react';
import indiaMap from '@svg-maps/india';
import worldMap from '@svg-maps/world';
import {
  Check,
  Globe2,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Minus,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import type { BoardTemplate } from '../types/board';
import { isDarkBoardTemplate } from '../types/board';

interface GkMapModalProps {
  open: boolean;
  minimized: boolean;
  boardTemplate: BoardTemplate;
  onToggleMinimize: () => void;
  onClose: () => void;
  onStampToBoard: (dataUrl: string, label: string) => void;
}

type SavedMapPreset =
  | 'india-outline'
  | 'india-political'
  | 'world-outline'
  | 'world-political';

interface SvgMapLocation {
  id: string;
  name?: string;
  path: string;
}

interface SvgMapDataset {
  label?: string;
  viewBox: string;
  locations: SvgMapLocation[];
}

const POLITICAL_PALETTE_LIGHT = [
  '#bfdbfe',
  '#bbf7d0',
  '#fde68a',
  '#fecdd3',
  '#ddd6fe',
  '#fed7aa',
  '#a5f3fc',
  '#e9d5ff',
];

const POLITICAL_PALETTE_DARK = [
  '#1e4976',
  '#195240',
  '#5e4b18',
  '#63273b',
  '#3f3369',
  '#5f381b',
  '#164e5e',
  '#4c2c63',
];

function hashIndex(id: string, mod: number): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) | 0;
  }
  return Math.abs(h) % mod;
}

export const GkMapModal: React.FC<GkMapModalProps> = ({
  open,
  minimized,
  boardTemplate,
  onToggleMinimize,
  onClose,
  onStampToBoard,
}) => {
  const [preset, setPreset] = useState<SavedMapPreset>('india-political');
  const [paperTheme, setPaperTheme] = useState<'auto' | 'light' | 'dark'>('auto');
  const [hoveredName, setHoveredName] = useState<string>('');
  const [selectedLocId, setSelectedLocId] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const isIndia = preset.startsWith('india');
  const isPolitical = preset.endsWith('political');
  const effectiveDark =
    paperTheme === 'auto' ? isDarkBoardTemplate(boardTemplate) : paperTheme === 'dark';

  const mapData = (isIndia ? indiaMap : worldMap) as SvgMapDataset;
  const viewBox = isIndia ? '-14 -14 640 724' : '-16 -16 1042 698';
  const exportSize = isIndia ? { w: 1400, h: 1584 } : { w: 1800, h: 1206 };

  const selectedName = useMemo(() => {
    if (!selectedLocId) return '';
    return mapData.locations.find((l: SvgMapLocation) => l.id === selectedLocId)?.name || '';
  }, [mapData.locations, selectedLocId]);

  const presetLabel = useMemo(() => {
    switch (preset) {
      case 'india-outline':
        return 'India Outline Map';
      case 'india-political':
        return 'India Political Map';
      case 'world-outline':
        return 'World Outline Map';
      case 'world-political':
        return 'World Political Map';
    }
  }, [preset]);

  const handleStampMap = () => {
    if (!svgRef.current) return;
    const svgClone = svgRef.current.cloneNode(true) as SVGSVGElement;
    svgClone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

    // Keep stamped image crisp and free of preview-only hover/tap highlight unless selected
    if (!selectedLocId) {
      svgClone.querySelectorAll('[data-loc-selected="true"]').forEach((el) => {
        el.removeAttribute('data-loc-selected');
      });
    }

    const svgStr = new XMLSerializer().serializeToString(svgClone);
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = exportSize.w;
      c.height = exportSize.h;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, c.width, c.height);
        onStampToBoard(c.toDataURL('image/png'), `${presetLabel} stamped to board`);
      }
      URL.revokeObjectURL(url);
      onToggleMinimize();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  if (!open) return null;

  if (minimized) {
    return (
      <div className="fixed bottom-16 left-4 z-[64] flex items-center gap-1.5 bg-[#101622]/96 backdrop-blur-2xl border border-[#2a3852] rounded-xl px-2.5 py-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.7)]">
        <button
          type="button"
          onClick={onToggleMinimize}
          className="flex items-center gap-2 text-xs font-bold text-[#10d47a] hover:text-white whitespace-nowrap shrink-0"
        >
          <Globe2 className="w-3.5 h-3.5" />
          <span>{presetLabel}</span>
          <Maximize2 className="w-3 h-3 text-[#94a3b8]" />
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Maps"
          className="w-6 h-6 rounded-lg hover:bg-white/[0.08] text-[#94a3b8] hover:text-white flex items-center justify-center shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  const bgFill = effectiveDark ? '#0c1524' : '#f8fafc';
  const outlineLandFill = effectiveDark ? '#142236' : '#ffffff';
  const strokeColor = effectiveDark
    ? isPolitical
      ? '#0a111c'
      : '#64748b'
    : isPolitical
    ? '#334155'
    : '#334155';
  const palette = effectiveDark ? POLITICAL_PALETTE_DARK : POLITICAL_PALETTE_LIGHT;

  return (
    <div className="fixed inset-0 z-[72] bg-black/70 backdrop-blur-sm flex items-center justify-center p-2.5">
      <div className="w-full max-w-[900px] max-h-[88dvh] bg-[#0e141f] border border-white/[0.12] rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden">
        {/* Compact Header */}
        <div className="px-3 py-2 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.05] overflow-x-auto">
            {(
              [
                { id: 'india-political', label: 'India Political', icon: MapPin },
                { id: 'india-outline', label: 'India Outline', icon: MapIcon },
                { id: 'world-political', label: 'World Political', icon: Globe2 },
                { id: 'world-outline', label: 'World Outline', icon: MapIcon },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = preset === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setPreset(item.id);
                    setSelectedLocId(null);
                    setHoveredName('');
                  }}
                  className={`h-7 px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    active ? 'bg-[#00c4ff] text-[#041822]' : 'text-[#cbd5e1] hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                setPaperTheme((prev) =>
                  prev === 'auto' ? (effectiveDark ? 'light' : 'dark') : prev === 'dark' ? 'light' : 'dark'
                )
              }
              title={effectiveDark ? 'Switch to Light Paper Map' : 'Switch to Dark Board Map'}
              className="h-7 px-2.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-[11px] font-bold text-[#e2e8f0] flex items-center gap-1.5 whitespace-nowrap"
            >
              {effectiveDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#facc15]" />
                  <span>Light Paper</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#7fe3ff]" />
                  <span>Dark Board</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleStampMap}
              className="h-7 px-3 rounded-lg bg-[#10d47a] hover:bg-[#1de288] text-[#031d14] text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Stamp Map to Board</span>
            </button>

            <button
              type="button"
              onClick={onToggleMinimize}
              title="Minimize Maps"
              aria-label="Minimize Maps"
              className="w-7 h-7 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-[#cbd5e1] flex items-center justify-center"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Close Maps"
              aria-label="Close Maps"
              className="w-7 h-7 rounded-lg bg-white/[0.05] hover:bg-[#ff5468]/20 text-[#cbd5e1] hover:text-[#ff7082] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Saved Atlas Map Stage */}
        <div className="flex-1 min-h-0 p-2.5 flex flex-col gap-2">
          <div
            className={`flex-1 min-h-0 rounded-xl border border-white/[0.1] overflow-hidden flex items-center justify-center p-2 ${
              effectiveDark ? 'bg-[#0c1524]' : 'bg-[#f8fafc]'
            }`}
          >
            <svg
              ref={svgRef}
              viewBox={viewBox}
              onDoubleClick={handleStampMap}
              className="w-full h-full max-h-[66dvh] select-none cursor-crosshair"
            >
              <rect
                x={isIndia ? -14 : -16}
                y={isIndia ? -14 : -16}
                width={isIndia ? 640 : 1042}
                height={isIndia ? 724 : 698}
                fill={bgFill}
              />

              {mapData.locations.map((loc: SvgMapLocation, idx: number) => {
                const isSelected = selectedLocId === loc.id;
                const baseFill = isPolitical
                  ? palette[(hashIndex(loc.id, palette.length) + idx) % palette.length]
                  : outlineLandFill;

                return (
                  <path
                    key={loc.id}
                    d={loc.path}
                    data-loc-selected={isSelected ? 'true' : undefined}
                    fill={isSelected ? '#facc15' : baseFill}
                    fillOpacity={isSelected ? 0.82 : 1}
                    stroke={isSelected ? '#f59e0b' : strokeColor}
                    strokeWidth={isSelected ? (isIndia ? 2.2 : 1.6) : isIndia ? 1.05 : 0.75}
                    strokeLinejoin="round"
                    onMouseEnter={() => setHoveredName(loc.name || loc.id)}
                    onMouseLeave={() => setHoveredName('')}
                    onClick={() =>
                      setSelectedLocId((prev) => (prev === loc.id ? null : loc.id))
                    }
                    className="transition-colors duration-100 hover:brightness-110 cursor-pointer"
                  />
                );
              })}
            </svg>
          </div>

          {/* Compact Footer Inspector */}
          <div className="px-2 py-1 rounded-lg bg-white/[0.04] border border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-bold text-[#7fe3ff]">{presetLabel}</span>
              <span className="text-[#475569]">•</span>
              <span className="text-[#cbd5e1] truncate">
                {hoveredName || selectedName
                  ? `Selected: ${hoveredName || selectedName}`
                  : 'Tap any state/country to inspect or highlight, then Stamp Map to Board to mark places with pen.'}
              </span>
            </div>
            {selectedLocId && (
              <button
                type="button"
                onClick={() => setSelectedLocId(null)}
                className="px-2 py-0.5 rounded bg-white/[0.08] hover:bg-white/[0.15] text-[10px] font-bold text-[#e2e8f0] shrink-0"
              >
                Clear Highlight
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
