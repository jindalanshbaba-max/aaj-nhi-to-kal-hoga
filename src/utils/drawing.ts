import type { PDFPageProxy, RenderTask } from 'pdfjs-dist';
import { isDarkBoardTemplate, type BoardTemplate, type PageData, type Point, type Stroke } from '../types/board';
import { hexToRgb, lightenHex } from './color';

export async function renderPdfViewportToCtx(
  pdfPage: PDFPageProxy,
  targetCtx: CanvasRenderingContext2D,
  targetCanvas: HTMLCanvasElement,
  viewport: ReturnType<PDFPageProxy['getViewport']>,
  darkPdf: boolean,
  onTask?: (task: RenderTask) => void,
  isStale?: () => boolean
): Promise<void> {
  if (!darkPdf) {
    targetCtx.fillStyle = '#ffffff';
    targetCtx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
    const task = pdfPage.render({ canvasContext: targetCtx, canvas: targetCanvas, viewport });
    onTask?.(task);
    await task.promise;
    return;
  }

  const tmp = document.createElement('canvas');
  tmp.width = Math.max(1, targetCanvas.width);
  tmp.height = Math.max(1, targetCanvas.height);
  const tmpCtx = tmp.getContext('2d');
  if (!tmpCtx) return;

  tmpCtx.fillStyle = '#ffffff';
  tmpCtx.fillRect(0, 0, tmp.width, tmp.height);
  const task = pdfPage.render({ canvasContext: tmpCtx, canvas: tmp, viewport });
  onTask?.(task);
  await task.promise;
  if (isStale?.()) return;

  targetCtx.save();
  targetCtx.setTransform(1, 0, 0, 1, 0, 0);
  targetCtx.fillStyle = '#16181e';
  targetCtx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
  targetCtx.filter = 'invert(0.915) hue-rotate(180deg) contrast(1.06)';
  targetCtx.drawImage(tmp, 0, 0, targetCanvas.width, targetCanvas.height);
  targetCtx.restore();
}

export function drawTemplate(
  ctx: CanvasRenderingContext2D,
  type: BoardTemplate,
  W: number,
  H: number,
  unit: number,
  offsetX = 0,
  offsetY = 0
): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (type === 'green') {
    const grad = ctx.createRadialGradient(W * 0.5, H * 0.45, Math.min(W, H) * 0.08, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
    grad.addColorStop(0, '#165b3d');
    grad.addColorStop(1, '#10442d');
    ctx.fillStyle = grad;
  } else if (type === 'black') {
    ctx.fillStyle = '#16181e';
  } else if (type === 'cream') {
    ctx.fillStyle = '#f7f4eb';
  } else {
    ctx.fillStyle = '#ffffff';
  }
  ctx.fillRect(0, 0, W, H);

  if (type === 'graph') {
    const minor = 20 * unit;
    const major = 100 * unit;
    const startMinorX = (((-offsetX * unit) % minor) + minor) % minor;
    const startMinorY = (((-offsetY * unit) % minor) + minor) % minor;
    const startMajorX = (((-offsetX * unit) % major) + major) % major;
    const startMajorY = (((-offsetY * unit) % major) + major) % major;

    ctx.strokeStyle = '#eef2f6';
    ctx.lineWidth = Math.max(0.75, unit * 0.75);
    ctx.beginPath();
    for (let x = startMinorX; x < W; x += minor) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    for (let y = startMinorY; y < H; y += minor) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = Math.max(1, unit * 1.2);
    ctx.beginPath();
    for (let x = startMajorX; x < W; x += major) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    for (let y = startMajorY; y < H; y += major) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();
  } else if (type === 'ruled') {
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = Math.max(1, unit);
    const ls = 52 * unit;
    const startY = (((-offsetY * unit) % ls) + ls) % ls;
    ctx.beginPath();
    for (let y = startY; y < H; y += ls) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();

    const marginX = (96 - offsetX) * unit;
    if (marginX >= -4 && marginX <= W + 4) {
      ctx.strokeStyle = '#fca5a5';
      ctx.lineWidth = Math.max(1.2, unit * 1.3);
      ctx.beginPath();
      ctx.moveTo(marginX, 0);
      ctx.lineTo(marginX, H);
      ctx.stroke();
    }
  }
}

export function applyBrushStyle(ctx: CanvasRenderingContext2D, s: Stroke): void {
  ctx.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over';
  ctx.strokeStyle = s.color;
  ctx.fillStyle = s.color;
  ctx.lineWidth = s.width;
  ctx.setLineDash([]);
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
  ctx.globalAlpha = 1;
  if (s.erase) return;

  const brush = s.brush || 'normal';
  if (brush === 'fine') {
    ctx.lineWidth = Math.max(1.1, s.width * 0.62);
  } else if (brush === 'highlighter') {
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = s.width * 3.4;
  } else if (brush === 'neon') {
    ctx.shadowColor = s.color;
    ctx.shadowBlur = Math.max(8, s.width * 2.4);
    ctx.lineWidth = s.width * 1.05;
  } else if (brush === 'dashed') {
    ctx.setLineDash([Math.max(4, s.width * 1.6), Math.max(7, s.width * 2.8)]);
  } else if (brush === 'calligraphy') {
    ctx.lineWidth = s.width * 1.25;
  }
}

interface CalligraphySample {
  x: number;
  y: number;
  p: number;
  t: number;
  dist: number;
}

function catmullRomSampleCalligraphy(rawPts: Point[], stepPx: number): CalligraphySample[] {
  if (!rawPts.length) return [];
  // Deduplicate near-identical consecutive samples to avoid zero-length spline tangents
  const pts: Point[] = [rawPts[0]];
  for (let i = 1; i < rawPts.length; i++) {
    const prev = pts[pts.length - 1];
    if (Math.hypot(rawPts[i].x - prev.x, rawPts[i].y - prev.y) >= 0.9 || i === rawPts.length - 1) {
      pts.push(rawPts[i]);
    }
  }
  if (pts.length === 1) {
    return [{ x: pts[0].x, y: pts[0].y, p: pts[0].p || 0, t: pts[0].t || 0, dist: 0 }];
  }

  const out: CalligraphySample[] = [];
  let cumDist = 0;
  let lastAddedX = pts[0].x;
  let lastAddedY = pts[0].y;
  out.push({
    x: pts[0].x,
    y: pts[0].y,
    p: pts[0].p || 0,
    t: pts[0].t || 0,
    dist: 0,
  });

  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n - 1, i + 2)];

    const chord = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const subSteps = Math.max(2, Math.min(28, Math.ceil(chord / Math.max(1.2, stepPx))));

    const p1HasP = typeof p1.p === 'number' && p1.p > 0.01;
    const p2HasP = typeof p2.p === 'number' && p2.p > 0.01;
    const t1 = typeof p1.t === 'number' ? p1.t : i * 16;
    const t2 = typeof p2.t === 'number' ? p2.t : (i + 1) * 16;

    for (let sIdx = 1; sIdx <= subSteps; sIdx++) {
      const u = sIdx / subSteps;
      const u2 = u * u;
      const u3 = u2 * u;

      const x =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * u +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * u2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * u3);
      const y =
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * u +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * u2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * u3);

      const segLen = Math.hypot(x - lastAddedX, y - lastAddedY);
      if (segLen < stepPx * 0.45 && !(i === n - 2 && sIdx === subSteps)) continue;
      cumDist += segLen;
      lastAddedX = x;
      lastAddedY = y;

      const pInterp =
        p1HasP || p2HasP ? (p1.p || 0.5) * (1 - u) + (p2.p || 0.5) * u : 0;
      const tInterp = t1 + (t2 - t1) * u;

      out.push({ x, y, p: pInterp, t: tInterp, dist: cumDist });
    }
  }
  return out;
}

export function drawCalligraphyStroke(
  ctx: CanvasRenderingContext2D,
  s: Stroke,
  isLive = false
): void {
  const rawPts = s.pts;
  if (!rawPts.length) return;
  const baseR = Math.max(1.25, s.width * 0.72);
  const nibAngle = -Math.PI / 5; // Authentic angled Chinese ink brush bristle posture

  if (rawPts.length === 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.ellipse(rawPts[0].x, rawPts[0].y, baseR * 1.18, baseR * 0.84, nibAngle, 0, Math.PI * 2, false);
    ctx.fill();
    ctx.restore();
    return;
  }

  const samples = catmullRomSampleCalligraphy(rawPts, Math.max(1.1, baseR * 0.26));
  const m = samples.length;
  const totalLen = samples[m - 1]?.dist || 0;

  if (totalLen < 1.5 || m < 2) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.ellipse(rawPts[0].x, rawPts[0].y, baseR * 1.15, baseR * 0.82, nibAngle, 0, Math.PI * 2, false);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Compute pressure + velocity radius along smooth spline
  const rawRadii: number[] = new Array(m).fill(baseR);
  for (let i = 0; i < m; i++) {
    const cur = samples[i];
    const prev = samples[Math.max(0, i - 3)];
    const next = samples[Math.min(m - 1, i + 3)];
    const dSpan = Math.max(0, next.dist - prev.dist);
    const dt = Math.max(4, next.t - prev.t);
    const velocity = dSpan / dt; // logical px per ms
    // Fast sweep glides thin (~0.38x), slow press blooms lush (~1.72x)
    const velFactor = Math.max(0.38, Math.min(1.72, 1.68 - Math.min(1.3, velocity * 0.48)));

    if (cur.p > 0.01) {
      const pClamped = Math.max(0.05, Math.min(1, cur.p));
      const pFactor = 0.36 + pClamped * 1.68;
      rawRadii[i] = baseR * (pFactor * 0.74 + velFactor * 0.26);
    } else {
      rawRadii[i] = baseR * velFactor;
    }
  }

  // Multi-pass box smooth over radii for wet-ink fluidity
  let radii = rawRadii;
  for (let pass = 0; pass < 3; pass++) {
    const nextR: number[] = new Array(m);
    for (let i = 0; i < m; i++) {
      const a = radii[Math.max(0, i - 2)];
      const b = radii[Math.max(0, i - 1)];
      const c = radii[i];
      const d = radii[Math.min(m - 1, i + 1)];
      const e = radii[Math.min(m - 1, i + 2)];
      nextR[i] = (a + b * 2 + c * 3 + d * 2 + e) / 9;
    }
    radii = nextR;
  }

  // Head ink press ("顿笔") + sharp needle brush tail taper ("出锋")
  const headLen = Math.min(totalLen * 0.14, Math.max(baseR * 2.4, 10));
  const tailLen = Math.min(totalLen * 0.28, Math.max(baseR * 5.2, 22));
  const tailStartDist = totalLen - tailLen;

  for (let i = 0; i < m; i++) {
    const d = samples[i].dist;
    if (headLen > 1 && d < headLen) {
      const ht = d / headLen;
      // Soft rounded entry swells to 1.2x brush press then settles smoothly to 1.0x
      const pressBoost = 0.86 + 0.36 * Math.sin(ht * Math.PI * 0.65);
      radii[i] *= pressBoost;
    }
    if (d >= tailStartDist && tailLen > 1) {
      const tt = Math.max(0, Math.min(1, (d - tailStartDist) / tailLen));
      // Concave bristle taper down toward razor-sharp tip
      const taper = Math.pow(1 - tt, 1.65);
      radii[i] *= isLive ? Math.max(0.24, 0.24 + 0.76 * taper) : Math.max(0.05, taper);
    }
  }

  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  ctx.fillStyle = s.color;
  ctx.beginPath();

  const cosA = Math.cos(nibAngle);
  const sinA = Math.sin(nibAngle);

  // Stamp tightly spaced clockwise angled brush ovals (nonzero fill = zero kinks/twists on tight curves)
  for (let i = 0; i < m; i++) {
    const r = Math.max(0.35, radii[i]);
    const rx = r * 1.12;
    const ry = r * 0.76;
    const pt = samples[i];
    ctx.moveTo(pt.x + rx * cosA, pt.y + rx * sinA);
    ctx.ellipse(pt.x, pt.y, rx, ry, nibAngle, 0, Math.PI * 2, false);
  }

  // On stroke completion, extrude a clean razor-sharp brush flick ("出锋") along final exit tangent
  if (!isLive && totalLen > baseR * 2.5) {
    const last = samples[m - 1];
    const backIdx = Math.max(0, m - Math.min(m - 1, Math.max(4, Math.round(m * 0.08))));
    const back = samples[backIdx];
    const tdx = last.x - back.x;
    const tdy = last.y - back.y;
    const tLen = Math.hypot(tdx, tdy);
    if (tLen > 0.5) {
      const ux = tdx / tLen;
      const uy = tdy / tLen;
      const flickLen = Math.min(Math.max(4.5, s.width * 1.35), totalLen * 0.12);
      const startTipR = Math.max(0.6, radii[m - 1]);
      const flickSteps = 10;
      for (let f = 1; f <= flickSteps; f++) {
        const ft = f / flickSteps;
        const fx = last.x + ux * flickLen * ft;
        const fy = last.y + uy * flickLen * ft;
        const fr = Math.max(0.25, startTipR * Math.pow(1 - ft, 1.45));
        const frx = fr * 1.1;
        const fry = fr * 0.75;
        ctx.moveTo(fx + frx * cosA, fy + frx * sinA);
        ctx.ellipse(fx, fy, frx, fry, nibAngle, 0, Math.PI * 2, false);
      }
    }
  }

  ctx.fill('nonzero');
  ctx.restore();
}

