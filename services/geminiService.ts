
import { GoogleGenAI } from "@google/genai";
import { Outcome, PredictionCategory, ContextInput, PredictionResult, MathModelParams, ValidationStatus, ValidationIssue } from "../types";
import * as MathCore from "../utils/mathCore";
import * as Validators from "../utils/mathValidators";
import * as LotteryMath from "../utils/lotteryMath";
import { ASSET_BENCHMARKS, COMMON_LIFE_RISKS, getTrafficBaseRate } from "../utils/referenceData";
import { runValidationCritic } from "./validationCritic";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const clamp = (num: number, min: number, max: number) => Math.min(Math.max(num, min), max);

const getSystemInstruction = (category: PredictionCategory): string => {
  const base = "Bạn là một hệ thống phân tích rủi ro và xác suất dựa trên dữ liệu thực (Evidence-Based Probability Engine).";
  
  const mathCoreIntegration = `
    MATH CORE INTEGRATION (QUAN TRỌNG):
    - VỚI CHANCE (MAY RỦI):
      + 'LOTTERY': Xác định ID (vietlott, xskt, powerball). Nếu không có Preset, PHẢI định nghĩa N, K cho TỪNG SCENARIO (Ví dụ: Jackpot N=1tr, Giải Nhất N=50k).
      + 'GACHA': Xác định dropRate, pityLimit, pulls.
      + 'RAFFLE': Xác định totalPool, totalWinners, myTickets.
    - VỚI SPORTS: Dùng 'ELO' (Elo rating A & B). Xác định 'sportType' (SOCCER, BASKETBALL, TENNIS, ESPORTS, CHESS, GENERIC) để điều chỉnh luật hoà.
    - VỚI FINANCE: Dùng 'COMPOUND_INTEREST'.
    
    - VỚI PERSONAL/GENERAL (BAYESIAN LOGIC - NEGATIVITY BIAS MODE):
      Khi trích xuất 'modifiers', hãy áp dụng tư duy "Một con sâu làm rầu nồi canh". Một yếu tố tiêu cực mạnh sẽ kéo sập mọi yếu tố tích cực.
      
      QUAN TRỌNG: Xác định 'eventSentiment':
      - POSITIVE: Nếu sự kiện là mong muốn đạt được (Ví dụ: Trúng tuyển, Tỏ tình, Được thăng chức, Thành công).
      - NEGATIVE: Nếu sự kiện là rủi ro cần tránh (Ví dụ: Tai nạn, Bệnh tật, Thất bại, Mất đồ, Kẹt xe).
      
      SEVERITY CALIBRATION TABLE (DÙNG ĐỂ GÁN SỐ):
      
      1. DEAL BREAKERS (CHÍ MẠNG) - VETO POWER
         - Input: "Không có bằng cấp", "Say rượu", "Mất phanh", "Đối phương đã có vợ/chồng".
         - Modifier: HÃY DÙNG 0 (Zero) hoặc 0.01. (0 sẽ khiến xác suất về 0% ngay lập tức).
      
      2. MAJOR ISSUES (VẤN ĐỀ LỚN)
         - Input: "Kinh nghiệm ít", "Đường xấu", "Sức khỏe yếu".
         - Modifier: 0.2 đến 0.3.
      
      3. MINOR ISSUES (VẤN ĐỀ NHỎ)
         - Input: "Trời hơi tối", "Hơi mệt".
         - Modifier: 0.7 đến 0.8.
      
      4. POSITIVE FACTORS (TÍCH CỰC)
         - Input: "Rất giỏi", "Rất đẹp", "Chuẩn bị kỹ".
         - Modifier: 1.5 đến 3.0 (Đừng gán quá cao trừ khi là Sure Win).
      
      5. SURE WIN (CHẮC THẮNG)
         - Input: "Đã có đáp án đề thi", "Được chỉ định trước".
         - Modifier: 20.0 đến 50.0.
  `;

  const structureProtocol = `
    STRUCTURE PROTOCOL (TUÂN THỦ TUYỆT ĐỐI):
    
    1. CATEGORY CHANCE (LOTTERY/GACHA/RAFFLE):
       - Tạo 3 Outcomes là 3 mức giải thưởng ĐỘC LẬP (Independent Events).
       - Outcome 1: "Jackpot" (Hoặc giải cao nhất)
       - Outcome 2: "Giải Nhất" (Hoặc giải trung bình)
       - Outcome 3: "Giải Khuyến Khích" (Hoặc giải thấp)
       - QUAN TRỌNG: Các giải này phải có tham số khác nhau (Ví dụ Lottery: k=6 vs k=5). KHÔNG ĐƯỢC DÙNG chung 1 bộ tham số cho cả 3.

    2. CATEGORY SPORTS:
       - Tạo 3 Outcomes cố định:
         Outcome 1: "{EntityA} Thắng"
         Outcome 2: "Hòa" (Hoặc "Tỉ số sát nút" nếu môn không có hòa)
         Outcome 3: "{EntityB} Thắng"

    3. CATEGORY FINANCE:
       - Tạo 3 Outcomes theo phổ biến thiên (Distribution):
         Outcome 1: "Kịch bản Lạc quan" (Bull Case)
         Outcome 2: "Kịch bản Cơ sở" (Base Case)
         Outcome 3: "Kịch bản Bi quan" (Bear Case)

    4. CATEGORY GENERAL/PERSONAL (RISK):
       - Tạo 3 Outcomes theo mức độ rủi ro:
         Outcome 1: "Kịch bản Tốt nhất (An toàn/Thành công)"
         Outcome 2: "Kịch bản Trung bình"
         Outcome 3: "Kịch bản Xấu nhất (Rủi ro xảy ra/Thất bại)"
    
    5. MISSING VARIABLES: Mảng này KHÔNG ĐƯỢC RỖNG. Phải liệt kê ít nhất 2 biến số ẩn.
  `;

  return `${base} \n\n${mathCoreIntegration} \n\n${structureProtocol}`;
};

