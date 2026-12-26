interface MascotSlotProps {
  caption?: string;
}

/**
 * Mascot slot for the spectacled penguin with an ice-blue scarf.
 * Per AGENTS.md, this component must remain hidden during active gameplay.
 */
export function MascotSlot({ caption = 'Bilge Penguen Satori seninle!' }: MascotSlotProps) {
  return (
    <div className="flex flex-col items-center justify-center py-2 select-none">
      <div className="relative flex items-center justify-center w-28 h-28 rounded-full bg-gradient-to-b from-ice-400/20 via-navy-800/80 to-navy-900 border border-ice-300/30 shadow-[0_0_32px_rgba(56,189,248,0.18)]">
        <svg
          viewBox="0 0 120 120"
          className="w-24 h-24 drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]"
          role="img"
          aria-label="Gözlüklü ve buz mavisi atkılı penguen maskotu"
        >
          {/* Body */}
          <ellipse cx="60" cy="70" rx="34" ry="38" fill="#172554" />
          <ellipse cx="60" cy="74" rx="23" ry="29" fill="#F8FAFC" />

          {/* Wings */}
          <ellipse
            cx="26"
            cy="72"
            rx="9"
            ry="20"
            transform="rotate(14 26 72)"
            fill="#0F172A"
          />
          <ellipse
            cx="94"
            cy="72"
            rx="9"
            ry="20"
            transform="rotate(-14 94 72)"
            fill="#0F172A"
          />

          {/* Head */}
          <circle cx="60" cy="40" r="26" fill="#0F172A" />
          <path
            d="M40 42 C40 27, 56 26, 60 33 C64 26, 80 27, 80 42 C80 54, 71 60, 60 60 C49 60, 40 54, 40 42 Z"
            fill="#F8FAFC"
          />

          {/* Eyes */}
          <circle cx="49" cy="41" r="3.4" fill="#0B132B" />
          <circle cx="71" cy="41" r="3.4" fill="#0B132B" />
          <circle cx="50.2" cy="39.8" r="1.1" fill="#FFFFFF" />
          <circle cx="72.2" cy="39.8" r="1.1" fill="#FFFFFF" />

          {/* Spectacles (champagne-gold frames) */}
          <circle
            cx="49"
            cy="41"
            r="8.5"
            fill="rgba(125, 211, 252, 0.14)"
            stroke="#E5C158"
            strokeWidth="2.4"
          />
          <circle
            cx="71"
            cy="41"
            r="8.5"
            fill="rgba(125, 211, 252, 0.14)"
            stroke="#E5C158"
            strokeWidth="2.4"
          />
          <line x1="57.5" y1="41" x2="62.5" y2="41" stroke="#E5C158" strokeWidth="2.4" />

          {/* Beak */}
          <path d="M54 47 L66 47 L60 55 Z" fill="#F59E0B" />

          {/* Ice-blue scarf */}
          <path
            d="M35 58 Q60 67 85 58 L87 67 Q60 76 33 67 Z"
            fill="#38BDF8"
          />
          <path
            d="M35 58 Q60 67 85 58"
            fill="none"
            stroke="#BAE6FD"
            strokeWidth="2"
          />
          <rect x="66" y="62" width="11" height="22" rx="4" fill="#0284C7" />
          <rect x="68" y="64" width="7" height="17" rx="3" fill="#7DD3FC" />

          {/* Feet */}
          <ellipse cx="47" cy="106" rx="9" ry="4.5" fill="#F59E0B" />
          <ellipse cx="73" cy="106" rx="9" ry="4.5" fill="#F59E0B" />
        </svg>
      </div>
      {caption && (
        <p className="mt-2 text-xs font-semibold tracking-wide text-ice-200/80">
          {caption}
        </p>
      )}
    </div>
  );
}