/** Ultra-soft, calm breathing "lup-ghup" pulse + gentle auto-fade in clean normal ink */
export function drawPulseFadeStroke(
  ctx: CanvasRenderingContext2D,
  s: Stroke,
  ageMs: number,
  totalLifeMs = 4200
): void {
  if (!s.pts.length) return;
  const fadeStartMs = totalLifeMs * 0.66;
  const fadeT =
    ageMs <= fadeStartMs
      ? 0
      : Math.max(0, Math.min(1, (ageMs - fadeStartMs) / Math.max(1, totalLifeMs - fadeStartMs)));
  // Silky cosine ease-out fade rather than an abrupt drop
  const masterFade = 0.5 + 0.5 * Math.cos(Math.PI * fadeT);
  if (masterFade <= 0.01) return;

  // Smooth C1-continuous double-harmonic breathing rhythm (~1360ms calm cycle, zero sharp cusps)
  const phase = ((ageMs % 1360) / 1360) * Math.PI * 2;
  const primary = 0.5 - 0.5 * Math.cos(phase);
  const echo = Math.pow(0.5 - 0.5 * Math.cos(phase - 0.95), 2);
  const breath = 0.68 * primary + 0.32 * echo;

  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash([]);
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
  ctx.globalAlpha = masterFade * (0.64 + 0.36 * breath);
  ctx.strokeStyle = s.color;
  ctx.fillStyle = s.color;
  ctx.lineWidth = s.width;
  strokePath(ctx, s.pts, !!s.sharp);
  ctx.restore();
}

function buildShapeGeometry(s: Stroke): Point[][] {
  const a = s.pts[0];
  const b = s.pts[1] || a;
  if (!a) return [];

  const x1 = Math.min(a.x, b.x);
  const y1 = Math.min(a.y, b.y);
  const x2 = Math.max(a.x, b.x);
  const y2 = Math.max(a.y, b.y);
  const w = Math.max(1, x2 - x1);
  const h = Math.max(1, y2 - y1);
  const cx = x1 + w / 2;
  const cy = y1 + h / 2;

  switch (s.shape) {
    case 'line':
    case 'dashedLine':
      return [[a, b]];

    case 'rect':
      return [
        [
          { x: x1, y: y1 },
          { x: x2, y: y1 },
          { x: x2, y: y2 },
          { x: x1, y: y2 },
          { x: x1, y: y1 },
        ],
      ];

    case 'circle': {
      const r = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
      const segs = Math.max(24, Math.min(72, Math.round(r * 0.6)));
      const ring: Point[] = [];
      for (let i = 0; i <= segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        ring.push({ x: a.x + Math.cos(ang) * r, y: a.y + Math.sin(ang) * r });
      }
      return [ring];
    }

    case 'oval': {
      const rx = Math.max(2, w / 2);
      const ry = Math.max(2, h / 2);
      const segs = 48;
      const ring: Point[] = [];
      for (let i = 0; i <= segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        ring.push({ x: cx + Math.cos(ang) * rx, y: cy + Math.sin(ang) * ry });
      }
      return [ring];
    }

    case 'arrow': {
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const L = Math.max(14, s.width * 4.5);
      return [
        [a, b],
        [
          { x: b.x - L * Math.cos(ang - 0.42), y: b.y - L * Math.sin(ang - 0.42) },
          b,
          { x: b.x - L * Math.cos(ang + 0.42), y: b.y - L * Math.sin(ang + 0.42) },
        ],
      ];
    }

    case 'tri':
      return [
        [
          { x: cx, y: y1 },
          { x: x2, y: y2 },
          { x: x1, y: y2 },
          { x: cx, y: y1 },
        ],
      ];

    case 'rightTri': {
      const basePt = { x: a.x <= b.x ? x1 : x2, y: y2 };
      const topPt = { x: basePt.x, y: y1 };
      const sidePt = { x: a.x <= b.x ? x2 : x1, y: y2 };
      return [[topPt, basePt, sidePt, topPt]];
    }

    case 'axesNum': {
      const head = Math.max(10, Math.min(20, Math.min(w, h) * 0.08));
      const tick = Math.max(5, Math.min(10, Math.min(w, h) * 0.035));
      const polys: Point[][] = [
        // X axis + arrow
        [{ x: x1, y: cy }, { x: x2, y: cy }],
        [{ x: x2 - head, y: cy - head * 0.55 }, { x: x2, y: cy }, { x: x2 - head, y: cy + head * 0.55 }],
        // Y axis + arrow
        [{ x: cx, y: y2 }, { x: cx, y: y1 }],
        [{ x: cx - head * 0.55, y: y1 + head }, { x: cx, y: y1 }, { x: cx + head * 0.55, y: y1 + head }],
      ];
      for (const frac of [-0.66, -0.33, 0.33, 0.66]) {
        const tx = cx + frac * (w / 2);
        const ty = cy - frac * (h / 2);
        polys.push([{ x: tx, y: cy - tick }, { x: tx, y: cy + tick }]);
        polys.push([{ x: cx - tick, y: ty }, { x: cx + tick, y: ty }]);
      }
      return polys;
    }

    case 'parabola': {
      const openUp = b.y >= a.y;
      const curve: Point[] = [];
      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        const t = -1 + (2 * i) / steps; // -1..1
        const px = cx + t * (w / 2);
        const py = openUp ? y2 - t * t * h : y1 + t * t * h;
        curve.push({ x: px, y: py });
      }
      return [curve];
    }

    case 'cube3d': {
      const dx = w * 0.26;
      const dy = h * 0.26;
      const fx1 = x1;
      const fx2 = x2 - dx;
      const fy1 = y1 + dy;
      const fy2 = y2;
      const bx1 = x1 + dx;
      const bx2 = x2;
      const by1 = y1;
      const by2 = y2 - dy;
      return [
        // Front face
        [{ x: fx1, y: fy1 }, { x: fx2, y: fy1 }, { x: fx2, y: fy2 }, { x: fx1, y: fy2 }, { x: fx1, y: fy1 }],
        // Back face
        [{ x: bx1, y: by1 }, { x: bx2, y: by1 }, { x: bx2, y: by2 }, { x: bx1, y: by2 }, { x: bx1, y: by1 }],
        // Depth edges
        [{ x: fx1, y: fy1 }, { x: bx1, y: by1 }],
        [{ x: fx2, y: fy1 }, { x: bx2, y: by1 }],
        [{ x: fx2, y: fy2 }, { x: bx2, y: by2 }],
        [{ x: fx1, y: fy2 }, { x: bx1, y: by2 }],
      ];
    }

    case 'cylinder3d': {
      const rx = w / 2;
      const ry = Math.max(4, Math.min(h * 0.16, w * 0.28));
      const topCy = y1 + ry;
      const botCy = y2 - ry;
      const topEllipse: Point[] = [];
      const botEllipse: Point[] = [];
      const segs = 32;
      for (let i = 0; i <= segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        topEllipse.push({ x: cx + Math.cos(ang) * rx, y: topCy + Math.sin(ang) * ry });
        botEllipse.push({ x: cx + Math.cos(ang) * rx, y: botCy + Math.sin(ang) * ry });
      }
      return [
        topEllipse,
        botEllipse,
        [{ x: x1, y: topCy }, { x: x1, y: botCy }],
        [{ x: x2, y: topCy }, { x: x2, y: botCy }],
      ];
    }

    case 'cone3d': {
      const rx = w / 2;
      const ry = Math.max(4, Math.min(h * 0.16, w * 0.28));
      const botCy = y2 - ry;
      const baseEllipse: Point[] = [];
      const segs = 32;
      for (let i = 0; i <= segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        baseEllipse.push({ x: cx + Math.cos(ang) * rx, y: botCy + Math.sin(ang) * ry });
      }
      return [
        baseEllipse,
        [{ x: x1, y: botCy }, { x: cx, y: y1 }, { x: x2, y: botCy }],
      ];
    }

    case 'lens': {
      // Biconvex optics lens + optical center axis
      const leftArc: Point[] = [];
      const rightArc: Point[] = [];
      const steps = 20;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps; // 0..1
        const py = y1 + t * h;
        const bulge = Math.sin(t * Math.PI) * (w * 0.34);
        leftArc.push({ x: cx - bulge, y: py });
        rightArc.push({ x: cx + bulge, y: py });
      }
      return [
        leftArc,
        rightArc,
        [{ x: cx, y: y1 }, { x: cx, y: y2 }],
        [{ x: x1, y: cy }, { x: x2, y: cy }],
      ];
    }

    case 'resistor': {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy;
      const ny = ux;
      const amp = Math.max(8, Math.min(26, len * 0.12));
      const pts: Point[] = [a, { x: a.x + ux * (len * 0.22), y: a.y + uy * (len * 0.22) }];
      const peaks = 6;
      for (let i = 0; i < peaks; i++) {
        const frac = 0.22 + ((i + 0.5) / peaks) * 0.56;
        const sign = i % 2 === 0 ? 1 : -1;
        pts.push({
          x: a.x + ux * (len * frac) + nx * amp * sign,
          y: a.y + uy * (len * frac) + ny * amp * sign,
        });
      }
      pts.push({ x: a.x + ux * (len * 0.78), y: a.y + uy * (len * 0.78) }, b);
      return [pts];
    }

    case 'capacitor': {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy;
      const ny = ux;
      const plateHalf = Math.max(12, Math.min(36, len * 0.22));
      const p1x = a.x + ux * (len * 0.43);
      const p1y = a.y + uy * (len * 0.43);
      const p2x = a.x + ux * (len * 0.57);
      const p2y = a.y + uy * (len * 0.57);
      return [
        [a, { x: p1x, y: p1y }],
        [{ x: p1x - nx * plateHalf, y: p1y - ny * plateHalf }, { x: p1x + nx * plateHalf, y: p1y + ny * plateHalf }],
        [{ x: p2x - nx * plateHalf, y: p2y - ny * plateHalf }, { x: p2x + nx * plateHalf, y: p2y + ny * plateHalf }],
        [{ x: p2x, y: p2y }, b],
      ];
    }

    case 'wave': {
      const wavePts: Point[] = [];
      const steps = 48;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        wavePts.push({
          x: x1 + t * w,
          y: cy - Math.sin(t * Math.PI * 4) * (h * 0.45),
        });
      }
      return [
        [{ x: x1, y: cy }, { x: x2, y: cy }],
        wavePts,
      ];
    }

    case 'benzene': {
      const r = Math.max(6, Math.min(w, h) / 2);
      const hex: Point[] = [];
      for (let i = 0; i <= 6; i++) {
        const ang = (i * Math.PI) / 3 - Math.PI / 6;
        hex.push({ x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r });
      }
      const innerR = r * 0.58;
      const ring: Point[] = [];
      for (let i = 0; i <= 28; i++) {
        const ang = (i / 28) * Math.PI * 2;
        ring.push({ x: cx + Math.cos(ang) * innerR, y: cy + Math.sin(ang) * innerR });
      }
      return [hex, ring];
    }

    case 'beaker': {
      const bodyLeft = x1 + w * 0.14;
      const bodyRight = x2 - w * 0.12;
      const liqY = y1 + h * 0.56;
      return [
        [
          { x: x1, y: y1 },
          { x: bodyLeft, y: y1 + h * 0.12 },
          { x: bodyLeft, y: y2 - h * 0.08 },
          { x: bodyLeft + w * 0.08, y: y2 },
          { x: bodyRight - w * 0.08, y: y2 },
          { x: bodyRight, y: y2 - h * 0.08 },
          { x: bodyRight, y: y1 + h * 0.08 },
          { x: x2, y: y1 },
        ],
        [
          { x: bodyLeft, y: liqY },
          { x: bodyLeft + (bodyRight - bodyLeft) * 0.35, y: liqY - h * 0.04 },
          { x: bodyLeft + (bodyRight - bodyLeft) * 0.68, y: liqY + h * 0.04 },
          { x: bodyRight, y: liqY },
        ],
      ];
    }

    default:
      return [s.pts];
  }
}

