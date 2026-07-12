
/**
 * LAYER 1: DETERMINISTIC MATH GUARD
 * 
 * This layer operates purely on logic and mathematics.
 * It validates input parameters for models and sanity-checks the calculated probabilities.
 * It does NOT rely on AI.
 */

import { ValidationIssue, ValidationStatus, MathModelParams, ValidatorResult } from "../types";
import { LOTTERY_PRESETS } from "./lotteryMath";

const clamp = (num: number, min: number, max: number) => Math.min(Math.max(num, min), max);

export const validateProbabilityResult = (p: number): ValidationIssue[] => {
  const issues: ValidationIssue[] = [];

  if (p === null || p === undefined) {
      return issues; 
  }

  // Normalize: Convert > 1 values (e.g. 50%) to decimal (0.5) if <= 100
  let normalizedP = p;
  if (p > 1 && p <= 100) {
      normalizedP = p / 100;
  }

  if (isNaN(normalizedP)) {
    issues.push({
      level: 'HIGH',
      code: 'MATH_NAN',
      message: 'Kết quả tính toán trả về NaN (Not a Number).',
      hint: 'Kiểm tra lại các tham số đầu vào, có thể có biến bị thiếu hoặc chia cho 0.'
    });
  } else if (!isFinite(normalizedP)) {
    issues.push({
      level: 'HIGH',
      code: 'MATH_INFINITY',
      message: 'Kết quả tính toán ra Vô Cực.',
      hint: 'Tham số quá lớn hoặc mô hình không hội tụ.'
    });
  } else if (normalizedP < 0) {
    issues.push({
      level: 'HIGH',
      code: 'PROB_NEGATIVE',
      message: `Xác suất không thể âm (${p}).`,
      hint: 'Lỗi logic nghiêm trọng trong công thức.'
    });
  } else if (normalizedP > 1.00000001) { 
     // Allow for tiny float errors
     issues.push({
        level: 'HIGH',
        code: 'PROB_GT_100',
        message: `Xác suất > 100% (${p.toFixed(2)}%).`,
        hint: 'Công thức cộng dồn có thể bị sai hoặc biến số input không hợp lý.'
     });
  }

  return issues;
};

// --- SPECIFIC VALIDATORS ---

const validateBayesian = (params: MathModelParams, issues: ValidationIssue[]) => {
    if (params.baseRate !== undefined && (params.baseRate < 0 || params.baseRate > 1)) {
        issues.push({ level: 'HIGH', code: 'BAYES_RATE_INVALID', message: 'Base rate phải từ 0 đến 1.' });
    }
    // CRITICAL FIX: Ensure params.modifiers is an array before calling .some()
    if (Array.isArray(params.modifiers)) {
        if (params.modifiers.some(m => m < 0)) {
            issues.push({ level: 'HIGH', code: 'BAYES_MOD_NEG', message: 'Hệ số nhân (Modifier) không được âm.' });
        }
    }
};

const validateLottery = (params: MathModelParams, issues: ValidationIssue[]) => {
    const { N, K, n, k, lotteryId } = params;
    const isDefined = (x?: number) => x !== undefined && x !== null && !isNaN(x);
    const isNonNegative = (x?: number) => isDefined(x) && (x as number) >= 0;

    // 1. Check if it refers to a known preset
    const isKnownPreset = !!(lotteryId && (LOTTERY_PRESETS[lotteryId] || lotteryId.startsWith('xskt_') || lotteryId.startsWith('vietlott_')));

    if (isKnownPreset) {
        // Preset handles N/K logic internally, loose validation on params
        return; 
    }
    
    // 2. Generic Validation
    if (isDefined(N) || isDefined(K) || isDefined(n) || isDefined(k)) {
        if (!isNonNegative(N)) issues.push({ level: 'HIGH', code: 'PARAM_NEG_N', message: 'Tổng thể N không hợp lệ.' });
        if (!isNonNegative(K)) issues.push({ level: 'HIGH', code: 'PARAM_NEG_K', message: 'Số phần tử thắng K không hợp lệ.' });
        if (!isNonNegative(n)) issues.push({ level: 'HIGH', code: 'PARAM_NEG_n', message: 'Cỡ mẫu n không hợp lệ.' });
        
        if (isDefined(N) && isDefined(K) && K! > N!) {
            issues.push({ level: 'HIGH', code: 'HG_K_GT_N', message: `Số phần tử thắng (K=${K}) lớn hơn tổng thể (N=${N}).` });
        }
        if (isDefined(N) && isDefined(n) && n! > N!) {
            issues.push({ level: 'HIGH', code: 'HG_n_GT_N', message: `Cỡ mẫu (n=${n}) lớn hơn tổng thể (N=${N}).` });
        }
    } else {
        // Only flag missing params if NO ID is present
        issues.push({
            level: 'MEDIUM', code: 'MISSING_ALL_PARAMS', 
            message: 'Thiếu tham số xổ số (N, K) và ID trò chơi.',
            hint: 'Hệ thống sẽ cố gắng sử dụng mô hình chung.'
        });
    }
};

