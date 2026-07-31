import { X } from 'lucide-react';

const SECTIONS = [
  {
    title: 'Cowrie dice',
    body: '4 shells. Heads count: 0→4, 1→1, 2→2, 3→3, 4→8. Roll 4 or 8 for a bonus roll. Three unused bonuses wipe your pool.',
  },
  {
    title: 'Leaving home',
    body: 'Your first exit needs 1, 4, or 8. After that, any roll can leave home. Each roll moves one coin or one stack.',
  },
  {
    title: 'Capture & inner circle',
    body: 'Land on an unprotected opponent to send them home and earn a bonus roll. Stack vs stack needs matching size. You must capture once before entering the inner circle.',
  },
  {
    title: 'Stacking',
    body: 'Select 2+ of your coins on the same square, then stack. A stack moves roll ÷ size (must divide evenly). Stacks break on an opponent home.',
  },
  {
    title: 'Win',
    body: 'Get all 4 coins to heaven (center). Exact count required from the outer path.',
  },
];

export default function HowToPlay({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-3" onClick={onClose}>
      <div
        className="win-pop w-full max-w-md max-h-[85vh] overflow-y-auto rounded-2xl border border-amber-700/40 bg-[#2a1c14] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="attha-display text-2xl text-amber-100">How to play</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-amber-200/70 hover:bg-white/10" aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <ol className="space-y-4">
          {SECTIONS.map((s, i) => (
            <li key={s.title} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-600 text-sm font-bold text-white">
                {i + 1}
              </span>
              <div>
                <h3 className="font-semibold text-amber-100">{s.title}</h3>
                <p className="mt-0.5 text-sm leading-relaxed text-amber-100/70">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-xl bg-amber-600 py-3 font-semibold text-white active:scale-[0.98]"
        >
          Got it — play
        </button>
      </div>
    </div>
  );
}
