
/**
 * GROUND TRUTH DATA (SỰ THẬT CỐT LÕI)
 * 
 * File này chứa các hằng số thống kê thực tế dựa trên dữ liệu lịch sử và các tổ chức uy tín (WHO, ILO, Historical Market Data).
 * Mục đích: Cung cấp tham số chuẩn cho MathCore và Validator để tránh việc AI bị ảo giác (hallucination) ra số liệu sai.
 * 
 * Quy ước:
 * - Tỷ lệ (Rate/Probability) luôn ở dạng số thập phân (0.0 - 1.0). Ví dụ: 5% -> 0.05.
 */

// --- 1. TÀI CHÍNH & ĐẦU TƯ (FINANCIAL BENCHMARKS) ---
export const FINANCIAL_BENCHMARKS = {
  // Source: S&P 500 Historical Data (1957-2023 average)
  SP500: {
    MEAN_RETURN_NOMINAL: 0.10,  // Lợi nhuận trung bình danh nghĩa (~10%/năm)
    STD_DEV: 0.15,              // Độ lệch chuẩn (Rủi ro biến động) (~15%)
    REAL_RETURN: 0.07,          // Lợi nhuận thực sau lạm phát (~7%)
  },

  // Source: US Treasury 10-Year Yield (Approximate 2023-2024 baseline)
  RISK_FREE_RATE: 0.042,        // Lãi suất phi rủi ro (~4.2%)

  // Source: Vietnam General Statistics Office (GSO) & Market Historicals (VN-Index approx)
  VIETNAM_MARKET: {
    MEAN_RETURN: 0.12,          // Thị trường cận biên thường có return cao hơn (~12%)
    STD_DEV: 0.22,              // Nhưng rủi ro biến động cũng cao hơn (~22%)
    INFLATION_TARGET: 0.04,     // Mục tiêu lạm phát (~4%)
    SAVINGS_RATE_AVG: 0.05,     // Lãi suất tiết kiệm trung bình (~5%)
  },

  // Source: Crypto Historicals (Bitcoin approx 2014-2023)
  CRYPTO: {
    HIGH_VOLATILITY: 0.80,      // Biến động cực cao
  }
} as const;


// --- 2. RỦI RO ĐỜI SỐNG & XÃ HỘI (SOCIETAL RISKS) ---
export const SOCIETAL_RISKS = {
  
  // --- GIAO THÔNG (TRAFFIC) ---
  TRAFFIC: {
    // Source: WHO Global Status Report on Road Safety (Data for Vietnam)
    // Tỷ lệ tử vong do TNGT tại VN: ~24.5 trên 100.000 dân
    VN_FATALITY_RATE_YEARLY: 0.000245, 
    
    // Source: National Traffic Safety Committee (Estimated general accidents/collisions)
    // Ước tính rủi ro va chạm (bao gồm bị thương nhẹ) cao hơn nhiều so với tử vong
    VN_GENERAL_ACCIDENT_RATE_YEARLY: 0.015, // ~1.5% dân số gặp va chạm/năm

    // Source: Global Average (WHO)
    GLOBAL_FATALITY_RATE_YEARLY: 0.00018, // ~18 trên 100.000 dân

    // Source: TomTom Traffic Index (Impact estimation)
    // Xác suất bị trễ giờ nếu di chuyển vào giờ cao điểm tại các đô thị lớn (Hanoi, HCM)
    PEAK_HOUR_CONGESTION_PROB: 0.85, 
  },

  // --- NGHỀ NGHIỆP (CAREER & ECONOMY) ---
  WORK: {
    // Source: ILO (International Labour Organization) - Global average approx
    GLOBAL_UNEMPLOYMENT_RATE: 0.058, // ~5.8%

    // Source: GSO Vietnam (Thất nghiệp độ tuổi lao động khu vực thành thị)
    VN_URBAN_UNEMPLOYMENT_RATE: 0.027, // ~2.7% (Thường thấp do khu vực phi chính thức lớn)
    
    // Heuristic: Rủi ro nhảy việc thất bại (Probation failure)
    PROBATION_FAILURE_RATE: 0.15, 
  },

  // --- SỨC KHỎE (HEALTH - GLOBAL AVERAGES) ---
  HEALTH: {
    // Source: Global Cancer Observatory
    // Nguy cơ mắc ung thư trọn đời (Lifetime risk) - General population
    LIFETIME_CANCER_RISK: 0.20, 
  }

} as const;

