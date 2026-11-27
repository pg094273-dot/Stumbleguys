import React, { useEffect, useRef, useState } from 'react';
import { Coins, Pause, Play, RotateCcw, Trophy, Home } from 'lucide-react';
import { soundEngine } from '../game/audio/SoundEngine';
import { GameEngine } from '../game/engine/GameEngine';
import { MapConfig, MatchHudState, MatchResult, TournamentState } from '../game/types';
import { useGamepadNavigation } from '../hooks/useGamepadNavigation';
import { RewardBreakdown } from '../progression/progressionSystem';
import { useGameStore } from '../store/useGameStore';
import { TouchControls } from './TouchControls';

interface GameViewportProps {
  map: MapConfig;
  mode: 'race' | 'survival' | 'tournament';
  tournament: TournamentState | null;
  onExitToMenu: () => void;
  onRestartSingle: () => void;
  onTournamentAdvance: (result: MatchResult) => void;
}

export const GameViewport: React.FC<GameViewportProps> = ({
  map,
  mode,
  tournament,
  onExitToMenu,
  onRestartSingle,
  onTournamentAdvance,
}) => {
  const { saveData, applyMatchRewards } = useGameStore();
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [hud, setHud] = useState<MatchHudState>({
    phase: 'countdown',
    countdownValue: 3,
    timeRemaining: map.durationSeconds,
    elapsedTime: 0,
    qualifiedCount: 0,
    totalAlive: 13,
    qualifyTarget: map.qualifyCount,
    humanRank: 1,
    humanFinished: false,
    humanEliminated: false,
    humanSpeed: 0,
    canDoubleBoost: Boolean(map.allowDoubleBoost),
    fps: 60,
    activeControlMode: saveData.settings.controlMode === 'gamepad' ? 'gamepad' : 'touch',
    leaderboard: [],
    bannerText: '¡PREPÁRATE!',
  });

  const [paused, setPaused] = useState(false);
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [rewards, setRewards] = useState<RewardBreakdown | null>(null);

  useGamepadNavigation(paused || Boolean(matchResult), () => {
    if (paused && !matchResult) {
      setPaused(false);
      engineRef.current?.setPaused(false);
    }
  });

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    soundEngine.unlock();
    soundEngine.startMusic('race');

    const engine = new GameEngine({
      container: host,
      map,
      mode,
      playerName: saveData.playerName,
      playerLoadout: saveData.loadout,
      botNamesPool: tournament?.participants,
      settings: saveData.settings,
      isTournamentFinal: tournament?.round === 3,
      onHudUpdate: (nextHud) => setHud(nextHud),
      onMatchEnd: (res) => {
        const bd = applyMatchRewards(res);
        setRewards(bd);
        setMatchResult({
          ...res,
          coinsEarned: bd.totalCoins,
          xpEarned: bd.totalXp,
          isNewRecord: bd.isNewRecord,
        });
      },
      onPauseRequest: () => {
        setPaused((prev) => {
          const next = !prev;
          engineRef.current?.setPaused(next);
          return next;
        });
      },
    });
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
      soundEngine.startMusic('menu');
    };
  }, [map.id, mode, tournament?.round]);

  useEffect(() => {
    engineRef.current?.updateSettings(saveData.settings);
  }, [saveData.settings]);

  const showTouch =
    !paused &&
    !matchResult &&
    (saveData.settings.controlMode === 'touch' ||
      (saveData.settings.controlMode === 'auto' && hud.activeControlMode === 'touch'));

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950">
      {/* Contenedor dedicado para el lienzo WebGL 3D */}
      <div ref={canvasHostRef} className="absolute inset-0 w-full h-full" />

      {/* HUD superior sin obstruir el centro del juego */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between p-3 sm:p-5 gap-3">
        {/* Izquierda: Pausa y estado del mapa */}
        <div className="pointer-events-auto flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const next = !paused;
              setPaused(next);
              engineRef.current?.setPaused(next);
              soundEngine.playClick();
            }}
            className="w-11 h-11 rounded-xl bg-slate-900/80 border border-white/15 flex items-center justify-center text-white hover:bg-slate-800 transition cursor-pointer"
            aria-label="Pausa"
          >
            <Pause className="w-5 h-5" />
          </button>

          <div className="rounded-xl bg-slate-900/75 border border-white/15 px-3.5 py-2">
            <div className="text-xs font-bold text-amber-400">
              {tournament ? `TORNEO · RONDA ${tournament.round}/3` : map.category === 'race' ? 'CARRERA' : 'SUPERVIVENCIA'}
            </div>
            <div className="text-sm font-extrabold text-white leading-tight">{map.name}</div>
          </div>
        </div>

        {/* Centro: Cronómetro y progreso */}
        <div className="rounded-xl bg-slate-900/80 border border-white/15 px-5 py-2 text-center shadow-lg">
          <div className="text-2xl font-display font-black tabular-nums text-white leading-none">
            {hud.timeRemaining}s
          </div>
          <div className="mt-1 text-xs font-semibold text-slate-300 tabular-nums">
            {map.category === 'race'
              ? `Clasificados ${hud.qualifiedCount}/${hud.qualifyTarget} · Puesto #${hud.humanRank}`
              : `Vivos ${hud.totalAlive}/13 · Puesto #${hud.humanRank}`}
          </div>
        </div>

        {/* Derecha: Mini clasificación en vivo */}
        <div className="hidden md:block rounded-xl bg-slate-900/75 border border-white/15 px-3.5 py-2 min-w-[180px]">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 mb-1">
            <span>CLASIFICACIÓN</span>
            {saveData.settings.showFps && <span className="tabular-nums text-emerald-400">{hud.fps} FPS</span>}
          </div>
          <div className="space-y-0.5 text-xs">
            {hud.leaderboard.map((entry) => (
              <div
                key={entry.id}
                className={`flex items-center justify-between gap-3 ${
                  entry.isHuman ? 'text-amber-300 font-bold' : 'text-slate-200'
                }`}
              >
                <span className="truncate">
                  {entry.rank}. {entry.name}
                </span>
                <span className="tabular-nums text-[11px] text-slate-400">
                  {entry.finished
                    ? 'META'
                    : entry.eliminated
                    ? 'ELIM'
                    : map.category === 'race'
                    ? `${Math.round(entry.progress * 100)}%`
                    : 'VIVO'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Banner central de cuenta atrás / eventos */}
      {hud.bannerText && !matchResult && !paused && (
        <div className="pointer-events-none fixed inset-x-0 top-24 z-20 flex justify-center">
          <div className="rounded-2xl bg-slate-950/80 border-2 border-amber-400/70 px-7 py-2.5 text-2xl sm:text-4xl font-display font-black tracking-wide text-amber-300 shadow-2xl">
            {hud.bannerText}
          </div>
        </div>
      )}

      {/* Ayuda discreta de teclado / mando cuando no está el táctil */}
      {!showTouch && !paused && !matchResult && (
        <div className="pointer-events-none fixed bottom-3 left-1/2 -translate-x-1/2 z-20 rounded-xl bg-slate-950/70 border border-white/10 px-4 py-1.5 text-xs text-slate-300">
          Mover: WASD / Stick · Saltar: Espacio / Botón A · Deslizar: Shift / Botón B · Cámara: Q-E / Stick Der.
        </div>
      )}

      {/* Controles táctiles adaptativos (iPhone / iPad / Android) */}
      <TouchControls
        input={engineRef.current?.input ?? null}
        visible={showTouch}
        canDoubleBoost={hud.canDoubleBoost}
        sensitivity={saveData.settings.cameraSensitivity}
      />

      {/* Modal de Pausa */}
      {paused && !matchResult && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700 p-6 shadow-2xl text-center">
            <h2 className="text-2xl font-display font-black text-white mb-2">PAUSA</h2>
            <p className="text-sm text-slate-400 mb-6">{map.name}</p>
            <div className="space-y-3">
              <button
                type="button"
                data-focusable="true"
                onClick={() => {
                  setPaused(false);
                  engineRef.current?.setPaused(false);
                  soundEngine.playClick();
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-amber-400 py-3 text-sm font-extrabold text-slate-950 hover:bg-amber-300 transition cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Reanudar Partida
              </button>
              <button
                type="button"
                data-focusable="true"
                onClick={() => {
                  soundEngine.playClick();
                  onRestartSingle();
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-800 border border-slate-700 py-3 text-sm font-bold text-white hover:bg-slate-700 transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Reiniciar Mapa
              </button>
              <button
                type="button"
                data-focusable="true"
                onClick={() => {
                  soundEngine.playClick();
                  onExitToMenu();
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-rose-600/90 py-3 text-sm font-bold text-white hover:bg-rose-500 transition cursor-pointer"
              >
                <Home className="w-4 h-4" />
                Salir al Menú
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Resultado y Premios */}
      {matchResult && rewards && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <div>
                <div className="text-xs font-bold text-amber-400">
                  {tournament ? `TORNEO · RONDA ${tournament.round} DE 3` : map.name}
                </div>
                <h2 className="text-2xl sm:text-3xl font-display font-black text-white mt-0.5">
                  {matchResult.won
                    ? '¡VICTORIA MAGISTRAL!'
                    : matchResult.qualified
                    ? '¡CLASIFICADO!'
                    : 'ELIMINADO'}
                </h2>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2">
                <Trophy className={`w-6 h-6 ${matchResult.won ? 'text-amber-400' : 'text-sky-400'}`} />
                <span className="text-2xl font-display font-black tabular-nums text-white">
                  #{matchResult.placement}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
              <div className="rounded-xl bg-slate-800/70 p-3">
                <div className="text-xs text-slate-400">Tiempo de ronda</div>
                <div className="text-lg font-bold tabular-nums text-white">{matchResult.finishTime.toFixed(2)}s</div>
              </div>
              <div className="rounded-xl bg-slate-800/70 p-3">
                <div className="text-xs text-slate-400">Experiencia ganada</div>
                <div className="text-lg font-bold tabular-nums text-sky-400">+{rewards.totalXp} XP</div>
              </div>
            </div>

            {/* Desglose de Rush Coins */}
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 mb-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-400">RECOMPENSA RUSH COINS</span>
                <span className="flex items-center gap-1.5 text-lg font-display font-black text-amber-400 tabular-nums">
                  <Coins className="w-5 h-5" /> +{rewards.totalCoins}
                </span>
              </div>
              <div className="space-y-1 text-xs text-slate-300 tabular-nums">
                <div className="flex justify-between"><span>Participar</span><span>+{rewards.participation}</span></div>
                {rewards.qualified > 0 && <div className="flex justify-between text-emerald-400"><span>Clasificarse</span><span>+{rewards.qualified}</span></div>}
                {rewards.reachedFinal > 0 && <div className="flex justify-between text-sky-400"><span>Llegar a la final</span><span>+{rewards.reachedFinal}</span></div>}
                {rewards.won > 0 && <div className="flex justify-between text-amber-300 font-bold"><span>Ganar partida</span><span>+{rewards.won}</span></div>}
                {rewards.completedTournament > 0 && <div className="flex justify-between text-purple-300 font-bold"><span>Completar torneo</span><span>+{rewards.completedTournament}</span></div>}
                {rewards.recordBonus > 0 && <div className="flex justify-between text-emerald-300"><span>¡Nuevo récord personal!</span><span>+{rewards.recordBonus}</span></div>}
                {rewards.levelUpBonus > 0 && <div className="flex justify-between text-amber-400 font-bold"><span>Subida de nivel (x{rewards.levelsGained})</span><span>+{rewards.levelUpBonus}</span></div>}
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              {tournament && matchResult.qualified && tournament.round < 3 ? (
                <button
                  type="button"
                  data-focusable="true"
                  onClick={() => onTournamentAdvance(matchResult)}
                  className="flex-1 rounded-xl bg-amber-400 py-3 px-4 text-sm font-black text-slate-950 hover:bg-amber-300 transition cursor-pointer"
                >
                  Siguiente Ronda ({tournament.round + 1}/3)
                </button>
              ) : (
                <button
                  type="button"
                  data-focusable="true"
                  onClick={onRestartSingle}
                  className="flex-1 rounded-xl bg-amber-400 py-3 px-4 text-sm font-black text-slate-950 hover:bg-amber-300 transition cursor-pointer"
                >
                  Jugar de Nuevo
                </button>
              )}

              <button
                type="button"
                data-focusable="true"
                onClick={onExitToMenu}
                className="flex-1 rounded-xl bg-slate-800 border border-slate-700 py-3 px-4 text-sm font-bold text-white hover:bg-slate-700 transition cursor-pointer"
              >
                Menú Principal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
