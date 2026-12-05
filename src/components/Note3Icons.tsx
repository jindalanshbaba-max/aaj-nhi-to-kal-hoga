import React, { useId } from 'react';
import type { BoardTemplate, BrushType, ShapeType } from '../types/board';

interface IconProps {
  className?: string;
}

/* =========================================================================
   NOTE 3 SKEUOMORPHIC ILLUSTRATED DOCK & UI ICONS
   Every SVG uses React.useId() for gradient IDs so multiple instances
   on the same canvas/toolbar never collide.
   ========================================================================= */

export const N3SelectIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
      <defs>
        <linearGradient id={`${uid}-g`} x1="6" y1="4" x2="24" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#64748b" />
          <stop offset="45%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
      </defs>
      <path
        d="M8.5 4.2L24.8 18.4L17.4 19.3L20.9 27.1L17.6 28.6L14.1 20.8L8.5 25.4V4.2Z"
        fill="#000000"
        fillOpacity="0.24"
        transform="translate(1.4 1.6)"
      />
      <path
        d="M8 3.5L24.5 17.8L17 18.8L20.6 26.7L17.2 28.2L13.6 20.4L8 25V3.5Z"
        fill={`url(#${uid}-g)`}
        stroke="#ffffff"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M9.6 6.2L14 14.5L9.6 21.5V6.2Z" fill="#ffffff" fillOpacity="0.22" />
    </svg>
  );
};

export const N3HandIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
      <defs>
        <linearGradient id={`${uid}-hand`} x1="8" y1="4" x2="24" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
      </defs>
      <path
        d="M11.2 15.5V7.8C11.2 6.8 12 6 13 6C14 6 14.8 6.8 14.8 7.8V14.2V5.4C14.8 4.4 15.6 3.6 16.6 3.6C17.6 3.6 18.4 4.4 18.4 5.4V14.2V6.6C18.4 5.6 19.2 4.8 20.2 4.8C21.2 4.8 22 5.6 22 6.6V15.4V10C22 9 22.8 8.2 23.8 8.2C24.8 8.2 25.6 9 25.6 10V18.8C25.6 23.8 22.1 27.6 16.8 27.6C12.9 27.6 10.6 25.6 8.3 22.2L6.2 18.8C5.6 17.9 5.9 16.7 6.8 16.1C7.7 15.5 8.8 15.8 9.4 16.7L11.2 19.2V15.5Z"
        fill="#020617"
        fillOpacity="0.22"
        transform="translate(1 1.4)"
      />
      <path
        d="M11.2 15.5V7.8C11.2 6.8 12 6 13 6C14 6 14.8 6.8 14.8 7.8V14.2V5.4C14.8 4.4 15.6 3.6 16.6 3.6C17.6 3.6 18.4 4.4 18.4 5.4V14.2V6.6C18.4 5.6 19.2 4.8 20.2 4.8C21.2 4.8 22 5.6 22 6.6V15.4V10C22 9 22.8 8.2 23.8 8.2C24.8 8.2 25.6 9 25.6 10V18.8C25.6 23.8 22.1 27.6 16.8 27.6C12.9 27.6 10.6 25.6 8.3 22.2L6.2 18.8C5.6 17.9 5.9 16.7 6.8 16.1C7.7 15.5 8.8 15.8 9.4 16.7L11.2 19.2V15.5Z"
        fill={`url(#${uid}-hand)`}
        stroke="#0f172a"
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path d="M13 21.5C15 24 19 24.5 21.5 22" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.7" strokeLinecap="round" />
    </svg>
  );
};

export const N3PenIcon: React.FC<IconProps & { inkColor?: string }> = ({
  className = 'w-6 h-6',
  inkColor = '#0284c7',
}) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
      <defs>
        <linearGradient id={`${uid}-wood`} x1="10" y1="7" x2="22" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="50%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id={`${uid}-body`} x1="9" y1="15" x2="23" y2="15" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="35%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
        <linearGradient id={`${uid}-metal`} x1="9" y1="12" x2="23" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
      </defs>
      <path
        d="M16 2.8L21.8 12.2H10.2L16 2.8Z"
        fill={`url(#${uid}-wood)`}
        stroke="#0f172a"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d="M16 2.4L18.8 7H13.2L16 2.4Z" fill={inkColor} stroke="#0f172a" strokeWidth="0.9" />
      <rect x="9.5" y="12" width="13" height="3.3" rx="1.1" fill={`url(#${uid}-metal)`} stroke="#334155" strokeWidth="1" />
      <path
        d="M9.7 15.3H22.3V27.4C22.3 28.5 21.4 29.4 20.3 29.4H11.7C10.6 29.4 9.7 28.5 9.7 27.4V15.3Z"
        fill={`url(#${uid}-body)`}
        stroke="#e2e8f0"
        strokeWidth="1"
      />
      <rect x="10.4" y="18.2" width="11.2" height="3.8" rx="0.6" fill={inkColor} />
      <rect x="12" y="15.9" width="2.4" height="12.6" rx="1.2" fill="#ffffff" fillOpacity="0.32" />
    </svg>
  );
};

export const N3EraserIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
      <defs>
        <linearGradient id={`${uid}-blue`} x1="6" y1="10" x2="18" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="50%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </linearGradient>
        <linearGradient id={`${uid}-white`} x1="12" y1="8" x2="26" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="65%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
      </defs>
      <g transform="rotate(-35 16 16)">
        <rect x="6" y="11.5" width="20.5" height="12" rx="2.8" fill="#000" fillOpacity="0.24" />
        <rect
          x="13"
          y="9.2"
          width="13.8"
          height="11.8"
          rx="2.2"
          fill={`url(#${uid}-white)`}
          stroke="#1e293b"
          strokeWidth="1.2"
        />
        <rect
          x="5.3"
          y="9.2"
          width="10.8"
          height="11.8"
          rx="2.2"
          fill={`url(#${uid}-blue)`}
          stroke="#1e3a8a"
          strokeWidth="1.2"
        />
        <rect x="6.8" y="10.8" width="18" height="2.4" rx="1.2" fill="#ffffff" fillOpacity="0.58" />
      </g>
    </svg>
  );
};

