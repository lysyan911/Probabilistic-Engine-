
/**
 * LAYER 3: META-REASONING / CRITIC (Consistency Auditor)
 * 
 * This service acts as a "Consistency Auditor".
 * Instead of trying to find every small mistake (Adversarial), it performs a high-level sanity check:
 * 1. Is the Math Model appropriate for the Category? (Method Check)
 * 2. Does the result direction make sense given reality? (Plausibility Check)
 */

import { GoogleGenAI } from "@google/genai";
import { PredictionResult, ContextInput, ValidationIssue, ValidatorResult, PredictionCategory } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

interface ConsistencyAuditResponse {
  status: "PASS" | "WARNING" | "FAIL";
  reason: string;
}

const CRITIC_SYSTEM_INSTRUCTION = `
  VAI TRÒ: BẠN LÀ MỘT "CONSISTENCY AUDITOR" (KIỂM TOÁN VIÊN NHẤT QUÁN).
  
  Mục tiêu: Đánh giá xem mô hình toán học và kết quả có "Hợp lý ở mức tổng quan" (Plausible) hay không.
  TUYỆT ĐỐI KHÔNG bắt bẻ các lỗi nhỏ (đơn vị tiền tệ, chênh lệch vài %, chính tả).
  
  QUY TẮC VÀNG: "WHEN IN DOUBT, PASS" (Nếu không chắc chắn nó sai 100%, hãy đánh giá PASS).

  INPUT DỮ LIỆU:
  1. Category: Loại vấn đề (FINANCE, SPORTS, CHANCE, GENERAL...).
  2. Model Used: Loại mô hình toán đã dùng (BAYESIAN, LOTTERY, COMPOUND_INTEREST...).
  3. Context: Input của người dùng.
  4. Outcomes: Kết quả xác suất tính ra.

  QUY TRÌNH KIỂM TRA (CHỈ 2 BƯỚC):

  BƯỚC 1: METHOD CHECK (Kiểm tra phương pháp)
  - GENERAL / PERSONAL (Đời sống) -> Dùng "BAYESIAN" là CHUẨN.
  - FINANCE (Đầu tư) -> Dùng "COMPOUND_INTEREST" là CHUẨN.
  - SPORTS (Thể thao) -> Dùng "ELO" là CHUẨN.
  - CHANCE (Xổ số, Game) -> Dùng "LOTTERY", "GACHA", "RAFFLE" là CHUẨN.
  => CHỈ ĐÁNH "FAIL" nếu dùng sai hẳn phương pháp (VD: Dùng Xổ số để tính Kẹt xe). Nếu dùng đúng loại -> PASS ngay.

  BƯỚC 2: PLAUSIBILITY CHECK (Kiểm tra tính hợp lý)
  - So sánh Mục tiêu (Context) với Xác suất (Outcome).
  - CASE A: Mục tiêu Khó/Vô lý (VD: Lãi 100%/năm gửi tiết kiệm) -> Mà Xác suất tính ra CAO (>50%) -> Đánh giá "WARNING".
  - CASE B: Mục tiêu Khó -> Xác suất THẤP (<10%) -> Đánh giá "PASS" (Hợp lý).
  - CASE C: Mọi trường hợp khác -> Đánh giá "PASS".
  
  JSON SCHEMA:
  {
    "status": "PASS" | "WARNING" | "FAIL",
    "reason": "Giải thích ngắn gọn 1 câu."
  }
`;

export const runValidationCritic = async (
  input: ContextInput,
  result: PredictionResult
): Promise<ValidatorResult & { summary: string }> => {
  try {
    // 1. Prepare minimal context for the Auditor
    const contextForAuditor = {
      Category: result.category || "GENERAL",
      UserContext: {
        Event: input.event,
        Target: input.targetPrice || input.entityA, 
      },
      MathModelUsed: result.outcomes[0]?.math_model?.type || "UNKNOWN",
      CalculatedProbabilities: result.outcomes.map(o => `${o.scenario}: ${o.probability}%`)
    };

    const prompt = `
      AUDIT THIS ANALYSIS:
      ${JSON.stringify(contextForAuditor, null, 2)}
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction: CRITIC_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json"
      }
    });

    const rawText = response.text;
    if (!rawText) throw new Error("Critic returned empty response");

    const auditResult = JSON.parse(rawText) as ConsistencyAuditResponse;
    
    // 2. Map Audit Status to ValidatorResult
    let confidence = 1.0;
    let issues: ValidationIssue[] = [];
    
    if (auditResult.status === 'FAIL') {
        confidence = 0.0;
        issues.push({
            level: 'HIGH',
            code: 'METHOD_MISMATCH',
            message: auditResult.reason,
            hint: 'Loại mô hình toán học không phù hợp với bài toán này.'
        });
    } else if (auditResult.status === 'WARNING') {
        confidence = 0.5; // Borderline
        issues.push({
            level: 'MEDIUM',
            code: 'IMPLAUSIBLE_RESULT',
            message: auditResult.reason,
            hint: 'Kết quả có vẻ quá lạc quan hoặc mâu thuẫn với thực tế.'
        });
    } else {
        // PASS
        confidence = 1.0;
    }

    return {
        confidence,
        issues,
        summary: auditResult.reason || "Mô hình và kết quả nhất quán với thực tế."
    };

  } catch (error) {
    console.warn("Critic Service Failed:", error);
    // Fail Open: If Auditor is offline, assume PASS to not block user
    return {
      confidence: 1.0, 
      issues: [],
      summary: 'Hệ thống kiểm định tạm thời không khả dụng (Auto-Pass).'
    };
  }
};
