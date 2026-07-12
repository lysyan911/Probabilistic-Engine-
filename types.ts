
export interface MathDebug {
  formula: string;       // Tên công thức & biểu thức (VD: C(n,k) = n! / (k!(n-k)!))
  variables: string | Record<string, any>;     // Các biến số đã dùng, có thể là string hoặc object
  steps: string[] | string;       // Các bước giải chi tiết (Array hoặc String)
}

export interface MissingVariable {
  name: string;
  impact: 'HIGH' | 'MEDIUM' | 'LOW'; // Mức độ ảnh hưởng đến kết quả
  description: string; // Giải thích tại sao thiếu biến này lại làm giảm độ chính xác
  recommendation?: string; // New: Khuyến nghị người dùng nhập gì để cải thiện
}

// New: Defined Math Models supported by the Core
export type MathModelType = 'HYPERGEOMETRIC' | 'BINOMIAL' | 'POISSON' | 'COMPOUND_INTEREST' | 'LOTTERY' | 'GACHA' | 'RAFFLE' | 'BAYESIAN' | 'ELO' | 'NONE';

// --- LOTTERY SPECIFIC TYPES ---
export interface LotteryDivisionSpec {
  id: string;                       // e.g., "jackpot", "div2"
  displayName: string;              // e.g., "Jackpot (6 matches)"
  requiredMainMatches: number;
  requiredBonusMatches?: number;
  excludeBonusMatch?: boolean;      // e.g., Match 6 BUT NOT the bonus ball
  
  // NEW: Support for Traditional Lottery (XSKT) where each division has its own probability space
  explicitPoolSize?: number;        // N specific to this division (e.g. 100 for 2-digit prize)
  explicitDrawCount?: number;       // K specific to this division (e.g. 4 prizes of this type)
}

export interface LotteryGameSpec {
  id: string;
  name: string;
  mainPoolSize: number;     // N
  mainDrawCount: number;    // K (numbers drawn by house)
  bonusPoolSize?: number;   // N2
  bonusDrawCount?: number;  // K2
  divisions: LotteryDivisionSpec[];
}

export interface MathModelParams {
  type: MathModelType;
  // Common params
  n?: number; // Trials / Sample size / Numbers picked by user
  k?: number; // Successes / Matches needed
  p?: number; // Probability
  // Lottery (Hypergeometric / Presets)
  lotteryId?: string; // If recognized (e.g., 'vietlott_655')
  N?: number; // Population size (Total balls)
  K?: number; // Success states in population (Winning balls available)
  // Sports (Poisson / Elo)
  lambda?: number; // Rate
  eloA?: number; // Rating for Entity A
  eloB?: number; // Rating for Entity B
  sportType?: 'SOCCER' | 'BASKETBALL' | 'TENNIS' | 'ESPORTS' | 'CHESS' | 'GENERIC'; // New: Context for sports
  homeAdvantage?: number; // New: Bonus Elo for entityA
  drawChance?: number; // New: Base probability of a draw
  
  // Finance
  principal?: number;
  target?: number;
  rate?: number;
  time?: number;
  period?: number;
  assetType?: 'SP500' | 'VN_INDEX' | 'GOLD' | 'REAL_ESTATE' | 'CRYPTO' | 'SAVINGS' | 'GENERIC'; 
  
  // --- GACHA SPECIFIC ---
  dropRate?: number;   // e.g. 0.006 (0.6%)
  pityLimit?: number;  // e.g. 90 pulls
  pulls?: number;      // Number of attempts

  // --- RAFFLE SPECIFIC ---
  totalPool?: number;    // Alias for N (Total tickets sold)
  totalWinners?: number; // Alias for K (Total prizes)
  myTickets?: number;    // Alias for n (Tickets owned)

  // --- BAYESIAN SPECIFIC ---
  baseRateKey?: string; // Key to lookup in COMMON_LIFE_RISKS
  baseRate?: number;    // Raw probability (P(H))
  modifiers?: number[]; // List of multipliers (Bayes Factors / Likelihood Ratios)
  eventSentiment?: 'POSITIVE' | 'NEGATIVE'; // New: Semantic sentiment for distribution logic
}

// --- VALIDATION LAYER TYPES ---
export type ValidationStatus = 'PASS' | 'WARN' | 'FAIL';

export interface ValidationIssue {
  level: 'LOW' | 'MEDIUM' | 'HIGH';
  code: string;
  message: string;
  hint?: string;
}

export interface ValidatorResult {
  confidence: number; // 0.0 to 1.0
  issues: ValidationIssue[];
}

