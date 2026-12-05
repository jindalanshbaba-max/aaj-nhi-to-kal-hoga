import type { PDFDocumentProxy } from 'pdfjs-dist';

export type BoardTemplate = 'white' | 'black' | 'green' | 'cream' | 'graph' | 'ruled';
export type EraserMode = 'area' | 'stroke';
export type ToolType =
  | 'pen'
  | 'eraser'
  | 'laser'
  | 'shape'
  | 'text'
  | 'select'
  | 'lasso'
  | 'snip'
  | 'pan';
export type ShapeType =
  | 'rect'
  | 'circle'
  | 'oval'
  | 'line'
  | 'dashedLine'
  | 'arrow'
  | 'tri'
  | 'rightTri'
  | 'axesNum'
  | 'parabola'
  | 'cube3d'
  | 'cylinder3d'
  | 'cone3d'
  | 'lens'
  | 'resistor'
  | 'capacitor'
  | 'wave'
  | 'benzene'
  | 'beaker';
export type BrushType =
  | 'normal'
  | 'fine'
  | 'highlighter'
  | 'neon'
  | 'dashed'
  | 'emojiStar'
  | 'calligraphy'
  | 'pulseFade';
export type PalmSensitivity = 'auto' | 'threePlus' | 'wide';
export type Handedness = 'right' | 'left';
export type GeometryToolKind = 'ruler' | 'protractor' | 'compass';

export function isDarkBoardTemplate(tpl?: BoardTemplate): boolean {
  return tpl === 'black' || tpl === 'green';
}

export interface Point {
  x: number;
  y: number;
  p?: number;
  t?: number;
}

export interface CircleFeatureState {
  showRadius?: boolean;
  showDiameter?: boolean;
  showCircumference?: boolean;
  showSector?: boolean;
  showSegment?: boolean;
  showTangent?: boolean;
  showChord?: boolean;
  showArc?: boolean;
  showSecant?: boolean;
  showInscribed?: boolean;
  showConcentric?: boolean;
  showQuadrants?: boolean;
  showFormulas?: boolean;
  pieParts?: number;
  radiusAngle?: number;
  sectorStart?: number;
  sectorEnd?: number;
  segmentStart?: number;
  segmentEnd?: number;
  tangentAngle?: number;
  chordStart?: number;
  chordEnd?: number;
  arcStart?: number;
  arcEnd?: number;
  secantStart?: number;
  secantEnd?: number;
  inscribedA?: number;
  inscribedB?: number;
  inscribedP?: number;
  concentricRatio?: number;
}

export interface TriangleFeatureState {
  showAngles?: boolean;
  showMedian?: boolean;
  showAltitude?: boolean;
  showIncircle?: boolean;
  showCircumcircle?: boolean;
}

export interface Stroke {
  color: string;
  width: number;
  erase: boolean;
  shape?: ShapeType;
  sharp?: boolean;
  brush: BrushType;
  pts: Point[];
  fillAlpha?: number;
  circleMeta?: CircleFeatureState;
  triMeta?: TriangleFeatureState;
}

export interface BoardImage {
  id: string;
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  locked?: boolean;
  whiteCleaned?: boolean;
}

export interface BoardText {
  id: string;
  text: string;
  x: number;
  y: number;
  size: number;
  color: string;
}

export interface PageSnapshot {
  strokes: Stroke[];
  images: BoardImage[];
  texts: BoardText[];
}

export interface WeakPollInfo {
  question: string;
  wrongPct: number;
  totalVotes: number;
  markedAt: number;
}

export interface McqAnswerSticker {
  key: string;
  hint?: string;
  revealed?: boolean;
}

export interface PollSlideStats {
  correctKey: string;
  rightPct: number;
  wrongPct: number;
  totalVotes: number;
}

export interface TimelineChapter {
  id: string;
  timeSec: number;
  label: string;
  slideNum: number;
}

export interface PageData {
  id: string;
  type: 'blank' | 'pdf';
  template: BoardTemplate;
  bgImage?: string;
  pdfDoc?: PDFDocumentProxy;
  pageNum?: number;
  boardW: number;
  boardH: number;
  infinite?: boolean;
  panX?: number;
  panY?: number;
  darkPdf?: boolean;
  starred?: boolean;
  weakPoll?: WeakPollInfo;
  pollStats?: PollSlideStats;
  mcqAnswer?: McqAnswerSticker;
  strokes: Stroke[];
  images: BoardImage[];
  texts: BoardText[];
  history: PageSnapshot[];
  redo: PageSnapshot[];
  hasMcqPoll?: boolean;
}

export type PollPresetType = 'abcd' | 'tf' | 'yn' | 'custom';

export interface PollOption {
  key: string;
  label: string;
  match?: string[];
}

export const PRESET_COLORS = [
  '#f43f5e',
  '#10d47a',
  '#facc15',
  '#00c4ff',
  '#a855f7',
  '#fb923c',
  '#0f172a',
  '#ffffff',
  '#ef4444',
  '#3b82f6',
  '#22c55e',
  '#fde047',
];
