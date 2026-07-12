
import { GoogleGenAI } from "@google/genai";
import { Outcome, PredictionCategory, ContextInput, PredictionResult, MathModelParams, ValidationStatus, ValidationIssue } from "../types";
import * as MathCore from "../utils/mathCore";
import * as Validators from "../utils/mathValidators";
import * as LotteryMath from "../utils/lotteryMath";
import { ASSET_BENCHMARKS, COMMON_LIFE_RISKS, getTrafficBaseRate } from "../utils/referenceData";
import { runValidationCritic } from "./validationCritic";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const clamp = (num: number, min: number, max: number) => Math.min(Math.max(num, min), max);

const getSystemInstruction = (category: PredictionCategory, lang: 'vi' | 'en'): string => {
  const languageInstruction = lang === 'en' 
    ? "OUTPUT MUST BE IN ENGLISH. All reasoning, scenarios, and descriptions must be in English."
    : "OUTPUT MUST BE IN VIETNAMESE. Tất cả lý luận, kịch bản, và mô tả phải bằng Tiếng Việt.";

  const base = "Bạn là một hệ thống phân tích rủi ro và xác suất dựa trên dữ liệu thực (Evidence-Based Probability Engine).";
  
  const mathCoreIntegration = `
    MATH CORE INTEGRATION (QUAN TRỌNG/IMPORTANT):
    - CHANCE:
      + 'LOTTERY': Identify ID (vietlott, xskt, powerball). If no Preset, MUST define N, K for EACH SCENARIO (e.g., Jackpot N=1M, First Prize N=50k).
      + 'GACHA': Identify dropRate, pityLimit, pulls.
      + 'RAFFLE': Identify totalPool, totalWinners, myTickets.
    - SPORTS: Use 'ELO' (Elo rating A & B). Identify 'sportType' (SOCCER, BASKETBALL, TENNIS, ESPORTS, CHESS, GENERIC) to adjust draw rules.
    - FINANCE: Use 'COMPOUND_INTEREST'.
    
    - PERSONAL/GENERAL (BAYESIAN LOGIC - NEGATIVITY BIAS MODE):
      When extracting 'modifiers', apply "One bad apple spoils the bunch" thinking. A strong negative factor ruins positive ones.
      
      IMPORTANT: Determine 'eventSentiment':
      - POSITIVE: Desired event (e.g., Hired, Success, Promotion).
      - NEGATIVE: Risk event (e.g., Accident, Disease, Failure).
      
      SEVERITY CALIBRATION TABLE:
      1. DEAL BREAKERS (VETO) -> Modifier 0 or 0.01.
      2. MAJOR ISSUES -> Modifier 0.2 to 0.3.
      3. MINOR ISSUES -> Modifier 0.7 to 0.8.
      4. POSITIVE FACTORS -> Modifier 1.5 to 3.0.
      5. SURE WIN -> Modifier 20.0 to 50.0.
  `;

  const structureProtocol = `
    STRUCTURE PROTOCOL:
    
    1. CATEGORY CHANCE (LOTTERY/GACHA/RAFFLE):
       - Create 3 Independent Outcomes (e.g., Jackpot, 1st Prize, 2nd Prize).
       - MUST use different parameters for each.

    2. CATEGORY SPORTS:
       - 3 Fixed Outcomes: "{EntityA} Win/Thắng", "Draw/Hòa", "{EntityB} Win/Thắng".

    3. CATEGORY FINANCE:
       - 3 Outcomes Distribution: Optimistic, Base, Pessimistic.

    4. CATEGORY GENERAL/PERSONAL (RISK):
       - 3 Outcomes Risk Levels: Best Case (Safe/Success), Base Case, Worst Case (Risk/Failure).
    
    5. MISSING VARIABLES: Array MUST NOT be empty. List at least 2 hidden variables.
  `;

  return `${base} \n\n${languageInstruction} \n\n${mathCoreIntegration} \n\n${structureProtocol}`;
};