const validateGacha = (params: MathModelParams, issues: ValidationIssue[]) => {
    const { dropRate, pulls } = params;
    if (dropRate !== undefined && (dropRate < 0 || dropRate > 1)) {
        issues.push({ level: 'HIGH', code: 'GACHA_RATE_INVALID', message: 'Tỷ lệ trúng (Drop Rate) phải từ 0-1.' });
    }
    if (pulls !== undefined && pulls < 0) {
        issues.push({ level: 'HIGH', code: 'GACHA_PULLS_NEG', message: 'Số lần quay không được âm.' });
    }
};

const validateRaffle = (params: MathModelParams, issues: ValidationIssue[]) => {
    const { totalPool, totalWinners, myTickets } = params;
    if (totalPool !== undefined && totalPool <= 0) {
        issues.push({ level: 'HIGH', code: 'RAFFLE_POOL_INVALID', message: 'Tổng số phiếu phải > 0.' });
    }
    if (totalWinners !== undefined && totalWinners < 0) {
        issues.push({ level: 'HIGH', code: 'RAFFLE_WINNERS_NEG', message: 'Số giải thưởng không được âm.' });
    }
    if (totalPool !== undefined && totalWinners !== undefined && totalWinners > totalPool) {
        issues.push({ level: 'HIGH', code: 'RAFFLE_W_GT_N', message: 'Số giải thưởng nhiều hơn tổng số phiếu.' });
    }
};

const validateFinance = (params: MathModelParams, issues: ValidationIssue[]) => {
    if (params.time !== undefined && params.time < 0) {
        issues.push({ level: 'HIGH', code: 'FIN_TIME_NEG', message: 'Thời gian không được âm.' });
    }
    if (params.principal !== undefined && params.principal < 0) {
        issues.push({ level: 'HIGH', code: 'FIN_PRINCIPAL_NEG', message: 'Vốn ban đầu không được âm.' });
    }
    // Rate can be negative (loss), so no check for < 0
    if (params.rate !== undefined && params.rate < -1) {
        issues.push({ level: 'HIGH', code: 'FIN_RATE_INVALID', message: 'Tỷ suất sinh lời không thể nhỏ hơn -100%.' });
    }
};

const validateElo = (params: MathModelParams, issues: ValidationIssue[]) => {
    if (params.eloA !== undefined && params.eloA < 0) {
        issues.push({ level: 'HIGH', code: 'ELO_A_NEG', message: 'Elo A không được âm.' });
    }
    if (params.eloB !== undefined && params.eloB < 0) {
        issues.push({ level: 'HIGH', code: 'ELO_B_NEG', message: 'Elo B không được âm.' });
    }
};

// --- MAIN VALIDATOR ---

export const validateParameters = (params: MathModelParams): ValidationIssue[] => {
  const issues: ValidationIssue[] = [];

  switch (params.type) {
      case 'BAYESIAN':
          validateBayesian(params, issues);
          break;
      case 'LOTTERY':
      case 'HYPERGEOMETRIC':
          validateLottery(params, issues);
          break;
      case 'GACHA':
          validateGacha(params, issues);
          break;
      case 'RAFFLE':
          validateRaffle(params, issues);
          break;
      case 'COMPOUND_INTEREST':
          validateFinance(params, issues);
          break;
      case 'ELO':
          validateElo(params, issues);
          break;
      case 'BINOMIAL':
          if (params.p !== undefined && (params.p < 0 || params.p > 1)) 
             issues.push({ level: 'HIGH', code: 'BIN_P_INVALID', message: 'P phải từ 0-1.' });
          break;
      case 'POISSON':
          if (params.lambda !== undefined && params.lambda < 0) 
             issues.push({ level: 'HIGH', code: 'POIS_LAMBDA_NEG', message: 'Lambda không được âm.' });
          break;
      default:
          break;
  }

  return issues;
};

export const calculateMathConfidence = (issues: ValidationIssue[]): number => {
    if (issues.some(i => i.level === 'HIGH')) return 0.0;
    if (issues.some(i => i.level === 'MEDIUM')) return 0.6;
    if (issues.some(i => i.level === 'LOW')) return 0.9;
    return 1.0;
};

export const mergeValidationIssues = (...issueLists: (ValidationIssue[] | undefined)[]): ValidatorResult => {
  let allIssues: ValidationIssue[] = [];
  issueLists.forEach(list => {
      if (list) allIssues = [...allIssues, ...list];
  });
  const confidence = calculateMathConfidence(allIssues);
  return { confidence: clamp(confidence, 0, 1), issues: allIssues };
};
