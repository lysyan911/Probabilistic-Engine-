
import { LotteryGameSpec, LotteryDivisionSpec } from "../types";
import { hypergeometricPMF } from "./mathCore";

/**
 * UTILS/LOTTERYMATH.TS
 * 
 * Handles business logic for Lottery and Chance games.
 * Uses mathCore for low-level calculations.
 */

// --- 1. PRESETS DEFINITIONS ---

export const LOTTERY_PRESETS: Record<string, LotteryGameSpec> = {
  'vietlott_655': {
    id: 'vietlott_655',
    name: 'Vietlott Power 6/55',
    mainPoolSize: 55,
    mainDrawCount: 6,
    divisions: [
      { id: 'jackpot_1', displayName: 'Jackpot 1 (6/55)', requiredMainMatches: 6 },
      { id: 'jackpot_2', displayName: 'Jackpot 2 (5/55 + Bonus)', requiredMainMatches: 5, requiredBonusMatches: 1 },
      { id: 'first_prize', displayName: 'Giải Nhất (5/55)', requiredMainMatches: 5 },
    ]
  },
  'vietlott_645': {
    id: 'vietlott_645',
    name: 'Vietlott Mega 6/45',
    mainPoolSize: 45,
    mainDrawCount: 6,
    divisions: [
      { id: 'jackpot', displayName: 'Jackpot (6/45)', requiredMainMatches: 6 },
      { id: 'first_prize', displayName: 'Giải Nhất (5/45)', requiredMainMatches: 5 },
    ]
  },
  'xskt_mien_nam': {
    id: 'xskt_mien_nam',
    name: 'Xổ Số Kiến Thiết Miền Nam',
    mainPoolSize: 1000000, // 6 chữ số (000000-999999)
    mainDrawCount: 1, // Placeholder
    divisions: [
      { 
         id: 'special_prize', 
         displayName: 'Giải Đặc Biệt (6 chữ số)', 
         requiredMainMatches: 1,
         explicitPoolSize: 1000000, // 1/1.000.000
         explicitDrawCount: 1       
      },
      { 
         id: 'prize_8', 
         displayName: 'Giải Tám (2 chữ số đầu)', 
         requiredMainMatches: 1,
         explicitPoolSize: 100,     // 2 chữ số -> 100 khả năng
         explicitDrawCount: 1       
      },
      { 
         id: 'prize_7', 
         displayName: 'Giải Bảy (3 chữ số)', 
         requiredMainMatches: 1,
         explicitPoolSize: 1000,    // 3 chữ số
         explicitDrawCount: 1
      },
      {
         id: 'prize_1',
         displayName: 'Giải Nhất (5 chữ số)',
         requiredMainMatches: 1,
         explicitPoolSize: 100000, // 5 chữ số
         explicitDrawCount: 1
      }
    ]
  },
  'xskt_mien_bac': {
    id: 'xskt_mien_bac',
    name: 'Xổ Số Kiến Thiết Miền Bắc',
    mainPoolSize: 100000, // 5 chữ số
    mainDrawCount: 1,
    divisions: [
      { 
         id: 'special_prize', 
         displayName: 'Giải Đặc Biệt (5 số + ký hiệu)', 
         requiredMainMatches: 1,
         explicitPoolSize: 100000, 
         explicitDrawCount: 1 
      },
      { 
         id: 'prize_7', 
         displayName: 'Giải Bảy (2 chữ số - 4 giải)', 
         requiredMainMatches: 1,
         explicitPoolSize: 100, 
         explicitDrawCount: 4 // 4 giải 7
      }
    ]
  },
  'powerball_au': {
    id: 'powerball_au',
    name: 'Powerball Australia',
    mainPoolSize: 35,
    mainDrawCount: 7,
    bonusPoolSize: 20,
    bonusDrawCount: 1,
    divisions: [
      { id: 'div1', displayName: 'Division 1 (Jackpot)', requiredMainMatches: 7, requiredBonusMatches: 1 },
      { id: 'div2', displayName: 'Division 2', requiredMainMatches: 7, requiredBonusMatches: 0, excludeBonusMatch: true },
      { id: 'div9', displayName: 'Division 9', requiredMainMatches: 2, requiredBonusMatches: 1 },
    ]
  },
  'powerball_us': {
    id: 'powerball_us',
    name: 'Powerball USA',
    mainPoolSize: 69,
    mainDrawCount: 5,
    bonusPoolSize: 26,
    bonusDrawCount: 1,
    divisions: [
      { id: 'jackpot', displayName: 'Jackpot', requiredMainMatches: 5, requiredBonusMatches: 1 },
      { id: 'second', displayName: '2nd Prize (Match 5)', requiredMainMatches: 5, requiredBonusMatches: 0 },
    ]
  },
  'mega_millions': {
    id: 'mega_millions',
    name: 'Mega Millions',
    mainPoolSize: 70,
    mainDrawCount: 5,
    bonusPoolSize: 25,
    bonusDrawCount: 1,
    divisions: [
      { id: 'jackpot', displayName: 'Jackpot', requiredMainMatches: 5, requiredBonusMatches: 1 },
    ]
  }
};