const buildPrompt = (category: PredictionCategory, input: ContextInput): string => {
  let contextDetails = "";
  if (input.location) contextDetails += `- Địa điểm: ${input.location}\n`;
  if (input.event) contextDetails += `- Sự kiện: ${input.event}\n`;
  if (input.entityA) contextDetails += `- Đối tượng A: ${input.entityA}\n`;
  if (input.entityB) contextDetails += `- Đối tượng B: ${input.entityB}\n`;
  if (input.conditions) contextDetails += `- Điều kiện: ${input.conditions}\n`;
  if (input.timeHorizon) contextDetails += `- Khung thời gian: ${input.timeHorizon}\n`;
  if (input.exposureFrequency) contextDetails += `- Tần suất tiếp xúc: ${input.exposureFrequency}\n`;

  if (category === PredictionCategory.CHANCE) {
     contextDetails += `- Loại hình: ${input.chanceType || 'LOTTERY'}\n`;
     if (input.chanceType === 'GACHA') contextDetails += `- Drop Rate: ${input.dropRate}\n- Pulls: ${input.volume}\n- Pity: ${input.pityLimit}\n`;
     if (input.chanceType === 'RAFFLE') contextDetails += `- Total Pool: ${input.totalPool}\n- Winners: ${input.totalWinners}\n- My Tickets: ${input.volume}\n`;
     if (input.chanceType === 'LOTTERY') contextDetails += `- Game ID: ${input.event} (Cố gắng nhận diện vietlott, xskt, powerball)\n- Volume: ${input.volume}\n`;
  }
  if (category === PredictionCategory.FINANCE) {
      contextDetails += `- Vốn: ${input.currentPrice}\n- Mục tiêu: ${input.targetPrice}\n- Thời gian: ${input.time}\n- Tài sản: ${input.event}\n`;
      if (input.investmentPhases && input.investmentPhases.length > 0) {
        contextDetails += `- Các giai đoạn đầu tư thêm: ${JSON.stringify(input.investmentPhases)}\n`;
      }
      if (input.riskTolerance) contextDetails += `- Khẩu vị rủi ro: ${input.riskTolerance}\n`;
  }
  if (category === PredictionCategory.SPORTS) {
      contextDetails += `- Đội A: ${input.entityA}\n- Đội B: ${input.entityB}\n- Form: ${input.recentForm}\n- Tính chất: ${input.matchImportance}\n`;
  }
  if (category === PredictionCategory.GENERAL || category === PredictionCategory.PERSONAL) {
      contextDetails += `- Base Rate Key Suggestion: (TRAFFIC_ACCIDENT, RAIN_GENERAL, DOG_BITE, etc.)\n`;
  }

  // STRICT JSON SCHEMA DEFINITION
  const schemaDefinition = `
  OUTPUT MUST BE VALID JSON matching this schema:
  {
    "is_valid_context": boolean,
    "validation_warning": "string (optional reason if invalid)",
    "outcomes": [
      {
        "scenario": "string",
        "probability": number | null, 
        "reasoning": "string",
        "scientific_basis": "string",
        "math_model": {
          "type": "string (BAYESIAN|LOTTERY|GACHA|RAFFLE|ELO|COMPOUND_INTEREST)",
          "sportType": "string (SOCCER|BASKETBALL|TENNIS|ESPORTS|CHESS|GENERIC) (If type=ELO)",
          "eventSentiment": "string (POSITIVE|NEGATIVE) (Required for BAYESIAN)",
          ...params
        }
      }
    ],
    "missing_variables": [
      { "name": "string", "impact": "HIGH|MEDIUM|LOW", "description": "string", "recommendation": "string" }
    ],
    "assumptions": ["string"]
  }
  `;

  return `TASK: Analyze probability for category ${category}.\nINPUT:\n${contextDetails}\n\n${schemaDefinition}\n\nDo NOT include markdown formatting or comments in the JSON output.`;
};

