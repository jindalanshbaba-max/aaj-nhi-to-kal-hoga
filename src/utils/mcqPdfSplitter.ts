import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { createWorker } from 'tesseract.js';
import {
  isDarkBoardTemplate,
  type BoardImage,
  type BoardTemplate,
  type McqAnswerSticker,
  type PageData,
} from '../types/board';
import { cleanBookPhotoToBoard } from './stemApparatus';

export type McqColumnMode = 'auto' | '1col' | '2col';

export interface McqCutRegion {
  id: string;
  pageNum: number;
  col: 0 | 1; // 0 = full or left col, 1 = right col
  xRatio: number; // 0..1
  wRatio: number; // 0..1
  yStartRatio: number; // 0..1
  yEndRatio: number; // 0..1
  label: string;
  answerKey?: string;
}

export interface PdfPageSplitDraft {
  pageNum: number;
  width: number;
  height: number;
  previewDataUrl: string;
  detectedColMode: '1col' | '2col';
  colMode: '1col' | '2col';
  hasTextLayer: boolean;
  /** Y ratios (0..1) inside each column separating questions */
  colCuts: [number[], number[]];
  /** Optional detected answer keys keyed by slice order on this page */
  detectedAnswers: Record<number, string>;
}

const Q_START_RE =
  /^(?:Q\.?\s*\d{1,3}|Ques\.?\s*\d{1,3}|Question\s*\d{1,3}|\(\s*\d{1,3}\s*\)|\[\s*\d{1,3}\s*\]|\d{1,3}\s*[.)](?=\s|\S)|प्र\.?\s*\d{1,3}|प्रश्न\s*\d{1,3})/i;

const INLINE_ANS_RE = /(?:Ans|Answer|उत्तर|Key)\s*[:.\-=]?\s*\(?([A-Da-d])\)?/i;