// --- 2. CALCULATION LOGIC ---

/**
 * Calculates probability of winning a specific division in a specific game (Single Entry).
 * Returns a number between 0 and 1.
 */
export const calculateDivisionProbability = (
  game: LotteryGameSpec,
  division: LotteryDivisionSpec
): number => {
  
  // CHECK FOR EXPLICIT POOL SIZE (Traditional Lottery / XSKT Logic)
  if (division.explicitPoolSize && division.explicitDrawCount) {
     const N = division.explicitPoolSize;
     const K = division.explicitDrawCount;
     if (N === 0) return 0;
     return K / N;
  }

  // STANDARD MATRIX LOGIC
  const userPicks = game.mainDrawCount;

  const mainProb = hypergeometricPMF(
    division.requiredMainMatches,
    game.mainPoolSize,
    game.mainDrawCount,
    userPicks
  );

  // 2. Calculate Bonus Pool Probability
  let bonusProb = 1.0;
  
  if (game.bonusPoolSize && game.bonusDrawCount) {
    if (division.requiredBonusMatches !== undefined) {
      const bonusMatchesNeeded = division.requiredBonusMatches;
      const bonusDrawn = game.bonusDrawCount;
      const userBonusPicks = game.bonusDrawCount; 

      bonusProb = hypergeometricPMF(
        bonusMatchesNeeded,
        game.bonusPoolSize,
        bonusDrawn,
        userBonusPicks
      );
    } else if (division.excludeBonusMatch) {
        bonusProb = hypergeometricPMF(
            0,
            game.bonusPoolSize,
            game.bonusDrawCount,
            game.bonusDrawCount
        );
    }
  }

  return mainProb * bonusProb;
};

/**
 * Calculates probability of winning AT LEAST ONCE given multiple trials (volume).
 * P(at least one) = 1 - (1 - p)^n
 */
export const calculateProbAtLeastOnce = (singleProb: number, volume: number): number => {
  if (singleProb <= 0) return 0;
  if (singleProb >= 1) return 1;
  if (volume <= 0) return 0;

  // Using log for stability with small probabilities
  // P(X >= 1) = 1 - (1-p)^N
  // If p is small, (1-p)^N ~ e^(-Np)
  
  if (singleProb < 1e-5) {
      const lambda = singleProb * volume;
      return 1 - Math.exp(-lambda);
  }
  
  return 1 - Math.pow(1 - singleProb, volume);
};

export const getPresetByFuzzyName = (name: string): LotteryGameSpec | null => {
    if (!name) return null;
    const lower = name.toLowerCase();
    const norm = lower.replace(/[^a-z0-9]/g, '');
    
    if (norm.includes('vietlott')) {
        if (norm.includes('655') || norm.includes('power')) return LOTTERY_PRESETS['vietlott_655'];
        if (norm.includes('645') || norm.includes('mega')) return LOTTERY_PRESETS['vietlott_645'];
    }
    
    if (norm.includes('xskt') || norm.includes('truyenthong') || norm.includes('kienthiet') || norm.includes('mien')) {
        if (norm.includes('bac') || norm.includes('hanoi')) return LOTTERY_PRESETS['xskt_mien_bac'];
        return LOTTERY_PRESETS['xskt_mien_nam'];
    }

    if (norm.includes('powerball')) {
        if (norm.includes('uc') || norm.includes('au')) return LOTTERY_PRESETS['powerball_au'];
        if (norm.includes('us') || norm.includes('usa') || norm.includes('my')) return LOTTERY_PRESETS['powerball_us'];
    }

    if (norm.includes('mega') && norm.includes('million')) return LOTTERY_PRESETS['mega_millions'];

    return null;
};
