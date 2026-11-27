import { MatchResult, SaveData } from '../game/types';

export function xpRequiredForLevel(level: number): number {
  return 100 + (level - 1) * 65;
}

export interface RewardBreakdown {
  participation: number;
  qualified: number;
  reachedFinal: number;
  won: number;
  completedTournament: number;
  recordBonus: number;
  levelUpBonus: number;
  totalCoins: number;
  totalXp: number;
  levelsGained: number;
  isNewRecord: boolean;
}

export function calculateMatchRewards(
  save: SaveData,
  result: MatchResult
): { updatedSave: SaveData; breakdown: RewardBreakdown } {
  // Evitar duplicacion si el mismo matchUid ya fue premiado
  if (save.awardedMatchIds.includes(result.matchUid)) {
    return {
      updatedSave: save,
      breakdown: {
        participation: 0,
        qualified: 0,
        reachedFinal: 0,
        won: 0,
        completedTournament: 0,
        recordBonus: 0,
        levelUpBonus: 0,
        totalCoins: 0,
        totalXp: 0,
        levelsGained: 0,
        isNewRecord: false,
      },
    };
  }

  const participation = 10;
  const qualified = result.qualified ? 15 : 0;
  const reachedFinal = result.reachedFinal ? 20 : 0;
  const won = result.won ? 40 : 0;
  const completedTournament = result.completedTournament ? 25 : 0;

  const prevRecord = save.records[result.mapId];
  let isNewRecord = false;
  if (result.category === 'race' && result.qualified) {
    if (!prevRecord?.bestTimeSeconds || result.finishTime < prevRecord.bestTimeSeconds) {
      isNewRecord = true;
    }
  } else if (result.category === 'survival' && result.won && (!prevRecord || prevRecord.wins === 0)) {
    isNewRecord = true;
  }

  const recordBonus = isNewRecord ? 10 : 0;

  const totalXp =
    25 +
    (result.qualified ? 25 : 0) +
    (result.won ? 55 : 0) +
    (result.completedTournament ? 45 : 0);

  let newXp = save.xp + totalXp;
  let newLevel = save.level;
  let levelsGained = 0;

  while (newXp >= xpRequiredForLevel(newLevel)) {
    newXp -= xpRequiredForLevel(newLevel);
    newLevel++;
    levelsGained++;
  }

  const levelUpBonus = levelsGained * 50;
  const totalCoins =
    participation +
    qualified +
    reachedFinal +
    won +
    completedTournament +
    recordBonus +
    levelUpBonus;

  const nextBestPlacement =
    save.bestPlacement === 0
      ? result.placement
      : Math.min(save.bestPlacement, result.placement);

  const nextRecords = {
    ...save.records,
    [result.mapId]: {
      bestTimeSeconds:
        result.category === 'race' && result.qualified
          ? prevRecord?.bestTimeSeconds
            ? Math.min(prevRecord.bestTimeSeconds, result.finishTime)
            : result.finishTime
          : prevRecord?.bestTimeSeconds ?? null,
      bestPlacement: prevRecord
        ? Math.min(prevRecord.bestPlacement, result.placement)
        : result.placement,
      wins: (prevRecord?.wins ?? 0) + (result.won ? 1 : 0),
      plays: (prevRecord?.plays ?? 0) + 1,
    },
  };

  const updatedSave: SaveData = {
    ...save,
    coins: save.coins + totalCoins,
    xp: newXp,
    level: newLevel,
    wins: save.wins + (result.won ? 1 : 0),
    losses: save.losses + (!result.won ? 1 : 0),
    racesPlayed: save.racesPlayed + (result.category === 'race' ? 1 : 0),
    survivalPlayed: save.survivalPlayed + (result.category === 'survival' ? 1 : 0),
    tournamentsCompleted: save.tournamentsCompleted + (result.completedTournament ? 1 : 0),
    bestPlacement: nextBestPlacement,
    records: nextRecords,
    awardedMatchIds: [...save.awardedMatchIds.slice(-90), result.matchUid],
  };

  return {
    updatedSave,
    breakdown: {
      participation,
      qualified,
      reachedFinal,
      won,
      completedTournament,
      recordBonus,
      levelUpBonus,
      totalCoins,
      totalXp,
      levelsGained,
      isNewRecord,
    },
  };
}
