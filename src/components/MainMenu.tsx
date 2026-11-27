import React from 'react';
import {
  BarChart3,
  Coins,
  Map as MapIcon,
  Package,
  Palette,
  Play,
  Settings,
  ShoppingBag,
  Trophy,
  Users,
} from 'lucide-react';
import { COSMETIC_MAP } from '../game/characters/characterCatalog';
import { DifficultyLevel, ScreenRoute } from '../game/types';
import { useGamepadNavigation } from '../hooks/useGamepadNavigation';
import { useGameStore } from '../store/useGameStore';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';
import { PWAInstallButton } from './PWAInstallButton';

interface MainMenuProps {
  onPlayQuick: () => void;
  onStartTournament: () => void;
  onNavigate: (route: ScreenRoute) => void;
}

const DIFFICULTIES: Array<{ id: DifficultyLevel; label: string }> = [
  { id: 'facil', label: 'Fácil' },
  { id: 'normal', label: 'Normal' },
  { id: 'dificil', label: 'Difícil' },
];

export const MainMenu: React.FC<MainMenuProps> = ({
  onPlayQuick,
  onStartTournament,
  onNavigate,
}) => {
  const { saveData, updateSettings } = useGameStore();
  useGamepadNavigation(true);

  const totalMatches = saveData.racesPlayed + saveData.survivalPlayed;
  const activeChar = COSMETIC_MAP[saveData.loadout.characterId];

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950 flex flex-col overflow-hidden">
      {/* Barra superior compacta con métricas reales del jugador */}
      <header className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-white/10 bg-slate-950/60">
        <div className="flex items-center gap-4">
          <span className="text-2xl sm:text-3xl font-display font-black tracking-tight text-amber-400 whitespace-nowrap">
            STUMBLE RUSH
          </span>
          <span className="hidden md:inline text-xs font-semibold text-slate-300">
            Nivel {saveData.level} · {saveData.playerName}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-5 text-xs sm:text-sm font-bold tabular-nums">
          <div className="flex items-center gap-1.5 text-amber-300">
            <Coins className="w-4 h-4 text-amber-400" />
            <span>{saveData.coins}</span>
          </div>
          <div className="text-slate-200">
            Victorias: <span className="text-emerald-400">{saveData.wins}</span>
          </div>
          <div className="hidden sm:block text-slate-200">
            Partidas: <span className="text-sky-400">{totalMatches}</span>
          </div>
          <div className="hidden sm:block text-slate-200">
            Mejor: <span className="text-amber-300">{saveData.bestPlacement > 0 ? `#${saveData.bestPlacement}` : '-'}</span>
          </div>
          <PWAInstallButton />
        </div>
      </header>

      {/* Cuerpo principal: Escaparate 3D del personaje + Botonera de modos y secciones */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* Columna izquierda: Menú principal de juego */}
        <section className="lg:col-span-7 flex flex-col justify-center p-5 sm:p-8 menu-scroll">
          <div className="max-w-2xl w-full mx-auto space-y-5">
            <div>
              <h1 className="text-3xl sm:text-5xl font-display font-black text-white leading-tight">
                Carreras y Supervivencia 3D Sin Conexión
              </h1>
              <p className="text-sm text-slate-300 mt-2">
                Compite contra 12 rivales de IA inteligente en 18 circuitos y arenas dinámicas.
              </p>
            </div>

            {/* Selector de dificultad de la IA */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-900/75 border border-white/10 px-4 py-2.5">
              <span className="text-xs font-extrabold text-slate-300 uppercase tracking-wider">
                Dificultad IA
              </span>
              <div className="flex items-center gap-1.5">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    data-focusable="true"
                    onClick={() => updateSettings({ difficulty: d.id })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                      saveData.settings.difficulty === d.id
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Botones principales de acción */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                type="button"
                data-focusable="true"
                onClick={onPlayQuick}
                className="flex items-center justify-between rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 px-5 py-4 shadow-xl transition cursor-pointer"
              >
                <div className="text-left">
                  <div className="text-xl font-display font-black">JUGAR</div>
                  <div className="text-xs font-bold text-slate-900">Partida rápida aleatoria</div>
                </div>
                <Play className="w-7 h-7 fill-slate-950" />
              </button>

              <button
                type="button"
                data-focusable="true"
                onClick={onStartTournament}
                className="flex items-center justify-between rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 px-5 py-4 shadow-xl transition cursor-pointer"
              >
                <div className="text-left">
                  <div className="text-xl font-display font-black">TORNEOS</div>
                  <div className="text-xs font-bold text-slate-900">3 Rondas eliminatorias</div>
                </div>
                <Trophy className="w-7 h-7" />
              </button>
            </div>

            {/* Navegación a las 7 pantallas secundarias */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { route: 'maps' as ScreenRoute, label: 'Selección de Mapas', sub: '18 niveles 3D', icon: MapIcon },
                { route: 'characters' as ScreenRoute, label: 'Personajes', sub: '20 modelos 3D', icon: Users },
                { route: 'customize' as ScreenRoute, label: 'Personalizar', sub: 'Editor 3D', icon: Palette },
                { route: 'shop' as ScreenRoute, label: 'Tienda', sub: 'Rush Coins', icon: ShoppingBag },
                { route: 'inventory' as ScreenRoute, label: 'Inventario', sub: `${saveData.ownedIds.length} objetos`, icon: Package },
                { route: 'stats' as ScreenRoute, label: 'Estadísticas', sub: 'Récords y XP', icon: BarChart3 },
                { route: 'settings' as ScreenRoute, label: 'Ajustes', sub: 'Gráficos y mando', icon: Settings },
              ].map((item) => (
                <button
                  key={item.route}
                  type="button"
                  data-focusable="true"
                  onClick={() => onNavigate(item.route)}
                  className="flex items-center gap-3 rounded-xl bg-slate-900/85 border border-white/10 hover:border-amber-400/70 px-3.5 py-3 text-left transition cursor-pointer"
                >
                  <item.icon className="w-5 h-5 text-amber-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold text-white truncate">
                      {item.label}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">{item.sub}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Columna derecha: Personaje del jugador en 3D */}
        <section className="lg:col-span-5 relative flex flex-col items-center justify-center bg-slate-900/35 border-t lg:border-t-0 lg:border-l border-white/10 min-h-[240px]">
          <CharacterPreviewCanvas
            loadout={saveData.loadout}
            showAnimationBar={true}
            className="w-full h-full min-h-[240px]"
          />
          <div className="pointer-events-none absolute top-3 left-3 flex items-center">
            <div className="rounded-xl bg-slate-950/85 border border-white/10 px-3.5 py-1.5 text-xs font-bold text-slate-200">
              {activeChar?.name ?? 'Corredor'} · Arrastra 360°
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
