/** Visual cowrie toss — shells animate, value shown beside. */
export default function CowrieTray({
  flips = [0, 0, 0, 0],
  rolling,
  result,
  onToss,
  disabled,
  compact = false,
}) {
  const size = compact ? 'h-7 w-5' : 'h-10 w-7';

  return (
    <div className={`flex items-center ${compact ? 'gap-2' : 'gap-3'}`}>
      <div className={`flex items-end ${compact ? 'gap-1' : 'gap-1.5'}`} aria-hidden>
        {flips.map((heads, i) => (
          <span
            key={i}
            className={`cowrie-shell ${size} ${rolling ? 'cowrie-toss' : 'cowrie-settle'} ${
              heads ? 'cowrie-heads' : 'cowrie-tails'
            }`}
            style={{ animationDelay: `${i * 55}ms` }}
          />
        ))}
      </div>

      <div
        className={`flex shrink-0 items-center justify-center rounded-xl font-bold tabular-nums transition-all ${
          compact ? 'h-10 min-w-10 px-2 text-xl' : 'h-12 min-w-12 px-3 text-2xl'
        } ${
          rolling
            ? 'bg-stone-200/80 text-stone-400'
            : result === 4 || result === 8
              ? 'bg-emerald-500 text-white shadow-md'
              : result != null
                ? 'bg-sky-600 text-white shadow-md'
                : 'bg-stone-200 text-stone-400'
        }`}
      >
        {rolling ? '·' : result ?? '—'}
      </div>

      <button
        type="button"
        onClick={onToss}
        disabled={disabled}
        className={`rounded-xl font-bold text-white transition active:scale-95 ${
          compact ? 'px-4 py-2.5 text-sm' : 'px-5 py-3 text-sm'
        } ${disabled ? 'cursor-not-allowed bg-stone-400' : 'bg-teal-600 hover:bg-teal-500'}`}
      >
        {rolling ? '…' : disabled ? 'WAIT' : 'TOSS'}
      </button>
    </div>
  );
}