export const N3ShapesDockIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
      <defs>
        <radialGradient id={`${uid}-s1`} cx="35%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#bae6fd" />
          <stop offset="55%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0369a1" />
        </radialGradient>
        <linearGradient id={`${uid}-s2`} x1="10" y1="9" x2="22" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="55%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id={`${uid}-sq`} x1="14" y1="14" x2="27" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
      </defs>
      <circle cx="11.5" cy="12" r="7.8" fill={`url(#${uid}-s1)`} stroke="#0c4a6e" strokeWidth="1.3" />
      <rect
        x="14.5"
        y="14"
        width="12.5"
        height="12.5"
        rx="2.4"
        fill={`url(#${uid}-sq)`}
        stroke="#0f172a"
        strokeWidth="1.3"
      />
      <path
        d="M14 9.5L22.5 24.5H5.5L14 9.5Z"
        fill={`url(#${uid}-s2)`}
        stroke="#78350f"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const N3TextAIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
      <defs>
        <linearGradient id={`${uid}-a`} x1="6" y1="5" x2="18" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor="#bae6fd" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
      </defs>
      <text
        x="4.5"
        y="24.5"
        fill={`url(#${uid}-a)`}
        stroke="#0f172a"
        strokeWidth="1.1"
        fontFamily="Georgia, serif"
        fontWeight="900"
        fontSize="23"
      >
        A
      </text>
      <path
        d="M23.5 6L28 10.5L19.5 19L14.5 19.5L15 14.5L23.5 6Z"
        fill="#38bdf8"
        stroke="#0f172a"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d="M22.5 7.5L26.5 11.5" stroke="#ffffff" strokeWidth="1.3" />
    </svg>
  );
};

export const N3LassoIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
    <ellipse
      cx="16"
      cy="13"
      rx="10"
      ry="7"
      stroke="#38bdf8"
      strokeWidth="2.6"
      strokeDasharray="3.8 2.6"
      fill="#7dd3fc"
      fillOpacity="0.35"
    />
    <path d="M13 19.5C13 23.5 17 25.5 19.5 27.5" stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" />
    <path d="M13 19.5C13 23.5 17 25.5 19.5 27.5" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
    <circle cx="13.5" cy="19.5" r="2.8" fill="#facc15" stroke="#78350f" strokeWidth="1.3" />
  </svg>
);

export const N3LaserIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
    <circle cx="22.5" cy="9.5" r="6.5" fill="#ff2a4b" fillOpacity="0.28" />
    <circle cx="22.5" cy="9.5" r="3.4" fill="#ff2a4b" stroke="#ffffff" strokeWidth="1.2" />
    <path d="M5.5 26.5L18.5 13.5" stroke="#e2e8f0" strokeWidth="5.4" strokeLinecap="round" />
    <path d="M5.5 26.5L18.5 13.5" stroke="#1e293b" strokeWidth="3.8" strokeLinecap="round" />
    <path d="M14.5 17.5L19 13" stroke="#ff2a4b" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M22.5 3.2V5.4M28.8 9.5H26.6M26.6 5.4L25 7" stroke="#fb7185" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const N3UndoIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
      <defs>
        <linearGradient id={`${uid}-head`} x1="5" y1="5" x2="14" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
      </defs>
      <path
        d="M12.5 9.5H19.5C23.642 9.5 27 12.858 27 17C27 21.142 23.642 24.5 19.5 24.5H11"
        stroke="#ffffff"
        strokeOpacity="0.6"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M12.5 9.5H19.5C23.642 9.5 27 12.858 27 17C27 21.142 23.642 24.5 19.5 24.5H11"
        stroke="#334155"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M13.5 4.4L5 10L13.5 15.6V4.4Z"
        fill={`url(#${uid}-head)`}
        stroke="#0f172a"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const N3RedoIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
      <defs>
        <linearGradient id={`${uid}-head`} x1="18" y1="5" x2="27" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
      </defs>
      <path
        d="M19.5 9.5H12.5C8.358 9.5 5 12.858 5 17C5 21.142 8.358 24.5 12.5 24.5H21"
        stroke="#ffffff"
        strokeOpacity="0.6"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M19.5 9.5H12.5C8.358 9.5 5 12.858 5 17C5 21.142 8.358 24.5 12.5 24.5H21"
        stroke="#334155"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M18.5 4.4L27 10L18.5 15.6V4.4Z"
        fill={`url(#${uid}-head)`}
        stroke="#0f172a"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const N3ToolboxIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
      <defs>
        <linearGradient id={`${uid}-tb`} x1="4" y1="10" x2="28" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="50%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
        <linearGradient id={`${uid}-lid`} x1="4" y1="8" x2="28" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="55%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </linearGradient>
      </defs>
      <path d="M11.5 9V6.5C11.5 5.4 12.4 4.5 13.5 4.5H18.5C19.6 4.5 20.5 5.4 20.5 6.5V9" stroke="#64748b" strokeWidth="2.6" strokeLinecap="round" />
      <rect x="4" y="9.5" width="24" height="17.5" rx="3.2" fill={`url(#${uid}-tb)`} stroke="#0f172a" strokeWidth="1.3" />
      <path d="M4 12.5C4 10.8 5.3 9.5 7 9.5H25C26.7 9.5 28 10.8 28 12.5V16H4V12.5Z" fill={`url(#${uid}-lid)`} stroke="#1e3a8a" strokeWidth="1.2" />
      <rect x="13.5" y="13.8" width="5" height="4.8" rx="1.2" fill="#facc15" stroke="#713f12" strokeWidth="1.1" />
    </svg>
  );
};

export const N3SlidesIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
    <rect x="4" y="5.5" width="20" height="16" rx="2.6" fill="#bae6fd" stroke="#0369a1" strokeWidth="1.4" />
    <rect x="8" y="9.5" width="20" height="16.5" rx="2.6" fill="#ffffff" stroke="#0f172a" strokeWidth="1.4" />
    <line x1="11.5" y1="14.2" x2="24" y2="14.2" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" />
    <line x1="11.5" y1="18.2" x2="21.5" y2="18.2" stroke="#94a3b8" strokeWidth="1.9" strokeLinecap="round" />
    <line x1="11.5" y1="22" x2="18.5" y2="22" stroke="#cbd5e1" strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