const buildPrompt = (category: PredictionCategory, input: ContextInput): string => {
  let contextDetails = "";
  if (input.location) contextDetails += `- Location: ${input.location}\n`;
  if (input.event) contextDetails += `- Event: ${input.event}\n`;
  if (input.entityA) contextDetails += `- Entity A: ${input.entityA}\n`;
  if (input.entityB) contextDetails += `- Entity B: ${input.entityB}\n`;
  if (input.conditions) contextDetails += `- Conditions: ${input.conditions}\n`;
  if (input.timeHorizon) contextDetails += `- Time Horizon: ${input.timeHorizon}\n`;
  if (input.exposureFrequency) contextDetails += `- Frequency: ${input.exposureFrequency}\n`;

  if (category === PredictionCategory.CHANCE) {
     contextDetails += `- Type: ${input.chanceType || 'LOTTERY'}\n`;
     if (input.chanceType === 'GACHA') contextDetails += `- Drop Rate: ${input.dropRate}\n- Pulls: ${input.volume}\n- Pity: ${input.pityLimit}\n`;
     if (input.chanceType === 'RAFFLE') contextDetails += `- Total Pool: ${input.totalPool}\n- Winners: ${input.totalWinners}\n- My Tickets: ${input.volume}\n`;
     if (input.chanceType === 'LOTTERY') contextDetails += `- Game ID: ${input.event} (Try to identify vietlott, xskt, powerball)\n- Volume: ${input.volume}\n`;
  }
  if (category === PredictionCategory.FINANCE) {
      contextDetails += `- Capital: ${input.currentPrice}\n- Target: ${input.targetPrice}\n- Time: ${input.time}\n- Asset: ${input.event}\n`;
      if (input.investmentPhases && input.investmentPhases.length > 0) {
        contextDetails += `- Phases: ${JSON.stringify(input.investmentPhases)}\n`;
      }
      if (input.riskTolerance) contextDetails += `- Risk Tolerance: ${input.riskTolerance}\n`;
  }
  if (category === PredictionCategory.SPORTS) {
      contextDetails += `- Entity A: ${input.entityA}\n- Entity B: ${input.entityB}\n- Form: ${input.recentForm}\n- Importance: ${input.matchImportance}\n`;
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
  try { return JSON.parse(text); } catch (e) {}

  const codeBlockRegex = /```(?:json)?\s*([\s\S]*?)\s*```/;
  const match = text.match(codeBlockRegex);
  let content = match ? match[1] : text;

  const firstBrace = content.indexOf('{');
  const lastBrace = content.lastIndexOf('}');

  if (firstBrace !== -1 && lastBrace !== -1) {
      content = content.substring(firstBrace, lastBrace + 1);
  }

  content = content.replace(/^\s*\/\/.*$/gm, '');
  content = content.replace(/,(\s*[}\]])/g, '$1');

  let parsed;
  try {
      parsed = JSON.parse(content);
  } catch (e) {
      console.error("JSON Parse Error:", e, "Content:", content);
      return { outcomes: [] }; 
  }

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

    if (params) {
        if (params.type === 'BAYESIAN') {
            let safeModifiers: number[] = [];
            if (Array.isArray(params.modifiers)) {
                safeModifiers = params.modifiers;
            } else if (typeof params.modifiers === 'string') {
                try { 
                    const parsed = JSON.parse(params.modifiers);
                    if (Array.isArray(parsed)) safeModifiers = parsed;
                } catch (e) {
                    safeModifiers = [];
                }
            } else if (!params.modifiers) {
                safeModifiers = [];
            }
            params.modifiers = safeModifiers.filter(m => typeof m === 'number' && !isNaN(m) && m >= 0);
        }

        if (params.type === 'ELO') {
            if (params.eloA === undefined) { params.eloA = 1500; patchingIssues.push({ level: 'MEDIUM', code: 'DEF_ELO', message: 'Missing Elo, using default 1500.' }); }
            if (params.eloB === undefined) { params.eloB = 1500; }
        }
        if (params.type === 'COMPOUND_INTEREST') {
            if (!params.principal) { params.principal = 1000; patchingIssues.push({ level: 'MEDIUM', code: 'DEF_FIN', message: 'Missing Principal, using default 1000.' }); }
            if (!params.time) params.time = 1;
            if (!params.target && params.principal) params.target = params.principal * 1.1;
        }
        if (params.type === 'GACHA') {
             if (params.dropRate === undefined) { params.dropRate = 0.006; patchingIssues.push({ level: 'MEDIUM', code: 'DEF_GACHA', message: 'Missing Rate, using default 0.6%.' }); }
             if (params.pulls === undefined) { params.pulls = volume; }
        }
        if (params.type === 'RAFFLE') {
             if (!params.totalPool) { params.totalPool = 1000; params.totalWinners = 1; patchingIssues.push({ level: 'MEDIUM', code: 'DEF_RAFFLE', message: 'Missing Pool, using default 1000.' }); }
        }
        
        if (params.type === 'LOTTERY') {
            let resolvedPreset = null;
            if (params.lotteryId) {
                 resolvedPreset = LotteryMath.LOTTERY_PRESETS[params.lotteryId] || LotteryMath.getPresetByFuzzyName(params.lotteryId);
            }

            if (!resolvedPreset && !params.N) {
                if (index === 0) { params.N = 1000000; params.K = 1; } 
                else if (index === 1) { params.N = 50000; params.K = 1; } 
                else { params.N = 1000; params.K = 10; } 
                
                delete params.lotteryId; 
                patchingIssues.push({ level: 'MEDIUM', code: 'DEF_LOTTERY', message: 'Using Generic Lottery Model.' });
            }
            
            if (!resolvedPreset && params.N) {
                 if (params.K === undefined) params.K = 1;
                 if (params.n === undefined) params.n = 1;
                 if (params.k === undefined) params.k = 1;
            }
        }
    }

    let validationIssues = params ? Validators.validateParameters(params) : [];
    validationIssues = [...patchingIssues, ...validationIssues];
    const hasCritical = validationIssues.some(i => i.level === 'HIGH' && i.code !== 'MISSING_ALL_PARAMS');

    let calculatedProb: number | null = outcome.probability;
    let wasCalculated = false;

    if (params && !hasCritical) {
        try {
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
                    const scenarioLower = outcome.scenario.toLowerCase();
                    let division = preset.divisions.find(d => 
                        scenarioLower.includes(d.id) || 
                        scenarioLower.includes(d.displayName.toLowerCase())
                    );

                    if (!division) {
                         const divIndex = index < preset.divisions.length ? index : 0;
                         division = preset.divisions[divIndex];
                    }

                    const singleProb = LotteryMath.calculateDivisionProbability(preset, division);
                    calculatedProb = LotteryMath.calculateProbAtLeastOnce(singleProb, volume) * 100;
                    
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
            else if (params.type === 'ELO') {
                let homeAdv = 0;
                let drawProb = 0;
                const sport = params.sportType || 'GENERIC';
                
                switch (sport) {
                    case 'SOCCER': homeAdv = 100; drawProb = 0.25; break;
                    case 'BASKETBALL': homeAdv = 50; drawProb = 0; break;
                    case 'CHESS': homeAdv = 20; drawProb = 0.50; break;
                    case 'ESPORTS':
                    case 'TENNIS': homeAdv = 0; drawProb = 0; break;
                    default: homeAdv = 0; drawProb = 0;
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

            else if (params.type === 'COMPOUND_INTEREST') {
                const asset = ASSET_BENCHMARKS[params.assetType || 'GENERIC'] || ASSET_BENCHMARKS.GENERIC;
                const reqCAGR = MathCore.calculateRequiredCAGR(params.principal!, params.target!, params.time!);
                const mainProb = MathCore.calculateProbabilityFromCAGR(reqCAGR, asset.MEAN_RETURN, asset.VOLATILITY);
                
                if (!distributionProbabilities) {
                    distributionProbabilities = MathCore.distributeProbabilities(mainProb, 'SUCCESS');
                    distributionType = 'SUCCESS';
                }
                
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

                const mainProb = MathCore.calculateBayesianProbability(baseRate, params.modifiers || []);

                if (!distributionProbabilities) {
                    const sentiment = params.eventSentiment || 'NEGATIVE'; 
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

    if (!wasCalculated) {
        if (calculatedProb !== null && calculatedProb > 0) {
            validationIssues.push({ level: 'MEDIUM', code: 'MATH_FALLBACK', message: 'Used AI Estimate.' });
        } else {
            if (!hasCritical) {
                 validationIssues.push({ level: 'MEDIUM', code: 'CALC_UNAVAILABLE', message: 'Switched to Qualitative Mode.' });
            }
            calculatedProb = null;
        }
    }

    if (calculatedProb !== null) {
        validationIssues.push(...Validators.validateProbabilityResult(calculatedProb));
    }
    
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

  const isDistributedType = 
      category === PredictionCategory.FINANCE || 
      category === PredictionCategory.GENERAL || 
      category === PredictionCategory.PERSONAL;

  if (isDistributedType && distributionProbabilities && enrichedOutcomes.length >= 3) {
      const { best, base, worst } = distributionProbabilities;
      
      if (distributionType === 'SUCCESS') {
          if (enrichedOutcomes[0].probability !== null) enrichedOutcomes[0].probability = best * 100;
          if (enrichedOutcomes[1].probability !== null) enrichedOutcomes[1].probability = base * 100;
          if (enrichedOutcomes[2].probability !== null) enrichedOutcomes[2].probability = worst * 100;
      } else {
          if (enrichedOutcomes[0].probability !== null) enrichedOutcomes[0].probability = best * 100;
          if (enrichedOutcomes[1].probability !== null) enrichedOutcomes[1].probability = base * 100;
          if (enrichedOutcomes[2].probability !== null) enrichedOutcomes[2].probability = worst * 100;
      }
  }

  return enrichedOutcomes;
};

export const analyzeEventProbability = async (input: ContextInput, category: PredictionCategory, lang: 'vi' | 'en'): Promise<PredictionResult> => {
    const tools = [{ googleSearch: {} }];
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: buildPrompt(category, input),
            config: { tools, systemInstruction: getSystemInstruction(category, lang) }
        });
        
        const data = cleanAndParseJSON(response.text || "{}");
        if (!data || data.is_valid_context === false) {
             return { originalEvent: input.event, outcomes: [], is_valid_context: false, confidence_score: 0 };
        }

        if (data.outcomes) {
            data.outcomes.forEach((o: any) => {
                if (!o.math_model) return;
                
                if (category === PredictionCategory.FINANCE) o.math_model.type = 'COMPOUND_INTEREST';
                if (category === PredictionCategory.SPORTS) o.math_model.type = 'ELO';
                
                if (category === PredictionCategory.CHANCE) {
                     const forcedType = input.chanceType || 'LOTTERY';
                     o.math_model.type = forcedType;
                     if (forcedType === 'LOTTERY') { delete o.math_model.baseRate; }
                }
                
                if (category === PredictionCategory.GENERAL || category === PredictionCategory.PERSONAL) {
                    o.math_model.type = 'BAYESIAN';
                    o.scientific_basis = "Bayesian Inference"; 
                    delete o.math_model.lotteryId; delete o.math_model.N; delete o.math_model.K;
                }
            });
        }
        
        if (!data.outcomes || data.outcomes.length === 0) {
            throw new Error(lang === 'vi' 
                ? "AI không trả về kết quả dự báo nào. Vui lòng thử lại với mô tả chi tiết hơn." 
                : "AI returned no forecast results. Please try again with a more detailed description.");
        }

        const enriched = enrichWithMathCore(data.outcomes, input.volume || "1", category, input.location, input.chanceType);
        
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
