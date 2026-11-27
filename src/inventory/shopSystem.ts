import { COSMETIC_CATALOG, COSMETIC_MAP } from '../game/characters/characterCatalog';
import { CharacterLoadout, CosmeticItem, SaveData } from '../game/types';

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Devuelve una rotación diaria determinista sin conexión de 6 artículos destacados.
 */
export function getFeaturedShopItems(daySeed: string): CosmeticItem[] {
  const paidItems = COSMETIC_CATALOG.filter((item) => item.price > 0);
  const seed = hashString(daySeed);
  const selected: CosmeticItem[] = [];
  const used = new Set<string>();

  for (let i = 0; i < 6 && selected.length < paidItems.length; i++) {
    const idx = (seed + i * 17) % paidItems.length;
    const item = paidItems[idx];
    if (!used.has(item.id)) {
      used.add(item.id);
      selected.push(item);
    }
  }
  return selected;
}

export function purchaseShopItem(
  save: SaveData,
  itemId: string
): { success: boolean; reason?: string; updatedSave?: SaveData } {
  const item = COSMETIC_MAP[itemId];
  if (!item) {
    return { success: false, reason: 'Artículo no encontrado.' };
  }
  if (save.ownedIds.includes(itemId)) {
    return { success: false, reason: 'Ya posees este artículo.' };
  }
  if (save.coins < item.price) {
    return { success: false, reason: 'No tienes suficientes Rush Coins.' };
  }

  const updatedSave: SaveData = {
    ...save,
    coins: save.coins - item.price,
    ownedIds: [...save.ownedIds, itemId],
  };

  return { success: true, updatedSave };
}

export function applyEquipItem(loadout: CharacterLoadout, item: CosmeticItem): CharacterLoadout {
  const next = { ...loadout };
  switch (item.category) {
    case 'character':
      next.characterId = item.id;
      next.colorId = 'col_original';
      next.suitId = null;
      break;
    case 'color':
      next.colorId = item.id;
      break;
    case 'suit':
      next.suitId = next.suitId === item.id ? null : item.id;
      break;
    case 'hat':
      next.hatId = next.hatId === item.id ? null : item.id;
      break;
    case 'glasses':
      next.glassesId = next.glassesId === item.id ? null : item.id;
      break;
    case 'backpack':
      next.backpackId = next.backpackId === item.id ? null : item.id;
      break;
    case 'celebration':
      next.celebrationId = item.id;
      break;
  }
  return next;
}