export const N3MaxAreaIcon: React.FC<IconProps & { active?: boolean }> = ({
  className = 'w-6 h-6',
  active = false,
}) => (
  <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
    <rect
      x="4"
      y="5.5"
      width="24"
      height="21"
      rx="3.2"
      fill={active ? '#7dd3fc' : '#f1f5f9'}
      stroke="#0f172a"
      strokeWidth="1.4"
    />
    <path d="M9 13V9.5H12.5M23 13V9.5H19.5M9 19V22.5H12.5M23 19V22.5H19.5" stroke="#0284c7" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const N3SubjectIcon: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 36 36" className={`${className} n3-icon-3d`} fill="none">
    <circle cx="18" cy="18" r="14" fill="#0ea5e9" fillOpacity="0.22" />
    <ellipse cx="18" cy="18" rx="12.5" ry="5.2" transform="rotate(30 18 18)" stroke="#7dd3fc" strokeWidth="1.8" />
    <ellipse cx="18" cy="18" rx="12.5" ry="5.2" transform="rotate(-30 18 18)" stroke="#38bdf8" strokeWidth="1.8" />
    <ellipse cx="18" cy="18" rx="12.5" ry="5.2" transform="rotate(90 18 18)" stroke="#bae6fd" strokeWidth="1.6" />
    <circle cx="18" cy="18" r="3.6" fill="#facc15" stroke="#ffffff" strokeWidth="1.2" />
    <circle cx="27" cy="12" r="2" fill="#34d399" />
    <circle cx="9" cy="24" r="2" fill="#f472b6" />
  </svg>
);

export const N3DisciplineBookIcon: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 36 36" className={`${className} n3-icon-3d`} fill="none">
    <path d="M5 8C5 6.9 5.9 6 7 6H16.5C17.6 6 18 6.8 18 8V29C18 27.9 16.5 27.2 15 27.2H7C5.9 27.2 5 26.3 5 25.2V8Z" fill="#e2e8f0" stroke="#334155" strokeWidth="1.3" />
    <path d="M31 8C31 6.9 30.1 6 29 6H19.5C18.4 6 18 6.8 18 8V29C18 27.9 19.5 27.2 21 27.2H29C30.1 27.2 31 26.3 31 25.2V8Z" fill="#ffffff" stroke="#334155" strokeWidth="1.3" />
    <path d="M22 10H26V16L24 14.2L22 16V10Z" fill="#ef4444" />
    <path d="M8.5 19L14.5 11.5V19H8.5Z" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.1" />
  </svg>
);

export const N3ThemesIcon: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 36 36" className={`${className} n3-icon-3d`} fill="none">
    <rect x="4" y="6" width="28" height="22" rx="3.2" fill="#0f766e" stroke="#e2e8f0" strokeWidth="2" />
    <rect x="7" y="9" width="22" height="16" rx="1.6" fill="#145338" />
    <circle cx="14" cy="17" r="4" stroke="#facc15" strokeWidth="1.7" />
    <path d="M21 21L24.5 14L28 21H21Z" stroke="#7dd3fc" strokeWidth="1.6" />
  </svg>
);

/* =========================================================================
   NOTE 3D PHYSICAL BRUSH ILLUSTRATIONS (Used inside Pen & Brushes Popover)
   ========================================================================= */

