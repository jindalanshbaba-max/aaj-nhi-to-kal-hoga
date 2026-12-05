import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Cpu,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import type { BoardTemplate } from '../types/board';
import { isDarkBoardTemplate } from '../types/board';

export type LabTabKind = 'optics' | 'circuit';
type LensType = 'biconvex' | 'biconcave' | 'planoconvex' | 'planoconcave';
type LightMode = 'object' | 'singleRay' | 'parallelBeam' | 'torch';

interface OpticsCircuitLabModalProps {
  open: boolean;
  minimized: boolean;
  initialTab: LabTabKind;
  boardTemplate: BoardTemplate;
  onToggleMinimize: () => void;
  onClose: () => void;
  onStampToBoard: (dataUrl: string, label: string) => void;
}

const STAGE_W = 680;
const STAGE_H = 336;
const AXIS_Y = STAGE_H / 2;
const LENS_X = STAGE_W / 2;
const LENS_HALF_H = 112;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function isConvergingLens(type: LensType): boolean {
  return type === 'biconvex' || type === 'planoconvex';
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ang: number,
  len: number,
  color: string
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - Math.cos(ang - 0.42) * len, y - Math.sin(ang - 0.42) * len);
  ctx.lineTo(x - Math.cos(ang + 0.42) * len, y - Math.sin(ang + 0.42) * len);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMidArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  t = 0.52
): void {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  if (dist < 28) return;
  const mx = x1 + (x2 - x1) * t;
  const my = y1 + (y2 - y1) * t;
  const ang = Math.atan2(y2 - y1, x2 - x1);
  drawArrowHead(ctx, mx, my, ang, 9, color);
}