export interface Outcome {
  scenario: string;
  probability: number | null; // Null if calculation fails due to insufficient data
  reasoning: string;
  scientific_basis: string;
  methodology_rationale?: string;
  math_debug?: MathDebug;
  math_model?: MathModelParams; // New: Store parameters for deterministic verification
  
  // Layer 1 Validation Results (Specific to this outcome's math)
  validation_status?: ValidationStatus;
  validation_issues?: ValidationIssue[];
}

export interface PredictionResult {
  id?: string;           
  timestamp?: number;    
  category?: PredictionCategory; 
  originalEvent: string;
  outcomes: Outcome[];
  groundingUrls?: { title: string; uri: string }[];
  
  // Existing fields mapped to Layer 2 & 3
  verification_analysis?: string; // Maps to Critic Summary
  is_valid_context?: boolean;   
  validation_warning?: string;  
  confidence_score?: number;    
  assumptions?: string[];       
  missing_variables?: MissingVariable[]; 
  
  // Global Validation Status (Aggregated from L1 & L3)
  global_validation_status?: ValidationStatus;
  critic_issues?: ValidationIssue[];
}

export interface InvestmentPhase {
  amount: string;
  period: string; // e.g. "2024-2026" or "Next 2 years"
  frequency: 'monthly' | 'yearly';
}

export type RiskTolerance = 'VERY_LOW' | 'LOW' | 'MEDIUM' | 'HIGH' | 'VERY_HIGH';
export type ChanceGameType = 'LOTTERY' | 'GACHA' | 'RAFFLE';

export interface ContextInput {
  event: string;
  location?: string;
  time?: string;         // Specific timing (e.g., "Tomorrow")
  timeHorizon?: string;  // New: Duration/Window (e.g., "Next 5 years")
  exposureFrequency?: string; // New: How often (e.g., "Twice a day")
  conditions?: string;
  entityA?: string;
  entityB?: string;
  // Sports specific
  recentForm?: string;   // New: Recent form & squad status
  matchImportance?: string; // New: Type of match (Friendly, Final, etc.)
  
  // Finance
  budget?: string;
  volume?: string;
  currentPrice?: string; 
  targetPrice?: string;  
  currency?: string;     
  investmentPhases?: InvestmentPhase[];
  riskTolerance?: RiskTolerance; // New: User's risk appetite
  feesAndTaxes?: string;         // New: Transaction fees, expense ratios, taxes

  // Chance / Lottery / Gacha
  chanceType?: ChanceGameType; // New: Type of Chance Game
  dropRate?: string;           // Gacha: % drop
  pityLimit?: string;          // Gacha: Pity count
  totalPool?: string;          // Raffle: Total tickets
  totalWinners?: string;       // Raffle: Total prizes
}

export enum LoadingState {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
  INVALID_INPUT = 'INVALID_INPUT' 
}

export enum PredictionCategory {
  PERSONAL = 'PERSONAL',
  CHANCE = 'CHANCE',
  FINANCE = 'FINANCE',
  SPORTS = 'SPORTS',
  GENERAL = 'GENERAL',
}

export const CATEGORY_CONFIG = {
  [PredictionCategory.PERSONAL]: {
    label: 'Cá Nhân & Rủi Ro',
    description: 'Actuarial Science, Conditional Probability, Risk Profiling.',
    inputs: ['event', 'entityA', 'conditions', 'location', 'timeHorizon', 'exposureFrequency']
  },
  [PredictionCategory.CHANCE]: {
    label: 'May Rủi & Xổ Số',
    description: 'Xổ số (Hypergeometric), Gacha (Binomial + Pity), Raffle (Bốc thăm).',
    inputs: ['event', 'chanceType', 'budget', 'volume']
  },
  [PredictionCategory.FINANCE]: {
    label: 'Đầu Tư & Tài Chính',
    description: 'Compound Interest, DCA, Net Returns (After-Tax/Fee), Volatility Analysis.',
    inputs: ['event', 'time', 'currentPrice', 'targetPrice', 'conditions', 'currency', 'phases', 'riskTolerance', 'feesAndTaxes']
  },
  [PredictionCategory.SPORTS]: {
    label: 'Thi Đấu & Thể Thao',
    description: 'Performance Analysis, Elo Ratings, Poisson Distribution.',
    inputs: ['entityA', 'entityB', 'event', 'conditions', 'recentForm', 'matchImportance']
  },
  [PredictionCategory.GENERAL]: {
    label: 'Khoa Học & Đời Sống',
    description: 'Bayesian Inference, Chaos Theory, Poisson Process for Time-Series.',
    inputs: ['event', 'location', 'time', 'timeHorizon', 'conditions']
  }
};