export function getShapePolylines(s: Stroke): Point[][] {
  return buildShapeGeometry(s);
}

// Crisp Vector Star Brush: draws glossy, high-DPI 5-pointed vector stars along freehand paths and shapes
const STAR_ROTATIONS = [-0.12, 0.1, -0.03, 0.14, -0.08];
const STAR_SCALES = [1, 0.86, 1.05, 0.9, 0.96];

function darkenHex(hex: string, amount = 0.34): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return '#b45309';
  const mix = (c: number) => Math.max(0, Math.round(c * (1 - amount)));
  const toHex = (c: number) => c.toString(16).padStart(2, '0');
  return `#${toHex(mix(rgb.r))}${toHex(mix(rgb.g))}${toHex(mix(rgb.b))}`;
}

function getStarPalette(baseColor: string): {
  light: string;
  mid: string;
  deep: string;
  rim: string;
} {
  const norm = baseColor.trim().toLowerCase();
  // Default blackboard white, whiteboard ink, or yellow/gold renders as classic crisp gold stars
  if (
    !norm ||
    norm === '#ffffff' ||
    norm === '#0f172a' ||
    norm === '#000000' ||
    norm === '#facc15' ||
    norm === '#eab308' ||
    norm === '#ffd84d'
  ) {
    return {
      light: '#fef9c3',
      mid: '#facc15',
      deep: '#f59e0b',
      rim: '#b45309',
    };
  }
  return {
    light: lightenHex(baseColor, 0.56),
    mid: baseColor,
    deep: darkenHex(baseColor, 0.16),
    rim: darkenHex(baseColor, 0.42),
  };
}

function traceStarPath(
  ctx: CanvasRenderingContext2D,
  outerR: number,
  innerR: number
): void {
  ctx.beginPath();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (i * Math.PI) / points;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawVectorStarAt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  index: number,
  palette: ReturnType<typeof getStarPalette>
): void {
  const scale = STAR_SCALES[index % STAR_SCALES.length];
  const rot = STAR_ROTATIONS[index % STAR_ROTATIONS.length];
  const outerR = (size * 0.52) * scale;
  const innerR = outerR * 0.45;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Soft radial highlight -> rich star body -> deep edge
  const grad = ctx.createRadialGradient(
    -outerR * 0.22,
    -outerR * 0.28,
    outerR * 0.08,
    0,
    0,
    outerR
  );
  grad.addColorStop(0, palette.light);
  grad.addColorStop(0.55, palette.mid);
  grad.addColorStop(1, palette.deep);

  traceStarPath(ctx, outerR, innerR);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.lineWidth = Math.max(1.25, outerR * 0.11);
  ctx.strokeStyle = palette.rim;
  ctx.stroke();

  // Crisp subtle inner shine on top-left facets
  traceStarPath(ctx, outerR * 0.62, innerR * 0.58);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fill();

  ctx.restore();
}

function sampleStarPoints(pts: Point[], spacing: number): Point[] {
  if (!pts.length) return [];
  const out: Point[] = [pts[0]];
  let accum = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const segLen = Math.hypot(b.x - a.x, b.y - a.y);
    if (segLen < 0.01) continue;
    let dist = spacing - accum;
    while (dist <= segLen) {
      const t = dist / segLen;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      dist += spacing;
    }
    accum = segLen - (dist - spacing);
  }
  // Avoid double-stamping start/end on closed loops
  if (out.length > 2) {
    const first = out[0];
    const last = out[out.length - 1];
    if (Math.hypot(last.x - first.x, last.y - first.y) < spacing * 0.6) {
      out.pop();
    }
  }
  return out;
}

function drawEmojiStarStroke(ctx: CanvasRenderingContext2D, s: Stroke): void {
  const starSize = Math.max(26, Math.min(90, 14 + s.width * 2.7));
  const spacing = starSize * 1.14;
  const palette = getStarPalette(s.color);

  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;

  if (s.shape) {
    const polys = getShapePolylines(s);
    let idx = 0;
    for (const poly of polys) {
      const sampled = sampleStarPoints(poly, spacing);
      for (const pt of sampled) {
        drawVectorStarAt(ctx, pt.x, pt.y, starSize, idx++, palette);
      }
    }
  } else {
    const sampled = sampleStarPoints(s.pts, spacing);
    for (let i = 0; i < sampled.length; i++) {
      drawVectorStarAt(ctx, sampled[i].x, sampled[i].y, starSize, i, palette);
    }
  }

  ctx.restore();
}

export function strokePath(ctx: CanvasRenderingContext2D, pts: Point[], sharp = false): void {
  if (!pts.length) return;
  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, Math.max(ctx.lineWidth / 2, 0.5), 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  if (sharp || pts.length === 2) {
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
  } else {
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) / 2;
      const my = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  }
  ctx.stroke();
}

