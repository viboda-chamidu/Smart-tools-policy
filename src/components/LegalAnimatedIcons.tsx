/**
 * Custom Apple-inspired animated SVG icons for Privacy Policy & Terms of Service.
 * Uses lightweight CSS keyframe classes defined in src/index.css for smooth 60fps
 * vector motion without runtime overhead.
 */

export function PrivacyShieldIcon({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="shieldGrad" x1="8" y1="6" x2="40" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="14" className="fill-sky-500/10 dark:fill-sky-400/15" />
      <g className="apple-shield-pulse">
        <path
          d="M24 7.5L11.5 12.6V22.2C11.5 30.2 16.8 37.3 24 39.8C31.2 37.3 36.5 30.2 36.5 22.2V12.6L24 7.5Z"
          stroke="url(#shieldGrad)"
          strokeWidth="2.2"
          strokeLinejoin="round"
          className="fill-sky-500/12 dark:fill-sky-400/12"
        />
      </g>
      <g className="apple-lock-shackle">
        <path
          d="M20 22V19.5C20 17.3 21.8 15.5 24 15.5C26.2 15.5 28 17.3 28 19.5V22"
          stroke="#0284C7"
          strokeWidth="2.1"
          strokeLinecap="round"
          className="dark:stroke-sky-300"
        />
      </g>
      <rect
        x="18"
        y="21.5"
        width="12"
        height="9.5"
        rx="2.6"
        fill="url(#shieldGrad)"
      />
      <circle cx="24" cy="26.2" r="1.4" fill="#FFFFFF" />
    </svg>
  );
}

export function MicrophoneWaveIcon({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="micGrad" x1="12" y1="8" x2="36" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EC4899" />
          <stop offset="100%" stopColor="#F43F5E" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="14" className="fill-rose-500/10 dark:fill-rose-400/15" />
      {/* Animated soundwave bars flanking microphone */}
      <rect x="11" y="18" width="2.4" height="12" rx="1.2" fill="#FB7185" className="apple-wave-1" />
      <rect x="15" y="15" width="2.4" height="18" rx="1.2" fill="#F43F5E" className="apple-wave-2" />
      <rect x="30.6" y="15" width="2.4" height="18" rx="1.2" fill="#F43F5E" className="apple-wave-2" />
      <rect x="34.6" y="18" width="2.4" height="12" rx="1.2" fill="#FB7185" className="apple-wave-3" />
      {/* Microphone capsule */}
      <rect x="20" y="11" width="8" height="15" rx="4" fill="url(#micGrad)" />
      <path
        d="M17.5 23.5C17.5 27.1 20.4 30 24 30C27.6 30 30.5 27.1 30.5 23.5"
        stroke="#E11D48"
        strokeWidth="2.1"
        strokeLinecap="round"
        className="dark:stroke-rose-300"
      />
      <path
        d="M24 30V35.5M20.5 35.5H27.5"
        stroke="#E11D48"
        strokeWidth="2.1"
        strokeLinecap="round"
        className="dark:stroke-rose-300"
      />
    </svg>
  );
}

export function CameraApertureIcon({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="camGrad" x1="8" y1="12" x2="40" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#0EA5E9" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="14" className="fill-indigo-500/10 dark:fill-indigo-400/15" />
      <path
        d="M12 18.5C12 16.8 13.3 15.5 15 15.5H17.5L19.4 12.8C19.8 12.3 20.4 12 21 12H27C27.6 12 28.2 12.3 28.6 12.8L30.5 15.5H33C34.7 15.5 36 16.8 36 18.5V32.5C36 34.2 34.7 35.5 33 35.5H15C13.3 35.5 12 34.2 12 32.5V18.5Z"
        stroke="url(#camGrad)"
        strokeWidth="2.1"
        className="fill-indigo-500/10 dark:fill-indigo-400/12"
      />
      <g className="apple-aperture-ring">
        <circle
          cx="24"
          cy="25"
          r="6.2"
          stroke="url(#camGrad)"
          strokeWidth="2.1"
          strokeDasharray="6 3"
        />
      </g>
      <circle cx="24" cy="25" r="2.6" fill="url(#camGrad)" />
      <circle cx="31.5" cy="19.5" r="1.2" fill="#38BDF8" />
    </svg>
  );
}

export function FilesStorageIcon({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="filesGrad" x1="10" y1="10" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="14" className="fill-amber-500/10 dark:fill-amber-400/15" />
      {/* Floating inner document */}
      <g className="apple-doc-float">
        <rect
          x="17"
          y="10.5"
          width="16"
          height="14"
          rx="2.5"
          className="fill-white stroke-amber-500 dark:fill-slate-900 dark:stroke-amber-400"
          strokeWidth="1.9"
        />
        <path
          d="M20.5 14.5H29.5M20.5 18H27"
          stroke="#F59E0B"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>
      {/* Front folder shell */}
      <path
        d="M11 19C11 17.3 12.3 16 14 16H19.8L22.2 18.8H34C35.7 18.8 37 20.1 37 21.8V33C37 34.7 35.7 36 34 36H14C12.3 36 11 34.7 11 33V19Z"
        fill="url(#filesGrad)"
        fillOpacity="0.92"
      />
      <path d="M16 26.5H32" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function SensorsGyroIcon({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="gyroGrad" x1="10" y1="10" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="14" className="fill-emerald-500/10 dark:fill-emerald-400/15" />
      <g className="apple-gyro-orbit">
        <ellipse
          cx="24"
          cy="24"
          rx="13.5"
          ry="5.8"
          transform="rotate(-32 24 24)"
          stroke="url(#gyroGrad)"
          strokeWidth="2"
        />
      </g>
      <g className="apple-gyro-counter">
        <ellipse
          cx="24"
          cy="24"
          rx="13.5"
          ry="5.8"
          transform="rotate(32 24 24)"
          stroke="#06B6D4"
          strokeOpacity="0.75"
          strokeWidth="2"
        />
      </g>
      <circle cx="24" cy="24" r="3.4" fill="url(#gyroGrad)" />
    </svg>
  );
}

export function LegalScaleIcon({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="legalGrad" x1="10" y1="8" x2="38" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="14" className="fill-violet-500/10 dark:fill-violet-400/15" />
      {/* Center Pillar */}
      <path
        d="M24 10.5V35.5M18 35.5H30"
        stroke="url(#legalGrad)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Animated Balance Beam */}
      <g className="apple-scale-tilt">
        <path
          d="M12.5 16.5L24 14L35.5 16.5"
          stroke="url(#legalGrad)"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12.5 16.5L9.5 25H15.5L12.5 16.5Z"
          stroke="#7C3AED"
          strokeWidth="1.7"
          strokeLinejoin="round"
          className="fill-violet-500/20 dark:stroke-violet-300"
        />
        <path
          d="M35.5 16.5L32.5 25H38.5L35.5 16.5Z"
          stroke="#3B82F6"
          strokeWidth="1.7"
          strokeLinejoin="round"
          className="fill-blue-500/20 dark:stroke-sky-300"
        />
      </g>
    </svg>
  );
}