const cleanAndParseJSON = (text: string): any => {
  // 1. Try direct parse first
  try { return JSON.parse(text); } catch (e) {}

  // 2. Extract JSON from Markdown code blocks
  const codeBlockRegex = /```(?:json)?\s*([\s\S]*?)\s*```/;
  const match = text.match(codeBlockRegex);
  let content = match ? match[1] : text;

  // 3. Heuristic cleanup: Find first '{' and last '}'
  const firstBrace = content.indexOf('{');
  const lastBrace = content.lastIndexOf('}');

  if (firstBrace !== -1 && lastBrace !== -1) {
      content = content.substring(firstBrace, lastBrace + 1);
  }

  // 4. Remove comments that are typically generated by LLMs (Safe Regex)
  // Only removes lines starting with // or spaces+//
  content = content.replace(/^\s*\/\/.*$/gm, '');
  
  // 5. Remove Trailing Commas (Common LLM error)
  content = content.replace(/,(\s*[}\]])/g, '$1');

  let parsed;
  try {
      parsed = JSON.parse(content);
  } catch (e) {
      console.error("JSON Parse Error:", e, "Content:", content);
      return { outcomes: [] }; // Return empty structure to handle safely in UI
  }

  // 6. Normalization
  if (Array.isArray(parsed)) {
      return { outcomes: parsed, is_valid_context: true, missing_variables: [], assumptions: [] };
  }
  if (!parsed.outcomes && parsed.predictions) {
      parsed.outcomes = parsed.predictions;
  }

  return parsed;
};

