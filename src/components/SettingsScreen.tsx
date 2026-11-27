import React, { useState } from 'react';
import { ArrowLeft, Trash2, Volume2, VolumeX } from 'lucide-react';
import { ControlMode, DifficultyLevel, QualityLevel } from '../game/types';
import { useGamepadNavigation } from '../hooks/useGamepadNavigation';
import { useGameStore } from '../store/useGameStore';

interface SettingsScreenProps {
  onBack: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onBack }) => {
  const { saveData, updateSettings, setPlayerName, resetProgress } = useGameStore();
  const [nameInput, setNameInput] = useState(saveData.playerName);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  useGamepadNavigation(true, () => {
    if (confirmReset) setConfirmReset(false);
    else onBack();
  });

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
          <h1 className="text-xl font-display font-black text-white">Ajustes</h1>
        </div>
      </header>

      <div className="flex-1 menu-scroll p-5">
        <div className="max-w-3xl mx-auto space-y-5">
          {/* Nombre del jugador */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
            <label className="block text-sm font-bold text-white mb-2">Nombre del Jugador</label>
            <div className="flex gap-3">
              <input
                type="text"
                maxLength={14}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-4 py-2.5 text-sm text-white focus:border-amber-400 outline-none"
              />
              <button
                type="button"
                data-focusable="true"
                onClick={() => setPlayerName(nameInput)}
                className="rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-300 transition cursor-pointer"
              >
                Guardar
              </button>
            </div>
          </div>

          {/* Dificultad IA */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
            <div className="text-sm font-bold text-white mb-1">Dificultad de los 12 Rivales (IA)</div>
            <p className="text-xs text-slate-400 mb-3">
              Ajusta la capacidad de predicción, cálculo de saltos, evasión de obstáculos y recuperación de los oponentes.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['facil', 'Fácil'],
                  ['normal', 'Normal'],
                  ['dificil', 'Difícil'],
                ] as Array<[DifficultyLevel, string]>
              ).map(([d, label]) => (
                <button
                  key={d}
                  type="button"
                  data-focusable="true"
                  onClick={() => updateSettings({ difficulty: d })}
                  className={`rounded-xl py-2.5 px-3 text-xs font-bold border transition cursor-pointer ${
                    saveData.settings.difficulty === d
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Calidad Gráfica */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
            <div className="text-sm font-bold text-white mb-1">Calidad Gráfica 3D</div>
            <p className="text-xs text-slate-400 mb-3">
              En modo Automático, el juego ajusta la resolución y sombras si detecta bajadas de FPS.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  ['auto', 'Automática'],
                  ['alta', 'Alta (60 FPS)'],
                  ['media', 'Media'],
                  ['baja', 'Baja (Ahorro)'],
                ] as Array<[QualityLevel, string]>
              ).map(([q, label]) => (
                <button
                  key={q}
                  type="button"
                  data-focusable="true"
                  onClick={() => updateSettings({ quality: q })}
                  className={`rounded-xl py-2.5 px-3 text-xs font-bold border transition cursor-pointer ${
                    saveData.settings.quality === q
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Controles */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
            <div>
              <div className="text-sm font-bold text-white mb-1">Sistema de Controles</div>
              <p className="text-xs text-slate-400 mb-3">
                Detección automática entre pantalla táctil (iPhone/iPad/Android) y mando Bluetooth / Android TV.
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['auto', 'Automático'],
                    ['touch', 'Táctil'],
                    ['gamepad', 'Mando / TV'],
                  ] as Array<[ControlMode, string]>
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    data-focusable="true"
                    onClick={() => updateSettings({ controlMode: m })}
                    className={`rounded-xl py-2.5 px-3 text-xs font-bold border transition cursor-pointer ${
                      saveData.settings.controlMode === m
                        ? 'bg-sky-400 text-slate-950 border-sky-300'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-300 mb-1">
                <span>Sensibilidad de Cámara</span>
                <span className="tabular-nums">{saveData.settings.cameraSensitivity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.1}
                value={saveData.settings.cameraSensitivity}
                onChange={(e) => updateSettings({ cameraSensitivity: Number(e.target.value) })}
                className="w-full accent-amber-400"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <span className="text-sm font-semibold text-white">Mostrar indicador FPS en partida</span>
              <button
                type="button"
                data-focusable="true"
                onClick={() => updateSettings({ showFps: !saveData.settings.showFps })}
                className={`rounded-xl px-4 py-1.5 text-xs font-bold cursor-pointer ${
                  saveData.settings.showFps ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {saveData.settings.showFps ? 'Activado' : 'Desactivado'}
              </button>
            </div>
          </div>

          {/* Audio */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold text-white">Audio y Música</div>
              <button
                type="button"
                data-focusable="true"
                onClick={() => updateSettings({ muted: !saveData.settings.muted })}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${
                  saveData.settings.muted ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-200'
                }`}
              >
                {saveData.settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                {saveData.settings.muted ? 'Silenciado' : 'Sonido Activo'}
              </button>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Volumen Música</span>
                <span className="tabular-nums">{Math.round(saveData.settings.musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={saveData.settings.musicVolume}
                onChange={(e) => updateSettings({ musicVolume: Number(e.target.value) })}
                className="w-full accent-amber-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Volumen Efectos (SFX)</span>
                <span className="tabular-nums">{Math.round(saveData.settings.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={saveData.settings.sfxVolume}
                onChange={(e) => updateSettings({ sfxVolume: Number(e.target.value) })}
                className="w-full accent-amber-400"
              />
            </div>
          </div>

          {/* Reiniciar Progreso */}
          <div className="rounded-2xl bg-slate-900 border border-rose-900/50 p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-sm font-bold text-rose-400">Reiniciar Partida y Datos Guardados</div>
              <p className="text-xs text-slate-400">
                Borra monedas, nivel, récords e inventario local del dispositivo.
              </p>
              {resetDone && <p className="text-xs text-emerald-400 mt-1 font-bold">¡Datos reiniciados correctamente!</p>}
            </div>

            <button
              type="button"
              data-focusable="true"
              onClick={() => setConfirmReset(true)}
              className="flex items-center gap-2 rounded-xl bg-rose-600/20 border border-rose-500/50 px-4 py-2.5 text-xs font-bold text-rose-300 hover:bg-rose-600 hover:text-white transition cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Borrar Progreso
            </button>
          </div>
        </div>
      </div>

      {confirmReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700 p-6 text-center shadow-2xl">
            <h2 className="text-lg font-display font-black text-white">¿Borrar todo tu progreso?</h2>
            <p className="text-xs text-slate-400 mt-2 mb-5">
              Esta acción eliminará tus Rush Coins, nivel, récords y objetos comprados de forma permanente.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                data-focusable="true"
                onClick={() => setConfirmReset(false)}
                className="flex-1 rounded-xl bg-slate-800 py-2.5 text-xs font-bold text-white hover:bg-slate-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                data-focusable="true"
                onClick={async () => {
                  await resetProgress();
                  setConfirmReset(false);
                  setResetDone(true);
                }}
                className="flex-1 rounded-xl bg-rose-600 py-2.5 text-xs font-extrabold text-white hover:bg-rose-500 cursor-pointer"
              >
                Confirmar Borrado
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
