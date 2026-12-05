import React, { useMemo, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  Check,
  Columns2,
  Eraser,
  FilePlus2,
  FileText,
  Layers,
  Loader2,
  Plus,
  Rows3,
  ScanText,
  Scissors,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { BoardTemplate, PageData } from '../types/board';
import {
  analyzePdfForMcqSplit,
  buildRegionsFromDraft,
  ocrDetectMcqCuts,
  recomputeDraftCutsForColMode,
  renderMcqRegionsToSlides,
  type PdfPageSplitDraft,
} from '../utils/mcqPdfSplitter';

interface McqSplitModalProps {
  open: boolean;
  defaultTemplate: BoardTemplate;
  hasExistingPages: boolean;
  onClose: () => void;
  onCreateSlides: (slides: PageData[], append: boolean) => void;
  onToast: (msg: string) => void;
}

const TEMPLATE_OPTIONS: { id: BoardTemplate; label: string; swatch: string }[] = [
  { id: 'black', label: 'Black', swatch: 'bg-[#16181e]' },
  { id: 'green', label: 'Green', swatch: 'bg-[#134e35]' },
  { id: 'white', label: 'White', swatch: 'bg-white' },
  { id: 'cream', label: 'Cream', swatch: 'bg-[#f7f4eb]' },
  { id: 'ruled', label: 'Ruled', swatch: 'bg-[#f8fafc]' },
];

export const McqSplitModal: React.FC<McqSplitModalProps> = ({
  open,
  defaultTemplate,
  hasExistingPages,
  onClose,
  onCreateSlides,
  onToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [fileName, setFileName] = useState('');
  const [drafts, setDrafts] = useState<PdfPageSplitDraft[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [template, setTemplate] = useState<BoardTemplate>(defaultTemplate || 'black');
  const [cleanWhiteBg, setCleanWhiteBg] = useState(true);
  const [appendMode, setAppendMode] = useState(hasExistingPages);
  const [loadingText, setLoadingText] = useState<string | null>(null);
  const [ocrBusy, setOcrBusy] = useState(false);

  const activeDraft = drafts[activeIdx] || null;

  const totalQuestions = useMemo(
    () => drafts.reduce((sum, d) => sum + buildRegionsFromDraft(d).length, 0),
    [drafts]
  );

  const activeRegions = useMemo(
    () => (activeDraft ? buildRegionsFromDraft(activeDraft) : []),
    [activeDraft]
  );

  if (!open) return null;

  const handleFilePicked = async (file: File | null) => {
    if (!file) return;
    setLoadingText('Analyzing PDF pages & MCQs...');
    try {
      const { pdfDoc: doc, drafts: nextDrafts } = await analyzePdfForMcqSplit(
        file,
        'auto',
        (done, total) => setLoadingText(`Scanning page ${done}/${total}...`)
      );
      setPdfDoc(doc);
      setFileName(file.name);
      setDrafts(nextDrafts);
      setActiveIdx(0);
      setAppendMode(hasExistingPages);
      const count = nextDrafts.reduce((s, d) => s + buildRegionsFromDraft(d).length, 0);
      onToast(`Detected ${count} MCQ slice${count === 1 ? '' : 's'} across ${nextDrafts.length} page${nextDrafts.length === 1 ? '' : 's'}`);
    } catch (err) {
      console.error(err);
      onToast('Could not read PDF for MCQ split');
    } finally {
      setLoadingText(null);
    }
  };

  const handleToggleColMode = async (mode: '1col' | '2col') => {
    if (!activeDraft || !pdfDoc || activeDraft.colMode === mode) return;
    const updated = await recomputeDraftCutsForColMode(pdfDoc, activeDraft, mode);
    setDrafts((prev) => prev.map((d, idx) => (idx === activeIdx ? updated : d)));
  };

  const handleRunOcr = async () => {
    if (!activeDraft || ocrBusy) return;
    setOcrBusy(true);
    try {
      const res = await ocrDetectMcqCuts(activeDraft);
      setDrafts((prev) =>
        prev.map((d, idx) =>
          idx === activeIdx
            ? { ...d, colCuts: res.colCuts, detectedAnswers: res.detectedAnswers }
            : d
        )
      );
      const count = res.colCuts[0].length + (activeDraft.colMode === '2col' ? res.colCuts[1].length + 2 : 1);
      onToast(`OCR updated page cuts (${count} blocks)`);
    } catch {
      onToast('OCR scan failed on this page');
    } finally {
      setOcrBusy(false);
    }
  };

  const handlePreviewClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!activeDraft) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ry = (e.clientY - rect.top) / Math.max(1, rect.height);
    if (ry < 0.04 || ry > 0.96) return;

    const colIdx: 0 | 1 = activeDraft.colMode === '2col' && rx >= 0.5 ? 1 : 0;
    const existing = activeDraft.colCuts[colIdx];
    const nearIdx = existing.findIndex((c) => Math.abs(c - ry) < 0.025);
    const nextCuts =
      nearIdx >= 0
        ? existing.filter((_, i) => i !== nearIdx)
        : [...existing, Number(ry.toFixed(4))].sort((a, b) => a - b);

    setDrafts((prev) =>
      prev.map((d, idx) => {
        if (idx !== activeIdx) return d;
        const copy: [number[], number[]] = [[...d.colCuts[0]], [...d.colCuts[1]]];
        copy[colIdx] = nextCuts;
        return { ...d, colCuts: copy };
      })
    );
  };

  const handleRemoveCut = (colIdx: 0 | 1, cutIdx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setDrafts((prev) =>
      prev.map((d, idx) => {
        if (idx !== activeIdx) return d;
        const copy: [number[], number[]] = [[...d.colCuts[0]], [...d.colCuts[1]]];
        copy[colIdx] = copy[colIdx].filter((_, i) => i !== cutIdx);
        return { ...d, colCuts: copy };
      })
    );
  };

  const handleClearPageCuts = () => {
    if (!activeDraft) return;
    setDrafts((prev) =>
      prev.map((d, idx) => (idx === activeIdx ? { ...d, colCuts: [[], []] } : d))
    );
  };

  const handleAddEvenCuts = (parts: number) => {
    if (!activeDraft) return;
    const cuts: number[] = [];
    for (let i = 1; i < parts; i++) {
      cuts.push(Number((i / parts).toFixed(4)));
    }
    setDrafts((prev) =>
      prev.map((d, idx) =>
        idx === activeIdx
          ? {
              ...d,
              colCuts: d.colMode === '2col' ? [cuts, [...cuts]] : [cuts, []],
            }
          : d
      )
    );
  };

  const handleCreate = async () => {
    if (!pdfDoc || !drafts.length) return;
    setLoadingText(`Building ${totalQuestions} MCQ slides...`);
    try {
      const slides = await renderMcqRegionsToSlides(pdfDoc, drafts, {
        template,
        cleanWhiteBg,
        onProgress: (done, total) => setLoadingText(`Rendering MCQ ${done}/${total}...`),
      });
      if (!slides.length) {
        onToast('No MCQ slices found to create slides');
        return;
      }
      onCreateSlides(slides, appendMode);
      onClose();
    } catch (err) {
      console.error(err);
      onToast('Failed to split PDF into MCQ slides');
    } finally {
      setLoadingText(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[82] bg-black/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
      onClick={(e) => e.target === e.currentTarget && !loadingText && onClose()}
    >
      <div className="w-full max-w-[920px] max-h-[90dvh] bg-[#161b24] border border-white/[0.14] rounded-2xl shadow-[0_28px_80px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden text-white">
        {/* Note 3 Dark Charcoal Header */}
        <div className="px-4 py-2.5 bg-gradient-to-b from-[#364154] to-[#262f3f] border-b border-white/[0.12] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#00c4ff]/15 border border-[#00c4ff]/35 flex items-center justify-center shrink-0">
              <Scissors className="w-4 h-4 text-[#7fe3ff]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold tracking-tight text-white truncate">
                Split PDF → 1 MCQ per Slide
              </h3>
              <p className="text-[11px] text-[#cbd5e1] truncate">
                {fileName
                  ? `${fileName} · ${totalQuestions} MCQ slide${totalQuestions === 1 ? '' : 's'} ready`
                  : 'Convert any scrolling multi-question PDF into clean single-MCQ slides'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={!!loadingText}
            aria-label="Close MCQ PDF Splitter"
            className="w-8 h-8 rounded-lg bg-white/[0.08] hover:bg-[#ff5468]/25 text-[#cbd5e1] hover:text-white flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0] || null;
            e.target.value = '';
            void handleFilePicked(f);
          }}
        />

        {!drafts.length ? (
          <div className="flex-1 p-6 flex flex-col items-center justify-center gap-4 text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#202938] border border-white/[0.12] flex items-center justify-center shadow-inner">
              {loadingText ? (
                <Loader2 className="w-8 h-8 text-[#38bdf8] animate-spin" />
              ) : (
                <FileText className="w-8 h-8 text-[#38bdf8]" />
              )}
            </div>
            <div className="max-w-md space-y-1.5">
              <div className="text-base font-extrabold text-white">
                {loadingText || 'Select a Multi-MCQ PDF'}
              </div>
              <p className="text-xs text-[#94a3b8] leading-relaxed">
                Auto-detects Q.1, Q.2, 1), 2), Hindi प्रश्न, 1-column or 2-column layouts, and
                puts every question on its own normal slide with space to write.
              </p>
            </div>
            {!loadingText && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-11 px-5 rounded-xl bg-gradient-to-b from-[#38bdf8] to-[#0284c7] hover:brightness-110 text-white text-sm font-extrabold flex items-center gap-2 shadow-lg n3-tap-pop"
              >
                <FilePlus2 className="w-4 h-4" />
                Choose PDF File
              </button>
            )}
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
            {/* Left Page List */}
            <aside className="w-full md:w-44 shrink-0 border-b md:border-b-0 md:border-r border-white/[0.08] bg-[#11161f] p-2 flex md:flex-col gap-1.5 overflow-x-auto md:overflow-y-auto">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="shrink-0 h-8 px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-[11px] font-bold text-[#7fe3ff] flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Other PDF
              </button>
              {drafts.map((d, idx) => {
                const count = buildRegionsFromDraft(d).length;
                const active = idx === activeIdx;
                return (
                  <button
                    key={d.pageNum}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`shrink-0 rounded-xl p-1.5 border text-left transition-colors flex md:flex-col gap-1.5 items-center md:items-stretch ${
                      active
                        ? 'bg-[#1b2b3d] border-[#38bdf8] ring-1 ring-[#38bdf8]/40'
                        : 'bg-white/[0.03] border-white/[0.08] hover:bg-white/[0.07]'
                    }`}
                  >
                    <img
                      src={d.previewDataUrl}
                      alt={`Page ${d.pageNum}`}
                      className="w-12 md:w-full h-14 md:h-20 object-contain bg-white rounded-md"
                    />
                    <div className="flex items-center justify-between gap-1 text-[10px] font-bold px-0.5">
                      <span className="text-[#cbd5e1]">P.{d.pageNum}</span>
                      <span className="px-1.5 py-0.5 rounded bg-[#00c4ff]/18 text-[#7fe3ff]">
                        {count} Q
                      </span>
                    </div>
                  </button>
                );
              })}
            </aside>

            {/* Interactive Cut Editor */}
            <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-[#0d1118]">
              {/* Cut Toolbar */}
              <div className="px-3 py-2 border-b border-white/[0.08] bg-[#141a24] flex flex-wrap items-center gap-1.5 shrink-0">
                <span className="text-[11px] font-bold text-[#94a3b8] mr-1">
                  Tap PDF to add/remove cut lines:
                </span>
                <button
                  type="button"
                  onClick={() => void handleToggleColMode('1col')}
                  className={`h-7 px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1 border ${
                    activeDraft?.colMode === '1col'
                      ? 'bg-[#00c4ff]/20 border-[#00c4ff] text-[#7fe3ff]'
                      : 'bg-white/[0.05] border-white/[0.08] text-[#cbd5e1]'
                  }`}
                >
                  <Rows3 className="w-3.5 h-3.5" />1 Col
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggleColMode('2col')}
                  className={`h-7 px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1 border ${
                    activeDraft?.colMode === '2col'
                      ? 'bg-[#00c4ff]/20 border-[#00c4ff] text-[#7fe3ff]'
                      : 'bg-white/[0.05] border-white/[0.08] text-[#cbd5e1]'
                  }`}
                >
                  <Columns2 className="w-3.5 h-3.5" />2 Col
                </button>

                <button
                  type="button"
                  onClick={() => handleAddEvenCuts(3)}
                  className="h-7 px-2 rounded-lg text-[11px] font-bold bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[#cbd5e1]"
                >
                  ÷3
                </button>
                <button
                  type="button"
                  onClick={() => handleAddEvenCuts(4)}
                  className="h-7 px-2 rounded-lg text-[11px] font-bold bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[#cbd5e1]"
                >
                  ÷4
                </button>
                <button
                  type="button"
                  onClick={() => void handleRunOcr()}
                  disabled={ocrBusy}
                  className="h-7 px-2.5 rounded-lg text-[11px] font-bold bg-[#a855f7]/15 hover:bg-[#a855f7]/25 border border-[#a855f7]/40 text-[#e9d5ff] flex items-center gap-1"
                >
                  {ocrBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ScanText className="w-3.5 h-3.5" />
                  )}
                  OCR Detect
                </button>
                <button
                  type="button"
                  onClick={handleClearPageCuts}
                  className="ml-auto h-7 px-2 rounded-lg text-[11px] font-bold bg-white/[0.05] hover:bg-[#ff5468]/20 text-[#94a3b8] hover:text-[#ff8796] flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  Clear Cuts
                </button>
              </div>

              {/* Preview Image with Overlay Cut Lines */}
              <div className="flex-1 overflow-auto p-3 flex justify-center items-start">
                {activeDraft && (
                  <div
                    onClick={handlePreviewClick}
                    className="relative inline-block cursor-crosshair select-none rounded-lg overflow-hidden shadow-2xl border border-white/15 bg-white max-w-[540px] w-full"
                  >
                    <img
                      src={activeDraft.previewDataUrl}
                      alt={`Page ${activeDraft.pageNum} preview`}
                      className="w-full h-auto block pointer-events-none"
                    />
                    {activeDraft.colMode === '2col' && (
                      <div className="absolute top-0 bottom-0 left-1/2 w-[2px] -translate-x-1/2 bg-[#38bdf8]/60 pointer-events-none" />
                    )}

                    {/* Slice Highlight Bands */}
                    {activeRegions.map((reg, i) => (
                      <div
                        key={reg.id}
                        style={{
                          left: `${reg.xRatio * 100}%`,
                          width: `${reg.wRatio * 100}%`,
                          top: `${reg.yStartRatio * 100}%`,
                          height: `${(reg.yEndRatio - reg.yStartRatio) * 100}%`,
                        }}
                        className="absolute border border-dashed border-[#0284c7]/45 bg-[#0ea5e9]/[0.05] pointer-events-none"
                      >
                        <span className="inline-flex items-center gap-1 m-1 px-1.5 py-0.5 rounded bg-[#0f172a]/85 text-[#7fe3ff] text-[10px] font-extrabold shadow">
                          Q{i + 1}
                          {reg.answerKey ? ` · Ans ${reg.answerKey}` : ''}
                        </span>
                      </div>
                    ))}

                    {/* Interactive Cut Lines */}
                    {([0, 1] as const).map((colIdx) => {
                      if (colIdx === 1 && activeDraft.colMode !== '2col') return null;
                      const leftPct = activeDraft.colMode === '2col' ? (colIdx === 0 ? 0 : 50) : 0;
                      const widthPct = activeDraft.colMode === '2col' ? 50 : 100;
                      return activeDraft.colCuts[colIdx].map((yR, cIdx) => (
                        <div
                          key={`${colIdx}-${cIdx}-${yR}`}
                          style={{
                            left: `${leftPct}%`,
                            width: `${widthPct}%`,
                            top: `${yR * 100}%`,
                          }}
                          className="absolute -translate-y-1/2 h-4 flex items-center group"
                        >
                          <div className="w-full h-[2px] bg-[#f43f5e] shadow-[0_0_6px_rgba(244,63,94,0.85)]" />
                          <button
                            type="button"
                            onClick={(e) => handleRemoveCut(colIdx, cIdx, e)}
                            title="Remove cut line"
                            className="absolute right-1.5 w-5 h-5 rounded-full bg-[#f43f5e] text-white text-[10px] font-black flex items-center justify-center shadow"
                          >
                            ×
                          </button>
                        </div>
                      ));
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Footer Controls */}
        {drafts.length > 0 && (
          <div className="px-4 py-2.5 bg-[#151a24] border-t border-white/[0.1] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-[#94a3b8]">Slide BG:</span>
              <div className="flex items-center gap-1">
                {TEMPLATE_OPTIONS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTemplate(t.id)}
                    title={`${t.label} Board`}
                    className={`h-7 px-2 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 ${
                      template === t.id
                        ? 'border-[#38bdf8] bg-[#1e2d40] text-white'
                        : 'border-white/[0.1] bg-white/[0.04] text-[#94a3b8]'
                    }`}
                  >
                    <span className={`w-3 h-3 rounded-sm border border-white/25 ${t.swatch}`} />
                    {t.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setCleanWhiteBg((v) => !v)}
                className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 ${
                  cleanWhiteBg
                    ? 'bg-[#10d47a]/18 border-[#10d47a]/50 text-[#6ee7b7]'
                    : 'bg-white/[0.04] border-white/[0.1] text-[#cbd5e1]'
                }`}
              >
                <Eraser className="w-3.5 h-3.5" />
                Clean Paper BG
              </button>

              {hasExistingPages && (
                <button
                  type="button"
                  onClick={() => setAppendMode((v) => !v)}
                  className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 ${
                    appendMode
                      ? 'bg-[#00c4ff]/15 border-[#00c4ff]/45 text-[#7fe3ff]'
                      : 'bg-white/[0.04] border-white/[0.1] text-[#cbd5e1]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  {appendMode ? 'Append Slides' : 'Replace Slides'}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleCreate()}
              disabled={!!loadingText || totalQuestions === 0}
              className="h-9 px-4 rounded-xl bg-gradient-to-b from-[#10d47a] to-[#059669] hover:brightness-110 disabled:opacity-50 text-[#052e16] text-xs font-extrabold flex items-center gap-1.5 shadow-lg n3-tap-pop"
            >
              {loadingText ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{loadingText}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Create {totalQuestions} Normal MCQ Slide{totalQuestions === 1 ? '' : 's'}</span>
                  <Check className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
