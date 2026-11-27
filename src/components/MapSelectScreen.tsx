import React, { useState } from 'react';
import { ArrowLeft, Play, Shuffle, Timer, Trophy } from 'lucide-react';
import { MAP_CATALOG } from '../game/maps/mapCatalog';
import { MapConfig } from '../game/types';
import { useGamepadNavigation } from '../hooks/useGamepadNavigation';
import { useGameStore } from '../store/useGameStore';

interface MapSelectScreenProps {
  onBack: () => void;
  onSelectMap: (map: MapConfig) => void;
}

export const MapSelectScreen: React.FC<MapSelectScreenProps> = ({ onBack, onSelectMap }) => {
  const { saveData } = useGameStore();
  const [filter, setFilter] = useState<'all' | 'race' | 'survival'>('all');

  useGamepadNavigation(true, onBack);

  const filtered = MAP_CATALOG.filter((m) => filter === 'all' || m.category === filter);

  const launchRandom = () => {
    const pool = filtered.length ? filtered : MAP_CATALOG;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    onSelectMap(pick);
  };

  return (
    <div className="fixed inset-0 bg-slate-950 flex flex-col">
      {/* Cabecera */}
      <header className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-slate-800 bg-slate-900/80">
        <div className="flex items-center gap-3">
          <button
            type="button"
            data-focusable="true"
            onClick={onBack}
            className="flex items-center gap-2 rounded-xl bg-slate-800 border border-slate-700 px-3.5 py-2 text-sm font-bold text-white hover:bg-slate-700 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-display font-black text-white">
              Selección de Mapas (18 Niveles)
            </h1>
            <p className="text-xs text-slate-400">9 Carreras · 9 Arenas de Supervivencia</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-800 rounded-xl">
            {(
              [
                ['all', 'Todos (18)'],
                ['race', 'Carreras (9)'],
                ['survival', 'Supervivencia (9)'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                data-focusable="true"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  filter === key ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-focusable="true"
            onClick={launchRandom}
            className="flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-sky-400 transition whitespace-nowrap cursor-pointer"
          >
            <Shuffle className="w-4 h-4" />
            Aleatorio
          </button>
        </div>
      </header>

      {/* Cuadrícula de mapas */}
      <div className="flex-1 menu-scroll p-5">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((m) => {
            const rec = saveData.records[m.id];
            return (
              <button
                key={m.id}
                type="button"
                data-focusable="true"
                onClick={() => onSelectMap(m)}
                className="group text-left rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-400/70 p-4 transition flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                    <span className="font-bold text-amber-400">
                      #{String(m.index).padStart(2, '0')} ·{' '}
                      {m.category === 'race' ? 'CARRERA' : 'SUPERVIVENCIA'}
                    </span>
                    <span className="tabular-nums">
                      Dificultad {'★'.repeat(m.difficulty)}
                      {'☆'.repeat(3 - m.difficulty)}
                    </span>
                  </div>

                  <div
                    className="h-2 rounded-full mb-3"
                    style={{
                      background: `linear-gradient(90deg, ${m.skyColor}, ${m.platforms[0]?.color ?? '#3b82f6'})`,
                    }}
                  />

                  <h2 className="text-lg font-display font-extrabold text-white group-hover:text-amber-300 transition">
                    {m.name}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{m.description}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3 text-slate-300 tabular-nums">
                    {rec?.bestTimeSeconds ? (
                      <span className="flex items-center gap-1">
                        <Timer className="w-3.5 h-3.5 text-sky-400" />
                        {rec.bestTimeSeconds.toFixed(1)}s
                      </span>
                    ) : null}
                    {rec?.bestPlacement ? (
                      <span className="flex items-center gap-1">
                        <Trophy className="w-3.5 h-3.5 text-amber-400" />
                        Mejor #{rec.bestPlacement}
                      </span>
                    ) : (
                      <span className="text-slate-500">Sin récord aún</span>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 font-extrabold text-amber-400">
                    <Play className="w-3.5 h-3.5" /> JUGAR
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