function hexToRgba(hex: string, alpha: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return `rgba(0, 196, 255, ${alpha})`;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

function isDarkInkColor(hex: string): boolean {
  const rgb = hexToRgb(hex);
  if (!rgb) return false;
  const lum = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return lum < 0.45;
}

function normalizeSweep(start: number, end: number): number {
  let diff = (end - start) % (Math.PI * 2);
  if (diff <= 0.001) diff += Math.PI * 2;
  return diff;
}

function drawOutlinedLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fill: string,
  outline: string,
  fontPx: number
): void {
  ctx.save();
  ctx.font = `800 ${fontPx}px 'Plus Jakarta Sans', 'Segoe UI', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.setLineDash([]);
  ctx.lineWidth = Math.max(3, fontPx * 0.24);
  ctx.strokeStyle = outline;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function getTriangleVertices(s: Stroke): [Point, Point, Point] | null {
  const a = s.pts[0];
  const b = s.pts[1] || a;
  if (!a) return null;
  const x1 = Math.min(a.x, b.x);
  const y1 = Math.min(a.y, b.y);
  const x2 = Math.max(a.x, b.x);
  const y2 = Math.max(a.y, b.y);
  const cx = (x1 + x2) / 2;
  if (s.shape === 'rightTri') {
    const basePt = { x: a.x <= b.x ? x1 : x2, y: y2 };
    const topPt = { x: basePt.x, y: y1 };
    const sidePt = { x: a.x <= b.x ? x2 : x1, y: y2 };
    return [topPt, basePt, sidePt];
  }
  if (s.shape === 'tri') {
    return [{ x: cx, y: y1 }, { x: x2, y: y2 }, { x: x1, y: y2 }];
  }
  return null;
}

function drawTriangleOverlays(ctx: CanvasRenderingContext2D, s: Stroke): void {
  const meta = s.triMeta;
  if (!meta || s.erase) return;
  const verts = getTriangleVertices(s);
  if (!verts) return;
  const [A, B, C] = verts;
  const aLen = Math.hypot(B.x - C.x, B.y - C.y);
  const bLen = Math.hypot(A.x - C.x, A.y - C.y);
  const cLen = Math.hypot(A.x - B.x, A.y - B.y);
  if (aLen < 12 || bLen < 12 || cLen < 12) return;

  const darkInk = isDarkInkColor(s.color);
  const outlineBg = darkInk ? 'rgba(255, 255, 255, 0.92)' : 'rgba(11, 14, 20, 0.88)';
  const labelFs = clampFont(Math.round(Math.min(aLen, bLen, cLen) * 0.11), 11, 20);
  const area2 = Math.abs((B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y));

  // Circumcircle
  if (meta.showCircumcircle && area2 > 1) {
    const d = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
    if (Math.abs(d) > 1e-4) {
      const a2 = A.x * A.x + A.y * A.y;
      const b2 = B.x * B.x + B.y * B.y;
      const c2 = C.x * C.x + C.y * C.y;
      const ux = (a2 * (B.y - C.y) + b2 * (C.y - A.y) + c2 * (A.y - B.y)) / d;
      const uy = (a2 * (C.x - B.x) + b2 * (A.x - C.x) + c2 * (B.x - A.x)) / d;
      const cr = Math.hypot(ux - A.x, uy - A.y);
      ctx.save();
      ctx.strokeStyle = darkInk ? '#0284c7' : '#38bdf8';
      ctx.lineWidth = Math.max(1.8, s.width * 0.55);
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.arc(ux, uy, cr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = darkInk ? '#0284c7' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(ux, uy, Math.max(3, s.width * 0.65), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Incircle
  if (meta.showIncircle && area2 > 1) {
    const perim = aLen + bLen + cLen;
    const ix = (aLen * A.x + bLen * B.x + cLen * C.x) / perim;
    const iy = (aLen * A.y + bLen * B.y + cLen * C.y) / perim;
    const ir = area2 / perim;
    ctx.save();
    ctx.strokeStyle = darkInk ? '#059669' : '#10d47a';
    ctx.lineWidth = Math.max(1.8, s.width * 0.6);
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(ix, iy, ir, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = darkInk ? '#059669' : '#10d47a';
    ctx.beginPath();
    ctx.arc(ix, iy, Math.max(3, s.width * 0.65), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Medians
  if (meta.showMedian) {
    const mBC = { x: (B.x + C.x) / 2, y: (B.y + C.y) / 2 };
    const mAC = { x: (A.x + C.x) / 2, y: (A.y + C.y) / 2 };
    const mAB = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
    const gx = (A.x + B.x + C.x) / 3;
    const gy = (A.y + B.y + C.y) / 3;
    ctx.save();
    ctx.strokeStyle = darkInk ? '#7c3aed' : '#c084fc';
    ctx.lineWidth = Math.max(1.6, s.width * 0.5);
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(A.x, A.y); ctx.lineTo(mBC.x, mBC.y);
    ctx.moveTo(B.x, B.y); ctx.lineTo(mAC.x, mAC.y);
    ctx.moveTo(C.x, C.y); ctx.lineTo(mAB.x, mAB.y);
    ctx.stroke();
    ctx.fillStyle = darkInk ? '#7c3aed' : '#d8b4fe';
    ctx.beginPath();
    ctx.arc(gx, gy, Math.max(4, s.width * 0.75), 0, Math.PI * 2);
    ctx.fill();
    drawOutlinedLabel(ctx, 'G', gx + 12, gy - 10, darkInk ? '#7c3aed' : '#e9d5ff', outlineBg, labelFs);
    ctx.restore();
  }

  // Altitude from apex A onto line BC
  if (meta.showAltitude) {
    const vx = C.x - B.x;
    const vy = C.y - B.y;
    const lenSq = vx * vx + vy * vy;
    if (lenSq > 1) {
      const t = ((A.x - B.x) * vx + (A.y - B.y) * vy) / lenSq;
      const fx = B.x + t * vx;
      const fy = B.y + t * vy;
      const altCol = darkInk ? '#d97706' : '#fb923c';
      ctx.save();
      ctx.strokeStyle = altCol;
      ctx.lineWidth = Math.max(1.8, s.width * 0.55);
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(fx, fy);
      ctx.stroke();
      drawOutlinedLabel(ctx, 'h', (A.x + fx) / 2 + 12, (A.y + fy) / 2, altCol, outlineBg, labelFs);
      ctx.restore();
    }
  }

  // Vertex Angles
  if (meta.showAngles) {
    const vertsList: Array<{ p: Point; q: Point; r: Point }> = [
      { p: A, q: B, r: C },
      { p: B, q: A, r: C },
      { p: C, q: A, r: B },
    ];
    const angs = vertsList.map(({ p, q, r }) => {
      const v1x = q.x - p.x;
      const v1y = q.y - p.y;
      const v2x = r.x - p.x;
      const v2y = r.y - p.y;
      const dot = v1x * v2x + v1y * v2y;
      const mag = Math.max(1e-6, Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y));
      return (Math.acos(Math.max(-1, Math.min(1, dot / mag))) * 180) / Math.PI;
    });
    const r0 = Math.round(angs[0]);
    const r1 = Math.round(angs[1]);
    const r2 = Math.max(1, 180 - r0 - r1);
    const rounded = [r0, r1, r2];
    const centroid = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };
    const angCol = darkInk ? '#e11d48' : '#fda4af';

    vertsList.forEach(({ p, q, r }, idx) => {
      const a1 = Math.atan2(q.y - p.y, q.x - p.x);
      const a2 = Math.atan2(r.y - p.y, r.x - p.x);
      const arcR = Math.min(26, Math.max(14, Math.min(aLen, bLen, cLen) * 0.16));
      let diff = (a2 - a1) % (Math.PI * 2);
      if (diff < 0) diff += Math.PI * 2;
      const ccw = diff > Math.PI;

      ctx.save();
      ctx.strokeStyle = angCol;
      ctx.lineWidth = Math.max(1.5, s.width * 0.5);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, arcR, a1, a2, ccw);
      ctx.stroke();
      const dirLen = Math.max(1, Math.hypot(centroid.x - p.x, centroid.y - p.y));
      const lx = p.x + ((centroid.x - p.x) / dirLen) * (arcR + 14);
      const ly = p.y + ((centroid.y - p.y) / dirLen) * (arcR + 14);
      drawOutlinedLabel(ctx, `${rounded[idx]}°`, lx, ly, angCol, outlineBg, Math.max(11, labelFs - 1));
      ctx.restore();
    });
  }
}

export function drawShapeStroke(ctx: CanvasRenderingContext2D, s: Stroke): void {
  const a = s.pts[0];
  const b = s.pts[1] || a;
  if (!a) return;

  const hasFill = !s.erase && typeof s.fillAlpha === 'number' && s.fillAlpha > 0;
  const fillCol = hasFill ? hexToRgba(s.color, s.fillAlpha!) : '';

  if (s.shape === 'rect') {
    ctx.beginPath();
    ctx.rect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    if (hasFill) {
      ctx.save();
      ctx.fillStyle = fillCol;
      ctx.fill();
      ctx.restore();
    }
    ctx.stroke();
    return;
  }

  if (s.shape === 'oval') {
    const cx = (a.x + b.x) / 2;
    const cy = (a.y + b.y) / 2;
    const rx = Math.max(2, Math.abs(b.x - a.x) / 2);
    const ry = Math.max(2, Math.abs(b.y - a.y) / 2);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    if (hasFill) {
      ctx.save();
      ctx.fillStyle = fillCol;
      ctx.fill();
      ctx.restore();
    }
    ctx.stroke();
    return;
  }

  if (s.shape === 'dashedLine') {
    ctx.save();
    ctx.setLineDash([Math.max(9, s.width * 2.4), Math.max(7, s.width * 2.1)]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (s.shape === 'circle') {
    const r = Math.max(Math.hypot(b.x - a.x, b.y - a.y), 1);
    const meta = s.circleMeta;

    if (hasFill) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(a.x, a.y, r, 0, Math.PI * 2);
      ctx.fillStyle = fillCol;
      ctx.fill();
      ctx.restore();
    }

    if (meta && !s.erase) {
      const darkInk = isDarkInkColor(s.color);
      const outlineBg = darkInk ? 'rgba(255, 255, 255, 0.92)' : 'rgba(11, 14, 20, 0.88)';
      const sectorFill = darkInk ? 'rgba(2, 132, 199, 0.22)' : hexToRgba(s.color, 0.2);
      const sectorAccent = darkInk ? '#0284c7' : '#00c4ff';
      const segmentAccent = darkInk ? '#d97706' : '#facc15';
      const circumAccent = darkInk ? '#059669' : '#10d47a';
      const tangentAccent = darkInk ? '#ea580c' : '#fb923c';
      const chordAccent = darkInk ? '#0891b2' : '#38bdf8';
      const arcAccent = darkInk ? '#db2777' : '#f472b6';
      const secantAccent = darkInk ? '#2563eb' : '#60a5fa';
      const concentricAccent = darkInk ? '#0d9488' : '#2dd4bf';
      const inscribedAccent = darkInk ? '#16a34a' : '#4ade80';
      const labelFs = clampFont(Math.round(r * 0.14), 13, 24);

      // 0A. Pie Split (Equal Sectors)
      if (meta.pieParts && meta.pieParts >= 2) {
        const parts = meta.pieParts;
        const step = (Math.PI * 2) / parts;
        const startOff = -Math.PI / 2;
        ctx.save();
        ctx.setLineDash([]);
        for (let i = 0; i < parts; i++) {
          const sa = startOff + i * step;
          const ea = sa + step;
          if (i % 2 === 0) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.arc(a.x, a.y, r, sa, ea, false);
            ctx.closePath();
            ctx.fillStyle = darkInk ? 'rgba(2, 132, 199, 0.13)' : 'rgba(0, 196, 255, 0.12)';
            ctx.fill();
          }
          ctx.strokeStyle = darkInk ? 'rgba(15, 23, 42, 0.48)' : 'rgba(255, 255, 255, 0.45)';
          ctx.lineWidth = Math.max(1.4, s.width * 0.45);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(a.x + Math.cos(sa) * r, a.y + Math.sin(sa) * r);
          ctx.stroke();
        }
        if (r >= 48) {
          const midA = startOff + step / 2;
          const lblR = r * 0.62;
          drawOutlinedLabel(
            ctx,
            `${Math.round(360 / parts)}° (1/${parts})`,
            a.x + Math.cos(midA) * lblR,
            a.y + Math.sin(midA) * lblR,
            sectorAccent,
            outlineBg,
            Math.max(11, labelFs - 2)
          );
        }
        ctx.restore();
      }

      // 0B. Concentric Ring (Annulus)
      if (meta.showConcentric) {
        const ratio = Math.min(0.88, Math.max(0.2, meta.concentricRatio ?? 0.58));
        const innerR = r * ratio;
        ctx.save();
        ctx.beginPath();
        ctx.arc(a.x, a.y, r, 0, Math.PI * 2, false);
        ctx.arc(a.x, a.y, innerR, 0, Math.PI * 2, true);
        ctx.fillStyle = darkInk ? 'rgba(13, 148, 136, 0.16)' : 'rgba(45, 212, 191, 0.16)';
        ctx.fill('evenodd');

        ctx.strokeStyle = concentricAccent;
        ctx.lineWidth = Math.max(2, s.width * 0.75);
        ctx.setLineDash([7, 4]);
        ctx.beginPath();
        ctx.arc(a.x, a.y, innerR, 0, Math.PI * 2);
        ctx.stroke();

        // Inner radius indicator along 0 deg
        ctx.setLineDash([]);
        ctx.lineWidth = Math.max(1.5, s.width * 0.5);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(a.x + innerR, a.y);
        ctx.stroke();

        if (r >= 44) {
          drawOutlinedLabel(
            ctx,
            `r₁=${Math.round(innerR)}`,
            a.x + innerR * 0.55,
            a.y - 12,
            concentricAccent,
            outlineBg,
            Math.max(11, labelFs - 2)
          );
          drawOutlinedLabel(
            ctx,
            'Ring: π(R² − r²)',
            a.x,
            a.y + (r + innerR) * 0.5,
            concentricAccent,
            outlineBg,
            Math.max(11, labelFs - 2)
          );
        }
        ctx.restore();
      }

      // 0C. Quadrants / Unit Circle Axes
      if (meta.showQuadrants) {
        const ext = r + Math.max(18, s.width * 3);
        const axCol = darkInk ? 'rgba(15, 23, 42, 0.58)' : 'rgba(226, 232, 240, 0.62)';
        ctx.save();
        ctx.strokeStyle = axCol;
        ctx.lineWidth = Math.max(1.4, s.width * 0.45);
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(a.x - ext, a.y);
        ctx.lineTo(a.x + ext, a.y);
        ctx.moveTo(a.x, a.y - ext);
        ctx.lineTo(a.x, a.y + ext);
        ctx.stroke();
        if (r >= 45) {
          const fsQ = Math.max(11, labelFs - 3);
          const qCol = darkInk ? '#334155' : '#94a3b8';
          drawOutlinedLabel(ctx, '0°', a.x + r + 16, a.y - 12, qCol, outlineBg, fsQ);
          drawOutlinedLabel(ctx, '90°', a.x + 18, a.y - r - 12, qCol, outlineBg, fsQ);
          drawOutlinedLabel(ctx, '180°', a.x - r - 20, a.y - 12, qCol, outlineBg, fsQ);
          drawOutlinedLabel(ctx, '270°', a.x + 20, a.y + r + 14, qCol, outlineBg, fsQ);
          if (r >= 70) {
            const qOff = r * 0.44;
            drawOutlinedLabel(ctx, 'I', a.x + qOff, a.y - qOff, qCol, outlineBg, fsQ);
            drawOutlinedLabel(ctx, 'II', a.x - qOff, a.y - qOff, qCol, outlineBg, fsQ);
            drawOutlinedLabel(ctx, 'III', a.x - qOff, a.y + qOff, qCol, outlineBg, fsQ);
            drawOutlinedLabel(ctx, 'IV', a.x + qOff, a.y + qOff, qCol, outlineBg, fsQ);
          }
        }
        ctx.restore();
      }

      // 1. Sector
      if (meta.showSector) {
        const sA = meta.sectorStart ?? -Math.PI / 3;
        const eA = meta.sectorEnd ?? Math.PI / 6;
        const sweep = normalizeSweep(sA, eA);
        ctx.save();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.arc(a.x, a.y, r, sA, sA + sweep, false);
        ctx.closePath();
        ctx.fillStyle = sectorFill;
        ctx.fill();

        ctx.strokeStyle = sectorAccent;
        ctx.lineWidth = Math.max(2, s.width * 0.65);
        ctx.beginPath();
        ctx.moveTo(a.x + Math.cos(sA) * r, a.y + Math.sin(sA) * r);
        ctx.lineTo(a.x, a.y);
        ctx.lineTo(a.x + Math.cos(sA + sweep) * r, a.y + Math.sin(sA + sweep) * r);
        ctx.stroke();

        if (r >= 44) {
          ctx.beginPath();
          ctx.arc(a.x, a.y, Math.min(r * 0.34, 42), sA, sA + sweep, false);
          ctx.lineWidth = Math.max(1.5, s.width * 0.45);
          ctx.stroke();
          const deg = Math.round((sweep * 180) / Math.PI);
          const midA = sA + sweep / 2;
          const lblR = Math.max(28, Math.min(r * 0.56, r - 22));
          drawOutlinedLabel(
            ctx,
            `${deg}°`,
            a.x + Math.cos(midA) * lblR,
            a.y + Math.sin(midA) * lblR,
            sectorAccent,
            outlineBg,
            labelFs
          );
        }
        ctx.restore();
      }

      // 2. Segment
      if (meta.showSegment) {
        const sgA = meta.segmentStart ?? Math.PI * 0.18;
        const sgB = meta.segmentEnd ?? Math.PI * 0.82;
        const sweep = normalizeSweep(sgA, sgB);
        const p1 = { x: a.x + Math.cos(sgA) * r, y: a.y + Math.sin(sgA) * r };
        const p2 = { x: a.x + Math.cos(sgA + sweep) * r, y: a.y + Math.sin(sgA + sweep) * r };

        ctx.save();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(a.x, a.y, r, sgA, sgA + sweep, false);
        ctx.closePath();
        ctx.fillStyle = darkInk ? 'rgba(217, 119, 6, 0.24)' : 'rgba(250, 204, 21, 0.24)';
        ctx.fill();

        ctx.strokeStyle = segmentAccent;
        ctx.lineWidth = Math.max(2.2, s.width * 0.72);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        if (r >= 52) {
          const midA = sgA + sweep / 2;
          const chordMidX = (p1.x + p2.x) / 2;
          const chordMidY = (p1.y + p2.y) / 2;
          const arcMidX = a.x + Math.cos(midA) * r;
          const arcMidY = a.y + Math.sin(midA) * r;
          const lblX = (chordMidX + arcMidX) / 2;
          const lblY = (chordMidY + arcMidY) / 2;
          drawOutlinedLabel(
            ctx,
            'Segment',
            lblX,
            lblY,
            segmentAccent,
            outlineBg,
            Math.max(12, labelFs - 2)
          );
        }
        ctx.restore();
      }

      // 3. Circumference
      if (meta.showCircumference) {
        const outerR = r + Math.max(6, s.width * 0.95);
        ctx.save();
        ctx.strokeStyle = circumAccent;
        ctx.lineWidth = Math.max(2, s.width * 0.6);
        ctx.setLineDash([10, 7]);
        ctx.beginPath();
        ctx.arc(a.x, a.y, outerR, 0, Math.PI * 2);
        ctx.stroke();
        drawOutlinedLabel(
          ctx,
          'C = 2πr',
          a.x,
          a.y - outerR - Math.max(13, labelFs * 0.8),
          circumAccent,
          outlineBg,
          labelFs
        );
        ctx.restore();
      }

      // 4. Chord + Perpendicular Bisector from Center
      if (meta.showChord) {
        const cA = meta.chordStart ?? Math.PI * 0.68;
        const cB = meta.chordEnd ?? Math.PI * 1.18;
        const p1 = { x: a.x + Math.cos(cA) * r, y: a.y + Math.sin(cA) * r };
        const p2 = { x: a.x + Math.cos(cB) * r, y: a.y + Math.sin(cB) * r };
        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2;
        const chLen = Math.hypot(p2.x - p1.x, p2.y - p1.y);

        ctx.save();
        ctx.setLineDash([]);
        ctx.strokeStyle = chordAccent;
        ctx.lineWidth = Math.max(2.3, s.width * 0.78);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        // Center to midpoint perpendicular
        const omDist = Math.hypot(mx - a.x, my - a.y);
        if (omDist > 6 && chLen > 8) {
          ctx.setLineDash([5, 4]);
          ctx.lineWidth = Math.max(1.5, s.width * 0.45);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(mx, my);
          ctx.stroke();

          // Right-angle square at chord midpoint M
          const ux = (p2.x - p1.x) / chLen;
          const uy = (p2.y - p1.y) / chLen;
          const vx = (a.x - mx) / omDist;
          const vy = (a.y - my) / omDist;
          const sq = Math.min(12, Math.max(7, r * 0.12));
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(mx + ux * sq, my + uy * sq);
          ctx.lineTo(mx + ux * sq + vx * sq, my + uy * sq + vy * sq);
          ctx.lineTo(mx + vx * sq, my + vy * sq);
          ctx.stroke();
        }

        if (r >= 42) {
          const outLen = Math.max(1, Math.hypot(mx - a.x, my - a.y));
          const ox = outLen > 1 ? (mx - a.x) / outLen : 0;
          const oy = outLen > 1 ? (my - a.y) / outLen : 1;
          drawOutlinedLabel(
            ctx,
            'Chord (⊥)',
            mx + ox * 16,
            my + oy * 16,
            chordAccent,
            outlineBg,
            Math.max(11, labelFs - 2)
          );
        }
        ctx.restore();
      }

      // 5. Arc (Highlighted Outer Arc)
      if (meta.showArc) {
        const aS = meta.arcStart ?? -Math.PI * 0.85;
        const aE = meta.arcEnd ?? -Math.PI * 0.4;
        const sweep = normalizeSweep(aS, aE);
        const arcR = r + Math.max(3, s.width * 0.6);
        const midA = aS + sweep / 2;
        const deg = Math.round((sweep * 180) / Math.PI);

        ctx.save();
        ctx.strokeStyle = arcAccent;
        ctx.lineWidth = Math.max(3.8, s.width * 1.15);
        ctx.lineCap = 'round';
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(a.x, a.y, arcR, aS, aS + sweep, false);
        ctx.stroke();

        // End tick dots
        [aS, aS + sweep].forEach((ang) => {
          ctx.fillStyle = arcAccent;
          ctx.beginPath();
          ctx.arc(a.x + Math.cos(ang) * arcR, a.y + Math.sin(ang) * arcR, Math.max(3.5, s.width * 0.8), 0, Math.PI * 2);
          ctx.fill();
        });

        drawOutlinedLabel(
          ctx,
          `Arc ${deg}°`,
          a.x + Math.cos(midA) * (arcR + 18),
          a.y + Math.sin(midA) * (arcR + 18),
          arcAccent,
          outlineBg,
          Math.max(11, labelFs - 2)
        );
        ctx.restore();
      }

      // 6. Secant Line (Cuts 2 points & extends outside)
      if (meta.showSecant) {
        const scA = meta.secantStart ?? -Math.PI * 0.92;
        const scB = meta.secantEnd ?? -Math.PI * 0.12;
        const q1 = { x: a.x + Math.cos(scA) * r, y: a.y + Math.sin(scA) * r };
        const q2 = { x: a.x + Math.cos(scB) * r, y: a.y + Math.sin(scB) * r };
        const dx = q2.x - q1.x;
        const dy = q2.y - q1.y;
        const len = Math.hypot(dx, dy);
        const ux = len > 2 ? dx / len : 1;
        const uy = len > 2 ? dy / len : 0;
        const ext = Math.max(44, r * 0.42);
        const e1 = { x: q1.x - ux * ext, y: q1.y - uy * ext };
        const e2 = { x: q2.x + ux * ext, y: q2.y + uy * ext };

        ctx.save();
        ctx.strokeStyle = secantAccent;
        ctx.lineWidth = Math.max(2.3, s.width * 0.78);
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(e1.x, e1.y);
        ctx.lineTo(e2.x, e2.y);
        ctx.stroke();

        // Intersection dots
        [q1, q2].forEach((pt) => {
          ctx.fillStyle = secantAccent;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, Math.max(3.5, s.width * 0.8), 0, Math.PI * 2);
          ctx.fill();
        });

        drawOutlinedLabel(
          ctx,
          'Secant',
          e2.x + ux * 6,
          e2.y + uy * 6 - 12,
          secantAccent,
          outlineBg,
          Math.max(11, labelFs - 2)
        );
        ctx.restore();
      }

      // 7. Inscribed Angle Theorem (∠AOB = 2∠APB)
      if (meta.showInscribed) {
        const iA = meta.inscribedA ?? Math.PI * 0.72;
        const iB = meta.inscribedB ?? Math.PI * 0.22;
        const iP = meta.inscribedP ?? -Math.PI * 0.55;
        const pA = { x: a.x + Math.cos(iA) * r, y: a.y + Math.sin(iA) * r };
        const pB = { x: a.x + Math.cos(iB) * r, y: a.y + Math.sin(iB) * r };
        const pP = { x: a.x + Math.cos(iP) * r, y: a.y + Math.sin(iP) * r };

        const vPA = { x: pA.x - pP.x, y: pA.y - pP.y };
        const vPB = { x: pB.x - pP.x, y: pB.y - pP.y };
        const lenPA = Math.max(1, Math.hypot(vPA.x, vPA.y));
        const lenPB = Math.max(1, Math.hypot(vPB.x, vPB.y));
        const cosP = Math.max(-1, Math.min(1, (vPA.x * vPB.x + vPA.y * vPB.y) / (lenPA * lenPB)));
        const angP = (Math.acos(cosP) * 180) / Math.PI;
        const pDeg = Math.round(angP);
        const oDeg = Math.round(angP * 2);

        ctx.save();
        // Central radii OA, OB
        ctx.strokeStyle = inscribedAccent;
        ctx.lineWidth = Math.max(1.8, s.width * 0.55);
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(a.x, a.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.stroke();

        // Inscribed chords PA, PB
        const rimCol = darkInk ? '#e11d48' : '#fb7185';
        ctx.setLineDash([]);
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = Math.max(2.2, s.width * 0.72);
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(pP.x, pP.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.stroke();

        // Central angle arc at O
        const sweepAB = normalizeSweep(iA, iB);
        const ccwCentral = sweepAB > Math.PI;
        const arcCenterR = Math.min(r * 0.28, 32);
        ctx.strokeStyle = inscribedAccent;
        ctx.lineWidth = Math.max(1.5, s.width * 0.45);
        ctx.beginPath();
        ctx.arc(a.x, a.y, arcCenterR, iA, iB, ccwCentral);
        ctx.stroke();

        // Inscribed angle arc at P
        const angPA = Math.atan2(vPA.y, vPA.x);
        const angPB = Math.atan2(vPB.y, vPB.x);
        let swP = (angPB - angPA) % (Math.PI * 2);
        if (swP < 0) swP += Math.PI * 2;
        const ccwP = swP > Math.PI;
        const arcPR = Math.min(r * 0.24, 26);
        ctx.strokeStyle = rimCol;
        ctx.beginPath();
        ctx.arc(pP.x, pP.y, arcPR, angPA, angPB, ccwP);
        ctx.stroke();

        if (r >= 44) {
          const midPA = ccwP ? angPA - (Math.PI * 2 - swP) / 2 : angPA + swP / 2;
          drawOutlinedLabel(
            ctx,
            `θ=${pDeg}°`,
            pP.x + Math.cos(midPA) * (arcPR + 16),
            pP.y + Math.sin(midPA) * (arcPR + 16),
            rimCol,
            outlineBg,
            Math.max(11, labelFs - 2)
          );
          const midOA = ccwCentral ? iA - (Math.PI * 2 - sweepAB) / 2 : iA + sweepAB / 2;
          drawOutlinedLabel(
            ctx,
            `2θ=${oDeg}°`,
            a.x + Math.cos(midOA) * (arcCenterR + 18),
            a.y + Math.sin(midOA) * (arcCenterR + 18),
            inscribedAccent,
            outlineBg,
            Math.max(11, labelFs - 2)
          );
          drawOutlinedLabel(ctx, 'A', pA.x + Math.cos(iA) * 14, pA.y + Math.sin(iA) * 14, inscribedAccent, outlineBg, Math.max(11, labelFs - 3));
          drawOutlinedLabel(ctx, 'B', pB.x + Math.cos(iB) * 14, pB.y + Math.sin(iB) * 14, inscribedAccent, outlineBg, Math.max(11, labelFs - 3));
          drawOutlinedLabel(ctx, 'P', pP.x + Math.cos(iP) * 16, pP.y + Math.sin(iP) * 16, rimCol, outlineBg, Math.max(11, labelFs - 3));
        }
        ctx.restore();
      }

      // 8. Diameter
      if (meta.showDiameter) {
        const dAng = meta.showRadius ? (meta.radiusAngle ?? -Math.PI / 6) + Math.PI / 2 : 0;
        const dx = Math.cos(dAng) * r;
        const dy = Math.sin(dAng) * r;
        ctx.save();
        ctx.strokeStyle = darkInk ? '#7c3aed' : '#c084fc';
        ctx.lineWidth = Math.max(2, s.width * 0.65);
        ctx.setLineDash([8, 5]);
        ctx.beginPath();
        ctx.moveTo(a.x - dx, a.y - dy);
        ctx.lineTo(a.x + dx, a.y + dy);
        ctx.stroke();
        if (r >= 40) {
          const nx = -Math.sin(dAng);
          const ny = Math.cos(dAng);
          drawOutlinedLabel(
            ctx,
            'd = 2r',
            a.x - dx * 0.48 + nx * 16,
            a.y - dy * 0.48 + ny * 16,
            darkInk ? '#7c3aed' : '#d8b4fe',
            outlineBg,
            Math.max(12, labelFs - 1)
          );
        }
        ctx.restore();
      }

      // 9. Radius
      if (meta.showRadius) {
        const rAng = meta.radiusAngle ?? -Math.PI / 6;
        const ex = a.x + Math.cos(rAng) * r;
        const ey = a.y + Math.sin(rAng) * r;
        ctx.save();
        ctx.setLineDash([]);
        ctx.strokeStyle = darkInk ? '#e11d48' : '#fb7185';
        ctx.lineWidth = Math.max(2.2, s.width * 0.72);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        if (r >= 34) {
          const nx = -Math.sin(rAng);
          const ny = Math.cos(rAng);
          drawOutlinedLabel(
            ctx,
            'r',
            a.x + Math.cos(rAng) * (r * 0.54) + nx * 14,
            a.y + Math.sin(rAng) * (r * 0.54) + ny * 14,
            darkInk ? '#e11d48' : '#fda4af',
            outlineBg,
            labelFs + 1
          );
        }
        ctx.restore();
      }

      // 10. Tangent
      if (meta.showTangent) {
        const tAng = meta.tangentAngle ?? Math.PI * 0.25;
        const ux = Math.cos(tAng);
        const uy = Math.sin(tAng);
        const tx = -uy;
        const ty = ux;
        const px = a.x + ux * r;
        const py = a.y + uy * r;
        const tHalf = Math.max(68, r * 0.95);
        ctx.save();
        // Perpendicular radius guide to contact point
        ctx.strokeStyle = tangentAccent;
        ctx.lineWidth = Math.max(1.5, s.width * 0.45);
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(px, py);
        ctx.stroke();

        // Main Tangent line
        ctx.setLineDash([]);
        ctx.lineWidth = Math.max(2.4, s.width * 0.78);
        ctx.beginPath();
        ctx.moveTo(px - tx * tHalf, py - ty * tHalf);
        ctx.lineTo(px + tx * tHalf, py + ty * tHalf);
        ctx.stroke();

        // 90° right-angle marker at point of tangency
        if (r >= 36) {
          const sq = Math.min(14, Math.max(8, r * 0.14));
          ctx.lineWidth = Math.max(1.4, s.width * 0.45);
          ctx.beginPath();
          ctx.moveTo(px - ux * sq, py - uy * sq);
          ctx.lineTo(px - ux * sq + tx * sq, py - uy * sq + ty * sq);
          ctx.lineTo(px + tx * sq, py + ty * sq);
          ctx.stroke();

          drawOutlinedLabel(
            ctx,
            'Tangent (90°)',
            px + ux * 22 + tx * 20,
            py + uy * 22 + ty * 20,
            tangentAccent,
            outlineBg,
            Math.max(12, labelFs - 2)
          );
        }
        ctx.restore();
      }

      // 11. Live Formula Card Overlay
      if (meta.showFormulas) {
        const lines: string[] = [`Area = πr²   |   Circumference = 2πr`];
        if (meta.showSector) {
          const sA = meta.sectorStart ?? -Math.PI / 3;
          const eA = meta.sectorEnd ?? Math.PI / 6;
          const deg = Math.round((normalizeSweep(sA, eA) * 180) / Math.PI);
          lines.push(`Sector (${deg}°) = (${deg}/360)·πr²   |   Arc = (${deg}/360)·2πr`);
        } else if (meta.showConcentric) {
          lines.push(`Ring Area = π(R² − r₁²)   |   Outer R = ${Math.round(r)}`);
        }
        ctx.save();
        const cardFs = Math.max(12, Math.min(15, labelFs - 1));
        ctx.font = `700 ${cardFs}px Inter, system-ui, sans-serif`;
        const maxW = Math.max(...lines.map((l) => ctx.measureText(l).width));
        const padX = 12;
        const padY = 8;
        const lineH = cardFs + 6;
        const cw = maxW + padX * 2;
        const ch = lines.length * lineH + padY * 2 - 4;
        const cx = a.x - cw / 2;
        const cy = a.y + r + (meta.showQuadrants ? 28 : 16);
        ctx.fillStyle = darkInk ? 'rgba(255, 255, 255, 0.94)' : 'rgba(13, 18, 29, 0.92)';
        ctx.strokeStyle = darkInk ? 'rgba(15, 23, 42, 0.25)' : 'rgba(0, 196, 255, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(cx, cy, cw, ch, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = darkInk ? '#0f172a' : '#7fe3ff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        lines.forEach((line, idx) => {
          ctx.fillText(line, a.x, cy + padY + idx * lineH);
        });
        ctx.restore();
      }
    }

    ctx.beginPath();
    ctx.arc(a.x, a.y, r, 0, Math.PI * 2);
    ctx.stroke();

    if (
      meta &&
      !s.erase &&
      (meta.showRadius ||
        meta.showDiameter ||
        meta.showSector ||
        meta.showSegment ||
        meta.showCircumference ||
        meta.showTangent ||
        meta.showChord ||
        meta.showArc ||
        meta.showSecant ||
        meta.showInscribed ||
        meta.showConcentric ||
        meta.showQuadrants ||
        meta.showFormulas ||
        (meta.pieParts && meta.pieParts >= 2))
    ) {
      ctx.save();
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(a.x, a.y, Math.max(3.5, s.width * 0.85), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return;
  }

  const polys = buildShapeGeometry(s);
  if (
    hasFill &&
    polys.length > 0 &&
    (s.shape === 'tri' ||
      s.shape === 'rightTri' ||
      s.shape === 'cube3d' ||
      s.shape === 'cylinder3d' ||
      s.shape === 'cone3d' ||
      s.shape === 'benzene')
  ) {
    ctx.save();
    ctx.fillStyle = fillCol;
    const p0 = polys[0];
    if (p0.length > 2) {
      ctx.beginPath();
      ctx.moveTo(p0[0].x, p0[0].y);
      for (let i = 1; i < p0.length; i++) ctx.lineTo(p0[i].x, p0[i].y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.beginPath();
  for (const poly of polys) {
    if (!poly.length) continue;
    ctx.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < poly.length; i++) {
      ctx.lineTo(poly[i].x, poly[i].y);
    }
  }
  ctx.stroke();

  if (s.shape === 'rightTri') {
    const x1 = Math.min(a.x, b.x);
    const y1 = Math.min(a.y, b.y);
    const x2 = Math.max(a.x, b.x);
    const y2 = Math.max(a.y, b.y);
    const w = x2 - x1;
    const h = y2 - y1;
    const sq = Math.min(18, Math.max(7, Math.min(w, h) * 0.16));
    if (w > 24 && h > 24) {
      const dirX = a.x <= b.x ? 1 : -1;
      const cornerX = a.x <= b.x ? x1 : x2;
      ctx.save();
      ctx.lineWidth = Math.max(1.5, s.width * 0.6);
      ctx.beginPath();
      ctx.moveTo(cornerX, y2 - sq);
      ctx.lineTo(cornerX + dirX * sq, y2 - sq);
      ctx.lineTo(cornerX + dirX * sq, y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  if (s.shape === 'tri' || s.shape === 'rightTri') {
    drawTriangleOverlays(ctx, s);
  }

  if (s.shape === 'axesNum') {
    const x1 = Math.min(a.x, b.x);
    const y1 = Math.min(a.y, b.y);
    const w = Math.abs(b.x - a.x);
    const h = Math.abs(b.y - a.y);
    if (w > 90 && h > 90) {
      const cx = x1 + w / 2;
      const cy = y1 + h / 2;
      const fs = Math.max(12, Math.min(20, Math.round(Math.min(w, h) * 0.065)));
      ctx.font = `700 ${fs}px 'Plus Jakarta Sans', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('O', cx - fs * 0.7, cy + 4);
      const labels: Array<[number, string]> = [
        [-0.66, '-2'],
        [-0.33, '-1'],
        [0.33, '1'],
        [0.66, '2'],
      ];
      for (const [frac, txt] of labels) {
        ctx.fillText(txt, cx + frac * (w / 2), cy + 10);
      }
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (const [frac, txt] of labels) {
        ctx.fillText(txt, cx - 10, cy - frac * (h / 2));
      }
    }
  }
}