export const OpticsCircuitLabModal: React.FC<OpticsCircuitLabModalProps> = ({
  open,
  minimized,
  initialTab,
  boardTemplate,
  onToggleMinimize,
  onClose,
  onStampToBoard,
}) => {
  const [tab, setTab] = useState<LabTabKind>(initialTab);

  // Optics states
  const [lensType, setLensType] = useState<LensType>('biconvex');
  const [focalMag, setFocalMag] = useState<number>(105);
  const [lightMode, setLightMode] = useState<LightMode>('object');
  // Object AB position (u offset left of O, height h)
  const [objPos, setObjPos] = useState<{ x: number; y: number }>({
    x: LENS_X - 180,
    y: AXIS_Y - 58,
  });
  // Custom Source & Aim target for Free Light Beam mode
  const [sourcePt, setSourcePt] = useState<{ x: number; y: number }>({
    x: LENS_X - 220,
    y: AXIS_Y - 62,
  });
  const [aimPt, setAimPt] = useState<{ x: number; y: number }>({
    x: LENS_X,
    y: AXIS_Y - 62,
  });
  const [showVirtualDash, setShowVirtualDash] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [dragTarget, setDragTarget] = useState<'object' | 'source' | 'aim' | null>(null);

  // Circuit states
  const [circuitMode, setCircuitMode] = useState<'series' | 'parallel'>('series');
  const [voltage, setVoltage] = useState<number>(12);
  const [r1, setR1] = useState<number>(4);
  const [r2, setR2] = useState<number>(6);
  const [switchClosed, setSwitchClosed] = useState<boolean>(true);
  const [circuitTick, setCircuitTick] = useState<number>(0);

  const opticsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const circuitCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  // Animate electrons in Circuit tab
  useEffect(() => {
    if (!open || minimized || tab !== 'circuit' || !switchClosed) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setCircuitTick((t) => (t + dt * 1.4) % 1000);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [open, minimized, tab, switchClosed]);

  // Physics Readout & Active Refraction Law
  const opticsAnalysis = useMemo(() => {
    const conv = isConvergingLens(lensType);
    const f = conv ? focalMag : -focalMag;

    if (lightMode === 'object') {
      const u = objPos.x - LENS_X; // negative when on left
      const ho = AXIS_Y - objPos.y;
      if (Math.abs(u + f) < 2.5) {
        return {
          title: conv ? 'Object at Focus (F₁)' : 'Object near F',
          rule: 'Rays emerge parallel after refraction — image forms at Infinity (highly magnified).',
          metrics: `f = ${conv ? '+' : '−'}${focalMag}  |  u = ${Math.round(u)}  |  v = ∞`,
          v: Infinity,
          m: Infinity,
          nature: 'Real, Inverted, At Infinity',
        };
      }
      // Thin lens equation: 1/v - 1/u = 1/f => 1/v = 1/f + 1/u
      const v = (u * f) / (u + f);
      const m = v / u;
      const hi = ho * m;
      const isVirtual = (u < 0 && v < 0) || (u > 0 && v > 0);
      const nature = isVirtual
        ? `Virtual & Erect (${Math.abs(m) > 1.05 ? 'Magnified' : Math.abs(m) < 0.95 ? 'Diminished' : 'Same Size'})`
        : `Real & Inverted (${Math.abs(m) > 1.05 ? 'Magnified' : Math.abs(m) < 0.95 ? 'Diminished' : 'Same Size'})`;

      let rule = conv
        ? 'Parallel ray passes through F₂; optical center ray goes straight; ray via F₁ emerges parallel.'
        : 'Parallel ray diverges appearing to come from F₁ (dashed line); ray through O goes straight without bending.';
      if (conv && u < 0 && Math.abs(u) < focalMag) {
        rule =
          'Object inside Focus (u < f): Refracted rays diverge on right — dashed virtual extensions meet behind object to form magnified virtual image.';
      }
      return {
        title: nature,
        rule,
        metrics: `f = ${conv ? '+' : '−'}${focalMag}  |  u = ${Math.round(u)}  |  v = ${Math.round(v)}  |  m = ${m.toFixed(2)}×`,
        v,
        m,
        hi,
        nature,
      };
    }

    // Free Light Ray / Beam mode physics rule detector
    const dx = aimPt.x - sourcePt.x;
    const dy = aimPt.y - sourcePt.y;
    const goRight = dx >= 0;
    const safeDx = Math.abs(dx) < 1e-3 ? (goRight ? 1e-3 : -1e-3) : dx;
    const slopeIn = dy / safeDx;
    const hitY = sourcePt.y + slopeIn * (LENS_X - sourcePt.x);
    const h = hitY - AXIS_Y;

    let rule = conv
      ? 'Thin Lens Refraction: Outgoing slope changes by −h/f toward the Principal Axis.'
      : 'Diverging Lens Refraction: Outgoing ray bends away from axis; dashed line traces virtual backward path.';

    if (lightMode === 'parallelBeam') {
      rule = conv
        ? 'Parallel Beam Law: All rays parallel to the Principal Axis converge at Focus (F₂).'
        : 'Parallel Beam Law: Diverging rays appear to spread out from Focus (F₁) — shown via dashed extensions.';
    } else if (lightMode === 'torch') {
      rule = conv
        ? 'Point Source Torch: Rays spread from source S and refract according to 1/v − 1/u = 1/f.'
        : 'Point Source Torch: Concave lens diverges every incident ray outward; dashed rays locate the virtual focus point.';
    } else if (Math.abs(h) < 9) {
      rule =
        'Optical Center Law: Ray passing through Optical Center (O) exits straight with zero deviation.';
    } else if (Math.abs(slopeIn) < 0.035) {
      rule = conv
        ? 'Parallel Ray Law: Ray parallel to Principal Axis refracts and passes strictly through Focus (F₂).'
        : 'Parallel Ray Law: Ray parallel to Principal Axis diverges and appears to come from F₁ (dashed line).';
    } else {
      // Check if incident ray passes near front Focus (F1 for left->right, F2 for right->left)
      const frontFx = goRight ? LENS_X - focalMag : LENS_X + focalMag;
      const aimAtFrontF = goRight
        ? LENS_X + focalMag
        : LENS_X - focalMag;
      const yAtFrontF = sourcePt.y + slopeIn * (frontFx - sourcePt.x);
      const yAtBackF = sourcePt.y + slopeIn * (aimAtFrontF - sourcePt.x);
      if (conv && Math.abs(yAtFrontF - AXIS_Y) < 14) {
        rule =
          'Focus-to-Parallel Law: Ray passing through Focus (F₁) emerges parallel to the Principal Axis.';
      } else if (!conv && Math.abs(yAtBackF - AXIS_Y) < 14) {
        rule =
          'Aimed-at-Focus Law: Ray directed toward F₂ (dashed target) emerges parallel to the Principal Axis.';
      }
    }

    return {
      title:
        lightMode === 'singleRay'
          ? 'Custom Free Light Ray'
          : lightMode === 'parallelBeam'
          ? 'Parallel Light Beam'
          : 'Diverging Point Torch',
      rule,
      metrics: `Lens f = ${conv ? '+' : '−'}${focalMag}  |  Ray hit height h = ${Math.round(-h)}px`,
      v: 0,
      m: 1,
      nature: '',
    };
  }, [lensType, focalMag, lightMode, objPos, sourcePt, aimPt]);

  // Draw Optics Scene onto Canvas
  const renderOpticsCanvas = useCallback(
    (ctx: CanvasRenderingContext2D, darkSurface: boolean, forExport = false) => {
      const conv = isConvergingLens(lensType);
      const f = conv ? focalMag : -focalMag;
      const bg = darkSurface ? '#0d131f' : '#f8fafc';
      const gridCol = darkSurface ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.06)';
      const axisCol = darkSurface ? '#94a3b8' : '#475569';
      const labelCol = darkSurface ? '#e2e8f0' : '#0f172a';
      const mutedCol = darkSurface ? '#94a3b8' : '#64748b';
      const rayCol = darkSurface ? '#facc15' : '#ea580c';
      const ray2Col = darkSurface ? '#38bdf8' : '#0284c7';
      const virtualCol = darkSurface ? '#fb7185' : '#dc2626';
      const lensFill = darkSurface ? 'rgba(56, 189, 248, 0.16)' : 'rgba(14, 165, 233, 0.15)';
      const lensStroke = darkSurface ? '#38bdf8' : '#0284c7';

      ctx.save();
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      // Subtle Lab Grid
      ctx.strokeStyle = gridCol;
      ctx.lineWidth = 1;
      for (let gx = 40; gx < STAGE_W; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, STAGE_H);
        ctx.stroke();
      }
      for (let gy = 40; gy < STAGE_H; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(STAGE_W, gy);
        ctx.stroke();
      }

      // Aperture Vertical Reference Line
      ctx.save();
      ctx.strokeStyle = darkSurface ? 'rgba(148,163,184,0.28)' : 'rgba(15,23,42,0.2)';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(LENS_X, AXIS_Y - LENS_HALF_H - 18);
      ctx.lineTo(LENS_X, AXIS_Y + LENS_HALF_H + 18);
      ctx.stroke();
      ctx.restore();

      // Principal Axis
      ctx.save();
      ctx.strokeStyle = axisCol;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(16, AXIS_Y);
      ctx.lineTo(STAGE_W - 16, AXIS_Y);
      ctx.stroke();
      if (showLabels) {
        ctx.font = '700 11px Plus Jakarta Sans, system-ui, sans-serif';
        ctx.fillStyle = mutedCol;
        ctx.textAlign = 'left';
        ctx.fillText('Principal Axis', 20, AXIS_Y - 8);
      }
      ctx.restore();

      // Draw Lens Shape
      ctx.save();
      ctx.fillStyle = lensFill;
      ctx.strokeStyle = lensStroke;
      ctx.lineWidth = 2.4;
      const topY = AXIS_Y - LENS_HALF_H;
      const botY = AXIS_Y + LENS_HALF_H;
      ctx.beginPath();
      if (lensType === 'biconvex') {
        ctx.moveTo(LENS_X, topY);
        ctx.quadraticCurveTo(LENS_X + 34, AXIS_Y, LENS_X, botY);
        ctx.quadraticCurveTo(LENS_X - 34, AXIS_Y, LENS_X, topY);
      } else if (lensType === 'planoconvex') {
        ctx.moveTo(LENS_X - 4, topY);
        ctx.quadraticCurveTo(LENS_X + 34, AXIS_Y, LENS_X - 4, botY);
        ctx.lineTo(LENS_X - 4, topY);
      } else if (lensType === 'biconcave') {
        ctx.moveTo(LENS_X - 20, topY);
        ctx.quadraticCurveTo(LENS_X - 3, AXIS_Y, LENS_X - 20, botY);
        ctx.lineTo(LENS_X + 20, botY);
        ctx.quadraticCurveTo(LENS_X + 3, AXIS_Y, LENS_X + 20, topY);
        ctx.closePath();
      } else {
        // planoconcave
        ctx.moveTo(LENS_X - 18, topY);
        ctx.lineTo(LENS_X + 4, topY);
        ctx.lineTo(LENS_X + 4, botY);
        ctx.lineTo(LENS_X - 18, botY);
        ctx.quadraticCurveTo(LENS_X - 1, AXIS_Y, LENS_X - 18, topY);
      }
      ctx.fill();
      ctx.stroke();

      // Optical Center & Lens Symbol Arrows at top/bottom
      if (showLabels) {
        ctx.font = '700 12px Plus Jakarta Sans, system-ui, sans-serif';
        ctx.fillStyle = lensStroke;
        ctx.textAlign = 'center';
        const title =
          lensType === 'biconvex'
            ? 'Convex Lens'
            : lensType === 'biconcave'
            ? 'Concave Lens'
            : lensType === 'planoconvex'
            ? 'Plano-Convex'
            : 'Plano-Concave';
        ctx.fillText(title, LENS_X, topY - 18);
      }
      ctx.restore();

      // Focal Markers: 2F1, F1, O, F2, 2F2
      const pts = [
        { x: LENS_X - focalMag * 2, lbl: '2F₁', col: mutedCol },
        { x: LENS_X - focalMag, lbl: 'F₁', col: '#10d47a' },
        { x: LENS_X, lbl: 'O', col: lensStroke },
        { x: LENS_X + focalMag, lbl: 'F₂', col: '#10d47a' },
        { x: LENS_X + focalMag * 2, lbl: '2F₂', col: mutedCol },
      ];
      pts.forEach((pt) => {
        if (pt.x < 24 || pt.x > STAGE_W - 24) return;
        ctx.save();
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(pt.x, AXIS_Y, pt.lbl === 'O' ? 5 : 4.2, 0, Math.PI * 2);
        ctx.fill();
        if (showLabels) {
          ctx.font = '700 12px IBM Plex Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = pt.lbl === 'O' ? lensStroke : labelCol;
          ctx.fillText(pt.lbl, pt.x, AXIS_Y + 20);
        }
        ctx.restore();
      });

      // Helper to trace ANY arbitrary incident ray using paraxial thin lens law: m_out = m_in - h/f
      const traceArbitraryRay = (
        sx: number,
        sy: number,
        tx: number,
        ty: number,
        col: string,
        dashVirtual = true
      ) => {
        const dx = tx - sx;
        const dy = ty - sy;
        const goRight = dx >= 0;
        const safeDx = Math.abs(dx) < 1e-4 ? (goRight ? 1e-4 : -1e-4) : dx;
        const slopeIn = dy / safeDx;
        const hitY = sy + slopeIn * (LENS_X - sx);
        const clampedHitY = clamp(hitY, AXIS_Y - LENS_HALF_H + 4, AXIS_Y + LENS_HALF_H - 4);
        const h = hitY - AXIS_Y;

        // Draw incident ray from start to lens plane
        ctx.save();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(LENS_X, hitY);
        ctx.stroke();
        drawMidArrow(ctx, sx, sy, LENS_X, hitY, col, 0.55);

        // If ray misses lens aperture cleanly, continue straight; else refract!
        const missesLens = Math.abs(hitY - AXIS_Y) > LENS_HALF_H;
        // Thin-lens directional bending:
        // Going Left->Right: slope_out = slope_in - h / f
        // Going Right->Left: slope_out = slope_in + h / f
        const slopeOut = missesLens ? slopeIn : goRight ? slopeIn - h / f : slopeIn + h / f;
        const endX = goRight ? STAGE_W - 14 : 14;
        const endY = hitY + slopeOut * (endX - LENS_X);

        ctx.beginPath();
        ctx.moveTo(LENS_X, hitY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
        drawMidArrow(ctx, LENS_X, hitY, endX, endY, col, 0.48);

        // Dashed Virtual Backward Extension ("gujarte hue pratit hoti hai")
        if (!missesLens && dashVirtual && showVirtualDash) {
          // Trace backward from lens hit point into incoming side so students see virtual focus / virtual image intersection
          const backX = goRight ? 14 : STAGE_W - 14;
          const backY = hitY + slopeOut * (backX - LENS_X);
          const showBackward =
            !conv || Math.abs(slopeOut - slopeIn) > 0.01;
          if (showBackward && Math.abs(clampedHitY - hitY) < 40) {
            ctx.save();
            ctx.strokeStyle = virtualCol;
            ctx.lineWidth = 1.7;
            ctx.setLineDash([7, 5]);
            ctx.beginPath();
            ctx.moveTo(LENS_X, hitY);
            ctx.lineTo(backX, backY);
            ctx.stroke();
            ctx.restore();
          }
        }
        ctx.restore();
      };

      if (lightMode === 'object') {
        const ox = objPos.x;
        const oy = objPos.y;
        const hObj = oy - AXIS_Y; // negative when pointing up
        const u = ox - LENS_X; // negative on left

        // Draw Object Arrow AB
        ctx.save();
        ctx.strokeStyle = '#10d47a';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(ox, AXIS_Y);
        ctx.lineTo(ox, oy);
        ctx.stroke();
        drawArrowHead(ctx, ox, oy, oy < AXIS_Y ? -Math.PI / 2 : Math.PI / 2, 11, '#10d47a');
        if (showLabels) {
          ctx.font = '700 12px Plus Jakarta Sans, system-ui, sans-serif';
          ctx.fillStyle = '#10d47a';
          ctx.textAlign = 'center';
          ctx.fillText('Object B', ox, oy < AXIS_Y ? oy - 12 : oy + 18);
          ctx.fillText('A', ox, oy < AXIS_Y ? AXIS_Y + 16 : AXIS_Y - 8);
        }
        ctx.restore();

        // Ray 1: Parallel to Principal Axis -> F2 (convex) or appears from F1 (concave)
        const dirRight = ox <= LENS_X;
        const targetFx = dirRight
          ? conv
            ? LENS_X + focalMag
            : LENS_X - focalMag
          : conv
          ? LENS_X - focalMag
          : LENS_X + focalMag;

        // Incident parallel
        ctx.save();
        ctx.strokeStyle = rayCol;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(LENS_X, oy);
        ctx.stroke();
        drawMidArrow(ctx, ox, oy, LENS_X, oy, rayCol, 0.52);

        // Refracted Ray 1
        const slope1 = conv
          ? (AXIS_Y - oy) / (targetFx - LENS_X)
          : (oy - AXIS_Y) / (LENS_X - targetFx);
        const endX1 = dirRight ? STAGE_W - 14 : 14;
        const endY1 = oy + slope1 * (endX1 - LENS_X);
        ctx.beginPath();
        ctx.moveTo(LENS_X, oy);
        ctx.lineTo(endX1, endY1);
        ctx.stroke();
        drawMidArrow(ctx, LENS_X, oy, endX1, endY1, rayCol, 0.45);

        // Dashed virtual backward extension of Ray 1 (always visible for diverging OR virtual image case)
        const needVirtualDash1 = !conv || (u < 0 && Math.abs(u) < focalMag) || (u > 0 && Math.abs(u) < focalMag);
        if (showVirtualDash && needVirtualDash1) {
          ctx.save();
          ctx.strokeStyle = virtualCol;
          ctx.lineWidth = 1.8;
          ctx.setLineDash([7, 5]);
          ctx.beginPath();
          ctx.moveTo(LENS_X, oy);
          const backX1 = conv ? (dirRight ? 14 : STAGE_W - 14) : targetFx;
          const backY1 = oy + slope1 * (backX1 - LENS_X);
          ctx.lineTo(backX1, backY1);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();

        // Ray 2: Straight through Optical Center (O)
        const slope2 = (AXIS_Y - oy) / Math.max(1e-3, Math.abs(LENS_X - ox)) * (dirRight ? 1 : -1);
        const endX2 = dirRight ? STAGE_W - 14 : 14;
        const endY2 = AXIS_Y + slope2 * (endX2 - LENS_X);
        ctx.save();
        ctx.strokeStyle = ray2Col;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(endX2, endY2);
        ctx.stroke();
        drawMidArrow(ctx, ox, oy, LENS_X, AXIS_Y, ray2Col, 0.55);
        drawMidArrow(ctx, LENS_X, AXIS_Y, endX2, endY2, ray2Col, 0.45);

        if (showVirtualDash && needVirtualDash1) {
          const backX2 = dirRight ? 14 : STAGE_W - 14;
          const backY2 = AXIS_Y + slope2 * (backX2 - LENS_X);
          ctx.strokeStyle = virtualCol;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([7, 5]);
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.lineTo(backX2, backY2);
          ctx.stroke();
        }
        ctx.restore();

        // Compute & Draw Image A'B'
        if (Math.abs(u + f) >= 2.5) {
          const v = (u * f) / (u + f);
          const m = v / u;
          const ix = LENS_X + v;
          const iy = AXIS_Y + hObj * m;
          const isVirtual = (u < 0 && v < 0) || (u > 0 && v > 0);
          if (ix > 18 && ix < STAGE_W - 18 && iy > 14 && iy < STAGE_H - 14) {
            ctx.save();
            ctx.strokeStyle = isVirtual ? virtualCol : '#f43f5e';
            ctx.lineWidth = 3;
            if (isVirtual) ctx.setLineDash([7, 5]);
            ctx.beginPath();
            ctx.moveTo(ix, AXIS_Y);
            ctx.lineTo(ix, iy);
            ctx.stroke();
            ctx.setLineDash([]);
            drawArrowHead(
              ctx,
              ix,
              iy,
              iy < AXIS_Y ? -Math.PI / 2 : Math.PI / 2,
              11,
              isVirtual ? virtualCol : '#f43f5e'
            );
            if (showLabels) {
              ctx.font = '700 12px Plus Jakarta Sans, system-ui, sans-serif';
              ctx.fillStyle = isVirtual ? virtualCol : '#f43f5e';
              ctx.textAlign = 'center';
              ctx.fillText(
                isVirtual ? "Virtual B'" : "Image B'",
                ix,
                iy < AXIS_Y ? iy - 12 : iy + 18
              );
            }
            ctx.restore();
          }
        }

        // Draggable tip indicator when interactive
        if (!forExport) {
          ctx.save();
          ctx.fillStyle = '#10d47a';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(ox, oy, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      } else if (lightMode === 'singleRay') {
        traceArbitraryRay(sourcePt.x, sourcePt.y, aimPt.x, aimPt.y, rayCol, true);
        if (!forExport) {
          // Source & Aim Handles
          [
            { pt: sourcePt, col: '#facc15', lbl: 'Source' },
            { pt: aimPt, col: '#38bdf8', lbl: 'Aim' },
          ].forEach(({ pt, col, lbl }) => {
            ctx.save();
            ctx.fillStyle = col;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 7.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.font = '700 11px Plus Jakarta Sans, system-ui, sans-serif';
            ctx.fillStyle = col;
            ctx.textAlign = 'center';
            ctx.fillText(lbl, pt.x, pt.y - 13);
            ctx.restore();
          });
        }
      } else if (lightMode === 'parallelBeam') {
        const goRight = aimPt.x >= sourcePt.x;
        const slope = (aimPt.y - sourcePt.y) / (Math.abs(aimPt.x - sourcePt.x) < 1e-3 ? 1 : aimPt.x - sourcePt.x);
        [-44, 0, 44].forEach((offset, i) => {
          const sx = sourcePt.x;
          const sy = sourcePt.y + offset;
          const tx = goRight ? LENS_X : LENS_X;
          const ty = sy + slope * (tx - sx);
          traceArbitraryRay(sx, sy, tx, ty, i === 1 ? ray2Col : rayCol, true);
        });
        if (!forExport) {
          ctx.save();
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(sourcePt.x, sourcePt.y, 7.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(aimPt.x, aimPt.y, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      } else {
        // Diverging Point Torch (5 rays fanning out from sourcePt toward aimPt)
        const baseAng = Math.atan2(aimPt.y - sourcePt.y, aimPt.x - sourcePt.x);
        [-0.22, -0.11, 0, 0.11, 0.22].forEach((da, i) => {
          const ang = baseAng + da;
          const tx = sourcePt.x + Math.cos(ang) * 140;
          const ty = sourcePt.y + Math.sin(ang) * 140;
          traceArbitraryRay(sourcePt.x, sourcePt.y, tx, ty, i % 2 === 0 ? rayCol : ray2Col, true);
        });
        if (!forExport) {
          ctx.save();
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(sourcePt.x, sourcePt.y, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(aimPt.x, aimPt.y, 6.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // Legend pill at top-left when exporting
      if (forExport) {
        ctx.save();
        ctx.font = '600 11px Plus Jakarta Sans, system-ui, sans-serif';
        ctx.fillStyle = mutedCol;
        ctx.textAlign = 'left';
        ctx.fillText(opticsAnalysis.metrics, 18, 22);
        ctx.fillStyle = virtualCol;
        ctx.fillText('Dashed = Virtual Ray (Appears to pass through F)', 18, STAGE_H - 14);
        ctx.restore();
      }

      ctx.restore();
    },
    [lensType, focalMag, lightMode, objPos, sourcePt, aimPt, showVirtualDash, showLabels, opticsAnalysis.metrics]
  );

  // Draw Circuit Scene onto Canvas
  const renderCircuitCanvas = useCallback(
    (ctx: CanvasRenderingContext2D, darkSurface: boolean) => {
      const bg = darkSurface ? '#0d131f' : '#f8fafc';
      const wireCol = darkSurface ? '#94a3b8' : '#334155';
      const activeWire = switchClosed ? '#00c4ff' : wireCol;
      const labelCol = darkSurface ? '#e2e8f0' : '#0f172a';
      const mutedCol = darkSurface ? '#94a3b8' : '#64748b';

      const rEq =
        circuitMode === 'series' ? r1 + r2 : (r1 * r2) / Math.max(0.1, r1 + r2);
      const totalI = switchClosed ? voltage / Math.max(0.1, rEq) : 0;
      const i1 = switchClosed
        ? circuitMode === 'series'
          ? totalI
          : voltage / Math.max(0.1, r1)
        : 0;
      const i2 = switchClosed
        ? circuitMode === 'series'
          ? totalI
          : voltage / Math.max(0.1, r2)
        : 0;

      ctx.save();
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      // Circuit Loop Geometry
      const left = 104;
      const right = STAGE_W - 104;
      const top = 84;
      const bot = STAGE_H - 66;
      const midY = (top + bot) / 2;

      ctx.strokeStyle = activeWire;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Outer loop with gaps for Battery (left) and Switch (bottom)
      ctx.beginPath();
      // Left top
      ctx.moveTo(left, midY - 22);
      ctx.lineTo(left, top);
      ctx.lineTo(right, top);
      ctx.lineTo(right, bot);
      ctx.lineTo(left + 190, bot);
      // Switch gap [left+120 .. left+190]
      ctx.moveTo(left + 120, bot);
      ctx.lineTo(left, bot);
      ctx.lineTo(left, midY + 22);
      ctx.stroke();

      // Parallel middle branch
      if (circuitMode === 'parallel') {
        ctx.beginPath();
        ctx.moveTo(left + 80, top);
        ctx.lineTo(left + 80, top + 86);
        ctx.lineTo(right - 80, top + 86);
        ctx.lineTo(right - 80, top);
        ctx.stroke();
      }

      // Battery Symbol on left
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(left - 20, midY - 12);
      ctx.lineTo(left + 20, midY - 12); // + plate
      ctx.moveTo(left - 11, midY + 10);
      ctx.lineTo(left + 11, midY + 10); // - plate
      ctx.stroke();
      ctx.font = '700 13px IBM Plex Mono, monospace';
      ctx.fillStyle = '#facc15';
      ctx.textAlign = 'right';
      ctx.fillText(`+${voltage}V`, left - 26, midY + 4);
      ctx.restore();

      // Interactive Switch on bottom wire
      ctx.save();
      const swX1 = left + 120;
      const swX2 = left + 190;
      ctx.fillStyle = activeWire;
      ctx.beginPath();
      ctx.arc(swX1, bot, 5, 0, Math.PI * 2);
      ctx.arc(swX2, bot, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = switchClosed ? '#10d47a' : '#ff5468';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(swX1, bot);
      ctx.lineTo(swX2, switchClosed ? bot : bot - 26);
      ctx.stroke();
      ctx.font = '700 12px Plus Jakarta Sans, system-ui, sans-serif';
      ctx.fillStyle = switchClosed ? '#10d47a' : '#ff5468';
      ctx.textAlign = 'center';
      ctx.fillText(switchClosed ? 'Switch CLOSED' : 'Switch OPEN', (swX1 + swX2) / 2, bot + 22);
      ctx.restore();

      // Helper to draw Glowing Bulb + Resistor
      const drawBulb = (cx: number, cy: number, rVal: number, current: number, lbl: string) => {
        const power = current * current * rVal;
        const glow = clamp(power / 24, 0, 1);
        ctx.save();
        if (switchClosed && glow > 0.02) {
          const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 46);
          grad.addColorStop(0, `rgba(250, 204, 21, ${0.42 + glow * 0.45})`);
          grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy, 46, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = switchClosed ? `rgba(250, 204, 21, ${0.15 + glow * 0.65})` : 'rgba(148,163,184,0.1)';
        ctx.strokeStyle = switchClosed ? '#facc15' : wireCol;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Filament
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy + 8);
        ctx.lineTo(cx - 5, cy - 6);
        ctx.lineTo(cx, cy + 4);
        ctx.lineTo(cx + 5, cy - 6);
        ctx.lineTo(cx + 10, cy + 8);
        ctx.stroke();

        ctx.font = '700 12px IBM Plex Mono, monospace';
        ctx.fillStyle = labelCol;
        ctx.textAlign = 'center';
        ctx.fillText(`${lbl}: ${rVal}Ω (${current.toFixed(2)}A)`, cx, cy - 30);
        ctx.restore();
      };

      if (circuitMode === 'series') {
        drawBulb(STAGE_W * 0.38, top, r1, i1, 'R₁');
        drawBulb(STAGE_W * 0.64, top, r2, i2, 'R₂');
      } else {
        drawBulb(STAGE_W * 0.5, top, r1, i1, 'R₁');
        drawBulb(STAGE_W * 0.5, top + 86, r2, i2, 'R₂');
      }

      // Ammeter badge on right wire
      ctx.save();
      ctx.fillStyle = darkSurface ? '#0b3d52' : '#e0f2fe';
      ctx.strokeStyle = '#00c4ff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(right, midY, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '700 12px IBM Plex Mono, monospace';
      ctx.fillStyle = darkSurface ? '#7fe3ff' : '#0369a1';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${totalI.toFixed(1)}A`, right, midY);
      ctx.restore();

      // Animated Electron Flow Dots when Closed
      if (switchClosed && totalI > 0.05) {
        const speed = clamp(totalI * 0.6, 0.4, 3.2);
        const phase = (circuitTick * speed) % 1;
        const pts: Array<{ x: number; y: number }> = [
          { x: left, y: bot },
          { x: left, y: top },
          { x: right, y: top },
          { x: right, y: bot },
        ];
        ctx.save();
        ctx.fillStyle = '#7fe3ff';
        for (let seg = 0; seg < pts.length; seg++) {
          const pA = pts[seg];
          const pB = pts[(seg + 1) % pts.length];
          for (let k = 0; k < 5; k++) {
            const t = (k / 5 + phase) % 1;
            const ex = pA.x + (pB.x - pA.x) * t;
            const ey = pA.y + (pB.y - pA.y) * t;
            ctx.beginPath();
            ctx.arc(ex, ey, 3.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // Ohm's Law Readout Footer
      ctx.font = '700 12px IBM Plex Mono, monospace';
      ctx.fillStyle = mutedCol;
      ctx.textAlign = 'center';
      ctx.fillText(
        `Ohm's Law: V = I · R_eq   |   R_eq = ${rEq.toFixed(2)} Ω   |   I_total = ${totalI.toFixed(2)} A   |   Power = ${(voltage * totalI).toFixed(1)} W`,
        STAGE_W / 2,
        34
      );
      ctx.restore();
    },
    [circuitMode, voltage, r1, r2, switchClosed, circuitTick]
  );

  // Repaint live preview canvases
  useEffect(() => {
    if (!open || minimized) return;
    if (tab === 'optics' && opticsCanvasRef.current) {
      const ctx = opticsCanvasRef.current.getContext('2d');
      if (ctx) renderOpticsCanvas(ctx, true, false);
    } else if (tab === 'circuit' && circuitCanvasRef.current) {
      const ctx = circuitCanvasRef.current.getContext('2d');
      if (ctx) renderCircuitCanvas(ctx, true);
    }
  }, [open, minimized, tab, renderOpticsCanvas, renderCircuitCanvas]);

  const toStageCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: clamp(((e.clientX - rect.left) / rect.width) * STAGE_W, 24, STAGE_W - 24),
      y: clamp(((e.clientY - rect.top) / rect.height) * STAGE_H, 24, STAGE_H - 24),
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = toStageCoords(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (lightMode === 'object') {
      setDragTarget('object');
      setObjPos({ x: pt.x, y: clamp(pt.y, 44, STAGE_H - 44) });
      return;
    }
    const distSrc = Math.hypot(pt.x - sourcePt.x, pt.y - sourcePt.y);
    const distAim = Math.hypot(pt.x - aimPt.x, pt.y - aimPt.y);
    if (distAim < 28 || distAim < distSrc) {
      setDragTarget('aim');
      setAimPt(pt);
    } else {
      setDragTarget('source');
      setSourcePt(pt);
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragTarget) return;
    const pt = toStageCoords(e);
    if (dragTarget === 'object') {
      setObjPos({ x: pt.x, y: clamp(pt.y, 44, STAGE_H - 44) });
    } else if (dragTarget === 'source') {
      setSourcePt(pt);
    } else {
      setAimPt(pt);
    }
  };

  const applyRayPreset = (preset: 'parallel' | 'focus' | 'center' | 'oblique') => {
    setLightMode('singleRay');
    if (preset === 'parallel') {
      setSourcePt({ x: LENS_X - 220, y: AXIS_Y - 58 });
      setAimPt({ x: LENS_X, y: AXIS_Y - 58 });
    } else if (preset === 'focus') {
      const targetFx = isConvergingLens(lensType) ? LENS_X - focalMag : LENS_X + focalMag;
      setSourcePt({ x: LENS_X - 210, y: AXIS_Y + 48 });
      setAimPt({ x: targetFx, y: AXIS_Y });
    } else if (preset === 'center') {
      setSourcePt({ x: LENS_X - 210, y: AXIS_Y - 72 });
      setAimPt({ x: LENS_X, y: AXIS_Y });
    } else {
      setSourcePt({ x: LENS_X - 215, y: AXIS_Y - 32 });
      setAimPt({ x: LENS_X, y: AXIS_Y - 78 });
    }
  };

  const handleStamp = () => {
    const out = document.createElement('canvas');
    out.width = STAGE_W * 2;
    out.height = STAGE_H * 2;
    const ctx = out.getContext('2d');
    if (!ctx) return;
    ctx.scale(2, 2);
    const darkSurface = isDarkBoardTemplate(boardTemplate);
    if (tab === 'optics') {
      renderOpticsCanvas(ctx, darkSurface, true);
      onStampToBoard(out.toDataURL('image/png'), 'Optics Ray Diagram stamped to board');
    } else {
      renderCircuitCanvas(ctx, darkSurface);
      onStampToBoard(out.toDataURL('image/png'), 'Circuit Diagram stamped to board');
    }
    onToggleMinimize();
  };

  if (!open) return null;

  if (minimized) {
    return (
      <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-[64] flex items-center gap-1.5 bg-[#101622]/96 backdrop-blur-2xl border border-[#2a3852] rounded-xl px-2.5 py-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.7)]">
        <button
          type="button"
          onClick={onToggleMinimize}
          className="flex items-center gap-2 text-xs font-bold text-[#7fe3ff] hover:text-white whitespace-nowrap shrink-0"
        >
          {tab === 'optics' ? <Sun className="w-3.5 h-3.5 text-[#facc15]" /> : <Cpu className="w-3.5 h-3.5 text-[#00c4ff]" />}
          <span>{tab === 'optics' ? 'Optics & Lens Lab' : 'Circuit Lab'}</span>
          <Maximize2 className="w-3 h-3 text-[#94a3b8]" />
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Science Lab"
          className="w-6 h-6 rounded-lg hover:bg-white/[0.08] text-[#94a3b8] hover:text-white flex items-center justify-center shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[72] bg-black/70 backdrop-blur-sm flex items-center justify-center p-2.5">
      <div className="w-full max-w-[960px] max-h-[88dvh] bg-[#0e141f] border border-white/[0.12] rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden">
        {/* Compact Header */}
        <div className="px-3 py-2 border-b border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 p-0.5 rounded-xl bg-white/[0.05]">
            <button
              type="button"
              onClick={() => setTab('optics')}
              className={`h-7 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                tab === 'optics'
                  ? 'bg-[#00c4ff] text-[#041822]'
                  : 'text-[#cbd5e1] hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Optics &amp; Lens Lab</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('circuit')}
              className={`h-7 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                tab === 'circuit'
                  ? 'bg-[#00c4ff] text-[#041822]'
                  : 'text-[#cbd5e1] hover:text-white'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Circuit Simulator</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleStamp}
              className="h-7 px-2.5 rounded-lg bg-[#10d47a] hover:bg-[#1de288] text-[#031d14] text-xs font-extrabold flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Stamp to Board</span>
            </button>
            <button
              type="button"
              onClick={onToggleMinimize}
              title="Minimize Lab"
              aria-label="Minimize Lab"
              className="w-7 h-7 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-[#cbd5e1] flex items-center justify-center"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Close Lab"
              aria-label="Close Lab"
              className="w-7 h-7 rounded-lg bg-white/[0.05] hover:bg-[#ff5468]/20 text-[#cbd5e1] hover:text-[#ff7082] flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Two-Zone Zero-Scroll Sandbox Body */}
        {tab === 'optics' ? (
          <div className="flex-1 min-h-0 p-2.5 grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-2.5 items-start overflow-y-auto lg:overflow-hidden">
            {/* Left Stage */}
            <div className="space-y-2 min-w-0">
              <div className="relative rounded-xl overflow-hidden border border-white/[0.1] bg-[#0d131f]">
                <canvas
                  ref={opticsCanvasRef}
                  width={STAGE_W}
                  height={STAGE_H}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={() => setDragTarget(null)}
                  onPointerCancel={() => setDragTarget(null)}
                  className="w-full h-auto max-h-[48dvh] block cursor-crosshair touch-none"
                />
              </div>

              {/* Active Refraction Law Callout */}
              <div className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] space-y-0.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-[#7fe3ff] flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#facc15] shrink-0" />
                    <span>{opticsAnalysis.title}</span>
                  </span>
                  <span className="font-mono tabular-nums text-[10px] text-[#94a3b8]">
                    {opticsAnalysis.metrics}
                  </span>
                </div>
                <p className="text-[11px] text-[#e2e8f0] leading-snug">{opticsAnalysis.rule}</p>
              </div>
            </div>

            {/* Compact Right Control Deck */}
            <div className="space-y-2 bg-white/[0.03] border border-white/[0.08] rounded-xl p-2.5">
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">Lens Type</div>
                <div className="grid grid-cols-2 gap-1">
                  {(
                    [
                      { id: 'biconvex', label: 'Convex (Converging)' },
                      { id: 'biconcave', label: 'Concave (Diverging)' },
                      { id: 'planoconvex', label: 'Plano-Convex' },
                      { id: 'planoconcave', label: 'Plano-Concave' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setLensType(item.id)}
                      className={`h-7 px-2 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap ${
                        lensType === item.id
                          ? 'bg-[#0b3d52] border-[#00c4ff] text-[#7fe3ff]'
                          : 'bg-white/[0.03] border-white/[0.08] text-[#cbd5e1] hover:bg-white/[0.08]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">Light Mode (Drag Canvas)</div>
                <div className="grid grid-cols-2 gap-1">
                  {(
                    [
                      { id: 'object', label: 'Object AB' },
                      { id: 'singleRay', label: 'Free Single Ray' },
                      { id: 'parallelBeam', label: 'Parallel Beam (3)' },
                      { id: 'torch', label: 'Point Torch (5)' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setLightMode(m.id)}
                      className={`h-7 px-2 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap ${
                        lightMode === m.id
                          ? 'bg-[#facc15] border-[#facc15] text-[#1c1300]'
                          : 'bg-white/[0.03] border-white/[0.08] text-[#cbd5e1] hover:bg-white/[0.08]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Law Tester Presets */}
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">Test Refraction Rules</div>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => applyRayPreset('parallel')}
                    className="h-6 px-2 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-[10px] font-semibold text-[#e2e8f0] whitespace-nowrap"
                  >
                    Parallel to Axis
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRayPreset('focus')}
                    className="h-6 px-2 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-[10px] font-semibold text-[#e2e8f0] whitespace-nowrap"
                  >
                    Through Focus (F)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRayPreset('center')}
                    className="h-6 px-2 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-[10px] font-semibold text-[#e2e8f0] whitespace-nowrap"
                  >
                    Optical Center (O)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRayPreset('oblique')}
                    className="h-6 px-2 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-[10px] font-semibold text-[#e2e8f0] whitespace-nowrap"
                  >
                    Any Angle Ray
                  </button>
                </div>
              </div>

              {/* Focal Length Slider */}
              <div className="pt-1 border-t border-white/[0.08]">
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-bold text-[#cbd5e1]">Focal Length (f)</span>
                  <span className="font-mono tabular-nums font-bold text-[#7fe3ff]">
                    {isConvergingLens(lensType) ? '+' : '−'}
                    {focalMag} px
                  </span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={155}
                  value={focalMag}
                  onChange={(e) => setFocalMag(Number(e.target.value))}
                  className="tv-range w-full"
                />
              </div>

              {/* Object Quick Presets when in Object mode */}
              {lightMode === 'object' && (
                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">Object Position</div>
                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { lbl: 'Beyond 2F₁', dx: -focalMag * 2.25 },
                      { lbl: 'At 2F₁', dx: -focalMag * 2 },
                      { lbl: 'F₁ – 2F₁', dx: -focalMag * 1.45 },
                      { lbl: 'At F₁', dx: -focalMag },
                      { lbl: 'Inside F₁', dx: -focalMag * 0.55 },
                      { lbl: 'Right Side', dx: focalMag * 1.4 },
                    ].map((pos) => (
                      <button
                        key={pos.lbl}
                        type="button"
                        onClick={() =>
                          setObjPos({
                            x: clamp(LENS_X + pos.dx, 32, STAGE_W - 32),
                            y: AXIS_Y - 56,
                          })
                        }
                        className="h-6 px-1 rounded-md bg-white/[0.04] hover:bg-white/[0.1] text-[10px] font-bold text-[#cbd5e1] whitespace-nowrap"
                      >
                        {pos.lbl}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Display Toggles */}
              <div className="flex items-center gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowVirtualDash((v) => !v)}
                  className={`flex-1 h-7 px-2 rounded-lg border text-[11px] font-bold whitespace-nowrap ${
                    showVirtualDash
                      ? 'bg-[#3d1824] border-[#fb7185] text-[#fda4af]'
                      : 'bg-white/[0.03] border-white/[0.08] text-[#94a3b8]'
                  }`}
                >
                  Dashed Virtual: {showVirtualDash ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowLabels((v) => !v)}
                  className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold whitespace-nowrap ${
                    showLabels
                      ? 'bg-[#0b3d52] border-[#00c4ff] text-[#7fe3ff]'
                      : 'bg-white/[0.03] border-white/[0.08] text-[#94a3b8]'
                  }`}
                >
                  Labels
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* TAB 2: CIRCUIT SIMULATOR */
          <div className="flex-1 min-h-0 p-2.5 grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-2.5 items-start overflow-y-auto lg:overflow-hidden">
            <div className="rounded-xl overflow-hidden border border-white/[0.1] bg-[#0d131f]">
              <canvas
                ref={circuitCanvasRef}
                width={STAGE_W}
                height={STAGE_H}
                onClick={() => setSwitchClosed((s) => !s)}
                title="Click switch or toggle button to open/close circuit"
                className="w-full h-auto max-h-[48dvh] block cursor-pointer"
              />
            </div>

            <div className="space-y-2.5 bg-white/[0.03] border border-white/[0.08] rounded-xl p-2.5">
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">Circuit Connection</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCircuitMode('series')}
                    className={`h-8 rounded-lg border text-xs font-bold whitespace-nowrap ${
                      circuitMode === 'series'
                        ? 'bg-[#0b3d52] border-[#00c4ff] text-[#7fe3ff]'
                        : 'bg-white/[0.04] border-white/[0.08] text-[#cbd5e1]'
                    }`}
                  >
                    Series (R₁ + R₂)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCircuitMode('parallel')}
                    className={`h-8 rounded-lg border text-xs font-bold whitespace-nowrap ${
                      circuitMode === 'parallel'
                        ? 'bg-[#0b3d52] border-[#00c4ff] text-[#7fe3ff]'
                        : 'bg-white/[0.04] border-white/[0.08] text-[#cbd5e1]'
                    }`}
                  >
                    Parallel (1/R₁ + 1/R₂)
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSwitchClosed((s) => !s)}
                className={`w-full h-9 rounded-xl font-extrabold text-xs border transition-colors flex items-center justify-center gap-2 ${
                  switchClosed
                    ? 'bg-[#10d47a] border-[#10d47a] text-[#031d14]'
                    : 'bg-[#2c151b] border-[#ff5468]/60 text-[#ff8a97]'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{switchClosed ? 'Switch ON (Closed)' : 'Switch OFF (Open)'}</span>
              </button>

              <div className="space-y-2 pt-1 border-t border-white/[0.08]">
                <div>
                  <div className="flex justify-between text-[11px] mb-0.5">
                    <span className="font-bold text-[#cbd5e1]">Battery Voltage (V)</span>
                    <span className="font-mono tabular-nums font-bold text-[#facc15]">{voltage} V</span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={24}
                    step={1}
                    value={voltage}
                    onChange={(e) => setVoltage(Number(e.target.value))}
                    className="tv-range w-full"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-0.5">
                    <span className="font-bold text-[#cbd5e1]">Bulb R₁ Resistance</span>
                    <span className="font-mono tabular-nums font-bold text-[#7fe3ff]">{r1} Ω</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={20}
                    step={1}
                    value={r1}
                    onChange={(e) => setR1(Number(e.target.value))}
                    className="tv-range w-full"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-0.5">
                    <span className="font-bold text-[#cbd5e1]">Bulb R₂ Resistance</span>
                    <span className="font-mono tabular-nums font-bold text-[#7fe3ff]">{r2} Ω</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={20}
                    step={1}
                    value={r2}
                    onChange={(e) => setR2(Number(e.target.value))}
                    className="tv-range w-full"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1.5 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => {
                    setVoltage(12);
                    setR1(4);
                    setR2(6);
                    setSwitchClosed(true);
                  }}
                  className="h-7 px-2.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs font-bold text-[#cbd5e1] flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setVoltage((v) => clamp(v - 3, 3, 24))}
                    aria-label="Decrease Voltage"
                    className="w-7 h-7 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-white flex items-center justify-center"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setVoltage((v) => clamp(v + 3, 3, 24))}
                    aria-label="Increase Voltage"
                    className="w-7 h-7 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-white flex items-center justify-center"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
