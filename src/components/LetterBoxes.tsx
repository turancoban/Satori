interface LetterBoxesProps {
  letters: string[];
  revealedIndices: Set<number>;
  solved: boolean;
}

export function LetterBoxes({
  letters,
  revealedIndices,
  solved,
}: LetterBoxesProps) {
  const isLongWord = letters.length >= 9;

  return (
    <div
      className="flex flex-wrap items-center justify-center gap-1.5 py-2"
      aria-label={`${letters.length} harfli kelime`}
    >
      {letters.map((char, index) => {
        const isVisible = solved || revealedIndices.has(index);
        return (
          <div
            key={`${index}-${char}`}
            className={`flex items-center justify-center rounded-xl border font-display font-extrabold transition-all duration-200 select-none ${
              isLongWord
                ? 'w-8 h-10 text-lg'
                : 'w-10 h-12 text-xl'
            } ${
              solved
                ? 'bg-gold-500/20 border-gold-400 text-gold-300 shadow-[0_0_12px_rgba(229,193,88,0.28)]'
                : isVisible
                  ? 'bg-ice-400/15 border-ice-300 text-ice-200 shadow-[0_0_10px_rgba(56,189,248,0.2)]'
                  : 'bg-navy-900/90 border-navy-700 text-transparent'
            }`}
          >
            {isVisible ? char : ''}
          </div>
        );
      })}
    </div>
  );
}