export function drawOneStroke(ctx: CanvasRenderingContext2D, s: Stroke): void {
  if (!s.pts || !s.pts.length) return;
  if (s.brush === 'emojiStar' && !s.erase) {
    drawEmojiStarStroke(ctx, s);
    return;
  }
  if (s.brush === 'calligraphy' && !s.erase && !s.shape) {
    drawCalligraphyStroke(ctx, s);
    return;
  }
  if (s.brush === 'pulseFade' && !s.erase && !s.shape) {
    drawPulseFadeStroke(ctx, s, 0, 4200);
    return;
  }
  ctx.save();
  applyBrushStyle(ctx, s);
  if (s.shape) {
    drawShapeStroke(ctx, s);
    ctx.restore();
    return;
  }
  strokePath(ctx, s.pts, !!s.sharp);
  ctx.restore();
}

export function drawStrokes(
  ctx: CanvasRenderingContext2D,
  strokes: Stroke[],
  sx: number,
  sy: number,
  ox = 0,
  oy = 0
): void {
  if (!strokes || !strokes.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < strokes.length; i++) {
    ctx.setTransform(sx, 0, 0, sy, ox, oy);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
    drawOneStroke(ctx, strokes[i]);
  }
  ctx.restore();
}

export function liveSegment(
  ctx: CanvasRenderingContext2D,
  s: Stroke,
  scaleX: number,
  scaleY: number,
  liveOverlayCtx?: CanvasRenderingContext2D,
  ox = 0,
  oy = 0
): void {
  if ((s.brush === 'emojiStar' || s.brush === 'calligraphy') && !s.erase) {
    // Redraw clean variable-width ink or non-overlapping star stamps on liveOverlayCtx
    const target = liveOverlayCtx || ctx;
    if (liveOverlayCtx) {
      liveOverlayCtx.setTransform(1, 0, 0, 1, 0, 0);
      liveOverlayCtx.clearRect(0, 0, liveOverlayCtx.canvas.width, liveOverlayCtx.canvas.height);
    }
    target.setTransform(scaleX, 0, 0, scaleY, ox, oy);
    if (s.brush === 'emojiStar') drawEmojiStarStroke(target, s);
    else drawCalligraphyStroke(target, s, true);
    return;
  }

  ctx.setTransform(scaleX, 0, 0, scaleY, ox, oy);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const pts = s.pts;
  const n = pts.length;
  if (!n) return;

  ctx.save();
  applyBrushStyle(ctx, s);
  if (n === 1) {
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, Math.max(s.width / 2, 0.5), 0, Math.PI * 2);
    ctx.fill();
  } else if (n === 2) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    ctx.stroke();
  } else {
    const p0 = pts[n - 3];
    const p1 = pts[n - 2];
    const p2 = pts[n - 1];
    const m1 = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 };
    const m2 = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
    ctx.beginPath();
    ctx.moveTo(m1.x, m1.y);
    ctx.quadraticCurveTo(p1.x, p1.y, m2.x, m2.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
  ctx.restore();
}

