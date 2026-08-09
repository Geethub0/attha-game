import { useState } from 'react';
import { Users, Bot, User, ChevronLeft } from 'lucide-react';
import * as sfx from '../lib/sfx';

const SEATS_BY_COUNT = {
  2: ['yellow', 'blue'],
  4: ['yellow', 'green', 'blue', 'red'],
};

const SEAT_TINT = {
  yellow: 'bg-amber-400',
  green: 'bg-emerald-400',
  blue: 'bg-sky-400',
  red: 'bg-rose-400',
};

/**
 * Step 1: pick 2 or 4 players
 * Step 2: set each seat Human / AI, difficulty, start
 */
export default function LocalSetup({ onStart, onBack }) {
  const [step, setStep] = useState(1);
  const [count, setCount] = useState(null);
  const [roles, setRoles] = useState({}); // color -> 'human' | 'ai'
  const [difficulty, setDifficulty] = useState('normal');

  const seats = count ? SEATS_BY_COUNT[count] : [];
  const humanCount = seats.filter((c) => roles[c] === 'human').length;
  const aiCount = seats.filter((c) => roles[c] === 'ai').length;

  const pickCount = (n) => {
    sfx.playTap();
    setCount(n);
    const next = {};
    SEATS_BY_COUNT[n].forEach((c, i) => {
      next[c] = i === 0 ? 'human' : 'ai'; // you + AI by default
    });
    setRoles(next);
    setStep(2);
  };

  const setHumanCount = (humans) => {
    sfx.playTap();
    const next = {};
    seats.forEach((c, i) => {
      next[c] = i < humans ? 'human' : 'ai';
    });
    setRoles(next);
  };

  const toggleSeat = (color) => {
    sfx.playTap();
    setRoles((prev) => ({
      ...prev,
      [color]: prev[color] === 'ai' ? 'human' : 'ai',
    }));
  };

  const start = () => {
    sfx.playTap();
    const cpu = {};
    seats.forEach((c) => {
      if (roles[c] === 'ai') cpu[c] = true;
    });
    onStart(count, cpu, difficulty);
  };

  return (
    <div className="space-y-5">
      {step === 1 && (
        <>
          <h2 className="flex items-center justify-center gap-2 text-lg font-semibold text-teal-50">
            <Users size={22} className="text-teal-300" /> How many players?
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {[2, 4].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => pickCount(n)}
                className="rounded-2xl border border-teal-700/40 bg-teal-950/50 px-4 py-8 text-center transition hover:border-teal-400/60 hover:bg-teal-900/40 active:scale-[0.98]"
              >
                <p className="attha-display text-4xl font-bold text-teal-50">{n}</p>
                <p className="mt-1 text-sm text-teal-100/60">players</p>
                <p className="mt-2 text-xs text-teal-200/45">
                  {n === 2 ? 'Yellow · Blue' : 'All four colours'}
                </p>
              </button>
            ))}
          </div>
          {onBack && (
            <button type="button" onClick={onBack} className="flex w-full items-center justify-center gap-1 text-sm text-teal-200/50 hover:text-teal-100">
              <ChevronLeft size={16} /> Back
            </button>
          )}
        </>
      )}

      {step === 2 && (
        <>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => { sfx.playTap(); setStep(1); }}
              className="flex items-center gap-1 text-sm text-teal-200/60 hover:text-teal-100"
            >
              <ChevronLeft size={16} /> {count}P
            </button>
            <p className="text-sm text-teal-100/70">
              <span className="font-semibold text-teal-50">{humanCount}</span> human ·{' '}
              <span className="font-semibold text-teal-50">{aiCount}</span> AI
            </p>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-medium text-teal-100/70">Humans</h3>
            <div className="flex flex-wrap gap-2">
              {seats.map((_, i) => {
                const n = i + 1;
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setHumanCount(n === 0 ? 0 : n)}
                    className={`min-w-[2.75rem] rounded-xl px-3 py-2 text-sm font-semibold transition ${
                      humanCount === n
                        ? 'bg-sky-600 text-white'
                        : 'bg-black/30 text-teal-100/70 hover:bg-black/45'
                    }`}
                  >
                    {n}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setHumanCount(0)}
                className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${
                  humanCount === 0
                    ? 'bg-amber-700 text-white'
                    : 'bg-black/30 text-teal-100/70 hover:bg-black/45'
                }`}
              >
                0 · watch AI
              </button>
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-medium text-teal-100/70">Seats (tap to toggle)</h3>
            <div className="space-y-2">
              {seats.map((color) => {
                const isAi = roles[color] === 'ai';
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => toggleSeat(color)}
                    className="flex w-full items-center justify-between rounded-xl border border-teal-800/40 bg-black/25 px-3 py-3 text-left transition hover:bg-black/40"
                  >
                    <span className="flex items-center gap-2 capitalize text-teal-50">
                      <span className={`h-3 w-3 rounded-full ${SEAT_TINT[color]}`} />
                      {color}
                    </span>
                    <span
                      className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        isAi ? 'bg-emerald-700/80 text-white' : 'bg-sky-700/80 text-white'
                      }`}
                    >
                      {isAi ? <Bot size={14} /> : <User size={14} />}
                      {isAi ? 'AI' : 'Human'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {aiCount > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-medium text-teal-100/70">AI difficulty</h3>
              <div className="flex flex-wrap gap-2">
                {(['easy', 'normal', 'hard']).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => { sfx.playTap(); setDifficulty(level); }}
                    className={`rounded-xl px-4 py-2 text-sm font-semibold capitalize transition ${
                      difficulty === level
                        ? 'bg-emerald-600 text-white ring-2 ring-emerald-300/40'
                        : 'bg-black/30 text-teal-100/70 hover:bg-black/45'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={start}
            className="w-full rounded-xl bg-teal-600 py-3.5 text-base font-bold text-white transition hover:bg-teal-500 active:scale-[0.98]"
          >
            Start game
          </button>
        </>
      )}
    </div>
  );
}