export const N3BrushThumb: React.FC<{ brush: BrushType; inkColor: string; className?: string }> = ({
  brush,
  inkColor,
  className = 'w-9 h-12',
}) => {
  const uid = useId();

  if (brush === 'normal') {
    return (
      <svg viewBox="0 0 36 52" className={`${className} n3-icon-3d`} fill="none">
        <defs>
          <linearGradient id={`${uid}-p`} x1="11" y1="16" x2="25" y2="16" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="38%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>
          <linearGradient id={`${uid}-w`} x1="11" y1="10" x2="25" y2="10" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fef3c7" />
            <stop offset="65%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
        </defs>
        <path d="M18 3L25 16H11L18 3Z" fill={`url(#${uid}-w)`} stroke="#78350f" strokeWidth="1.1" />
        <path d="M18 2.6L21 8.2H15L18 2.6Z" fill={inkColor} />
        <rect x="10.8" y="15.8" width="14.4" height="3.2" rx="1" fill="#e2e8f0" stroke="#475569" strokeWidth="0.9" />
        <rect x="11" y="19" width="14" height="30" rx="2.4" fill={`url(#${uid}-p)`} stroke="#0f172a" strokeWidth="1.1" />
        <rect x="11.5" y="23" width="13" height="5" fill={inkColor} />
        <rect x="13.5" y="19.8" width="2.6" height="27.5" rx="1.3" fill="#ffffff" fillOpacity="0.28" />
      </svg>
    );
  }

  if (brush === 'highlighter') {
    return (
      <svg viewBox="0 0 36 52" className={`${className} n3-icon-3d`} fill="none">
        <defs>
          <linearGradient id={`${uid}-hl`} x1="9" y1="17" x2="27" y2="17" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="60%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>
        </defs>
        <path d="M13 6L23 2.8V13H13V6Z" fill={inkColor} stroke="#1e293b" strokeWidth="1.1" />
        <rect x="11.5" y="13" width="13" height="4.2" rx="1.2" fill="#cbd5e1" stroke="#334155" strokeWidth="1" />
        <rect x="9.5" y="17.2" width="17" height="31.8" rx="3.5" fill={`url(#${uid}-hl)`} stroke="#334155" strokeWidth="1.2" />
        <rect x="10.4" y="23" width="15.2" height="16" fill={inkColor} fillOpacity="0.9" />
        <rect x="12" y="18.8" width="3.2" height="28" rx="1.6" fill="#ffffff" fillOpacity="0.52" />
      </svg>
    );
  }

  if (brush === 'neon') {
    return (
      <svg viewBox="0 0 36 52" className={`${className} n3-icon-3d`} fill="none">
        <circle cx="18" cy="11" r="9.5" fill={inkColor} fillOpacity="0.34" />
        <path d="M18 3.6C15 8.8 13.5 11.8 13.5 14.5C13.5 16.9 15.5 18.2 18 18.2C20.5 18.2 22.5 16.9 22.5 14.5C22.5 11.8 21 8.8 18 3.6Z" fill={inkColor} stroke="#ffffff" strokeWidth="1.4" />
        <rect x="13.5" y="18.2" width="9" height="4" rx="1.2" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
        <rect x="12.2" y="22.2" width="11.6" height="26.8" rx="3.2" fill="#1e293b" stroke="#0f172a" strokeWidth="1.2" />
        <line x1="18" y1="25.5" x2="18" y2="45" stroke={inkColor} strokeWidth="3.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (brush === 'fine') {
    return (
      <svg viewBox="0 0 36 52" className={`${className} n3-icon-3d`} fill="none">
        <defs>
          <linearGradient id={`${uid}-fn`} x1="12" y1="18" x2="24" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="55%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
        </defs>
        <path d="M18 2.5L22.2 14.5H13.8L18 2.5Z" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
        <circle cx="18" cy="3.3" r="1.7" fill={inkColor} />
        <rect x="13.5" y="14.5" width="9" height="3.2" rx="1" fill="#94a3b8" stroke="#334155" strokeWidth="0.9" />
        <rect x="12.5" y="17.7" width="11" height="31.3" rx="2.8" fill={`url(#${uid}-fn)`} stroke="#334155" strokeWidth="1.1" />
        <rect x="13" y="23" width="10" height="4.5" fill={inkColor} />
        <rect x="15" y="19" width="2.2" height="28" rx="1.1" fill="#ffffff" fillOpacity="0.55" />
      </svg>
    );
  }

  if (brush === 'dashed') {
    return (
      <svg viewBox="0 0 36 52" className={`${className} n3-icon-3d`} fill="none">
        <path d="M15.8 4.2H20.2L22.5 14.2H13.5L15.8 4.2Z" fill="#cbd5e1" stroke="#334155" strokeWidth="1.1" />
        <circle cx="18" cy="4.2" r="2.6" fill={inkColor} stroke="#ffffff" strokeWidth="0.9" />
        <rect x="12" y="14.2" width="12" height="34.8" rx="2.8" fill="#f1f5f9" stroke="#334155" strokeWidth="1.2" />
        <line x1="18" y1="19" x2="18" y2="44" stroke={inkColor} strokeWidth="3.2" strokeDasharray="4 3.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (brush === 'calligraphy') {
    return (
      <svg viewBox="0 0 36 52" className={`${className} n3-icon-3d`} fill="none">
        <defs>
          <linearGradient id={`${uid}-bamboo`} x1="12" y1="22" x2="24" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="52%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>
          <linearGradient id={`${uid}-hair`} x1="12" y1="2" x2="24" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="55%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>
        </defs>
        {/* Tapered sharp sumi-e ink brush bristles */}
        <path
          d="M18 2C20.5 7.5 23.2 12.2 22.8 16.5C22.5 18.2 20.8 19.2 18 19.2C15.2 19.2 13.5 18.2 13.2 16.5C12.8 12.2 15.5 7.5 18 2Z"
          fill={`url(#${uid}-hair)`}
          stroke="#020617"
          strokeWidth="1"
        />
        <path d="M18 2.2C19 5.8 19.6 8.5 18 11C16.8 8.5 17.1 5.6 18 2.2Z" fill={inkColor} />
        {/* Brass ferrule & bamboo handle */}
        <rect x="13" y="18.8" width="10" height="3.8" rx="1" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
        <rect x="13.5" y="22.6" width="9" height="26.4" rx="2.5" fill={`url(#${uid}-bamboo)`} stroke="#78350f" strokeWidth="1.1" />
        <line x1="13.8" y1="31" x2="22.2" y2="31" stroke="#92400e" strokeWidth="1.4" />
        <line x1="13.8" y1="40" x2="22.2" y2="40" stroke="#92400e" strokeWidth="1.4" />
        <rect x="15.2" y="23.5" width="1.8" height="24" rx="0.9" fill="#ffffff" fillOpacity="0.34" />
      </svg>
    );
  }

  if (brush === 'pulseFade') {
    return (
      <svg viewBox="0 0 36 52" className={`${className} n3-icon-3d`} fill="none">
        {/* Heartbeat lup-ghup pulse aura around glowing nib */}
        <circle cx="18" cy="9.5" r="8.8" stroke={inkColor} strokeWidth="1.4" strokeOpacity="0.45" strokeDasharray="3 2.5" />
        <circle cx="18" cy="9.5" r="5.5" fill={inkColor} fillOpacity="0.28" />
        <path d="M18 3L23.5 14.5H12.5L18 3Z" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.1" />
        <circle cx="18" cy="4.8" r="2.3" fill={inkColor} stroke="#ffffff" strokeWidth="1" />
        <rect x="12" y="14.5" width="12" height="34.5" rx="3" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" />
        {/* ECG pulse line etched on barrel */}
        <path
          d="M14 31H15.8L17.1 25.5L18.9 36.5L20.2 31H22"
          stroke={inkColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 36 52" className={`${className} n3-icon-3d`} fill="none">
      <rect x="15.2" y="18" width="5.6" height="31" rx="2.8" fill="#7c3aed" stroke="#4c1d95" strokeWidth="1.1" />
      <path
        d="M18 3L21.1 9.5L28.2 10.5L23 15.5L24.3 22.5L18 19.2L11.7 22.5L13 15.5L7.8 10.5L14.9 9.5L18 3Z"
        fill="#facc15"
        stroke="#b45309"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="23" r="1.8" fill="#fde047" />
      <circle cx="27" cy="22" r="1.6" fill="#38bdf8" />
    </svg>
  );
};

/* =========================================================================
   NOTE 3D GLOSSY BLUE & ISOMETRIC SHAPE TILES
   ========================================================================= */

export const N3ShapeTileIcon: React.FC<{ shape: ShapeType; className?: string }> = ({
  shape,
  className = 'w-7 h-7',
}) => {
  const uid = useId();
  const fill = `url(#${uid}-sf)`;
  const radial = `url(#${uid}-sr)`;
  const stroke = '#1e40af';

  const renderShape = () => {
    switch (shape) {
      case 'circle':
        return (
          <>
            <circle cx="16" cy="16" r="10.8" fill={radial} stroke={stroke} strokeWidth="1.7" />
            <ellipse cx="12.5" cy="11.5" rx="3.8" ry="2.2" transform="rotate(-25 12.5 11.5)" fill="#ffffff" fillOpacity="0.52" />
          </>
        );
      case 'oval':
        return (
          <>
            <ellipse cx="16" cy="16" rx="12.2" ry="7.8" fill={radial} stroke={stroke} strokeWidth="1.7" />
            <ellipse cx="12" cy="13" rx="4.5" ry="1.8" fill="#ffffff" fillOpacity="0.48" />
          </>
        );
      case 'rect':
        return (
          <>
            <rect x="4.5" y="7" width="23" height="18" rx="3" fill={fill} stroke={stroke} strokeWidth="1.7" />
            <rect x="6" y="8.5" width="20" height="3.2" rx="1.5" fill="#ffffff" fillOpacity="0.38" />
          </>
        );
      case 'tri':
        return <polygon points="16,4.5 27.5,26.5 4.5,26.5" fill={fill} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />;
      case 'rightTri':
        return <polygon points="6,5 6,26.5 26.5,26.5" fill={fill} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />;
      case 'line':
        return <line x1="5.5" y1="26" x2="26.5" y2="6" stroke="#0284c7" strokeWidth="3.4" strokeLinecap="round" />;
      case 'dashedLine':
        return <line x1="5" y1="26" x2="27" y2="6" stroke="#0284c7" strokeWidth="3.2" strokeDasharray="4.5 3.5" strokeLinecap="round" />;
      case 'arrow':
        return (
          <>
            <line x1="5.5" y1="26" x2="24.5" y2="7.5" stroke="#0284c7" strokeWidth="3.2" strokeLinecap="round" />
            <polygon points="27.2,4.8 17,7.5 24.5,15" fill="#0284c7" stroke={stroke} strokeWidth="1" />
          </>
        );
      case 'axesNum':
        return (
          <>
            <line x1="16" y1="3.5" x2="16" y2="28.5" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" />
            <line x1="3.5" y1="16" x2="28.5" y2="16" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" />
            <polygon points="16,2 13,7 19,7" fill={stroke} />
            <polygon points="30,16 25,13 25,19" fill={stroke} />
          </>
        );
      case 'parabola':
        return <path d="M5 7C9 28 23 28 27 7" stroke="#0284c7" strokeWidth="3.2" strokeLinecap="round" fill="none" />;
      case 'cube3d':
        return (
          <>
            <polygon points="5,11 11.5,4.8 26.5,4.8 20,11" fill="#e0f2fe" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
            <polygon points="20,11 26.5,4.8 26.5,20 20,26.2" fill="#2563eb" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
            <rect x="5" y="11" width="15" height="15.2" fill={fill} stroke={stroke} strokeWidth="1.6" />
          </>
        );
      case 'cylinder3d':
        return (
          <>
            <path d="M7,9 L7,23 A9,3.8 0 0,0 25,23 L25,9 Z" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <ellipse cx="16" cy="9" rx="9" ry="3.8" fill="#e0f2fe" stroke={stroke} strokeWidth="1.6" />
          </>
        );
      case 'cone3d':
        return (
          <>
            <path d="M7,23.5 L16,4.5 L25,23.5 Z" fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
            <ellipse cx="16" cy="23.5" rx="9" ry="3.2" fill="#2563eb" stroke={stroke} strokeWidth="1.6" />
          </>
        );
      case 'lens':
        return <path d="M16 4C22.5 10 22.5 22 16 28C9.5 22 9.5 10 16 4Z" fill={radial} stroke={stroke} strokeWidth="1.8" />;
      case 'wave':
        return <path d="M3 16C7 6 12 6 16 16C20 26 25 26 29 16" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" />;
      case 'benzene':
        return (
          <>
            <polygon points="16,4 26,10 26,22 16,28 6,22 6,10" fill={fill} stroke={stroke} strokeWidth="1.8" />
            <circle cx="16" cy="16" r="5" stroke="#ffffff" strokeWidth="1.9" />
          </>
        );
      case 'resistor':
        return <path d="M3 16H7.5L10 9L14 23L18 9L22 23L24.5 16H29" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />;
      case 'capacitor':
        return (
          <>
            <line x1="3" y1="16" x2="13" y2="16" stroke={stroke} strokeWidth="2.4" />
            <line x1="13" y1="7" x2="13" y2="25" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" />
            <line x1="19" y1="7" x2="19" y2="25" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" />
            <line x1="19" y1="16" x2="29" y2="16" stroke={stroke} strokeWidth="2.4" />
          </>
        );
      default:
        return (
          <>
            <path d="M10 6H22V10L26 24C26.5 25.5 25.3 27 23.8 27H8.2C6.7 27 5.5 25.5 6 24L10 10V6Z" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <path d="M8 19H24L25 24C25.3 25 24.5 26 23.5 26H8.5C7.5 26 6.7 25 7 24L8 19Z" fill="#0ea5e9" />
          </>
        );
    }
  };

  return (
    <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
      <defs>
        <linearGradient id={`${uid}-sf`} x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#bae6fd" />
          <stop offset="48%" stopColor="#60a5fa" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
        <radialGradient id={`${uid}-sr`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="50%" stopColor="#60a5fa" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </radialGradient>
      </defs>
      {renderShape()}
    </svg>
  );
};

/* =========================================================================
   NOTE 3 ILLUSTRATED CARDS FOR TREASURE BOX (Geometry, Tools, Themes)
   ========================================================================= */

export const N3RulerCardIcon: React.FC<IconProps> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 48 48" className={className} fill="none">
    <g transform="rotate(-24 24 24)">
      <rect x="4" y="16" width="40" height="16" rx="2.5" fill="#fde047" stroke="#854d0e" strokeWidth="1.8" />
      <line x1="10" y1="16" x2="10" y2="23" stroke="#854d0e" strokeWidth="1.5" />
      <line x1="15" y1="16" x2="15" y2="20" stroke="#854d0e" strokeWidth="1.3" />
      <line x1="20" y1="16" x2="20" y2="24" stroke="#854d0e" strokeWidth="1.5" />
      <line x1="25" y1="16" x2="25" y2="20" stroke="#854d0e" strokeWidth="1.3" />
      <line x1="30" y1="16" x2="30" y2="23" stroke="#854d0e" strokeWidth="1.5" />
      <line x1="35" y1="16" x2="35" y2="20" stroke="#854d0e" strokeWidth="1.3" />
      <line x1="40" y1="16" x2="40" y2="23" stroke="#854d0e" strokeWidth="1.5" />
    </g>
  </svg>
);

export const N3ProtractorCardIcon: React.FC<IconProps> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 48 48" className={className} fill="none">
    <path d="M6 34C6 22.95 14.06 14 24 14C33.94 14 42 22.95 42 34H6Z" fill="#e0f2fe" fillOpacity="0.9" stroke="#0369a1" strokeWidth="2" />
    <path d="M13 34C13 27.37 17.92 22 24 22C30.08 22 35 27.37 35 34H13Z" fill="#93c5fd" stroke="#0369a1" strokeWidth="1.5" />
    <line x1="24" y1="14" x2="24" y2="20" stroke="#0284c7" strokeWidth="1.6" />
    <line x1="12" y1="20" x2="15.5" y2="24" stroke="#0284c7" strokeWidth="1.4" />
    <line x1="36" y1="20" x2="32.5" y2="24" stroke="#0284c7" strokeWidth="1.4" />
    <circle cx="24" cy="34" r="2.2" fill="#0284c7" />
  </svg>
);

export const N3CompassCardIcon: React.FC<IconProps> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 48 48" className={className} fill="none">
    <circle cx="24" cy="9" r="3" fill="#334155" />
    <rect x="22" y="10" width="4" height="5" rx="1" fill="#94a3b8" stroke="#1e293b" strokeWidth="1.2" />
    <path d="M22 14L12 40L15 39L23.5 16" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M26 14L36 40L33 39L24.5 16" fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M14 27C19 30 29 30 34 27" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="35.5" cy="39" r="2" fill="#ef4444" />
  </svg>
);

export const N3ToolCardArt: React.FC<{
  kind:
    | 'ytWheel'
    | 'optics'
    | 'circuit'
    | 'map'
    | 'timer'
    | 'hideHeader'
    | 'split'
    | 'snip'
    | 'poll'
    | 'infinite'
    | 'record'
    | 'qr'
    | 'graph'
    | 'periodic'
    | 'uploadBg'
    | 'darkPdf'
    | 'ytChat'
    | 'splitPdf';
  className?: string;
}> = ({ kind, className = 'w-11 h-11' }) => {
  switch (kind) {
    case 'ytWheel':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <circle cx="24" cy="24" r="17" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
          <path d="M24 24L24 7A17 17 0 0 1 41 24Z" fill="#ef4444" />
          <path d="M24 24L41 24A17 17 0 0 1 24 41Z" fill="#facc15" />
          <path d="M24 24L24 41A17 17 0 0 1 7 24Z" fill="#22c55e" />
          <path d="M24 24L7 24A17 17 0 0 1 24 7Z" fill="#3b82f6" />
          <circle cx="24" cy="24" r="5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
          <polygon points="24,4 20.5,10 27.5,10" fill="#0f172a" />
        </svg>
      );
    case 'optics':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <line x1="4" y1="24" x2="44" y2="24" stroke="#475569" strokeWidth="1.4" strokeDasharray="3 2" />
          <path d="M24 7C30 14 30 34 24 41C18 34 18 14 24 7Z" fill="#7dd3fc" stroke="#0369a1" strokeWidth="1.8" />
          <path d="M6 15H24L42 29" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M6 33H24L42 19" stroke="#ef4444" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="34.5" cy="24" r="2.2" fill="#0f172a" />
        </svg>
      );
    case 'circuit':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="8" y="12" width="32" height="24" rx="3" stroke="#0284c7" strokeWidth="2.4" />
          <circle cx="24" cy="12" r="6" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.8" />
          <path d="M21.5 12L24 9.5L26.5 12" stroke="#ca8a04" strokeWidth="1.6" />
          <rect x="18" y="33" width="12" height="6" rx="1.5" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.4" />
        </svg>
      );
    case 'map':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <circle cx="24" cy="24" r="16.5" fill="#38bdf8" stroke="#0369a1" strokeWidth="2" />
          <path d="M16 14C20 12 27 14 29 19C31 23 26 27 24 33C21 31 15 26 16 14Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.4" />
          <path d="M31 14C34 15 37 19 36 24C33 23 31 19 31 14Z" fill="#4ade80" stroke="#14532d" strokeWidth="1.2" />
          <circle cx="23" cy="21" r="2.4" fill="#ef4444" stroke="#ffffff" strokeWidth="1.1" />
        </svg>
      );
    case 'timer':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="20" y="5" width="8" height="4" rx="1" fill="#475569" />
          <circle cx="24" cy="26" r="15" fill="#ffffff" stroke="#1e293b" strokeWidth="2.2" />
          <circle cx="24" cy="26" r="11" fill="#e0f2fe" />
          <path d="M24 26V17M24 26L30 29" stroke="#ef4444" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="24" cy="26" r="2" fill="#1e293b" />
        </svg>
      );
    case 'hideHeader':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="6" y="9" width="36" height="30" rx="3.5" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
          <rect x="9" y="12" width="30" height="5" rx="1" fill="#94a3b8" strokeDasharray="3 2" stroke="#475569" />
          <path d="M14 23V20H18M34 23V20H30M14 31V34H18M34 31V34H30" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'split':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="6" y="10" width="16" height="28" rx="2.5" fill="#fef3c7" stroke="#b45309" strokeWidth="1.8" />
          <rect x="26" y="10" width="16" height="28" rx="2.5" fill="#1e293b" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="9" y1="17" x2="19" y2="17" stroke="#92400e" strokeWidth="2" strokeLinecap="round" />
          <line x1="9" y1="22" x2="17" y2="22" stroke="#b45309" strokeWidth="2" strokeLinecap="round" />
          <path d="M30 22L38 18" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'snip':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="11" y="11" width="26" height="26" rx="2" fill="#ffffff" stroke="#0284c7" strokeWidth="2" strokeDasharray="4 2.5" />
          <path d="M7 15H17V7M41 33H31V41" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="24" cy="24" r="4" fill="#22c55e" />
        </svg>
      );
    case 'poll':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="8" y="25" width="7" height="14" rx="1.5" fill="#3b82f6" stroke="#1e3a8a" strokeWidth="1.4" />
          <rect x="20.5" y="12" width="7" height="27" rx="1.5" fill="#22c55e" stroke="#14532d" strokeWidth="1.4" />
          <rect x="33" y="19" width="7" height="20" rx="1.5" fill="#facc15" stroke="#854d0e" strokeWidth="1.4" />
          <line x1="5" y1="39" x2="43" y2="39" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'infinite':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path
            d="M16 17C11.5 17 8 20.1 8 24C8 27.9 11.5 31 16 31C21.5 31 26.5 17 32 17C36.5 17 40 20.1 40 24C40 27.9 36.5 31 32 31C26.5 31 21.5 17 16 17Z"
            stroke="#0284c7"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'record':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="7" y="13" width="24" height="22" rx="4" fill="#1e293b" stroke="#0f172a" strokeWidth="1.8" />
          <polygon points="31,19 41,13.5 41,34.5 31,29" fill="#475569" stroke="#0f172a" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="19" cy="24" r="5" fill="#ef4444" stroke="#ffffff" strokeWidth="1.5" />
        </svg>
      );
    case 'qr':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="8" y="8" width="32" height="32" rx="3" fill="#ffffff" stroke="#1e293b" strokeWidth="1.8" />
          <rect x="12" y="12" width="9" height="9" rx="1" stroke="#0f172a" strokeWidth="2.2" />
          <rect x="15" y="15" width="3" height="3" fill="#0284c7" />
          <rect x="27" y="12" width="9" height="9" rx="1" stroke="#0f172a" strokeWidth="2.2" />
          <rect x="30" y="15" width="3" height="3" fill="#0f172a" />
          <rect x="12" y="27" width="9" height="9" rx="1" stroke="#0f172a" strokeWidth="2.2" />
          <rect x="27" y="27" width="4" height="4" fill="#0284c7" />
          <rect x="32" y="32" width="4" height="4" fill="#0f172a" />
        </svg>
      );
    case 'graph':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="8" y="8" width="32" height="32" rx="2.5" fill="#ffffff" stroke="#0369a1" strokeWidth="1.6" />
          <line x1="24" y1="10" x2="24" y2="38" stroke="#64748b" strokeWidth="1.4" />
          <line x1="10" y1="24" x2="38" y2="24" stroke="#64748b" strokeWidth="1.4" />
          <path d="M12 34C18 14 26 30 36 12" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'periodic':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="10" y="10" width="28" height="28" rx="3" fill="#dcfce7" stroke="#15803d" strokeWidth="2" />
          <text x="14" y="19" fill="#166534" fontSize="8" fontWeight="800">11</text>
          <text x="16" y="32" fill="#0f172a" fontSize="14" fontWeight="900">Na</text>
        </svg>
      );
    case 'uploadBg':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="7" y="10" width="34" height="28" rx="3" fill="#ffffff" stroke="#0369a1" strokeWidth="1.8" />
          <circle cx="17" cy="19" r="3.5" fill="#facc15" />
          <path d="M9 35L19 24L26 31L32 25L39 35H9Z" fill="#22c55e" />
        </svg>
      );
    case 'darkPdf':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="10" y="7" width="28" height="34" rx="3" fill="#1e293b" stroke="#0f172a" strokeWidth="1.8" />
          <path d="M27 17C23.5 17 21 19.7 21 23C21 26.3 23.5 29 27 29C28.4 29 29.7 28.5 30.7 27.6C27.5 27.4 25 25 25 22C25 20.1 26 18.4 27.5 17.4C27.3 17.1 27.2 17 27 17Z" fill="#facc15" />
          <line x1="15" y1="34" x2="33" y2="34" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'ytChat':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="6" y="10" width="36" height="24" rx="5" fill="#ef4444" stroke="#991b1b" strokeWidth="1.8" />
          <polygon points="18,34 14,41 25,34" fill="#ef4444" stroke="#991b1b" strokeWidth="1.5" strokeLinejoin="round" />
          <line x1="13" y1="18" x2="33" y2="18" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="13" y1="24" x2="27" y2="24" stroke="#fecaca" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'splitPdf':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="9" y="7" width="22" height="16" rx="2" fill="#ffffff" stroke="#0369a1" strokeWidth="1.8" />
          <rect x="17" y="25" width="22" height="16" rx="2" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.8" />
          <line x1="6" y1="24" x2="42" y2="24" stroke="#ef4444" strokeWidth="2" strokeDasharray="4 2.5" />
          <text x="13" y="17" fill="#0f172a" fontSize="7.5" fontWeight="800">Q1</text>
          <text x="21" y="35" fill="#0369a1" fontSize="7.5" fontWeight="800">Q2</text>
        </svg>
      );
  }
};