function makeUid(): string {
  return 'mcq_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

interface TextSpan {
  str: string;
  x: number;
  yTop: number;
  h: number;
  w: number;
}

interface TextLine {
  text: string;
  xMin: number;
  xMax: number;
  yTop: number;
  yBot: number;
}

function groupSpansIntoLines(spans: TextSpan[]): TextLine[] {
  if (!spans.length) return [];
  const sorted = [...spans].sort((a, b) => a.yTop - b.yTop || a.x - b.x);
  const lines: TextLine[] = [];
  for (const s of sorted) {
    const clean = s.str.replace(/\s+/g, ' ').trim();
    if (!clean) continue;
    const prev = lines[lines.length - 1];
    if (prev && Math.abs(s.yTop - prev.yTop) <= Math.max(6, s.h * 0.6)) {
      prev.text = `${prev.text} ${clean}`.trim();
      prev.xMin = Math.min(prev.xMin, s.x);
      prev.xMax = Math.max(prev.xMax, s.x + s.w);
      prev.yTop = Math.min(prev.yTop, s.yTop);
      prev.yBot = Math.max(prev.yBot, s.yTop + s.h);
    } else {
      lines.push({
        text: clean,
        xMin: s.x,
        xMax: s.x + s.w,
        yTop: s.yTop,
        yBot: s.yTop + s.h,
      });
    }
  }
  return lines;
}

function detectTwoColumns(spans: TextSpan[], pageW: number): boolean {
  if (spans.length < 10) return false;
  let leftCount = 0;
  let rightCount = 0;
  let crossingMid = 0;
  const mid = pageW * 0.5;
  for (const s of spans) {
    if (!s.str.trim()) continue;
    const xEnd = s.x + s.w;
    if (xEnd < mid - pageW * 0.02) leftCount++;
    else if (s.x > mid + pageW * 0.02) rightCount++;
    else if (s.w > pageW * 0.14) crossingMid++;
  }
  return leftCount >= 6 && rightCount >= 6 && crossingMid <= Math.max(2, spans.length * 0.08);
}

function detectCutsFromLines(
  lines: TextLine[],
  pageH: number
): { cuts: number[]; answers: Record<number, string> } {
  if (lines.length < 2) return { cuts: [], answers: {} };
  const questionStartYs: number[] = [];
  const answers: Record<number, string> = {};

  lines.forEach((ln, idx) => {
    const trimmed = ln.text.trim();
    // Skip tiny running headers/footers in extreme top/bottom 3%
    if (ln.yTop < pageH * 0.02 || ln.yTop > pageH * 0.96) return;
    if (Q_START_RE.test(trimmed)) {
      const prevGap = idx > 0 ? Math.max(4, Math.min(18, (ln.yTop - lines[idx - 1].yBot) * 0.45)) : 8;
      questionStartYs.push(Math.max(0.02, Math.min(0.95, (ln.yTop - prevGap) / pageH)));
    }
  });

  // Assign inline answers to nearest preceding question
  for (const ln of lines) {
    const m = ln.text.match(INLINE_ANS_RE);
    if (!m) continue;
    const ans = m[1].toUpperCase();
    const yR = ln.yTop / pageH;
    let qIdx = 0;
    for (let i = 0; i < questionStartYs.length; i++) {
      if (yR >= questionStartYs[i] - 0.01) qIdx = i;
    }
    answers[qIdx] = ans;
  }

  // Filter out cuts too close (< 6% of page height)
  const cuts: number[] = [];
  for (let i = 1; i < questionStartYs.length; i++) {
    const y = questionStartYs[i];
    if (cuts.length === 0 || y - cuts[cuts.length - 1] >= 0.065) {
      cuts.push(Number(y.toFixed(4)));
    }
  }

  // Fallback: whitespace gaps if fewer than 1 cut found and plenty of lines
  if (cuts.length === 0 && lines.length >= 6) {
    const gaps: { midY: number; gap: number }[] = [];
    for (let i = 1; i < lines.length; i++) {
      const g = lines[i].yTop - lines[i - 1].yBot;
      if (g > 18) {
        gaps.push({
          midY: (lines[i].yTop + lines[i - 1].yBot) * 0.5 / pageH,
          gap: g,
        });
      }
    }
    const sortedGaps = gaps
      .filter((g) => g.midY > 0.1 && g.midY < 0.9)
      .sort((a, b) => b.gap - a.gap);
    for (const g of sortedGaps.slice(0, 6)) {
      if (cuts.every((c) => Math.abs(c - g.midY) >= 0.1)) {
        cuts.push(Number(g.midY.toFixed(4)));
      }
    }
    cuts.sort((a, b) => a - b);
  }

  return { cuts, answers };
}

function detectCutsFromCanvasWhitespace(
  canvas: HTMLCanvasElement,
  xRatioStart: number,
  xRatioEnd: number
): number[] {
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];
  const w = canvas.width;
  const h = canvas.height;
  const x0 = Math.max(0, Math.floor(w * xRatioStart));
  const x1 = Math.min(w, Math.ceil(w * xRatioEnd));
  const rw = Math.max(1, x1 - x0);
  const imgData = ctx.getImageData(x0, 0, rw, h).data;

  // Compute dark-ink ratio per row
  const rowDark = new Float32Array(h);
  for (let y = 0; y < h; y++) {
    let dark = 0;
    const rowBase = y * rw * 4;
    for (let x = 0; x < rw; x += 2) {
      const idx = rowBase + x * 4;
      const lum = 0.299 * imgData[idx] + 0.587 * imgData[idx + 1] + 0.114 * imgData[idx + 2];
      if (lum < 218) dark++;
    }
    rowDark[y] = dark / Math.max(1, rw / 2);
  }

  // Find wide blank bands >= 2.2% of page height
  const minBlankRows = Math.max(10, Math.round(h * 0.022));
  const bands: { midRatio: number; len: number }[] = [];
  let start = -1;
  for (let y = Math.round(h * 0.06); y < Math.round(h * 0.94); y++) {
    if (rowDark[y] < 0.008) {
      if (start === -1) start = y;
    } else if (start !== -1) {
      const len = y - start;
      if (len >= minBlankRows) {
        bands.push({ midRatio: (start + len * 0.5) / h, len });
      }
      start = -1;
    }
  }

  // Keep up to 7 balanced cuts spaced at least 10% apart
  const picked: number[] = [];
  for (const b of bands.sort((a, b2) => b2.len - a.len)) {
    if (picked.every((p) => Math.abs(p - b.midRatio) >= 0.1)) {
      picked.push(Number(b.midRatio.toFixed(4)));
    }
    if (picked.length >= 7) break;
  }
  picked.sort((a, b) => a - b);
  return picked;
}

