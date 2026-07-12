
/**
 * PROBABILISTIC ENGINE - MATH CORE
 * 
 * A pure, deterministic library for probability calculations.
 * Contains no business logic or AI inference.
 * 
 * Conforms to strict mathematical definitions.
 */

// --- 1. Core Combinatorics ---

export const factorial = (n: number): number => {
  if (n < 0) throw new Error("Factorial is not defined for negative numbers");
  if (n === 0 || n === 1) return 1;
  if (n > 170) return Infinity; // Safe cap
  
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
};

export const nCr = (n: number, r: number): number => {
  if (r < 0 || r > n) return 0;
  if (r === 0 || r === n) return 1;
  if (r > n / 2) r = n - r;
  
  let res = 1;
  for (let i = 1; i <= r; i++) {
    // Check for potential overflow
    if (res > Number.MAX_SAFE_INTEGER / n) {
         // Return infinity if it blows up safe integer, math will handle Inf
         return Infinity;
    }
    res = (res * (n - i + 1)) / i;
  }
  return res;
};

export const nPr = (n: number, r: number): number => {
  if (r < 0 || r > n) return 0;
  let res = 1;
  for (let i = 0; i < r; i++) {
    res = res * (n - i);
  }
  return res;
};

// --- 2. Probability Distributions ---

const normalizeResult = (res: number): number => {
  if (res > 1.0) return res / 100.0;
  return res;
}

export const binomialPMF = (k: number, n: number, p: number): number => {
  if (p < 0 || p > 1) throw new Error("Probability p must be between 0 and 1");
  if (k < 0 || k > n) return 0;
  // If nCr returns Infinity, we assume probability approaches 0 for specific k unless p is extreme
  const combinations = nCr(n, k);
  if (!isFinite(combinations)) return 0;
  
  const res = combinations * Math.pow(p, k) * Math.pow(1 - p, n - k);
  return normalizeResult(res);
};

export const hypergeometricPMF = (k: number, N: number, K: number, n: number): number => {
  if (N < 0 || K < 0 || n < 0 || k < 0) return 0;
  if (k > n || k > K) return 0;
  if (n > N || K > N) return 0;
  
  const waysToChooseWinners = nCr(K, k);
  const waysToChooseLosers = nCr(N - K, n - k);
  const totalWays = nCr(N, n);
  
  if (totalWays === 0) return 0;
  if (!isFinite(waysToChooseWinners) || !isFinite(waysToChooseLosers) || !isFinite(totalWays)) return 0;

  const res = (waysToChooseWinners * waysToChooseLosers) / totalWays;
  return normalizeResult(res);
};

export const poissonPMF = (k: number, lambda: number): number => {
  if (lambda <= 0) return 0;
  const res = (Math.pow(lambda, k) * Math.exp(-lambda)) / factorial(k);
  return normalizeResult(res);
};

// --- 3. Financial Math & Statistics ---

const normalCDF = (x: number, mean: number, stdDev: number): number => {
  if (stdDev === 0) return x < mean ? 0 : 1;
  const z = (x - mean) / stdDev;
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp(-z * z / 2);
  let prob = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  if (z > 0) prob = 1 - prob;
  return prob;
};

export const calculateFV = (P: number, r: number, t: number): number => {
    return P * Math.pow(1 + r, t);
};

export const calculateRequiredCAGR = (principal: number, target: number, t: number): number => {
    if (principal <= 0 || t <= 0) return 0;
    if (target <= principal) return 0;
    return Math.pow(target / principal, 1 / t) - 1;
};

export const calculateProbabilityFromCAGR = (
    requiredCagr: number, 
    meanReturn: number, 
    stdDev: number
): number => {
    if (requiredCagr <= 0) return 0.99;
    const probFailure = normalCDF(requiredCagr, meanReturn, stdDev);
    return Math.max(0.01, Math.min(0.99, 1 - probFailure));
};

// --- 4. Specialized Helpers ---

export const calculateGachaProbability = (dropRate: number, pulls: number, pityLimit?: number): number => {
  if (dropRate < 0 || dropRate > 1) return 0;
  if (pulls <= 0) return 0;
  if (pityLimit && pityLimit > 0 && pulls >= pityLimit) return 1.0;
  const res = 1 - Math.pow(1 - dropRate, pulls);
  return normalizeResult(res);
};

export const calculateRaffleProbability = (totalPool: number, totalWinners: number, myTickets: number): number => {
  if (totalPool <= 0 || totalWinners <= 0 || myTickets <= 0) return 0;
  if (myTickets >= totalPool || totalWinners >= totalPool) return 1;
  const probLoseAll = hypergeometricPMF(0, totalPool, totalWinners, myTickets);
  return normalizeResult(1 - probLoseAll);
};

/**
 * CALCULATE BAYESIAN PROBABILITY (WITH NEGATIVITY BIAS & VETO)
 * 
 * Logic Update:
 * 1. ZERO CHECK: If any modifier is 0, return 0 immediately (Absolute Deal Breaker).
 * 2. Veto Check: Any modifier <= 0.15 acts as a HARD CAP.
 * 3. Negativity Bias: If ANY negative modifier exists (<1.0), 
 *    all positive modifiers are dampened (Power 0.4) to simulate "One bad apple".
 */
