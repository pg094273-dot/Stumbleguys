import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { soundEngine } from '../game/audio/SoundEngine';
import { COSMETIC_MAP } from '../game/characters/characterCatalog';
import { CharacterLoadout, GameSettings, MatchResult, SaveData } from '../game/types';
import { applyEquipItem, purchaseShopItem } from '../inventory/shopSystem';
import {
  clearAllSavedProgress,
  loadSaveFromStorage,
  loadSaveSync,
  persistSaveToStorage,
} from '../persistence/storage';
import { calculateMatchRewards, RewardBreakdown } from '../progression/progressionSystem';

interface GameStoreContextValue {
  saveData: SaveData;
  isHydrated: boolean;
  applyMatchRewards: (result: MatchResult) => RewardBreakdown;
  buyItem: (itemId: string) => { success: boolean; reason?: string };
  toggleEquipItem: (itemId: string) => void;
  unequipCategory: (category: 'suit' | 'hat' | 'glasses' | 'backpack') => void;
  setLoadout: (loadout: CharacterLoadout) => void;
  saveFavoriteLoadout: () => void;
  restoreFavoriteLoadout: () => void;
  updateSettings: (partial: Partial<GameSettings>) => void;
  setPlayerName: (name: string) => void;
  resetProgress: () => Promise<void>;
}

const GameStoreContext = createContext<GameStoreContextValue | null>(null);

export const GameStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveSync());
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    loadSaveFromStorage().then((loaded) => {
      if (!active) return;
      setSaveData(loaded);
      setIsHydrated(true);
      soundEngine.setVolumes(
        loaded.settings.musicVolume,
        loaded.settings.sfxVolume,
        loaded.settings.muted
      );
    });
    return () => {
      active = false;
    };
  }, []);

  const commitSave = useCallback((updater: (prev: SaveData) => SaveData): SaveData => {
    let nextResult: SaveData | null = null;
    setSaveData((prev) => {
      const next = updater(prev);
      nextResult = next;
      persistSaveToStorage(next);
      return next;
    });
    return nextResult!;
  }, []);

  const applyMatchRewards = useCallback(
    (result: MatchResult): RewardBreakdown => {
      let computedBreakdown!: RewardBreakdown;
      setSaveData((prev) => {
        const { updatedSave, breakdown } = calculateMatchRewards(prev, result);
        computedBreakdown = breakdown;
        persistSaveToStorage(updatedSave);
        return updatedSave;
      });
      return computedBreakdown;
    },
    []
  );

  const buyItem = useCallback(
    (itemId: string): { success: boolean; reason?: string } => {
      let outcome: { success: boolean; reason?: string } = { success: false };
      setSaveData((prev) => {
        const res = purchaseShopItem(prev, itemId);
        outcome = { success: res.success, reason: res.reason };
        if (res.success && res.updatedSave) {
          soundEngine.playPurchase();
          persistSaveToStorage(res.updatedSave);
          return res.updatedSave;
        }
        return prev;
      });
      return outcome;
    },
    []
  );

  const toggleEquipItem = useCallback(
    (itemId: string) => {
      const item = COSMETIC_MAP[itemId];
      if (!item) return;
      commitSave((prev) => {
        if (!prev.ownedIds.includes(itemId)) return prev;
        return {
          ...prev,
          loadout: applyEquipItem(prev.loadout, item),
        };
      });
      soundEngine.playClick();
    },
    [commitSave]
  );

  const unequipCategory = useCallback(
    (category: 'suit' | 'hat' | 'glasses' | 'backpack') => {
      commitSave((prev) => {
        const nextLoadout = { ...prev.loadout };
        if (category === 'suit') nextLoadout.suitId = null;
        if (category === 'hat') nextLoadout.hatId = null;
        if (category === 'glasses') nextLoadout.glassesId = null;
        if (category === 'backpack') nextLoadout.backpackId = null;
        return { ...prev, loadout: nextLoadout };
      });
      soundEngine.playClick();
    },
    [commitSave]
  );

  const setLoadout = useCallback(
    (loadout: CharacterLoadout) => {
      commitSave((prev) => ({ ...prev, loadout }));
    },
    [commitSave]
  );

  const saveFavoriteLoadout = useCallback(() => {
    commitSave((prev) => ({ ...prev, favoriteLoadout: { ...prev.loadout } }));
    soundEngine.playCheckpoint();
  }, [commitSave]);

  const restoreFavoriteLoadout = useCallback(() => {
    commitSave((prev) => ({ ...prev, loadout: { ...prev.favoriteLoadout } }));
    soundEngine.playClick();
  }, [commitSave]);

  const updateSettings = useCallback(
    (partial: Partial<GameSettings>) => {
      commitSave((prev) => {
        const nextSettings = { ...prev.settings, ...partial };
        soundEngine.setVolumes(
          nextSettings.musicVolume,
          nextSettings.sfxVolume,
          nextSettings.muted
        );
        return { ...prev, settings: nextSettings };
      });
    },
    [commitSave]
  );

  const setPlayerName = useCallback(
    (name: string) => {
      const trimmed = name.trim().slice(0, 14) || 'Jugador';
      commitSave((prev) => ({ ...prev, playerName: trimmed }));
    },
    [commitSave]
  );

  const resetProgress = useCallback(async () => {
    const fresh = await clearAllSavedProgress();
    setSaveData(fresh);
    soundEngine.setVolumes(
      fresh.settings.musicVolume,
      fresh.settings.sfxVolume,
      fresh.settings.muted
    );
  }, []);

  return React.createElement(
    GameStoreContext.Provider,
    {
      value: {
        saveData,
        isHydrated,
        applyMatchRewards,
        buyItem,
        toggleEquipItem,
        unequipCategory,
        setLoadout,
        saveFavoriteLoadout,
        restoreFavoriteLoadout,
        updateSettings,
        setPlayerName,
        resetProgress,
      },
    },
    children
  );
};

export function useGameStore(): GameStoreContextValue {
  const ctx = useContext(GameStoreContext);
  if (!ctx) throw new Error('useGameStore must be used inside GameStoreProvider');
  return ctx;
}
