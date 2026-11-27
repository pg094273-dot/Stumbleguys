import React from 'react';
import { ArrowLeft, Award, Coins, Flag, Trophy } from 'lucide-react';
import { MAP_CATALOG } from '../game/maps/mapCatalog';
import { useGamepadNavigation } from '../hooks/useGamepadNavigation';
import { xpRequiredForLevel } from '../progression/progressionSystem';
import { useGameStore } from '../store/useGameStore';

interface StatsScreenProps {
  onBack: () => void;
}

export const StatsScreen: React.FC<StatsScreenProps> = ({ onBack }) => {
  const { saveData } = useGameStore();
  useGamepadNavigation(true, onBack);

  const nextLevelXp = xpRequiredForLevel(saveData.level);
  const pct = Math.min(100, Math.round((saveData.xp / nextLevelXp) * 100));
  const totalMatches = saveData.racesPlayed + saveData.survivalPlayed;

  return (
    <div className="fixed inset-0 bg-slate-950 flex flex-col">
      <header className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-900/90">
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
          <h1 className="text-xl font-display font-black text-white">
            Progreso y Estadísticas
          </h1>
        </div>
      </header>

      <div className="flex-1 menu-scroll p-5">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Nivel y XP */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
              <div>
                <div className="text-xs font-bold text-amber-400">PERFIL DE JUGADOR</div>
                <div className="text-2xl font-display font-black text-white">
                  {saveData.playerName} · Nivel {saveData.level}
                </div>
              </div>
              <div className="text-sm font-bold tabular-nums text-sky-400">
                {saveData.xp} / {nextLevelXp} XP (+50 Rush Coins al subir)
              </div>
            </div>
            <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-400 to-amber-400 transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* Resumen numérico */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Rush Coins', val: saveData.coins, icon: Coins, color: 'text-amber-400' },
              { label: 'Victorias', val: saveData.wins, icon: Trophy, color: 'text-emerald-400' },
              { label: 'Derrotas', val: saveData.losses, icon: Flag, color: 'text-rose-400' },
              { label: 'Partidas', val: totalMatches, icon: Flag, color: 'text-sky-400' },
              { label: 'Torneos', val: saveData.tournamentsCompleted, icon: Award, color: 'text-purple-400' },
              {
                label: 'Mejor Puesto',
                val: saveData.bestPlacement > 0 ? `#${saveData.bestPlacement}` : '-',
                icon: Trophy,
                color: 'text-amber-300',
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-slate-900 border border-slate-800 p-4"
              >
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                  <span>{stat.label}</span>
                  <stat.icon className={`w-4 h-4 ${stat.color}`} />
                </div>
                <div className="text-2xl font-display font-black tabular-nums text-white">
                  {stat.val}
                </div>
              </div>
            ))}
          </div>

          {/* Tabla de récords por mapa */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-800 text-sm font-extrabold text-white">
              Récords por Mapa (18 Niveles)
            </div>
            <div className="divide-y divide-slate-800/80">
              {MAP_CATALOG.map((m) => {
                const rec = saveData.records[m.id];
                return (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm"
                  >
                    <div>
                      <span className="font-bold text-white">{m.index}. {m.name}</span>
                      <span className="ml-2 text-xs text-slate-400">
                        {m.category === 'race' ? 'Carrera' : 'Supervivencia'}
                      </span>
                    </div>
                    <div className="flex items-center gap-5 text-xs tabular-nums text-slate-300">
                      <span>Partidas: {rec?.plays ?? 0}</span>
                      <span>Victorias: {rec?.wins ?? 0}</span>
                      <span>Mejor puesto: {rec ? `#${rec.bestPlacement}` : '-'}</span>
                      <span className="text-sky-400 font-bold">
                        {rec?.bestTimeSeconds ? `${rec.bestTimeSeconds.toFixed(2)}s` : '-'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
