
export const RESOURCES = {
  vi: {
    app: {
      title: "Probabilistic Engine",
      subtitle: "Phân tích sự kiện và dự báo xác suất bằng mô hình toán học & dữ liệu thực.",
      version: "Quantum Logic Core v2.5",
      history: "Lịch sử tra cứu",
      share: "Tạo Story",
      retry: "Thử lại",
      systemStandby: "System Standby",
      noModelFound: "Chưa tìm thấy mô hình phù hợp",
      noModelDesc: "Hệ thống không thể tạo ra kịch bản dự báo dựa trên thông tin bạn cung cấp. Vui lòng nhập thêm chi tiết hoặc thử lại với mô tả rõ ràng hơn.",
      systemError: "System Error",
    },
    categories: {
      PERSONAL: {
        label: "Cá Nhân & Rủi Ro",
        description: "Khoa học tính toán bảo hiểm, Xác suất có điều kiện, Hồ sơ rủi ro.",
      },
      CHANCE: {
        label: "May Rủi & Xổ Số",
        description: "Xổ số (Hypergeometric), Gacha (Binomial + Pity), Raffle (Bốc thăm).",
      },
      FINANCE: {
        label: "Đầu Tư & Tài Chính",
        description: "Lãi suất kép, DCA, Lợi nhuận ròng, Phân tích biến động.",
      },
      SPORTS: {
        label: "Thi Đấu & Thể Thao",
        description: "Phân tích phong độ, Elo Ratings, Phân phối Poisson.",
      },
      GENERAL: {
        label: "Khoa Học & Đời Sống",
        description: "Suy diễn Bayesian, Lý thuyết hỗn loạn, Chuỗi thời gian.",
      }
    },
    input: {
      title: "Nhập Biến Số Đầu Vào",
      processing: "ĐANG XỬ LÝ DỮ LIỆU...",
      analyzeBtn: "KÍCH HOẠT PHÂN TÍCH",
      variableNoteTitle: "Lưu ý về biến số",
      variableNoteDesc: "Kết quả xác suất được tính dựa trên các biến bạn nhập và dữ liệu nền. Mô tả càng đúng và đủ, kết quả càng sát thực tế.",
      placeholders: {
        event: "Sự kiện cần dự đoán...",
        location: "Địa điểm / Bối cảnh...",
        entityA: "Đối tượng A...",
        entityB: "Đối tượng B...",
        conditions: "Điều kiện biên / Thông tin thêm...",
        time: "Thời gian / Thời hạn...",
        timeHorizon: "Khung thời gian dự báo...",
        exposureFrequency: "Tần suất tiếp xúc...",
        budget: "Chi phí / Ngân sách...",
        volume: "Số lượng / Entries...",
        currentPrice: "Giá hiện tại / Vốn...",
        targetPrice: "Mục tiêu...",
        feesAndTaxes: "Thuế & Phí...",
        recentForm: "Phong độ gần đây...",
        matchImportance: "Tính chất trận đấu...",
        dropRate: "Tỷ lệ rơi (%)...",
        pityLimit: "Giới hạn bảo hiểm (Pity)...",
        totalPool: "Tổng số phiếu...",
        totalWinners: "Tổng số giải...",
      },
      labels: {
        lumpSum: "LUMP SUM",
        goal: "GOAL",
        optional: "OPTIONAL",
        tickets: "TICKETS",
        pulls: "PULLS",
        entries: "ENTRIES",
      },
      options: {
        risk: {
          VERY_LOW: "Rất thấp (An toàn là trên hết)",
          LOW: "Thấp (Thận trọng)",
          MEDIUM: "Trung bình (Cân bằng)",
          HIGH: "Cao (Ưa mạo hiểm)",
          VERY_HIGH: "Rất cao (Tất tay/High Risk)"
        },
        chance: {
          LOTTERY: "Xổ số (Kiến thiết / Vietlott / Powerball)",
          GACHA: "Gacha / Lootbox / Game",
          RAFFLE: "Bốc thăm / Quay số (Raffle)"
        }
      }
    },
    outcome: {
      resultHeader: "Kết quả dự báo cho:",
      confidence: "Độ tin cậy dữ liệu",
      assumptions: "Giả định thông minh (AI Assumptions)",
      disclaimerTitle: "ĐÂY LÀ DỰ BÁO XÁC SUẤT, KHÔNG PHẢI KHẲNG ĐỊNH",
      disclaimerItems: [
        "Kết quả này được tính CÓ ĐIỀU KIỆN trên các biến bạn đã nhập và dữ liệu nền.",
        "Khi các biến thay đổi (đặc biệt là các biến HIGH IMPACT), xác suất cũng sẽ thay đổi tương ứng.",
        "Hãy xem đây là ước lượng khoa học để hỗ trợ quyết định, không phải kết luận tuyệt đối."
      ],
      sensitivityTitle: "Phân tích Khoảng trống Dữ liệu & Độ nhạy (Sensitivity Analysis)",
      sensitivityDesc: "Phân tích các biến số ảnh hưởng đến độ chính xác của dự đoán:",
      impact: "Impact",
      recommendation: "Khuyến nghị:",
      scenario: "Scenario",
      probability: "Xác suất",
      qualitative: "Qualitative",
      forecast: "Forecast",
      methodology: "Chi tiết Phương pháp luận (Methodology Rationale)",
      mathAnalysis: "Phân tích & Công thức Toán học",
      formula: "Công thức áp dụng (Applied Formula)",
      inputs: "Tham số đầu vào (Inputs)",
      steps: "Các bước tính toán (Steps)",
      detailAnalysis: "Phân Tích Chi Tiết",
      mode: "Mode",
      activeSources: "Nguồn Dữ Liệu Kích Hoạt",
      internalModel: "Mô hình sử dụng dữ liệu nội suy và các hằng số toán học đã biết."
    },
    history: {
      title: "Lịch sử tra cứu",
      empty: "Chưa có dữ liệu lịch sử",
      clear: "Xóa toàn bộ lịch sử",
      scenarios: "kịch bản"
    },
    share: {
      title: "Chia sẻ Kết quả",
      desc: "Tải xuống ảnh định dạng Story (9:16) để chia sẻ lên Mạng xã hội.",
      download: "Tải ảnh xuống",
      processing: "Đang xử lý...",
      close: "Đóng",
      headerSubtitle: "PROBABILISTIC ENGINE V2.5",
      reliabilityLabel: "ĐỘ TIN CẬY",
      scenariosHeader: "KỊCH BẢN DỰ BÁO",
      scientificHeader: "CƠ SỞ KHOA HỌC & THUẬT TOÁN",
      gapHeader: "PHÂN TÍCH KHOẢNG TRỐNG DỮ LIỆU",
      sourceLabel: "Nguồn",
      modelTypeLabel: "Mô hình",
      formulaLabel: "Công thức",
      footer: "AI Analysis • Evidence-Based Probability • Non-Gambling Advice"
    },
    guardrail: {
      pass: {
        label: "PASSED",
        message: "Dữ liệu và mô hình toán học nhất quán với ngữ cảnh thực tế. Kết quả có độ tin cậy đủ để tham khảo."
      },
      warning: {
        label: "AUDIT NOTICE",
        message: "Kết quả dựa trên một số giả định hoặc tham số mặc định. Mô hình vẫn hoạt động đúng logic nhưng cần thêm dữ liệu để chính xác hơn."
      },
      fail: {
        label: "LOGIC ERROR",
        message: "Phát hiện mâu thuẫn lớn giữa phương pháp tính toán và loại vấn đề. Vui lòng kiểm tra lại cấu hình."
      },
      realityCheck: "REALITY CHECK",
      failedTitle: "Reality Check Failed",
      logicRejected: "Logic Rejected",
      rejectionDesc: "Hệ thống từ chối thực hiện tính toán cho ngữ cảnh này. Dựa trên cơ sở dữ liệu khoa học và vật lý, đầu vào của bạn được xác định là không khả thi, hư cấu, hoặc thiếu cơ sở thực tế.",
      aiReason: "AI Reason Log:"
    }
  },
  en: {
    app: {
      title: "Probabilistic Engine",
      subtitle: "Event analysis and probability forecasting using mathematical models & real data.",
      version: "Quantum Logic Core v2.5",
      history: "Search History",
      share: "Create Story",
      retry: "Retry",
      systemStandby: "System Standby",
      noModelFound: "No Suitable Model Found",
      noModelDesc: "The system could not generate forecasting scenarios based on the provided information. Please enter more details or try again with a clearer description.",
      systemError: "System Error",
    },
    categories: {
      PERSONAL: {
        label: "Personal & Risk",
        description: "Actuarial Science, Conditional Probability, Risk Profiling.",
      },
      CHANCE: {
        label: "Chance & Lottery",
        description: "Lottery (Hypergeometric), Gacha (Binomial + Pity), Raffle.",
      },
      FINANCE: {
        label: "Investment & Finance",
        description: "Compound Interest, DCA, Net Returns, Volatility Analysis.",
      },
      SPORTS: {
        label: "Competition & Sports",
        description: "Performance Analysis, Elo Ratings, Poisson Distribution.",
      },
      GENERAL: {
        label: "Science & Life",
        description: "Bayesian Inference, Chaos Theory, Time-Series.",
      }
    },
    input: {
      title: "Input Variables",
      processing: "PROCESSING DATA...",
      analyzeBtn: "ACTIVATE ANALYSIS",
      variableNoteTitle: "Note on Variables",
      variableNoteDesc: "Probability results are conditional on your inputs and baseline data. The more accurate and complete the description, the closer the result to reality.",
      placeholders: {
        event: "Event to predict...",
        location: "Location / Context...",
        entityA: "Entity A...",
        entityB: "Entity B...",
        conditions: "Boundary conditions / Extra info...",
        time: "Time / Deadline...",
        timeHorizon: "Forecast Horizon...",
        exposureFrequency: "Exposure Frequency...",
        budget: "Cost / Budget...",
        volume: "Volume / Entries...",
        currentPrice: "Current Price / Principal...",
        targetPrice: "Target...",
        feesAndTaxes: "Fees & Taxes...",
        recentForm: "Recent Form...",
        matchImportance: "Match Importance...",
        dropRate: "Drop Rate (%)...",
        pityLimit: "Pity Limit...",
        totalPool: "Total Pool...",
        totalWinners: "Total Winners...",
      },
      labels: {
        lumpSum: "LUMP SUM",
        goal: "GOAL",
        optional: "OPTIONAL",
        tickets: "TICKETS",
        pulls: "PULLS",
        entries: "ENTRIES",
      },
      options: {
        risk: {
          VERY_LOW: "Very Low (Safety First)",
          LOW: "Low (Conservative)",
          MEDIUM: "Medium (Balanced)",
          HIGH: "High (Adventurous)",
          VERY_HIGH: "Very High (High Risk/All-in)"
        },
        chance: {
          LOTTERY: "Lottery (Traditional / Powerball)",
          GACHA: "Gacha / Lootbox / Game",
          RAFFLE: "Raffle / Lucky Draw"
        }
      }
    },
    outcome: {
      resultHeader: "Forecast Results for:",
      confidence: "Data Reliability",
      assumptions: "Smart Assumptions (AI)",
      disclaimerTitle: "THIS IS A PROBABILITY FORECAST, NOT A CERTAINTY",
      disclaimerItems: [
        "This result is CONDITIONAL based on your inputs and baseline data.",
        "When variables change (especially HIGH IMPACT ones), probabilities will change accordingly.",
        "Consider this a scientific estimate to aid decision-making, not an absolute conclusion."
      ],
      sensitivityTitle: "Sensitivity Analysis & Data Gaps",
      sensitivityDesc: "Analysis of variables affecting prediction accuracy:",
      impact: "Impact",
      recommendation: "Recommendation:",
      scenario: "Scenario",
      probability: "Probability",
      qualitative: "Qualitative",
      forecast: "Forecast",
      methodology: "Methodology Rationale",
      mathAnalysis: "Math Analysis & Formulas",
      formula: "Applied Formula",
      inputs: "Input Parameters",
      steps: "Calculation Steps",
      detailAnalysis: "Detailed Analysis",
      mode: "Mode",
      activeSources: "Active Data Sources",
      internalModel: "Model uses interpolated data and known mathematical constants."
    },
    history: {
      title: "Search History",
      empty: "No history data",
      clear: "Clear All History",
      scenarios: "scenarios"
    },
    share: {
      title: "Share Result",
      desc: "Download Story format (9:16) image to share on Social Media.",
      download: "Download Image",
      processing: "Processing...",
      close: "Close",
      headerSubtitle: "PROBABILISTIC ENGINE V2.5",
      reliabilityLabel: "RELIABILITY",
      scenariosHeader: "FORECAST SCENARIOS",
      scientificHeader: "SCIENTIFIC BASIS & ALGORITHM",
      gapHeader: "SENSITIVITY & DATA GAPS",
      sourceLabel: "Source",
      modelTypeLabel: "Model",
      formulaLabel: "Formula",
      footer: "AI Analysis • Evidence-Based Probability • Non-Gambling Advice"
    },
    guardrail: {
      pass: {
        label: "PASSED",
        message: "Data and math models are consistent with reality. Results are reliable enough for reference."
      },
      warning: {
        label: "AUDIT NOTICE",
        message: "Results based on some assumptions or default parameters. Model logic is sound but needs more data for precision."
      },
      fail: {
        label: "LOGIC ERROR",
        message: "Major contradiction detected between calculation method and problem type. Please check configuration."
      },
      realityCheck: "REALITY CHECK",
      failedTitle: "Reality Check Failed",
      logicRejected: "Logic Rejected",
      rejectionDesc: "System refused to calculate for this context. Based on scientific and physical data, your input was determined to be infeasible, fictional, or lacking a factual basis.",
      aiReason: "AI Reason Log:"
    }
  }
};