// Matches CSS white-space: pre-wrap + overflow-wrap: break-word
export function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  const safeMaxW = Math.max(20, maxW);

  text.split('\n').forEach((par) => {
    if (par === '') {
      out.push('');
      return;
    }
    const tokens = par.split(/(\s+)/);
    let line = '';
    for (const tok of tokens) {
      if (!tok) continue;
      const test = line + tok;
      if (ctx.measureText(test).width <= safeMaxW) {
        line = test;
      } else {
        if (line.trim().length > 0) {
          out.push(line.replace(/\s+$/, ''));
          line = tok.replace(/^\s+/, '');
        }
        if (ctx.measureText(line).width > safeMaxW) {
          let chunk = '';
          for (const ch of line) {
            if (ctx.measureText(chunk + ch).width > safeMaxW && chunk) {
              out.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          line = chunk;
        }
      }
    }
    out.push(line);
  });
  return out;
}

export function drawTextsToCtx(
  ctx: CanvasRenderingContext2D,
  p: PageData,
  W: number,
  H: number
): void {
  if (!p.texts || !p.texts.length) return;
  const sx = W / p.boardW;
  const sy = H / p.boardH;
  ctx.save();
  ctx.textBaseline = 'top';
  p.texts.forEach((t) => {
    const fs = t.size * sy;
    ctx.font = `600 ${fs}px 'Plus Jakarta Sans', 'Segoe UI', sans-serif`;
    ctx.fillStyle = t.color;
    const maxW = Math.max(60 * sx, (p.boardW - t.x) * sx);
    const lines = wrapText(ctx, t.text, maxW);
    lines.forEach((ln, i) => ctx.fillText(ln, t.x * sx, t.y * sy + i * fs * 1.25));
  });
  ctx.restore();
}

export function loadImageElement(src: string, cache: Map<string, HTMLImageElement>): Promise<HTMLImageElement | null> {
  const existing = cache.get(src);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve) => {
    const img = existing || new Image();
    img.onload = () => {
      cache.set(src, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    if (!existing) {
      img.src = src;
      cache.set(src, img);
    } else if (existing.complete) {
      resolve(existing.naturalWidth > 0 ? existing : null);
    }
  });
}

export interface ContentBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  hasContent: boolean;
}