export async function analyzePdfForMcqSplit(
  file: File,
  preferredColMode: McqColumnMode = 'auto',
  onProgress?: (done: number, total: number) => void
): Promise<{ pdfDoc: PDFDocumentProxy; drafts: PdfPageSplitDraft[] }> {
  const buf = await file.arrayBuffer();
  const pdfDoc = await pdfjsLib.getDocument({ data: buf }).promise;
  const total = pdfDoc.numPages;
  const drafts: PdfPageSplitDraft[] = [];

  for (let pageNum = 1; pageNum <= total; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const vp = page.getViewport({ scale: 1 });
    const previewScale = Math.min(1.35, 920 / Math.max(1, vp.width));
    const pvp = page.getViewport({ scale: previewScale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(pvp.width));
    canvas.height = Math.max(1, Math.round(pvp.height));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, canvas, viewport: pvp }).promise;
    }

    const textContent = await page.getTextContent();
    const spans: TextSpan[] = [];
    for (const item of textContent.items) {
      if (!('str' in item) || !item.str || !item.str.trim()) continue;
      const tx = pdfjsLib.Util.transform(vp.transform, item.transform);
      const fontH = Math.max(8, Math.hypot(tx[2], tx[3]) || item.height || 12);
      const x = tx[4];
      const yTop = tx[5] - fontH;
      spans.push({
        str: item.str,
        x,
        yTop,
        h: fontH,
        w: Math.max(4, item.width || fontH * 0.6 * item.str.length),
      });
    }

    const totalChars = spans.reduce((sum, s) => sum + s.str.trim().length, 0);
    const hasTextLayer = totalChars >= 20;
    const detectedColMode: '1col' | '2col' =
      hasTextLayer && detectTwoColumns(spans, vp.width) ? '2col' : '1col';
    const colMode: '1col' | '2col' =
      preferredColMode === 'auto' ? detectedColMode : preferredColMode;

    const colCuts: [number[], number[]] = [[], []];
    const detectedAnswers: Record<number, string> = {};

    if (hasTextLayer) {
      if (colMode === '2col') {
        const midX = vp.width * 0.5;
        const leftLines = groupSpansIntoLines(spans.filter((s) => s.x + s.w * 0.5 <= midX));
        const rightLines = groupSpansIntoLines(spans.filter((s) => s.x + s.w * 0.5 > midX));
        const lRes = detectCutsFromLines(leftLines, vp.height);
        const rRes = detectCutsFromLines(rightLines, vp.height);
        colCuts[0] = lRes.cuts;
        colCuts[1] = rRes.cuts;
        const leftSliceCount = lRes.cuts.length + 1;
        Object.entries(lRes.answers).forEach(([k, v]) => {
          detectedAnswers[Number(k)] = v;
        });
        Object.entries(rRes.answers).forEach(([k, v]) => {
          detectedAnswers[leftSliceCount + Number(k)] = v;
        });
      } else {
        const lines = groupSpansIntoLines(spans);
        const res = detectCutsFromLines(lines, vp.height);
        colCuts[0] = res.cuts;
        Object.entries(res.answers).forEach(([k, v]) => {
          detectedAnswers[Number(k)] = v;
        });
      }
    } else {
      if (colMode === '2col') {
        colCuts[0] = detectCutsFromCanvasWhitespace(canvas, 0.03, 0.48);
        colCuts[1] = detectCutsFromCanvasWhitespace(canvas, 0.52, 0.97);
      } else {
        colCuts[0] = detectCutsFromCanvasWhitespace(canvas, 0.04, 0.96);
      }
    }

    drafts.push({
      pageNum,
      width: vp.width,
      height: vp.height,
      previewDataUrl: canvas.toDataURL('image/jpeg', 0.86),
      detectedColMode,
      colMode,
      hasTextLayer,
      colCuts,
      detectedAnswers,
    });
    onProgress?.(pageNum, total);
  }

  return { pdfDoc, drafts };
}

