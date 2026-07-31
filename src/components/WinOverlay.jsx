import { Trophy } from 'lucide-react';

const ACCENT = {
  yellow: 'from-yellow-400 to-amber-600',
  green: 'from-emerald-400 to-green-700',
  blue: 'from-sky-400 to-blue-700',
  red: 'from-rose-400 to-red-700',
};

export default function WinOverlay({ winner, onMenu, onRematch }) {
  if (!winner) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="win-pop w-full max-w-sm rounded-2xl border border-amber-500/30 bg-[#2a1c14] p-6 text-center shadow-2xl">
        <div
          className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br ${ACCENT[winner] || ACCENT.yellow} shadow-lg`}
        >
          <Trophy className="text-white" size={32} />
        </div>
        <p className="text-xs uppercase tracking-[0.2em] text-amber-200/60">Victory</p>
        <h2 className="attha-display mt-1 text-3xl capitalize text-amber-50">{winner} wins!</h2>
        <p className="mt-2 text-sm text-amber-100/60">All four coins reached heaven.</p>
        <div className="mt-6 flex flex-col gap-2">
          {onRematch && (
            <button
              type="button"
              onClick={onRematch}
              className="w-full rounded-xl bg-amber-600 py-3 font-semibold text-white active:scale-[0.98]"
            >
              Play again
            </button>
          )}
          <button
            type="button"
            onClick={onMenu}
            className="w-full rounded-xl border border-amber-700/50 bg-white/5 py-3 font-semibold text-amber-100 active:scale-[0.98]"
          >
            Main menu
          </button>
        </div>
      </div>
    </div>
  );
}