export const calculateBayesianProbability = (baseRate: number, modifiers: number[]): number => {
  if (baseRate < 0 || baseRate > 1) return 0;
  if (baseRate === 0) return 0;
  if (baseRate === 1) return 1;
  if (!modifiers || modifiers.length === 0) return baseRate;

  // 0. ABSOLUTE SHORT-CIRCUIT: If we have a 0 modifier, it's impossible.
  if (modifiers.includes(0)) return 0;

  let vetoModifier: number | null = null;
  let sureWinModifier: number | null = null;
  let hasNegative = false;
  
  // 1. Scan Modifiers
  for (const mod of modifiers) {
      if (mod <= 0.15) { // Relaxed Veto slightly to catch more strong negatives
          if (vetoModifier === null || mod < vetoModifier) vetoModifier = mod;
      }
      if (mod < 1.0) {
          hasNegative = true;
      }
      if (mod >= 20.0) {
          if (sureWinModifier === null || mod > sureWinModifier) sureWinModifier = mod;
      }
  }

  // 2. Standard Calculation with Negativity Bias
  let odds = baseRate / (1 - baseRate);
  
  for (const mod of modifiers) {
    if (mod < 0) continue; // Skip invalid
    
    let effectiveMod = mod;

    // NEGATIVITY BIAS: If there is at least one negative factor,
    // good factors count for less. (e.g., x5 becomes x1.9)
    if (hasNegative && mod > 1.0) {
        effectiveMod = Math.pow(mod, 0.4); // Strong dampening of positives
    }

    odds *= effectiveMod;
  }
  
  let res = odds / (1 + odds);

  // 3. APPLY VETO LOGIC (Hard Cap)
  if (vetoModifier !== null) {
      // Cap at 1.5x the veto modifier value (e.g. Veto 0.05 -> Max 7.5%)
      const hardCap = Math.max(0.01, vetoModifier * 1.5); 
      res = Math.min(res, hardCap);
  }
  
  // 4. APPLY SURE WIN LOGIC (Hard Floor)
  // Only applies if absolutely NO negative factors exist.
  else if (sureWinModifier !== null && !hasNegative) {
       const hardFloor = 0.90; 
       res = Math.max(res, hardFloor);
  }

  return normalizeResult(res);
};

export const calculateEloProbabilities = (ratingA: number, ratingB: number): { winA: number, draw: number, winB: number } => {
    const diff = ratingA - ratingB;
    const Ea = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
    
    // Heuristic draw probability based on rating difference
    // Closer ratings = higher draw chance
    const maxDraw = 0.28;
    const drawProb = maxDraw * Math.exp(-Math.pow(diff, 2) / (2 * Math.pow(300, 2)));

    const remaining = 1 - drawProb;
    let pWinA = Ea - (drawProb / 2);
    let pWinB = (1 - Ea) - (drawProb / 2);
    
    pWinA = Math.max(0, pWinA);
    pWinB = Math.max(0, pWinB);
    
    // Normalize strictly to 1
    const total = pWinA + pWinB + drawProb;
    return {
        winA: pWinA / total,
        draw: drawProb / total,
        winB: pWinB / total
    };
};

export const calculateCompetitiveProbability = (
  ratingA: number,
  ratingB: number,
  options: { homeAdvantage?: number; drawProbability?: number } = {}
): { winA: number; draw: number; winB: number } => {
  const homeAdv = options.homeAdvantage || 0;
  const drawProbBase = options.drawProbability !== undefined ? options.drawProbability : 0;

  // 1. Adjust Rating for Entity A (Home Advantage)
  const adjRatingA = ratingA + homeAdv;

  // 2. Raw Elo Win Probability (P(A) winning against B ignoring draws)
  const Ea = 1 / (1 + Math.pow(10, (ratingB - adjRatingA) / 400));

  let finalWinA, finalWinB, finalDraw;

  // 3. Distribute Mass
  if (drawProbBase > 0) {
    // If draws are possible, we reserve probability mass for the draw
    // And distribute the remaining mass based on Elo win expectancy
    finalDraw = drawProbBase;
    
    const remainingMass = 1 - finalDraw;
    finalWinA = Ea * remainingMass;
    finalWinB = (1 - Ea) * remainingMass;
  } else {
    // Zero-sum game (Basketball playoffs, Tennis, etc.)
    finalWinA = Ea;
    finalWinB = 1 - Ea;
    finalDraw = 0;
  }

  // Safety Clamp
  finalWinA = Math.max(0, Math.min(1, finalWinA));
  finalWinB = Math.max(0, Math.min(1, finalWinB));
  finalDraw = Math.max(0, Math.min(1, finalDraw));

  // Normalize strict sum to 1.0
  const total = finalWinA + finalWinB + finalDraw;
  if (total === 0) return { winA: 0.5, draw: 0, winB: 0.5 };

  return {
    winA: finalWinA / total,
    draw: finalDraw / total,
    winB: finalWinB / total
  };
};

export const distributeProbabilities = (mainProb: number, type: 'RISK' | 'SUCCESS' = 'RISK'): { best: number, base: number, worst: number } => {
  const p = Math.max(0, Math.min(1, mainProb));
  
  let best = 0, worst = 0, base = 0;

  if (type === 'RISK') {
      // Risk Model (p = Probability of Bad Event)
      worst = p * 0.75;
      base = (p * 0.25) + ((1 - p) * 0.25);
      best = (1 - p) * 0.75;
      
  } else {
      // Success Model (p = Probability of Success)
      best = p * 0.6;
      base = p * 0.4 + (1 - p) * 0.1;
      worst = (1 - p) * 0.9;
  }

  // Normalization to ensure Sum = 1.0
  const total = best + base + worst;
  if (total === 0) return { best: 0.33, base: 0.33, worst: 0.34 }; // Fallback

  return {
      best: best / total,
      base: base / total,
      worst: worst / total
  };
};