export async function recomputeDraftCutsForColMode(
  pdfDoc: PDFDocumentProxy,
  draft: PdfPageSplitDraft,
  newColMode: '1col' | '2col'
): Promise<PdfPageSplitDraft> {
  const page = await pdfDoc.getPage(draft.pageNum);
  const vp = page.getViewport({ scale: 1 });
  const textContent = await page.getTextContent();
  const spans: TextSpan[] = [];
  for (const item of textContent.items) {
    if (!('str' in item) || !item.str || !item.str.trim()) continue;
    const tx = pdfjsLib.Util.transform(vp.transform, item.transform);
    const fontH = Math.max(8, Math.hypot(tx[2], tx[3]) || item.height || 12);
    spans.push({
      str: item.str,
      x: tx[4],
      yTop: tx[5] - fontH,
      h: fontH,
      w: Math.max(4, item.width || fontH * 0.6 * item.str.length),
    });
  }

  const colCuts: [number[], number[]] = [[], []];
  const detectedAnswers: Record<number, string> = {};

  if (draft.hasTextLayer) {
    if (newColMode === '2col') {
      const midX = vp.width * 0.5;
      const lRes = detectCutsFromLines(
        groupSpansIntoLines(spans.filter((s) => s.x + s.w * 0.5 <= midX)),
        vp.height
      );
      const rRes = detectCutsFromLines(
        groupSpansIntoLines(spans.filter((s) => s.x + s.w * 0.5 > midX)),
        vp.height
      );
      colCuts[0] = lRes.cuts;
      colCuts[1] = rRes.cuts;
      const leftCount = lRes.cuts.length + 1;
      Object.entries(lRes.answers).forEach(([k, v]) => {
        detectedAnswers[Number(k)] = v;
      });
      Object.entries(rRes.answers).forEach(([k, v]) => {
        detectedAnswers[leftCount + Number(k)] = v;
      });
    } else {
      const res = detectCutsFromLines(groupSpansIntoLines(spans), vp.height);
      colCuts[0] = res.cuts;
      Object.entries(res.answers).forEach(([k, v]) => {
        detectedAnswers[Number(k)] = v;
      });
    }
  } else {
    const img = new Image();
    await new Promise<void>((res) => {
      img.onload = () => res();
      img.onerror = () => res();
      img.src = draft.previewDataUrl;
    });
    const c = document.createElement('canvas');
    c.width = img.naturalWidth || 600;
    c.height = img.naturalHeight || 800;
    const ctx = c.getContext('2d');
    if (ctx && img.naturalWidth > 0) {
      ctx.drawImage(img, 0, 0);
      if (newColMode === '2col') {
        colCuts[0] = detectCutsFromCanvasWhitespace(c, 0.03, 0.48);
        colCuts[1] = detectCutsFromCanvasWhitespace(c, 0.52, 0.97);
      } else {
        colCuts[0] = detectCutsFromCanvasWhitespace(c, 0.04, 0.96);
      }
    }
  }

  return {
    ...draft,
    colMode: newColMode,
    colCuts,
    detectedAnswers,
  };
}