export function getPageContentBounds(p: PageData): ContentBounds {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let hasContent = false;

  for (const s of p.strokes) {
    if (s.erase) continue;
    const pad = s.brush === 'emojiStar' ? Math.max(24, Math.min(60, 12 + s.width * 1.8)) : Math.max(8, s.width);
    const pts = s.shape ? getShapePolylines(s).flat() : s.pts;
    for (const pt of pts) {
      hasContent = true;
      if (pt.x - pad < minX) minX = pt.x - pad;
      if (pt.y - pad < minY) minY = pt.y - pad;
      if (pt.x + pad > maxX) maxX = pt.x + pad;
      if (pt.y + pad > maxY) maxY = pt.y + pad;
    }
  }
  for (const im of p.images) {
    hasContent = true;
    minX = Math.min(minX, im.x);
    minY = Math.min(minY, im.y);
    maxX = Math.max(maxX, im.x + im.w);
    maxY = Math.max(maxY, im.y + im.h);
  }
  for (const t of p.texts) {
    hasContent = true;
    const estW = Math.max(120, Math.min(800, t.text.length * t.size * 0.6));
    const estH = Math.max(t.size * 1.4, t.text.split('\n').length * t.size * 1.3);
    minX = Math.min(minX, t.x);
    minY = Math.min(minY, t.y);
    maxX = Math.max(maxX, t.x + estW);
    maxY = Math.max(maxY, t.y + estH);
  }

  if (!hasContent) {
    return { minX: 0, minY: 0, maxX: p.boardW, maxY: p.boardH, hasContent: false };
  }
  return { minX, minY, maxX, maxY, hasContent: true };
}

