import type { DifficultyLevel } from '../game/types';

interface DifficultyMeterProps {
  level: DifficultyLevel;
}

const LABELS: Record<DifficultyLevel, string> = {
  1: 'Çok Kolay',
  2: 'Kolay',
  3: 'Orta',
  4: 'Zor',
  5: 'Uzman',
};

export function DifficultyMeter({ level }: DifficultyMeterProps) {
  return (
    <div
      className="flex items-center gap-2"
      aria-label={`Zorluk seviyesi: ${level} / 5 (${LABELS[level]})`}
    >
      <div className="flex items-center gap-1" aria-hidden="true">
        {([1, 2, 3, 4, 5] as DifficultyLevel[]).map((seg) => {
          const active = seg <= level;
          return (
            <span
              key={seg}
              className={`h-2 w-4 rounded-full transition-colors ${
                active
                  ? level >= 4
                    ? 'bg-gold-400 shadow-[0_0_8px_rgba(229,193,88,0.5)]'
                    : 'bg-ice-400 shadow-[0_0_6px_rgba(56,189,248,0.45)]'
                  : 'bg-navy-700/80'
              }`}
            />
          );
        })}
      </div>
      <span className="text-[11px] font-bold uppercase tracking-wider text-ice-200/75">
        {LABELS[level]}
      </span>
    </div>
  );
}