// --- 3. HỒ SƠ TÀI SẢN (ASSET PROFILES FOR MATH CORE) ---
export const ASSET_BENCHMARKS = {
  'SP500': { MEAN_RETURN: 0.10, VOLATILITY: 0.15 },
  'VN_INDEX': { MEAN_RETURN: 0.12, VOLATILITY: 0.20 },
  'GOLD': { MEAN_RETURN: 0.06, VOLATILITY: 0.10 },
  'REAL_ESTATE': { MEAN_RETURN: 0.11, VOLATILITY: 0.08 },
  'CRYPTO': { MEAN_RETURN: 0.50, VOLATILITY: 0.80 },
  'SAVINGS': { MEAN_RETURN: 0.05, VOLATILITY: 0.01 },
  'GENERIC': { MEAN_RETURN: 0.08, VOLATILITY: 0.12 }
} as const;

// --- 4. COMMON LIFE RISKS (DAILY BASE RATES) ---
// Base rates for Bayesian Analysis (Probability per day/event)
export const COMMON_LIFE_RISKS = {
  'DOG_BITE': 0.00001,          // ~1/100,000 per day (Very Rare)
  'FOOD_POISONING': 0.0005,     // ~1/2,000 per meal/day (Occasional)
  'LIGHTNING_STRIKE': 1e-7,     // ~1/10,000,000 (Extremely Rare)
  'FALL_INJURY': 0.0001,        // ~1/10,000 (Slip & Fall)
  'TRAFFIC_ACCIDENT': 0.00005,  // ~1/20,000 per trip (Vietnam specific adjustment)
  'GENERAL_BAD_LUCK': 0.01,     // ~1/100 (Minor inconveniences)
  'RAIN_HCM': 0.4,              // Rainy Season (~40%)
  'RAIN_GENERAL': 0.15          // Dry Season/Average (~15%)
} as const;

// --- 5. TRAFFIC HOTSPOTS (ĐIỂM NÓNG GIAO THÔNG) ---
export const TRAFFIC_HOTSPOTS = {
  DEFAULT_RATE: 0.7, // 70% base chance of congestion
  LOCATIONS: [
      'hàng xanh', 'hang xanh',
      'tân sơn nhất', 'tan son nhat',
      'cát linh', 'cat linh',
      'pháp vân', 'phap van',
      'ngã tư sở', 'nga tu so',
      'an sương', 'an suong',
      'cầu sài gòn', 'cau sai gon',
      'trường chinh', 'truong chinh',
      'xô viết nghệ tĩnh', 'xo viet nghe tinh'
  ]
};

// Helper function to detect traffic hotspots
export const getTrafficBaseRate = (locationInput: string | undefined): number | null => {
  if (!locationInput) return null;
  const lower = locationInput.toLowerCase();
  if (TRAFFIC_HOTSPOTS.LOCATIONS.some(loc => lower.includes(loc))) {
      return TRAFFIC_HOTSPOTS.DEFAULT_RATE;
  }
  return null;
};


// Helper function
export const getReferenceData = (category: 'FINANCE' | 'TRAFFIC' | 'WORK' | 'LIFE') => {
  switch(category) {
    case 'FINANCE': return FINANCIAL_BENCHMARKS;
    case 'TRAFFIC': return SOCIETAL_RISKS.TRAFFIC;
    case 'WORK': return SOCIETAL_RISKS.WORK;
    case 'LIFE': return COMMON_LIFE_RISKS;
    default: return null;
  }
};