export async function ocrDetectMcqCuts(
  draft: PdfPageSplitDraft
): Promise<{ colCuts: [number[], number[]]; detectedAnswers: Record<number, string> }> {
  const img = new Image();
  await new Promise<void>((res, rej) => {
    img.onload = () => res();
    img.onerror = () => rej(new Error('Preview load error'));
    img.src = draft.previewDataUrl;
  });

  const worker = await createWorker('eng');
  try {
    const result = await worker.recognize(draft.previewDataUrl);
    const h = Math.max(1, img.naturalHeight || draft.height);
    const w = Math.max(1, img.naturalWidth || draft.width);

    const ocrLines: TextLine[] = [];
    const blocks = result.data.blocks || [];
    for (const blk of blocks) {
      for (const para of blk.paragraphs || []) {
        for (const ln of para.lines || []) {
          const text = (ln.text || '').trim();
          if (!text) continue;
          ocrLines.push({
            text,
            xMin: ln.bbox.x0,
            xMax: ln.bbox.x1,
            yTop: ln.bbox.y0,
            yBot: ln.bbox.y1,
          });
        }
      }
    }

    if (draft.colMode === '2col') {
      const midX = w * 0.5;
      const lRes = detectCutsFromLines(
        ocrLines.filter((l) => (l.xMin + l.xMax) * 0.5 <= midX),
        h
      );
      const rRes = detectCutsFromLines(
        ocrLines.filter((l) => (l.xMin + l.xMax) * 0.5 > midX),
        h
      );
      const mergedAns: Record<number, string> = {};
      Object.entries(lRes.answers).forEach(([k, v]) => {
        mergedAns[Number(k)] = v;
      });
      const leftCount = lRes.cuts.length + 1;
      Object.entries(rRes.answers).forEach(([k, v]) => {
        mergedAns[leftCount + Number(k)] = v;
      });
      return { colCuts: [lRes.cuts, rRes.cuts], detectedAnswers: mergedAns };
    }

    const res = detectCutsFromLines(ocrLines, h);
    return { colCuts: [res.cuts, []], detectedAnswers: res.answers };
  } finally {
    await worker.terminate();
  }
}

export function buildRegionsFromDraft(draft: PdfPageSplitDraft): McqCutRegion[] {
  const out: McqCutRegion[] = [];
  const makeColRegions = (cuts: number[], col: 0 | 1, xRatio: number, wRatio: number, startIdx: number) => {
    const sorted = [...cuts].filter((c) => c > 0.03 && c < 0.97).sort((a, b) => a - b);
    const bounds = [0.02, ...sorted, 0.98];
    for (let i = 0; i < bounds.length - 1; i++) {
      const y0 = bounds[i];
      const y1 = bounds[i + 1];
      if (y1 - y0 < 0.04) continue;
      const ans = draft.detectedAnswers[startIdx + i];
      out.push({
        id: makeUid(),
        pageNum: draft.pageNum,
        col,
        xRatio,
        wRatio,
        yStartRatio: y0,
        yEndRatio: y1,
        label: `P${draft.pageNum} · Q${startIdx + i + 1}`,
        answerKey: ans,
      });
    }
  };

  if (draft.colMode === '2col') {
    makeColRegions(draft.colCuts[0], 0, 0.015, 0.48, 0);
    const leftLen = out.length;
    makeColRegions(draft.colCuts[1], 1, 0.505, 0.48, leftLen);
  } else {
    makeColRegions(draft.colCuts[0], 0, 0.02, 0.96, 0);
  }
  return out;
}

/** Trim excessive top/bottom whitespace from a rendered MCQ slice */
function trimVerticalWhitespace(canvas: HTMLCanvasElement, padPx = 14): HTMLCanvasElement {
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const { width: w, height: h } = canvas;
  const data = ctx.getImageData(0, 0, w, h).data;

  let top = 0;
  let bot = h - 1;

  for (let y = 0; y < h; y++) {
    let hasInk = false;
    const base = y * w * 4;
    for (let x = 0; x < w; x += 3) {
      const i = base + x * 4;
      if (data[i] < 238 || data[i + 1] < 238 || data[i + 2] < 238) {
        hasInk = true;
        break;
      }
    }
    if (hasInk) {
      top = Math.max(0, y - padPx);
      break;
    }
  }

  for (let y = h - 1; y > top; y--) {
    let hasInk = false;
    const base = y * w * 4;
    for (let x = 0; x < w; x += 3) {
      const i = base + x * 4;
      if (data[i] < 238 || data[i + 1] < 238 || data[i + 2] < 238) {
        hasInk = true;
        break;
      }
    }
    if (hasInk) {
      bot = Math.min(h - 1, y + padPx);
      break;
    }
  }

  const outH = Math.max(24, bot - top + 1);
  if (outH >= h - 4) return canvas;

  const trimmed = document.createElement('canvas');
  trimmed.width = w;
  trimmed.height = outH;
  const tCtx = trimmed.getContext('2d');
  tCtx?.drawImage(canvas, 0, top, w, outH, 0, 0, w, outH);
  return trimmed;
}