const enrichWithMathCore = (outcomes: Outcome[], volumeInput: string, category: PredictionCategory, userLocation?: string, inputChanceType?: string): Outcome[] => {
  const volume = parseInt(volumeInput) || 1;
  let distributionProbabilities: { best: number, base: number, worst: number } | null = null;
  let distributionType: 'RISK' | 'SUCCESS' | null = null;

  const enrichedOutcomes = outcomes.map((outcome, index) => {
    const params = outcome.math_model;
    const patchingIssues: ValidationIssue[] = [];

    // --- 0. ROBUST DEFAULTING (PATCHING) & SANITIZATION ---
    if (params) {
        // -- SANITIZE MODIFIERS (BAYESIAN) --
        if (params.type === 'BAYESIAN') {
            let safeModifiers: number[] = [];
            // Robust parsing
            if (Array.isArray(params.modifiers)) {
                safeModifiers = params.modifiers;
            } else if (typeof params.modifiers === 'string') {
                try { 
                    // Attempt to parse stringified array "[1, 2]"
                    const parsed = JSON.parse(params.modifiers);
                    if (Array.isArray(parsed)) safeModifiers = parsed;
                } catch (e) {
                    safeModifiers = [];
                }
            } else if (!params.modifiers) {
                safeModifiers = [];
            }
            
            // Filter out non-numbers and invalid values
            // CRITICAL FIX: Allow 0 (Deal Breaker) but filter out NaN.
            params.modifiers = safeModifiers.filter(m => typeof m === 'number' && !isNaN(m) && m >= 0);
        }

        // -- ELO (SPORTS) --
        if (params.type === 'ELO') {
            if (params.eloA === undefined) { params.eloA = 1500; patchingIssues.push({ level: 'MEDIUM', code: 'DEF_ELO', message: 'Thiếu Elo, dùng mặc định 1500.' }); }
            if (params.eloB === undefined) { params.eloB = 1500; }
        }
        // -- FINANCE --
        if (params.type === 'COMPOUND_INTEREST') {
            if (!params.principal) { params.principal = 1000; patchingIssues.push({ level: 'MEDIUM', code: 'DEF_FIN', message: 'Thiếu vốn, dùng mặc định 1000.' }); }
            if (!params.time) params.time = 1;
            if (!params.target && params.principal) params.target = params.principal * 1.1;
        }
        // -- GACHA --
        if (params.type === 'GACHA') {
             if (params.dropRate === undefined) { params.dropRate = 0.006; patchingIssues.push({ level: 'MEDIUM', code: 'DEF_GACHA', message: 'Thiếu rate, dùng mặc định 0.6%.' }); }
             if (params.pulls === undefined) { params.pulls = volume; }
        }
        // -- RAFFLE --
        if (params.type === 'RAFFLE') {
             if (!params.totalPool) { params.totalPool = 1000; params.totalWinners = 1; patchingIssues.push({ level: 'MEDIUM', code: 'DEF_RAFFLE', message: 'Thiếu pool, dùng mặc định 1000.' }); }
        }
        
        // -- LOTTERY --
        if (params.type === 'LOTTERY') {
            // 1. Try to resolve preset
            let resolvedPreset = null;
            if (params.lotteryId) {
                 resolvedPreset = LotteryMath.LOTTERY_PRESETS[params.lotteryId] || LotteryMath.getPresetByFuzzyName(params.lotteryId);
            }

            // 2. If NO preset & NO explicit params -> Default
            if (!resolvedPreset && !params.N) {
                // If generic, we try to create 'distinct' scenarios by artificially changing K/N based on index
                if (index === 0) { params.N = 1000000; params.K = 1; } // Jackpot
                else if (index === 1) { params.N = 50000; params.K = 1; } // Mid
                else { params.N = 1000; params.K = 10; } // Low
                
                delete params.lotteryId; 
                patchingIssues.push({ level: 'MEDIUM', code: 'DEF_LOTTERY', message: 'Dùng mô hình mặc định (Generic).' });
            }
            
            // 3. Partial Patching
            if (!resolvedPreset && params.N) {
                 if (params.K === undefined) params.K = 1;
                 if (params.n === undefined) params.n = 1;
                 if (params.k === undefined) params.k = 1;
            }
        }
    }

    // --- 1. VALIDATION ---
    let validationIssues = params ? Validators.validateParameters(params) : [];
    validationIssues = [...patchingIssues, ...validationIssues];
    const hasCritical = validationIssues.some(i => i.level === 'HIGH' && i.code !== 'MISSING_ALL_PARAMS');

    let calculatedProb: number | null = outcome.probability;
    let wasCalculated = false;

    if (params && !hasCritical) {
        try {
            // --- BRANCH A: INDEPENDENT EVENTS (CHANCE & SPORTS) ---
            if (params.type === 'GACHA') {
                const pulls = params.pulls || volume;
                const pity = params.pityLimit || 0;
                calculatedProb = MathCore.calculateGachaProbability(params.dropRate!, pulls, pity) * 100;
                wasCalculated = true;
                outcome.scientific_basis = "Binomial w/ Pity";
            }
            else if (params.type === 'RAFFLE') {
                const myTickets = params.myTickets || volume;
                calculatedProb = MathCore.calculateRaffleProbability(params.totalPool!, params.totalWinners!, myTickets) * 100;
                wasCalculated = true;
                outcome.scientific_basis = "Hypergeometric (Raffle)";
            }
            else if (params.type === 'LOTTERY') {
                let preset = params.lotteryId ? LotteryMath.LOTTERY_PRESETS[params.lotteryId] : null;
                if (!preset && params.lotteryId) preset = LotteryMath.getPresetByFuzzyName(params.lotteryId);
                
                if (preset) {
                    // --- INDEX FALLBACK MAPPING LOGIC ---
                    const scenarioLower = outcome.scenario.toLowerCase();
                    
                    let division = preset.divisions.find(d => 
                        scenarioLower.includes(d.id) || 
                        scenarioLower.includes(d.displayName.toLowerCase())
                    );

                    // Map Index 0 -> Div 0 (Jackpot), Index 1 -> Div 1, etc.
                    if (!division) {
                         // Careful with index bounds
                         const divIndex = index < preset.divisions.length ? index : 0;
                         division = preset.divisions[divIndex];
                    }

                    const singleProb = LotteryMath.calculateDivisionProbability(preset, division);
                    calculatedProb = LotteryMath.calculateProbAtLeastOnce(singleProb, volume) * 100;
                    
                    // Rename for clarity
                    outcome.scenario = division.displayName; 
                    wasCalculated = true;
                    outcome.scientific_basis = `Lottery (${preset.name})`;
                } else if (params.N) {
                    const raw = MathCore.hypergeometricPMF(
                        params.k || 1, 
                        params.N, 
                        params.K || 1, 
                        params.n || 1
                    );
                    calculatedProb = (1 - Math.pow(1 - raw, volume)) * 100;
                    wasCalculated = true;
                    outcome.scientific_basis = "Hypergeometric (Generic)";
                }
            }
            // --- GENERIC COMPETITIVE PROBABILITY (NEW SPORTS LOGIC) ---
            else if (params.type === 'ELO') {
                // Determine Constants based on Sport Type
                let homeAdv = 0;
                let drawProb = 0;
                
                // Fallback Sport Detection if AI didn't provide it
                const sport = params.sportType || 'GENERIC';
                
                switch (sport) {
                    case 'SOCCER': 
                        homeAdv = 100; // ~64% win rate for home with equal Elo
                        drawProb = 0.25; // Typical draw rate
                        break;
                    case 'BASKETBALL':
                        homeAdv = 50;
                        drawProb = 0; // Very rare
                        break;
                    case 'CHESS':
                        homeAdv = 20; // White advantage
                        drawProb = 0.50; // High draw rate at top level
                        break;
                    case 'ESPORTS':
                    case 'TENNIS':
                        homeAdv = 0; // Usually neutral venues or negligible
                        drawProb = 0;
                        break;
                    default:
                        homeAdv = 0;
                        drawProb = 0;
                }

                const probs = MathCore.calculateCompetitiveProbability(
                    params.eloA!, 
                    params.eloB!, 
                    { homeAdvantage: homeAdv, drawProbability: drawProb }
                );
                
                wasCalculated = true;
                if (index === 0) calculatedProb = probs.winA * 100;
                else if (index === 1) calculatedProb = probs.draw * 100;
                else calculatedProb = probs.winB * 100;
                
                outcome.scientific_basis = `Elo Rating (${sport})`;
            }

            // --- BRANCH B: DISTRIBUTED EVENTS (FINANCE/RISK) ---
            else if (params.type === 'COMPOUND_INTEREST') {
                const asset = ASSET_BENCHMARKS[params.assetType || 'GENERIC'] || ASSET_BENCHMARKS.GENERIC;
                const reqCAGR = MathCore.calculateRequiredCAGR(params.principal!, params.target!, params.time!);
                const mainProb = MathCore.calculateProbabilityFromCAGR(reqCAGR, asset.MEAN_RETURN, asset.VOLATILITY);
                
                // Store for later distribution
                if (!distributionProbabilities) {
                    distributionProbabilities = MathCore.distributeProbabilities(mainProb, 'SUCCESS');
                    distributionType = 'SUCCESS';
                }
                
                // Temp value
                calculatedProb = mainProb * 100; 
                wasCalculated = true;
                outcome.scientific_basis = `Financial Math (${params.assetType || 'Generic'})`;
            }

            else if (params.type === 'BAYESIAN') {
                let baseRate = params.baseRate || 0.001;
                const hotspot = getTrafficBaseRate(userLocation);
                if (hotspot) baseRate = hotspot;
                else if (params.baseRateKey) {
                     const key = params.baseRateKey.toUpperCase().replace(/\s+/g, '_') as keyof typeof COMMON_LIFE_RISKS;
                     if (COMMON_LIFE_RISKS[key]) baseRate = COMMON_LIFE_RISKS[key];
                }

                // Modifiers are already sanitized at the top
                const mainProb = MathCore.calculateBayesianProbability(baseRate, params.modifiers || []);

                if (!distributionProbabilities) {
                    // Determine distribution type based on sentiment to fix ambiguity
                    const sentiment = params.eventSentiment || 'NEGATIVE'; // Default to Negative/Risk
                    const distType = sentiment === 'POSITIVE' ? 'SUCCESS' : 'RISK';
                    
                    distributionProbabilities = MathCore.distributeProbabilities(mainProb, distType);
                    distributionType = distType;
                }
                
                calculatedProb = mainProb * 100; 
                wasCalculated = true;
                outcome.scientific_basis = `Bayesian Inference (${params.eventSentiment || 'Risk'} Model)`;
            }

        } catch (e) {
            console.error("Math Error", e);
        }
    }

    // Fallback Logic
    if (!wasCalculated) {
        if (calculatedProb !== null && calculatedProb > 0) {
            validationIssues.push({ level: 'MEDIUM', code: 'MATH_FALLBACK', message: 'Sử dụng ước lượng từ AI.' });
        } else {
            if (!hasCritical) {
                 validationIssues.push({ level: 'MEDIUM', code: 'CALC_UNAVAILABLE', message: 'Chuyển sang chế độ định tính.' });
            }
            calculatedProb = null;
        }
    }

    if (calculatedProb !== null) {
        validationIssues.push(...Validators.validateProbabilityResult(calculatedProb));
    }
    
    // Final Critical Check
    if (validationIssues.some(i => i.level === 'HIGH')) calculatedProb = null;

    const valResult = Validators.mergeValidationIssues(validationIssues);
    let status: ValidationStatus = 'PASS';
    if (valResult.confidence < 0.5) status = 'FAIL';
    else if (valResult.confidence < 0.9) status = 'WARN';

    return {
        ...outcome,
        probability: calculatedProb,
        validation_status: status,
        validation_issues: valResult.issues
    };
  });

  // --- POST-PROCESSING: APPLY DISTRIBUTION (ONLY FOR DISTRIBUTED TYPES) ---
  const isDistributedType = 
      category === PredictionCategory.FINANCE || 
      category === PredictionCategory.GENERAL || 
      category === PredictionCategory.PERSONAL;

  if (isDistributedType && distributionProbabilities && enrichedOutcomes.length >= 3) {
      const { best, base, worst } = distributionProbabilities;
      
      if (distributionType === 'SUCCESS') {
          // Success Model: Outcome 1 is Best Case (Optimistic/Success)
          if (enrichedOutcomes[0].probability !== null) enrichedOutcomes[0].probability = best * 100;
          if (enrichedOutcomes[1].probability !== null) enrichedOutcomes[1].probability = base * 100;
          if (enrichedOutcomes[2].probability !== null) enrichedOutcomes[2].probability = worst * 100;
      } else {
          // Risk Model: Outcome 1 is Best Case (Safety/No Risk), Outcome 3 is Worst Case (Risk Happens)
          // distributeProbabilities('RISK') returns:
          // worst = P(Risk) * ... (High if Risk High)
          // best = P(Safety) * ... (Low if Risk High)
          // So we map them accordingly.
          
          // Outcome 1: "Kịch bản Tốt nhất (An toàn)" -> Map to 'best'
          if (enrichedOutcomes[0].probability !== null) enrichedOutcomes[0].probability = best * 100;
          // Outcome 2: "Kịch bản Trung bình" -> Map to 'base'
          if (enrichedOutcomes[1].probability !== null) enrichedOutcomes[1].probability = base * 100;
          // Outcome 3: "Kịch bản Xấu nhất (Rủi ro)" -> Map to 'worst'
          if (enrichedOutcomes[2].probability !== null) enrichedOutcomes[2].probability = worst * 100;
      }
  }

  return enrichedOutcomes;
};