function mapInkForLightPrint(hex: string, isHighlighter = false): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return '#0f172a';
  const lum = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  if (lum > 0.85 && !isHighlighter) return '#0f172a';
  if (isHighlighter) return hex;
  // Darken very bright pastel/yellow/cyan colors slightly for crisp contrast on white printer paper
  if (lum > 0.66) {
    return darkenHex(hex, 0.32);
  }
  return hex;
}

export async function renderRegionBitmap(
  p: PageData,
  region: { x: number; y: number; w: number; h: number },
  W: number,
  imgCache: Map<string, HTMLImageElement>,
  options?: { lightPrint?: boolean }
): Promise<HTMLCanvasElement> {
  const lightPrint = !!options?.lightPrint;
  const safeW = Math.max(100, region.w);
  const safeH = Math.max(100, region.h);
  const ratio = safeH / safeW;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = Math.max(1, Math.round(W * ratio));
  const ctx = c.getContext('2d')!;
  const sx = c.width / safeW;
  const sy = c.height / safeH;
  const ox = -region.x * sx;
  const oy = -region.y * sy;

  const origDarkSurface = isDarkBoardTemplate(p.template) || (p.type === 'pdf' && !!p.darkPdf);
  const isDarkSurface = origDarkSurface && !lightPrint;
  const effectiveTpl: BoardTemplate =
    lightPrint && (p.template === 'black' || p.template === 'green') ? 'white' : p.template;

  ctx.fillStyle =
    effectiveTpl === 'green'
      ? '#134e34'
      : isDarkSurface
      ? '#16181e'
      : effectiveTpl === 'cream'
      ? '#f7f4eb'
      : '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);

  if (p.type === 'pdf' && p.pdfDoc && p.pageNum) {
    try {
      const page = await p.pdfDoc.getPage(p.pageNum);
      const vp = page.getViewport({ scale: c.width / p.boardW });
      await renderPdfViewportToCtx(page, ctx, c, vp, !!p.darkPdf && !lightPrint);
    } catch {
      // ignore
    }
  } else {
    drawTemplate(ctx, effectiveTpl, c.width, c.height, sx, region.x, region.y);
    if (p.bgImage && !lightPrint) {
      const bgEl = await loadImageElement(p.bgImage, imgCache);
      if (bgEl && bgEl.naturalWidth > 0) {
        const scale = Math.max(c.width / bgEl.naturalWidth, c.height / bgEl.naturalHeight);
        const dw = bgEl.naturalWidth * scale;
        const dh = bgEl.naturalHeight * scale;
        ctx.drawImage(bgEl, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
      }
    }
  }

  // Texts with offset
  if (p.texts && p.texts.length) {
    ctx.save();
    ctx.textBaseline = 'top';
    p.texts.forEach((t) => {
      const fs = t.size * sy;
      ctx.font = `600 ${fs}px 'Plus Jakarta Sans', 'Segoe UI', sans-serif`;
      ctx.fillStyle = lightPrint && origDarkSurface ? mapInkForLightPrint(t.color) : t.color;
      const maxW = Math.max(60 * sx, (p.infinite ? 900 : p.boardW - t.x) * sx);
      const lines = wrapText(ctx, t.text, maxW);
      lines.forEach((ln, i) => ctx.fillText(ln, (t.x - region.x) * sx, (t.y - region.y) * sy + i * fs * 1.25));
    });
    ctx.restore();
  }

  for (const im of p.images) {
    const el = await loadImageElement(im.src, imgCache);
    if (el && el.naturalWidth > 0) {
      try {
        ctx.drawImage(el, (im.x - region.x) * sx, (im.y - region.y) * sy, im.w * sx, im.h * sy);
      } catch {
        // ignore
      }
    }
  }

  const exportStrokes =
    lightPrint && origDarkSurface
      ? p.strokes.map((s) =>
          s.erase
            ? s
            : {
                ...s,
                color: mapInkForLightPrint(s.color, s.brush === 'highlighter'),
              }
        )
      : p.strokes;

  const ink = document.createElement('canvas');
  ink.width = c.width;
  ink.height = c.height;
  drawStrokes(ink.getContext('2d')!, exportStrokes, sx, sy, ox, oy);
  ctx.drawImage(ink, 0, 0);
  return c;
}

export async function renderPageBitmap(
  p: PageData,
  W: number,
  imgCache: Map<string, HTMLImageElement>,
  options?: { lightPrint?: boolean }
): Promise<HTMLCanvasElement> {
  if (p.infinite && p.type === 'blank') {
    const bounds = getPageContentBounds(p);
    if (!bounds.hasContent) {
      return renderRegionBitmap(p, { x: 0, y: 0, w: p.boardW, h: p.boardH }, W, imgCache, options);
    }
    const pad = 80;
    const rx = Math.min(0, bounds.minX - pad);
    const ry = Math.min(0, bounds.minY - pad);
    const rw = Math.max(p.boardW, bounds.maxX + pad - rx);
    const rh = Math.max(p.boardH, bounds.maxY + pad - ry);
    return renderRegionBitmap(p, { x: rx, y: ry, w: rw, h: rh }, W, imgCache, options);
  }
  return renderRegionBitmap(p, { x: 0, y: 0, w: p.boardW, h: p.boardH }, W, imgCache, options);
}

export function pointInPolygon(pt: Point, poly: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > pt.y !== yj > pt.y &&
      pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function clampFont(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function getStrokeBounds(s: Stroke): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} | null {
  if (s.shape === 'circle' && s.pts.length >= 1) {
    const a = s.pts[0];
    const b = s.pts[1] || a;
    const r = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
    const pad = Math.max(4, s.width * 0.65);
    return {
      minX: a.x - r - pad,
      minY: a.y - r - pad,
      maxX: a.x + r + pad,
      maxY: a.y + r + pad,
    };
  }
  const pts = s.shape ? getShapePolylines(s).flat() : s.pts;
  if (!pts.length) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const pad =
    s.brush === 'emojiStar'
      ? Math.max(22, Math.min(48, 10 + s.width * 1.5))
      : Math.max(4, s.width * 0.65);
  for (const pt of pts) {
    if (pt.x - pad < minX) minX = pt.x - pad;
    if (pt.y - pad < minY) minY = pt.y - pad;
    if (pt.x + pad > maxX) maxX = pt.x + pad;
    if (pt.y + pad > maxY) maxY = pt.y + pad;
  }
  return { minX, minY, maxX, maxY };
}

function pointToSegDist(pt: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(pt.x - a.x, pt.y - a.y);
  const t = Math.max(0, Math.min(1, ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / lenSq));
  return Math.hypot(pt.x - (a.x + t * dx), pt.y - (a.y + t * dy));
}

export function findStrokeAtPoint(strokes: Stroke[], pt: Point, tol: number): number | null {
  // Pass 1: exact edge / polyline hit (reverse draw order so top stroke wins)
  for (let i = strokes.length - 1; i >= 0; i--) {
    const s = strokes[i];
    if (s.erase) continue;
    const hitTol = Math.max(tol, s.width * 0.75 + 6);
    if (s.shape === 'circle' && s.pts.length >= 1) {
      const a = s.pts[0];
      const b = s.pts[1] || a;
      const r = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
      const dCenter = Math.hypot(pt.x - a.x, pt.y - a.y);
      if (Math.abs(dCenter - r) <= hitTol) return i;
      if (s.circleMeta && dCenter <= r + hitTol) return i;
      continue;
    }
    const polys = s.shape ? getShapePolylines(s) : [s.pts];
    for (const poly of polys) {
      if (poly.length === 1) {
        if (Math.hypot(pt.x - poly[0].x, pt.y - poly[0].y) <= hitTol) return i;
        continue;
      }
      for (let k = 1; k < poly.length; k++) {
        if (pointToSegDist(pt, poly[k - 1], poly[k]) <= hitTol) return i;
      }
    }
  }

  // Pass 2: tap anywhere inside closed geometry shape (circle, oval, rect, triangles, 3D solids)
  for (let i = strokes.length - 1; i >= 0; i--) {
    const s = strokes[i];
    if (s.erase || !s.shape) continue;
    const a = s.pts[0];
    const b = s.pts[1] || a;
    if (!a) continue;
    if (s.shape === 'circle') {
      const r = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
      if (Math.hypot(pt.x - a.x, pt.y - a.y) <= r + tol * 0.6) return i;
    } else if (
      s.shape === 'rect' ||
      s.shape === 'oval' ||
      s.shape === 'tri' ||
      s.shape === 'rightTri' ||
      s.shape === 'cube3d' ||
      s.shape === 'cylinder3d' ||
      s.shape === 'cone3d' ||
      s.shape === 'benzene' ||
      (typeof s.fillAlpha === 'number' && s.fillAlpha > 0)
    ) {
      const sb = getStrokeBounds(s);
      if (sb && pt.x >= sb.minX && pt.x <= sb.maxX && pt.y >= sb.minY && pt.y <= sb.maxY) {
        return i;
      }
    }
  }
  return null;
}

export function doesStrokeMatchPolygon(s: Stroke, poly: Point[]): boolean {
  if (s.erase || poly.length < 3) return false;
  const pts = s.shape ? getShapePolylines(s).flat() : s.pts;
  if (!pts.length) return false;
  let insideCount = 0;
  const step = Math.max(1, Math.floor(pts.length / 40));
  let sampled = 0;
  for (let i = 0; i < pts.length; i += step) {
    sampled++;
    if (pointInPolygon(pts[i], poly)) insideCount++;
  }
  return insideCount > 0 && (insideCount / sampled >= 0.3 || insideCount >= 3);
}