export async function renderMcqRegionsToSlides(
  pdfDoc: PDFDocumentProxy,
  drafts: PdfPageSplitDraft[],
  options: {
    template: BoardTemplate;
    cleanWhiteBg: boolean;
    onProgress?: (done: number, total: number) => void;
  }
): Promise<PageData[]> {
  const darkBoard = isDarkBoardTemplate(options.template);
  const allSlides: PageData[] = [];
  const totalRegions = drafts.reduce((acc, d) => acc + buildRegionsFromDraft(d).length, 0);
  let processed = 0;

  for (const draft of drafts) {
    const regions = buildRegionsFromDraft(draft);
    if (!regions.length) continue;

    const pdfPage = await pdfDoc.getPage(draft.pageNum);
    const vp1 = pdfPage.getViewport({ scale: 1 });
    const renderScale = Math.min(2.5, Math.max(1.75, 1650 / Math.max(1, vp1.width)));
    const vp = pdfPage.getViewport({ scale: renderScale });

    const pageCanvas = document.createElement('canvas');
    pageCanvas.width = Math.max(1, Math.round(vp.width));
    pageCanvas.height = Math.max(1, Math.round(vp.height));
    const pCtx = pageCanvas.getContext('2d');
    if (!pCtx) continue;

    pCtx.fillStyle = '#ffffff';
    pCtx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
    await pdfPage.render({ canvasContext: pCtx, canvas: pageCanvas, viewport: vp }).promise;

    for (const reg of regions) {
      const sx = Math.max(0, Math.round(reg.xRatio * pageCanvas.width));
      const sw = Math.max(20, Math.round(reg.wRatio * pageCanvas.width));
      const sy = Math.max(0, Math.round(reg.yStartRatio * pageCanvas.height));
      const sh = Math.max(20, Math.round((reg.yEndRatio - reg.yStartRatio) * pageCanvas.height));

      const sliceCanvas = document.createElement('canvas');
      sliceCanvas.width = sw;
      sliceCanvas.height = sh;
      const sCtx = sliceCanvas.getContext('2d');
      if (sCtx) {
        sCtx.fillStyle = '#ffffff';
        sCtx.fillRect(0, 0, sw, sh);
        sCtx.drawImage(pageCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
      }

      const trimmed = trimVerticalWhitespace(sliceCanvas);
      const rawUrl = trimmed.toDataURL('image/png');
      const finalUrl = options.cleanWhiteBg
        ? await cleanBookPhotoToBoard(rawUrl, darkBoard)
        : rawUrl;

      // Fit cleanly on a standard 1280x720 board leaving natural space to solve
      const boardW = 1280;
      const boardH = 720;
      const maxImgW = 860;
      const maxImgH = 420;
      const fitScale = Math.min(maxImgW / trimmed.width, maxImgH / trimmed.height, 1.0);
      const drawW = Math.max(180, Math.round(trimmed.width * fitScale));
      const drawH = Math.max(60, Math.round(trimmed.height * fitScale));

      const boardImg: BoardImage = {
        id: makeUid(),
        src: finalUrl,
        x: 56,
        y: 44,
        w: drawW,
        h: drawH,
        whiteCleaned: options.cleanWhiteBg,
      };

      const mcqAnswer: McqAnswerSticker | undefined = reg.answerKey
        ? { key: reg.answerKey, revealed: false }
        : undefined;

      allSlides.push({
        id: makeUid(),
        type: 'blank',
        template: options.template,
        boardW,
        boardH,
        infinite: true,
        panX: 0,
        panY: 0,
        hasMcqPoll: true,
        mcqAnswer,
        strokes: [],
        images: [boardImg],
        texts: [],
        history: [],
        redo: [],
      });

      processed++;
      options.onProgress?.(processed, totalRegions);
    }
  }

  return allSlides;
}