export const analyzeEventProbability = async (input: ContextInput, category: PredictionCategory): Promise<PredictionResult> => {
    const tools = [{ googleSearch: {} }];
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: buildPrompt(category, input),
            config: { tools, systemInstruction: getSystemInstruction(category) }
        });
        
        const data = cleanAndParseJSON(response.text || "{}");
        if (!data || data.is_valid_context === false) {
             return { originalEvent: input.event, outcomes: [], is_valid_context: false, confidence_score: 0 };
        }

        // Sanitization Logic (Force Types based on UI Category)
        if (data.outcomes) {
            data.outcomes.forEach((o: any) => {
                if (!o.math_model) return;
                
                // 1. Finance Force
                if (category === PredictionCategory.FINANCE) o.math_model.type = 'COMPOUND_INTEREST';
                
                // 2. Sports Force
                if (category === PredictionCategory.SPORTS) o.math_model.type = 'ELO';
                
                // 3. Chance Force (Strictly follow UI dropdown)
                if (category === PredictionCategory.CHANCE) {
                     const forcedType = input.chanceType || 'LOTTERY';
                     o.math_model.type = forcedType;
                     // Prevent Bayesian hallucination for Lottery
                     if (forcedType === 'LOTTERY') { delete o.math_model.baseRate; }
                }
                
                // 4. General/Personal Force
                if (category === PredictionCategory.GENERAL || category === PredictionCategory.PERSONAL) {
                    o.math_model.type = 'BAYESIAN';
                    o.scientific_basis = "Bayesian Inference"; 
                    delete o.math_model.lotteryId; delete o.math_model.N; delete o.math_model.K;
                }
            });
        }
        
        if (!data.outcomes || data.outcomes.length === 0) {
            // Throw error to trigger UI feedback instead of silent failure
            throw new Error("AI không trả về kết quả dự báo nào. Vui lòng thử lại với mô tả chi tiết hơn.");
        }

        const enriched = enrichWithMathCore(data.outcomes, input.volume || "1", category, input.location, input.chanceType);
        
        // Critic Input Sanitization
        const criticInput = { ...input };
        if (category !== PredictionCategory.CHANCE) {
            delete criticInput.chanceType; delete criticInput.dropRate;
        }
        
        const critic = await runValidationCritic(criticInput, { ...data, outcomes: enriched });
        
        return {
            originalEvent: input.event,
            outcomes: enriched,
            groundingUrls: response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((c:any) => ({ title: c.web?.title, uri: c.web?.uri })) || [],
            is_valid_context: true,
            verification_analysis: critic.summary,
            confidence_score: Math.round(critic.confidence * 100),
            assumptions: data.assumptions,
            missing_variables: data.missing_variables,
            global_validation_status: critic.confidence > 0.8 ? 'PASS' : critic.confidence > 0.4 ? 'WARN' : 'FAIL',
            critic_issues: critic.issues
        };

    } catch (e) {
        throw e;
    }
};