import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  Columns2,
  HelpCircle,
  Maximize2,
  Minimize2,
  Moon,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Square,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Handedness } from '../types/board';
import { isSoundMuted, setSoundMuted, subscribeSoundMuted } from '../utils/soundFx';
import {
  N3MaxAreaIcon,
  N3PollChartIcon,
  N3RecCamIcon,
  N3SlidesDrawerIcon,
  N3ToolsGearIcon,
} from './Note3Icons';

interface TopHeaderProps {
  logoSrc: string;
  academyName: string;
  onUploadLogo: (file: File) => void;
  onToggleLeftSidebar: () => void;
  onToggleRightSidebar: () => void;
  leftOpen: boolean;
  rightOpen: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onOpenHelp: () => void;
  onTogglePoll: () => void;
  pollRunning: boolean;
  pollOpen: boolean;
  handedness: Handedness;
  onToggleHandedness: () => void;
  hasPages: boolean;
  isPdfPage: boolean;
  isDarkPdf: boolean;
  onToggleDarkPdf: () => void;
  onOpenClassWrap: () => void;
  splitMode: boolean;
  onToggleSplitMode: () => void;
  onEnterTvMode: () => void;
  recordingClass: boolean;
  recordingPaused: boolean;
  recordingSec: number;
  onToggleRecording: () => void;
  onTogglePauseRecording: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  logoSrc,
  academyName,
  onUploadLogo,
  onToggleLeftSidebar,
  onToggleRightSidebar,
  leftOpen,
  rightOpen,
  isFullscreen,
  onToggleFullscreen,
  onOpenHelp,
  onTogglePoll,
  pollRunning,
  pollOpen,
  handedness,
  onToggleHandedness,
  hasPages,
  isPdfPage,
  isDarkPdf,
  onToggleDarkPdf,
  onOpenClassWrap,
  splitMode,
  onToggleSplitMode,
  onEnterTvMode,
  recordingClass,
  recordingPaused,
  recordingSec,
  onToggleRecording,
  onTogglePauseRecording,
}) => {
  const [clock, setClock] = useState(() => {
    const n = new Date();
    return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`;
  });
  const [timerSec, setTimerSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [soundMuted, setSoundMutedState] = useState(() => isSoundMuted());
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = setInterval(() => {
      const n = new Date();
      setClock(`${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setTimerSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    return subscribeSoundMuted(setSoundMutedState);
  }, []);

  useEffect(() => {
    if (!moreOpen) return;
    const close = (e: PointerEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [moreOpen]);

  const formatTimer = (sec: number) => {
    const h = String(Math.floor(sec / 3600)).padStart(2, '0');
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  const brandZone = (
    <div className="flex items-center gap-2 min-w-0">
      <button
        type="button"
        onClick={onToggleLeftSidebar}
        aria-label="Toggle slides drawer"
        title="Slides & Pages"
        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all ${
          leftOpen
            ? 'bg-gradient-to-b from-[#0ea5e9] to-[#0284c7] border border-[#7dd3fc] border-b-[2.5px] border-b-[#0369a1] shadow-[0_0_12px_rgba(56,189,248,0.45)]'
            : 'n3-keycap-dark'
        }`}
      >
        <N3SlidesDrawerIcon className="w-5 h-5" active={leftOpen} />
      </button>

      <label
        title="Change academy logo"
        className={`w-9 h-9 rounded-xl border border-[#2a3447] overflow-hidden flex items-center justify-center cursor-pointer shrink-0 hover:border-[#00c4ff] transition-colors relative ${
          logoSrc === '/academy-logo.png' ? 'bg-[#0b0e14]' : 'bg-white'
        }`}
      >
        {logoSrc ? (
          <img src={logoSrc} alt="Academy logo" className="w-full h-full object-contain" />
        ) : (
          <Plus className="w-4 h-4 text-slate-500" />
        )}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onUploadLogo(f);
            e.target.value = '';
          }}
        />
      </label>

      <h1 className="hidden sm:block text-[15px] font-bold tracking-tight text-[#f1f5f9] truncate whitespace-nowrap max-w-[220px]">
        {academyName || 'Aaj to Kal Academy'}
      </h1>
    </div>
  );

  const clockZone = (
    <div className="hidden lg:flex items-center gap-3 text-sm text-[#cbd5e1]">
      <div className="flex items-center gap-1 bg-[#111622] border border-[#2a3447] rounded-xl px-2 h-9 shadow-inner">
        <span className="font-mono-num text-[13px] font-bold tracking-tight text-[#f1f5f9] min-w-[64px]">
          {formatTimer(timerSec)}
        </span>
        <button
          type="button"
          onClick={() => setTimerRunning((r) => !r)}
          aria-label={timerRunning ? 'Pause timer' : 'Start timer'}
          title={timerRunning ? 'Pause class timer' : 'Start class timer'}
          className="n3-keycap-dark w-7 h-7 rounded-lg flex items-center justify-center text-[#10d47a]"
        >
          {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => {
            setTimerRunning(false);
            setTimerSec(0);
          }}
          aria-label="Reset timer"
          title="Reset class timer"
          className="n3-keycap-dark w-7 h-7 rounded-lg flex items-center justify-center text-[#cbd5e1] hover:text-white"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      <span className="font-mono-num text-[13px] font-semibold text-[#94a3b8] whitespace-nowrap">
        {clock}
      </span>
    </div>
  );

  const actionsZone = (
    <div className="flex items-center gap-1 shrink-0">
      {hasPages && (
        <div className="flex items-center gap-0.5">
          {recordingClass && (
            <button
              type="button"
              onClick={onTogglePauseRecording}
              title={recordingPaused ? 'Resume recording' : 'Pause recording'}
              aria-label={recordingPaused ? 'Resume recording' : 'Pause recording'}
              className="n3-keycap-dark w-9 h-9 rounded-xl text-[#facc15] flex items-center justify-center shrink-0"
            >
              {recordingPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleRecording}
            title={recordingClass ? 'Stop & Save Class Recording' : 'Record Class (Voice + Board)'}
            aria-label={recordingClass ? 'Stop recording' : 'Record class'}
            className={`h-9 px-2.5 rounded-xl flex items-center gap-1.5 text-xs font-bold shrink-0 transition-all ${
              recordingClass
                ? 'bg-gradient-to-b from-[#b91c1c] to-[#7f1d1d] border border-[#f87171] border-b-[2.5px] border-b-[#450a0a] text-white shadow-[0_0_14px_rgba(239,68,68,0.45)]'
                : 'n3-keycap-dark text-[#eef2f7]'
            }`}
          >
            {recordingClass ? (
              <>
                <Square className="w-3.5 h-3.5 fill-[#ff2a4b] text-[#ff2a4b]" />
                <span className="font-mono-num">
                  {String(Math.floor(recordingSec / 60)).padStart(2, '0')}:
                  {String(recordingSec % 60).padStart(2, '0')}
                </span>
              </>
            ) : (
              <>
                <N3RecCamIcon className="w-5 h-5" recording={false} />
                <span className="hidden md:inline">Rec</span>
              </>
            )}
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={onTogglePoll}
        title="Live Poll"
        className={`h-9 px-2.5 rounded-xl flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
          pollOpen
            ? 'bg-gradient-to-b from-[#0ea5e9] to-[#0284c7] border border-[#7dd3fc] border-b-[2.5px] border-b-[#0369a1] text-white shadow-[0_0_12px_rgba(56,189,248,0.45)]'
            : 'n3-keycap-dark text-[#eef2f7]'
        }`}
      >
        {pollRunning && (
          <span className="w-2 h-2 rounded-full bg-[#ff5468] poll-dot-live shrink-0" />
        )}
        <N3PollChartIcon className="w-4.5 h-4.5" />
        <span className="hidden sm:inline">Poll</span>
      </button>

      {hasPages && (
        <button
          type="button"
          onClick={onEnterTvMode}
          title="Hide Header for Maximum Writing Area"
          aria-label="Hide header"
          className="n3-keycap-dark h-9 px-2.5 rounded-xl text-[#eef2f7] flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0"
        >
          <N3MaxAreaIcon className="w-4.5 h-4.5" />
          <span className="hidden md:inline">Max</span>
        </button>
      )}

      {/* Clean Secondary Actions Dropdown */}
      <div ref={moreRef} className="relative">
        <button
          type="button"
          onClick={() => setMoreOpen((o) => !o)}
          aria-label="More display options"
          title="More options"
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all ${
            moreOpen || splitMode
              ? 'bg-gradient-to-b from-[#0ea5e9] to-[#0284c7] border border-[#7dd3fc] border-b-[2.5px] border-b-[#0369a1] text-white shadow-[0_0_12px_rgba(56,189,248,0.45)]'
              : 'n3-keycap-dark text-[#eef2f7]'
          }`}
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>

        {moreOpen && (
          <div
            className={`absolute top-12 z-[70] w-52 rounded-2xl bg-[#111622]/96 backdrop-blur-xl border border-[#2a3447] p-1.5 shadow-[0_18px_48px_rgba(0,0,0,0.75)] space-y-1 ${
              handedness === 'left' ? 'left-0' : 'right-0'
            }`}
          >
            {hasPages && (
              <>
                {isPdfPage && (
                  <button
                    type="button"
                    onClick={() => {
                      onToggleDarkPdf();
                      setMoreOpen(false);
                    }}
                    className={`w-full h-10 px-3 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition-colors ${
                      isDarkPdf
                        ? 'bg-[#2a2310] text-[#fde047]'
                        : 'text-[#e2e8f0] hover:bg-[#1a2232]'
                    }`}
                  >
                    {isDarkPdf ? (
                      <Sun className="w-4 h-4 text-[#fde047]" />
                    ) : (
                      <Moon className="w-4 h-4 text-[#facc15]" />
                    )}
                    <span>{isDarkPdf ? 'Normal Light PDF' : 'Studio Dark PDF'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onToggleSplitMode();
                    setMoreOpen(false);
                  }}
                  className={`w-full h-10 px-3 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition-colors ${
                    splitMode
                      ? 'bg-[#0b3d52] text-[#7fe3ff]'
                      : 'text-[#e2e8f0] hover:bg-[#1a2232]'
                  }`}
                >
                  <Columns2 className="w-4 h-4 text-[#00c4ff]" />
                  <span>{splitMode ? 'Exit Split Board' : '50/50 Split Board'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onEnterTvMode();
                    setMoreOpen(false);
                  }}
                  className="w-full h-10 px-3 rounded-xl text-xs font-semibold text-[#e2e8f0] hover:bg-[#1a2232] flex items-center gap-2.5 transition-colors"
                >
                  <N3MaxAreaIcon className="w-4 h-4" />
                  <span>Hide Top Bar (TV View)</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                onOpenClassWrap();
                setMoreOpen(false);
              }}
              className="w-full h-10 px-3 rounded-xl text-xs font-semibold text-[#fde047] hover:bg-[#1a2232] flex items-center gap-2.5 transition-colors"
            >
              <Award className="w-4 h-4 text-[#facc15]" />
              <span>Class Poster &amp; Exports</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleHandedness();
                setMoreOpen(false);
              }}
              className="w-full h-10 px-3 rounded-xl text-xs font-semibold text-[#e2e8f0] hover:bg-[#1a2232] flex items-center gap-2.5 transition-colors"
            >
              <ArrowLeftRight className="w-4 h-4 text-[#00c4ff]" />
              <span>Move Controls ({handedness === 'left' ? 'Right' : 'Left'})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleFullscreen();
                setMoreOpen(false);
              }}
              className="w-full h-10 px-3 rounded-xl text-xs font-semibold text-[#e2e8f0] hover:bg-[#1a2232] flex items-center gap-2.5 transition-colors"
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4 text-[#94a3b8]" />
              ) : (
                <Maximize2 className="w-4 h-4 text-[#94a3b8]" />
              )}
              <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !soundMuted;
                setSoundMuted(next);
                setSoundMutedState(next);
              }}
              className="w-full h-10 px-3 rounded-xl text-xs font-semibold text-[#e2e8f0] hover:bg-[#1a2232] flex items-center gap-2.5 transition-colors"
            >
              {soundMuted ? (
                <VolumeX className="w-4 h-4 text-[#fb7185]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#10d47a]" />
              )}
              <span>{soundMuted ? 'Sound FX: Muted' : 'Sound FX: On'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenHelp();
                setMoreOpen(false);
              }}
              className="w-full h-10 px-3 rounded-xl text-xs font-semibold text-[#e2e8f0] hover:bg-[#1a2232] flex items-center gap-2.5 transition-colors"
            >
              <HelpCircle className="w-4 h-4 text-[#94a3b8]" />
              <span>Touch &amp; Palm Guide</span>
            </button>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onToggleRightSidebar}
        className={`h-9 px-2.5 rounded-xl flex items-center gap-1.5 text-xs font-extrabold whitespace-nowrap shrink-0 transition-all ${
          rightOpen
            ? 'bg-gradient-to-b from-[#0ea5e9] to-[#0284c7] border border-[#7dd3fc] border-b-[2.5px] border-b-[#0369a1] text-white shadow-[0_0_14px_rgba(56,189,248,0.5)]'
            : 'n3-keycap text-[#0f172a]'
        }`}
      >
        <N3ToolsGearIcon className="w-4.5 h-4.5" />
        <span>Tools</span>
      </button>
    </div>
  );

  return (
    <header className="h-[48px] shrink-0 z-50 n3-charcoal-bar backdrop-blur-md px-3 flex items-center justify-between gap-3">
      {handedness === 'left' ? (
        <>
          {actionsZone}
          {clockZone}
          {brandZone}
        </>
      ) : (
        <>
          {brandZone}
          {clockZone}
          {actionsZone}
        </>
      )}
    </header>
  );
};
