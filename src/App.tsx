import React, { useCallback, useEffect, useState } from 'react';
import { CustomizeScreen } from './components/CustomizeScreen';
import { GameViewport } from './components/GameViewport';
import { InventoryScreen } from './components/InventoryScreen';
import { MainMenu } from './components/MainMenu';
import { MapSelectScreen } from './components/MapSelectScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { ShopScreen } from './components/ShopScreen';
import { StatsScreen } from './components/StatsScreen';
import { soundEngine } from './game/audio/SoundEngine';
import { BOT_NAMES } from './game/characters/characterCatalog';
import { MAP_BY_ID, MAP_CATALOG } from './game/maps/mapCatalog';
import { GameMode, MapConfig, MatchResult, ScreenRoute, TournamentState } from './game/types';
import { GameStoreProvider } from './store/useGameStore';

function pickTournamentMaps(): [string, string, string] {
  const r1Pool = MAP_CATALOG.filter((m) => m.category === 'race' && m.difficulty <= 2);
  const r2Pool = MAP_CATALOG.filter((m) => m.difficulty >= 2);
  const r3Pool = MAP_CATALOG.filter((m) => m.category === 'survival' && m.difficulty >= 2);

  const m1 = r1Pool[Math.floor(Math.random() * r1Pool.length)] ?? MAP_CATALOG[0];
  const r2Filtered = r2Pool.filter((m) => m.id !== m1.id);
  const m2 = r2Filtered[Math.floor(Math.random() * r2Filtered.length)] ?? MAP_CATALOG[4];
  const r3Filtered = r3Pool.filter((m) => m.id !== m1.id && m.id !== m2.id);
  const m3 = r3Filtered[Math.floor(Math.random() * r3Filtered.length)] ?? MAP_CATALOG[17];

  return [m1.id, m2.id, m3.id];
}

const StumbleRushApp: React.FC = () => {
  const [route, setRoute] = useState<ScreenRoute>('menu');
  const [activeMap, setActiveMap] = useState<MapConfig>(MAP_CATALOG[0]);
  const [activeMode, setActiveMode] = useState<GameMode>('race');
  const [matchKey, setMatchKey] = useState(1);
  const [tournament, setTournament] = useState<TournamentState | null>(null);

  useEffect(() => {
    const unlockAudio = () => {
      soundEngine.unlock();
      if (route !== 'playing') {
        soundEngine.startMusic('menu');
      }
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, [route]);

  const launchSingleMap = useCallback((map: MapConfig) => {
    soundEngine.playClick();
    setTournament(null);
    setActiveMap(map);
    setActiveMode(map.category);
    setMatchKey((k) => k + 1);
    setRoute('playing');
  }, []);

  const handlePlayQuick = useCallback(() => {
    const pick = MAP_CATALOG[Math.floor(Math.random() * MAP_CATALOG.length)];
    launchSingleMap(pick);
  }, [launchSingleMap]);

  const handleStartTournament = useCallback(() => {
    soundEngine.playClick();
    const mapIds = pickTournamentMaps();
    const firstMap = MAP_BY_ID[mapIds[0]] ?? MAP_CATALOG[0];
    setTournament({
      active: true,
      round: 1,
      mapIds,
      participants: BOT_NAMES.slice(0, 12),
      humanQualified: true,
      totalCoinsSoFar: 0,
    });
    setActiveMap(firstMap);
    setActiveMode('tournament');
    setMatchKey((k) => k + 1);
    setRoute('playing');
  }, []);

  const handleTournamentAdvance = useCallback(
    (prevResult: MatchResult) => {
      if (!tournament) return;
      const nextRound = (tournament.round + 1) as 2 | 3;
      const nextMapId = tournament.mapIds[nextRound - 1];
      const nextMap = MAP_BY_ID[nextMapId] ?? MAP_CATALOG[0];
      const keepCount = nextRound === 2 ? 7 : 3;

      setTournament({
        ...tournament,
        round: nextRound,
        participants: tournament.participants.slice(0, keepCount),
        totalCoinsSoFar: tournament.totalCoinsSoFar + prevResult.coinsEarned,
      });
      setActiveMap(nextMap);
      setActiveMode('tournament');
      setMatchKey((k) => k + 1);
    },
    [tournament]
  );

  const handleExitToMenu = useCallback(() => {
    soundEngine.playClick();
    setTournament(null);
    setRoute('menu');
  }, []);

  const handleRestartSingle = useCallback(() => {
    soundEngine.playClick();
    if (tournament) {
      handleStartTournament();
    } else {
      setMatchKey((k) => k + 1);
    }
  }, [tournament, handleStartTournament]);

  if (route === 'playing') {
    return (
      <GameViewport
        key={matchKey}
        map={activeMap}
        mode={activeMode}
        tournament={tournament}
        onExitToMenu={handleExitToMenu}
        onRestartSingle={handleRestartSingle}
        onTournamentAdvance={handleTournamentAdvance}
      />
    );
  }

  if (route === 'maps') {
    return (
      <MapSelectScreen
        onBack={() => setRoute('menu')}
        onSelectMap={launchSingleMap}
      />
    );
  }

  if (route === 'characters') {
    return (
      <CustomizeScreen
        initialTab="character"
        onBack={() => setRoute('menu')}
        onGoToShop={() => setRoute('shop')}
      />
    );
  }

  if (route === 'customize') {
    return (
      <CustomizeScreen
        initialTab="suit"
        onBack={() => setRoute('menu')}
        onGoToShop={() => setRoute('shop')}
      />
    );
  }

  if (route === 'shop') {
    return <ShopScreen onBack={() => setRoute('menu')} />;
  }

  if (route === 'inventory') {
    return <InventoryScreen onBack={() => setRoute('menu')} />;
  }

  if (route === 'stats') {
    return <StatsScreen onBack={() => setRoute('menu')} />;
  }

  if (route === 'settings') {
    return <SettingsScreen onBack={() => setRoute('menu')} />;
  }

  return (
    <MainMenu
      onPlayQuick={handlePlayQuick}
      onStartTournament={handleStartTournament}
      onNavigate={(r) => {
        soundEngine.playClick();
        setRoute(r);
      }}
    />
  );
};

export default function App() {
  return (
    <GameStoreProvider>
      <StumbleRushApp />
    </GameStoreProvider>
  );
}