export const N3BoardThemeArt: React.FC<{ template: BoardTemplate; className?: string }> = ({
  template,
  className = 'w-12 h-9',
}) => {
  const fillMap: Record<BoardTemplate, string> = {
    green: '#145338',
    black: '#171920',
    white: '#ffffff',
    cream: '#f7f3e8',
    graph: '#f8fafc',
    ruled: '#ffffff',
  };
  return (
    <svg viewBox="0 0 56 40" className={className} fill="none">
      <rect
        x="3"
        y="3"
        width="50"
        height="34"
        rx="3.5"
        fill={fillMap[template]}
        stroke="#475569"
        strokeWidth="2"
      />
      {template === 'graph' && (
        <>
          <line x1="14" y1="4" x2="14" y2="36" stroke="#bae6fd" strokeWidth="1" />
          <line x1="28" y1="4" x2="28" y2="36" stroke="#bae6fd" strokeWidth="1" />
          <line x1="42" y1="4" x2="42" y2="36" stroke="#bae6fd" strokeWidth="1" />
          <line x1="4" y1="13" x2="52" y2="13" stroke="#bae6fd" strokeWidth="1" />
          <line x1="4" y1="26" x2="52" y2="26" stroke="#bae6fd" strokeWidth="1" />
        </>
      )}
      {template === 'ruled' && (
        <>
          <line x1="12" y1="4" x2="12" y2="36" stroke="#fda4af" strokeWidth="1.2" />
          <line x1="4" y1="12" x2="52" y2="12" stroke="#cbd5e1" strokeWidth="1" />
          <line x1="4" y1="20" x2="52" y2="20" stroke="#cbd5e1" strokeWidth="1" />
          <line x1="4" y1="28" x2="52" y2="28" stroke="#cbd5e1" strokeWidth="1" />
        </>
      )}
      <path
        d="M12 24C16 17 21 17 25 22C29 27 36 16 42 15"
        stroke={template === 'green' || template === 'black' ? '#fde047' : '#0284c7'}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
};

/* =========================================================================
   NOTE 3 HEADER, SLIDE-NAV & UTILITY CERAMIC ICONS
   ========================================================================= */

export const N3LockIcon: React.FC<IconProps & { locked?: boolean }> = ({
  className = 'w-6 h-6',
  locked = false,
}) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
      <defs>
        <linearGradient id={`${uid}-body`} x1="7" y1="13" x2="25" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={locked ? '#fef08a' : '#f1f5f9'} />
          <stop offset="55%" stopColor={locked ? '#f59e0b' : '#94a3b8'} />
          <stop offset="100%" stopColor={locked ? '#b45309' : '#475569'} />
        </linearGradient>
      </defs>
      {locked ? (
        <path
          d="M11 14V10.5C11 7.7 13.2 5.5 16 5.5C18.8 5.5 21 7.7 21 10.5V14"
          stroke="#cbd5e1"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M11 14V10.2C11 7.4 13.2 5.2 16 5.2C18.4 5.2 20.4 6.8 20.9 9"
          stroke="#94a3b8"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
      <rect
        x="7"
        y="13.5"
        width="18"
        height="14"
        rx="3.4"
        fill={`url(#${uid}-body)`}
        stroke={locked ? '#78350f' : '#1e293b'}
        strokeWidth="1.4"
      />
      <rect x="8.5" y="15" width="15" height="2" rx="1" fill="#ffffff" fillOpacity="0.52" />
      <circle cx="16" cy="19.5" r="2.1" fill={locked ? '#451a03' : '#0f172a'} />
      <path d="M16 20.5V23.8" stroke={locked ? '#451a03' : '#0f172a'} strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
};

export const N3NewSlideIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
    <path
      d="M7 4.5H19L25 10.5V26.5C25 27.6 24.1 28.5 23 28.5H7C5.9 28.5 5 27.6 5 26.5V6.5C5 5.4 5.9 4.5 7 4.5Z"
      fill="#ffffff"
      stroke="#0f172a"
      strokeWidth="1.4"
    />
    <path d="M19 4.5V10.5H25" fill="#7dd3fc" stroke="#0369a1" strokeWidth="1.2" strokeLinejoin="round" />
    <circle cx="22.5" cy="22.5" r="7" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
    <path d="M22.5 19V26M19 22.5H26" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const N3StarImpIcon: React.FC<IconProps & { active?: boolean }> = ({
  className = 'w-5 h-5',
  active = false,
}) => (
  <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
    <path
      d="M16 3.5L19.8 11.2L28.3 12.4L22.1 18.4L23.6 26.8L16 22.8L8.4 26.8L9.9 18.4L3.7 12.4L12.2 11.2L16 3.5Z"
      fill={active ? '#facc15' : '#e2e8f0'}
      stroke={active ? '#92400e' : '#334155'}
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path d="M16 5.8L18.4 10.8L14 14L11.5 11.4L16 5.8Z" fill="#ffffff" fillOpacity={active ? '0.68' : '0.45'} />
  </svg>
);

export const N3ZoomIcon: React.FC<IconProps & { dir: 'in' | 'out' }> = ({
  className = 'w-5 h-5',
  dir,
}) => (
  <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
    <path d="M20 20L27.5 27.5" stroke="#64748b" strokeWidth="4" strokeLinecap="round" />
    <circle cx="13.5" cy="13.5" r="8.5" fill="#e0f2fe" stroke="#0f172a" strokeWidth="2" />
    <path d="M8.5 10.5C9.7 8.5 11.6 7.5 13.8 7.5" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" />
    <path
      d={dir === 'in' ? 'M10 13.5H17M13.5 10V17' : 'M10 13.5H17'}
      stroke="#0284c7"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  </svg>
);

export const N3SnipIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
    <rect
      x="6"
      y="6"
      width="17"
      height="17"
      rx="2"
      fill="#e0f2fe"
      stroke="#0284c7"
      strokeWidth="1.8"
      strokeDasharray="3.5 2.2"
    />
    <path d="M4 10H10V4M25 20H19V26" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="23.5" cy="23.5" r="4.5" fill="#10b981" stroke="#065f46" strokeWidth="1.3" />
    <path d="M21.8 23.5L23 24.8L25.5 22.2" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const N3RecCamIcon: React.FC<IconProps & { recording?: boolean }> = ({
  className = 'w-5 h-5',
  recording = false,
}) => (
  <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
    <rect
      x="3.5"
      y="8.5"
      width="18"
      height="15"
      rx="3.2"
      fill={recording ? '#991b1b' : '#334155'}
      stroke={recording ? '#fecaca' : '#cbd5e1'}
      strokeWidth="1.4"
    />
    <polygon
      points="21.5,13 28.5,9 28.5,23 21.5,19"
      fill={recording ? '#ef4444' : '#64748b'}
      stroke="#e2e8f0"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
    <circle cx="12.5" cy="16" r="4" fill={recording ? '#ff2a4b' : '#f43f5e'} stroke="#ffffff" strokeWidth="1.3" />
  </svg>
);

export const N3PollChartIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
    <rect x="4.5" y="16" width="5.5" height="11" rx="1.4" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="1.2" />
    <rect x="13.2" y="6" width="5.5" height="21" rx="1.4" fill="#22c55e" stroke="#14532d" strokeWidth="1.2" />
    <rect x="22" y="11" width="5.5" height="16" rx="1.4" fill="#facc15" stroke="#854d0e" strokeWidth="1.2" />
    <line x1="3" y1="27" x2="29" y2="27" stroke="#e2e8f0" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const N3SlidesDrawerIcon: React.FC<IconProps & { active?: boolean }> = ({
  className = 'w-5 h-5',
  active = false,
}) => (
  <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
    <rect
      x="3.5"
      y="5.5"
      width="25"
      height="21"
      rx="3.2"
      fill={active ? '#0ea5e9' : '#e2e8f0'}
      stroke="#0f172a"
      strokeWidth="1.5"
    />
    <rect x="5" y="7" width="8.5" height="18" rx="1.5" fill={active ? '#bae6fd' : '#334155'} />
    <line x1="7" y1="11" x2="11.5" y2="11" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="7" y1="15" x2="11.5" y2="15" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="7" y1="19" x2="11.5" y2="19" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" />
    <rect x="15.5" y="9.5" width="10.5" height="13" rx="1.5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
  </svg>
);

export const N3ToolsGearIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" className={`${className} n3-icon-3d`} fill="none">
    <line x1="6" y1="9" x2="26" y2="9" stroke="#475569" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="12" cy="9" r="3.2" fill="#0284c7" stroke="#ffffff" strokeWidth="1.4" />
    <line x1="6" y1="16" x2="26" y2="16" stroke="#475569" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="20.5" cy="16" r="3.2" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.4" />
    <line x1="6" y1="23" x2="26" y2="23" stroke="#475569" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="14.5" cy="23" r="3.2" fill="#10b981" stroke="#ffffff" strokeWidth="1.4" />
  </svg>
);

