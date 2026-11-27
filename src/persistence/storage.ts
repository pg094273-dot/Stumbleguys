import {
  DEFAULT_OWNED_IDS,
  LEGACY_CHARACTER_ID_MAP,
  resolveCharacterId,
} from '../game/characters/characterCatalog';
import { MAP_CATALOG } from '../game/maps/mapCatalog';
import { CharacterLoadout, SaveData } from '../game/types';

const DB_NAME = 'stumble_rush_offline_db';
const DB_VERSION = 1;
const STORE_NAME = 'player_save';
const SAVE_KEY = 'primary_profile';
const LS_BACKUP_KEY = 'stumble_rush_save_v1';

export function getTodaySeed(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export const DEFAULT_LOADOUT: CharacterLoadout = {
  characterId: 'char_futbolista',
  colorId: 'col_original',
  suitId: null,
  hatId: null,
  glassesId: null,
  backpackId: null,
  celebrationId: 'cel_salto',
};

export function createInitialSaveData(): SaveData {
  return {
    version: 2,
    playerName: 'Jugador',
    coins: 200,
    xp: 0,
    level: 1,
    wins: 0,
    losses: 0,
    racesPlayed: 0,
    survivalPlayed: 0,
    tournamentsCompleted: 0,
    bestPlacement: 0,
    ownedIds: [...DEFAULT_OWNED_IDS],
    loadout: { ...DEFAULT_LOADOUT },
    favoriteLoadout: { ...DEFAULT_LOADOUT },
    unlockedMaps: MAP_CATALOG.map((m) => m.id),
    records: {},
    awardedMatchIds: [],
    settings: {
      quality: 'auto',
      difficulty: 'normal',
      musicVolume: 0.45,
      sfxVolume: 0.75,
      muted: false,
      controlMode: 'auto',
      cameraSensitivity: 1.0,
      showFps: false,
    },
    shopSeedDay: getTodaySeed(),
  };
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function normalizeLoadout(raw: Partial<CharacterLoadout> | undefined, base: CharacterLoadout): CharacterLoadout {
  if (!raw) return { ...base };
  return {
    ...base,
    ...raw,
    characterId: resolveCharacterId(raw.characterId ?? base.characterId),
  };
}

function normalizeSave(raw: Partial<SaveData> | null): SaveData {
  const base = createInitialSaveData();
  if (!raw) return base;

  const migratedOwned = (raw.ownedIds ?? []).map((id) => LEGACY_CHARACTER_ID_MAP[id] ?? id);
  const mergedOwned = Array.from(new Set([...DEFAULT_OWNED_IDS, ...migratedOwned]));
  return {
    ...base,
    ...raw,
    version: 2,
    ownedIds: mergedOwned,
    loadout: normalizeLoadout(raw.loadout, base.loadout),
    favoriteLoadout: normalizeLoadout(raw.favoriteLoadout, base.favoriteLoadout),
    unlockedMaps: MAP_CATALOG.map((m) => m.id),
    records: raw.records ?? {},
    awardedMatchIds: (raw.awardedMatchIds ?? []).slice(-100),
    settings: { ...base.settings, ...(raw.settings ?? {}) },
    shopSeedDay: getTodaySeed(),
  };
}

export function loadSaveSync(): SaveData {
  try {
    const raw = localStorage.getItem(LS_BACKUP_KEY);
    if (raw) {
      return normalizeSave(JSON.parse(raw) as Partial<SaveData>);
    }
  } catch {
    // ignore
  }
  return createInitialSaveData();
}

export async function loadSaveFromStorage(): Promise<SaveData> {
  try {
    const db = await openDB();
    const result = await new Promise<SaveData | null>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(SAVE_KEY);
      getReq.onsuccess = () => resolve((getReq.result as SaveData) ?? null);
      getReq.onerror = () => resolve(null);
    });
    if (result) {
      const normalized = normalizeSave(result);
      try {
        localStorage.setItem(LS_BACKUP_KEY, JSON.stringify(normalized));
      } catch {
        // ignore quota
      }
      return normalized;
    }
  } catch {
    // fallback to localStorage
  }
  return loadSaveSync();
}

export async function persistSaveToStorage(data: SaveData): Promise<void> {
  try {
    localStorage.setItem(LS_BACKUP_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const putReq = store.put(data, SAVE_KEY);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    });
  } catch {
    // localStorage backup already saved
  }
}

export async function clearAllSavedProgress(): Promise<SaveData> {
  const fresh = createInitialSaveData();
  try {
    localStorage.removeItem(LS_BACKUP_KEY);
  } catch {
    // ignore
  }
  await persistSaveToStorage(fresh);
  return fresh;
}
