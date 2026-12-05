import React from 'react';
import { X } from 'lucide-react';
import type { BrushType, ToolType } from '../types/board';
import {
  N3BrushThumb,
  N3EraserIcon,
  N3HandIcon,
  N3PenIcon,
} from './Note3Icons';

export interface RadialPieMenuProps {
  open: boolean;
  x: number;
  y: number;
  isDarkSurface: boolean;
  activeTool: ToolType;
  activeBrush: BrushType;
  activeColor: string;
  onSelectPen: (brush: BrushType) => void;
  onSelectEraser: () => void;
  onSelectHand: () => void;
  onSelectColor: (hex: string) => void;
  onClose: () => void;
}

export const RadialPieMenu: React.FC<RadialPieMenuProps> = ({
  open,
  x,
  y,
  isDarkSurface,
  activeTool,
  activeBrush,
  activeColor,
  onSelectPen,
  onSelectEraser,
  onSelectHand,
  onSelectColor,
  onClose,
}) => {
  if (!open) return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  const radius = 92;
  const margin = 128;
  const cx = Math.max(margin, Math.min(vw - margin, x));
  const cy = Math.max(margin + 24, Math.min(vh - margin - 24, y));

  const primaryInk = isDarkSurface ? '#ffffff' : '#0f172a';
  const colorBeads = [primaryInk, '#facc15', '#00c4ff', '#f43f5e'];

  const actionNodes: Array<{
    id: string;
    label: string;
    angleDeg: number;
    active: boolean;
    onClick: () => void;
    icon: React.ReactNode;
  }> = [
    {
      id: 'pen',
      label: 'Pen',
      angleDeg: -90,
      active: activeTool === 'pen' && activeBrush === 'normal',
      onClick: () => {
        onSelectPen('normal');
        onClose();
      },
      icon: <N3PenIcon className="w-5 h-5" inkColor={activeColor} />,
    },
    {
      id: 'neon',
      label: 'Neon',
      angleDeg: -30,
      active: activeTool === 'pen' && activeBrush === 'neon',
      onClick: () => {
        onSelectPen('neon');
        onClose();
      },
      icon: <N3BrushThumb brush="neon" inkColor={activeColor} className="w-4 h-6" />,
    },
    {
      id: 'pulseFade',
      label: 'Pulse',
      angleDeg: 30,
      active: activeTool === 'pen' && activeBrush === 'pulseFade',
      onClick: () => {
        onSelectPen('pulseFade');
        onClose();
      },
      icon: <N3BrushThumb brush="pulseFade" inkColor={activeColor} className="w-4 h-6" />,
    },
    {
      id: 'highlighter',
      label: 'Mark',
      angleDeg: 90,
      active: activeTool === 'pen' && activeBrush === 'highlighter',
      onClick: () => {
        onSelectPen('highlighter');
        onClose();
      },
      icon: <N3BrushThumb brush="highlighter" inkColor={activeColor} className="w-4 h-6" />,
    },
    {
      id: 'eraser',
      label: 'Eraser',
      angleDeg: 150,
      active: activeTool === 'eraser',
      onClick: () => {
        onSelectEraser();
        onClose();
      },
      icon: <N3EraserIcon className="w-5 h-5" />,
    },
    {
      id: 'pan',
      label: 'Move',
      angleDeg: 210,
      active: activeTool === 'pan',
      onClick: () => {
        onSelectHand();
        onClose();
      },
      icon: <N3HandIcon className="w-5 h-5" />,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[110]"
      onPointerDown={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Translucent Radial Backdrop */}
      <div
        style={{ left: `${cx}px`, top: `${cy}px` }}
        className="fixed -translate-x-1/2 -translate-y-1/2 pointer-events-none"
      >
        <div className="w-[238px] h-[238px] rounded-full bg-[#111827]/88 border border-white/20 shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-2xl" />
      </div>

      {/* Color Droplets Top Arc */}
      <div
        style={{ left: `${cx}px`, top: `${cy - radius - 42}px` }}
        onPointerDown={(e) => e.stopPropagation()}
        className="fixed -translate-x-1/2 -translate-y-1/2 flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-[#151e2e]/95 border border-white/20 shadow-2xl backdrop-blur-xl"
      >
        {colorBeads.map((c) => {
          const selected = activeColor.toLowerCase() === c.toLowerCase();
          return (
            <button
              key={c}
              type="button"
              onClick={() => {
                onSelectColor(c);
                if (activeTool !== 'pen') onSelectPen(activeBrush);
                onClose();
              }}
              aria-label={`Quick color ${c}`}
              className={`n3-ink-droplet w-7 h-7 rounded-full border-2 transition-transform ${
                selected ? 'border-[#38bdf8] scale-115 ring-2 ring-[#38bdf8]/50' : 'border-white/50 hover:scale-110'
              }`}
              style={{ backgroundColor: c }}
            />
          );
        })}
      </div>

      {/* 6 Orbital Tool Petals */}
      {actionNodes.map((item) => {
        const rad = (item.angleDeg * Math.PI) / 180;
        const px = cx + Math.cos(rad) * radius;
        const py = cy + Math.sin(rad) * radius;
        return (
          <button
            key={item.id}
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={item.onClick}
            style={{ left: `${px}px`, top: `${py}px` }}
            className={`fixed -translate-x-1/2 -translate-y-1/2 w-[56px] h-[56px] rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold transition-all shadow-xl ${
              item.active
                ? 'bg-gradient-to-b from-[#e0f2fe] to-[#bae6fd] border-2 border-[#0284c7] text-[#0c4a6e] scale-105 shadow-[0_0_20px_rgba(56,189,248,0.55)]'
                : 'n3-keycap text-[#1e293b] hover:scale-105'
            }`}
          >
            {item.icon}
            <span className="leading-none">{item.label}</span>
          </button>
        );
      })}

      {/* Center Close Hub */}
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onClose}
        aria-label="Close radial quick menu"
        style={{ left: `${cx}px`, top: `${cy}px` }}
        className="fixed -translate-x-1/2 -translate-y-1/2 n3-keycap-dark w-12 h-12 rounded-full flex items-center justify-center text-[#e2e8f0] hover:text-white shadow-xl border border-white/25"
      >
        <X className="w-5 h-5" />
      </button>
    </div>
  );
};
