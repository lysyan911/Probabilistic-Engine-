
import React, { useState } from 'react';
import { Outcome, MissingVariable, ValidationStatus, ValidationIssue } from '../types';
import { Microscope, Calculator, ChevronDown, ChevronUp, Terminal, Variable, FunctionSquare, Copy, Check, AlertTriangle, HelpCircle, Gauge, FileWarning, Lightbulb, Info, ShieldCheck, ShieldAlert, XCircle, Sparkles, Sigma } from 'lucide-react';

interface OutcomeListProps {
  data: Outcome[];
  confidence?: number;
  assumptions?: string[];
  missingVariables?: MissingVariable[];
  globalStatus?: ValidationStatus; // New Prop
}

// New: Validation Status Badge Component
const ValidationBadge: React.FC<{ status?: ValidationStatus }> = ({ status }) => {
  if (!status || status === 'PASS') return null;

  if (status === 'FAIL') {
    return (
      <div className="flex items-center gap-1 px-2 py-1 bg-red-500/10 border border-red-500/30 rounded text-[10px] font-bold text-red-400 uppercase">
        <XCircle className="w-3 h-3" />
        Math Fail
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1 px-2 py-1 bg-yellow-500/10 border border-yellow-500/30 rounded text-[10px] font-bold text-yellow-400 uppercase">
      <AlertTriangle className="w-3 h-3" />
      Math Warn
    </div>
  );
};

// New: Probability Disclaimer Component
const ProbabilityDisclaimer = () => (
  <div className="mb-8 p-4 rounded-xl bg-amber-500/5 border border-amber-500/10">
    <div className="flex gap-3 items-start">
      <div className="p-2 rounded-full bg-amber-500/10 text-amber-500 mt-1 flex-shrink-0">
        <AlertTriangle className="w-4 h-4" />
      </div>
      <div>
        <h4 className="text-sm font-bold text-amber-400 mb-1.5 uppercase tracking-wide">Đây là dự báo xác suất, không phải khẳng định</h4>
        <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
          <li className="flex gap-2">
            <span className="text-amber-500/50">•</span>
            <span>Kết quả này được tính <strong>CÓ ĐIỀU KIỆN</strong> trên các biến bạn đã nhập và dữ liệu nền.</span>
          </li>
          <li className="flex gap-2">
            <span className="text-amber-500/50">•</span>
            <span>Khi các biến thay đổi (đặc biệt là các biến được đánh dấu <strong>HIGH IMPACT</strong> ở phần ‘Khoảng trống dữ liệu & Độ nhạy’), xác suất cũng sẽ thay đổi tương ứng.</span>
          </li>
          <li className="flex gap-2">
            <span className="text-amber-500/50">•</span>
            <span>Hãy xem đây là ước lượng khoa học để hỗ trợ quyết định, không phải kết luận tuyệt đối.</span>
          </li>
        </ul>
      </div>
    </div>
  </div>
);

const OutcomeList: React.FC<OutcomeListProps> = ({ data, confidence = 0, assumptions = [], missingVariables = [], globalStatus }) => {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const toggleExpand = (index: number) => {
    if (expandedIndex === index) {
      setExpandedIndex(null);
    } else {
      setExpandedIndex(index);
    }
  };

  const handleCopy = (e: React.MouseEvent, item: Outcome, index: number) => {
    e.stopPropagation();
    const probText = item.probability !== null ? `${item.probability}%` : "Không thể tính";
    const text = `Dự đoán: ${item.scenario}\nXác suất: ${probText}\nCơ sở: ${item.scientific_basis}\n${item.reasoning}`;
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const renderMathVariables = (vars: string | Record<string, any>) => {
    if (!vars) return <span className="text-slate-500 italic">None</span>;
    
    if (typeof vars === 'string') {
        return <div className="text-slate-300 font-mono text-xs">{vars}</div>;
    }
    
    if (typeof vars === 'object') {
      return (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {Object.entries(vars).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between px-2 py-1.5 bg-slate-800/50 rounded border border-slate-700/50 group/var hover:border-indigo-500/30 transition-colors">
                    <span className="text-[10px] font-bold text-indigo-300 font-mono opacity-80 group-hover/var:opacity-100">{key}</span>
                    <span className="text-xs text-white font-mono">{String(value)}</span>
                </div>
            ))}
        </div>
      );
    }
    return String(vars);
  };

  const renderMathSteps = (steps: string[] | string | undefined) => {
    if (!steps) return null;
    
    // Normalize steps to always be an array
    let stepsArray: string[] = [];
    if (Array.isArray(steps)) {
      stepsArray = steps;
    } else if (typeof steps === 'string') {
      // Try to split by newlines if it's a single string block
      stepsArray = steps.split('\n').filter(s => s.trim().length > 0);
    } else {
      stepsArray = [String(steps)];
    }

    return stepsArray.map((step, idx) => (
      <div key={idx} className="flex gap-3 text-slate-300 group/step py-1.5 border-b border-slate-800/30 last:border-0 hover:bg-white/5 px-2 rounded transition-colors">
        <span className="text-indigo-500/70 font-mono text-[10px] pt-1 select-none w-5 text-right flex-shrink-0">
            {String(idx + 1).padStart(2, '0')}
        </span>
        <span className="font-mono text-xs leading-relaxed opacity-90">{step}</span>
      </div>
    ));
  };

  const getConfidenceColor = (score: number) => {
    if (score >= 80) return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
    if (score >= 50) return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20';
    return 'text-red-400 bg-red-500/10 border-red-500/20';
  };
  
  const getConfidenceLabel = (score: number) => {
      if (score >= 80) return "PASSED";
      if (score >= 50) return "WARNING – CHECK DATA";
      return "FAILED – INCONSISTENT MODEL";
  };

  const renderValidationIssues = (issues?: ValidationIssue[]) => {
    if (!issues || issues.length === 0) return null;
    return (
      <div className="mb-6 grid gap-2">
        {issues.map((issue, i) => (
          <div key={i} className={`p-3 rounded border text-xs flex gap-3 items-start ${
            issue.level === 'HIGH' ? 'bg-red-900/20 border-red-500/30 text-red-200' : 
            issue.level === 'MEDIUM' ? 'bg-yellow-900/20 border-yellow-500/30 text-yellow-200' : 
            'bg-blue-900/20 border-blue-500/30 text-blue-200'
          }`}>
             <div className="mt-0.5 flex-shrink-0">
               {issue.level === 'HIGH' ? <XCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
             </div>
             <div>
               <span className="font-bold block mb-0.5 uppercase tracking-wide text-[10px] opacity-80">{issue.code}</span>
               <span className="block mb-1">{issue.message}</span>
               {issue.hint && (
                   <div className="mt-1 pl-2 border-l-2 border-current opacity-70 italic">
                       Hint: {issue.hint}
                   </div>
               )}
             </div>
          </div>
        ))}
      </div>
    );
  };

  const renderProbabilityValue = (prob: number | null) => {
      if (prob === null) {
          return (
            <div className="flex flex-col items-center leading-none">
               <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1">Qualitative</span>
               <span className="text-sm font-medium text-slate-300">Forecast</span>
            </div>
          );
      }
      
      // Micro-probabilities handling
      if (prob < 0.0001 && prob > 0) {
          const oneIn = Math.round(100 / prob);
          return (
            <div className="flex flex-col items-center leading-none">
               <span className="text-[10px] text-slate-400 uppercase">1 trên</span>
               <span>{oneIn.toLocaleString()}</span>
            </div>
          );
      }
      
      if (prob < 0.01 && prob > 0) {
          return (
             <span>{prob.toFixed(4)}<span className="text-xs ml-0.5">%</span></span>
          );
      }
      
      if (prob < 1 && prob > 0) {
          return (
             <span>{prob.toFixed(2)}<span className="text-xs ml-0.5">%</span></span>
          );
      }

      return (
         <span>{Math.round(prob)}<span className="text-xs ml-0.5">%</span></span>
      );
  };

  // ALWAYS SHOW MISSING VARS - Inject default if empty
  const effectiveMissingVars = missingVariables.length > 0 ? missingVariables : [
      {
        name: "Yếu tố ngoại cảnh (External Factors)",
        impact: "MEDIUM" as const,
        description: "Các biến động ngẫu nhiên từ môi trường chưa được mô hình hóa (Systemic Uncertainty).",
        recommendation: "Luôn chuẩn bị phương án dự phòng cho rủi ro không lường trước."
      },
      {
        name: "Dữ liệu lịch sử (Historical Variance)",
        impact: "LOW" as const,
        description: "Quá khứ không đảm bảo hoàn toàn cho tương lai.",
        recommendation: "Cập nhật dữ liệu mới thường xuyên."
      }
  ];

  return (
    <div className="space-y-6">
      
      {/* Data Quality Indicator */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-2">
        {/* Confidence Score */}
        <div className={`p-4 rounded-xl border flex items-center gap-4 ${getConfidenceColor(confidence)}`}>
          <div className="p-2 rounded-full bg-current bg-opacity-10">
            <Gauge className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider opacity-80 flex items-center gap-2">
                Độ tin cậy dữ liệu
                <span className="text-[10px] border border-current px-1.5 rounded opacity-80">
                    {getConfidenceLabel(confidence)}
                </span>
            </div>
            <div className="text-2xl font-bold">{confidence}%</div>
          </div>
        </div>

        {/* Assumptions */}
        {assumptions.length > 0 && (
          <div className="p-4 rounded-xl border border-slate-700 bg-slate-900/50">
            <div className="flex items-center gap-2 mb-2 text-slate-400">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-bold uppercase tracking-wider">Giả định thông minh (AI Assumptions)</span>
            </div>
            <ul className="space-y-1.5 max-h-24 overflow-y-auto custom-scrollbar">
              {assumptions.map((asm, idx) => (
                <li key={idx} className="text-xs text-slate-300 flex items-start gap-2">
                   <span className="block w-1 h-1 mt-1.5 rounded-full bg-indigo-500 flex-shrink-0"></span>
                   <span className="italic opacity-90">{asm}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Probability Disclaimer */}
      <ProbabilityDisclaimer />

      {/* Missing Variables / Sensitivity Analysis Panel (ALWAYS RENDERED) */}
      <div className="rounded-xl border border-orange-500/30 bg-orange-950/10 overflow-hidden mb-8">
           <div className="px-4 py-3 border-b border-orange-500/20 flex items-center gap-2 bg-orange-500/5">
              <FileWarning className="w-4 h-4 text-orange-400" />
              <h4 className="text-sm font-bold text-orange-300 uppercase tracking-wide">Phân tích Khoảng trống Dữ liệu & Độ nhạy (Sensitivity Analysis)</h4>
           </div>
           <div className="p-4">
              <p className="text-xs text-slate-400 mb-4 italic">
                Phân tích các biến số ảnh hưởng đến độ chính xác của dự đoán:
              </p>
              <div className="grid gap-3">
                {effectiveMissingVars.map((mv, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-3 rounded-lg bg-slate-900/50 border border-slate-800 hover:border-slate-700 transition-colors">
                     <div className={`
                        px-2 py-1 text-[10px] font-bold rounded border uppercase mt-0.5 flex-shrink-0 w-16 text-center
                        ${mv.impact === 'HIGH' ? 'text-red-400 bg-red-500/10 border-red-500/20' : 
                          mv.impact === 'MEDIUM' ? 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20' : 
                          'text-blue-400 bg-blue-500/10 border-blue-500/20'}
                     `}>
                        {mv.impact} Impact
                     </div>
                     <div className="flex-1">
                        <div className="text-sm font-bold text-slate-200">{mv.name}</div>
                        <div className="text-xs text-slate-400 mt-1 leading-relaxed">{mv.description}</div>
                        
                        {mv.recommendation && (
                          <div className="mt-2 flex items-start gap-1.5 text-xs text-indigo-300 bg-indigo-500/5 p-2 rounded border border-indigo-500/10">
                             <Lightbulb className="w-3 h-3 mt-0.5 flex-shrink-0" />
                             <span><strong className="font-semibold">Khuyến nghị:</strong> {mv.recommendation}</span>
                          </div>
                        )}
                     </div>
                  </div>
                ))}
              </div>
           </div>
        </div>

      {data.map((item, index) => {
        const isExpanded = expandedIndex === index;
        const probVal = item.probability ?? 0;
        const isHighProb = probVal >= 50;
        const isCopied = copiedIndex === index;
        const isError = item.probability === null;
        
        // Determine card style based on Validation Status
        let borderColor = 'border-slate-800/80';
        if (item.validation_status === 'FAIL') borderColor = 'border-red-500/50';
        else if (item.validation_status === 'WARN') borderColor = 'border-yellow-500/50';
        else if (isExpanded) borderColor = 'border-indigo-500/40';

        // Override border if NULL probability (Qualitative Mode) - use a neutral or info color
        if (isError && item.validation_status !== 'FAIL') {
             borderColor = 'border-slate-600/60';
        }

        const isAssumed = item.scientific_basis?.includes('(AI)') || item.methodology_rationale?.includes('assumption');

        return (
          <div 
            key={index} 
            className={`
              relative group rounded-2xl overflow-hidden transition-all duration-500 border
              ${borderColor}
              ${isExpanded 
                ? 'bg-slate-800/80 shadow-[0_0_30px_rgba(99,102,241,0.15)]' 
                : 'bg-[#0f1623]/80 hover:border-slate-600 hover:bg-slate-800'
              }
              backdrop-blur-sm
            `}
          >
            {/* Probability Bar Background */}
            <div 
               className={`absolute bottom-0 left-0 h-1 transition-all duration-1000 ${isExpanded ? 'opacity-0' : 'opacity-100'}`}
               style={{ 
                 width: `${Math.min(probVal, 100)}%`,
                 background: isError ? 'transparent' : `linear-gradient(90deg, transparent, ${isHighProb ? '#10b981' : '#6366f1'})` 
               }}
            />

            {/* Main Card Content */}
            <div className="p-6 cursor-pointer" onClick={() => toggleExpand(index)}>
              <div className="flex flex-col sm:flex-row gap-6">
                
                {/* Probability Badge (Left) */}
                <div className="flex items-center sm:flex-col sm:justify-start gap-3 sm:w-24 flex-shrink-0">
                   {isError ? (
                       <div className="relative flex items-center justify-center w-20 h-20 rounded-2xl font-mono font-bold text-xs border shadow-lg bg-slate-500/10 text-slate-300 border-slate-500/30">
                           {renderProbabilityValue(null)}
                       </div>
                   ) : (
                       <div className={`
                          relative flex items-center justify-center w-20 h-20 rounded-2xl font-mono font-bold text-lg border shadow-lg
                          ${isHighProb 
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 shadow-emerald-900/20' 
                            : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30 shadow-indigo-900/20'
                          }
                       `}>
                          {renderProbabilityValue(item.probability)}
                          
                          {/* Glowing Dot */}
                          <span className={`absolute -top-1 -right-1 w-3 h-3 rounded-full ${isHighProb ? 'bg-emerald-500' : 'bg-indigo-500'} shadow-[0_0_10px_currentColor]`}></span>
                       </div>
                   )}
                   <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 hidden sm:block text-center">
                     Xác suất
                   </span>
                </div>

                {/* Content (Right) */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-3 flex-wrap">
                     <div className="px-2.5 py-1 rounded bg-slate-950 border border-slate-700/50 text-xs font-medium text-slate-300 flex items-center gap-1.5 shadow-inner">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                        Scenario #{index + 1}
                     </div>
                     <div className="px-2.5 py-1 rounded bg-indigo-900/20 border border-indigo-500/20 text-xs font-medium text-indigo-300 flex items-center gap-1.5">
                        <FunctionSquare className="w-3 h-3" />
                        {item.scientific_basis}
                     </div>
                     {isAssumed && (
                        <div className="px-2.5 py-1 rounded bg-fuchsia-500/10 border border-fuchsia-500/20 text-xs font-bold text-fuchsia-300 flex items-center gap-1.5">
                           <Sparkles className="w-3 h-3" />
                           Assumed
                        </div>
                     )}
                     <ValidationBadge status={item.validation_status} />
                  </div>

                  <h4 className={`text-lg md:text-xl font-bold mb-3 leading-tight ${isHighProb ? 'text-white' : 'text-slate-200'}`}>
                    {item.scenario}
                  </h4>
                  
                  <p className="text-slate-400 text-sm leading-relaxed border-l-2 border-slate-700 pl-4">
                    {item.reasoning}
                  </p>
                </div>

                {/* Actions (Rightmost) */}
                <div className="flex items-center justify-center gap-2 sm:items-start">
                   <button 
                     onClick={(e) => handleCopy(e, item, index)}
                     className="p-2 rounded-full bg-slate-800 text-slate-500 hover:bg-slate-700 hover:text-slate-200 transition-all"
                     title="Copy result"
                   >
                     {isCopied ? <Check className="w-5 h-5 text-emerald-400" /> : <Copy className="w-5 h-5" />}
                   </button>
                   
                   <div className={`p-2 rounded-full transition-all duration-300 ${isExpanded ? 'bg-indigo-500/20 text-indigo-300 rotate-180' : 'bg-slate-800 text-slate-500 group-hover:bg-slate-700 group-hover:text-slate-300'}`}>
                      <ChevronDown className="w-5 h-5" />
                   </div>
                </div>
              </div>
            </div>

            {/* Expanded Technical Section */}
            <div className={`grid grid-rows-[0fr] transition-all duration-500 ease-in-out ${isExpanded ? 'grid-rows-[1fr]' : ''}`}>
              <div className="overflow-hidden">
                <div className="p-6 pt-0 animate-fade-in">
                  
                  {/* Validation Issues Panel */}
                  {renderValidationIssues(item.validation_issues)}

                  {/* Methodology Rationale */}
                  {item.methodology_rationale && (
                     <div className="mb-6 px-4 py-3 rounded bg-slate-900/50 border-l-2 border-indigo-500">
                        <div className="text-[10px] text-indigo-400 font-bold uppercase tracking-wide mb-1 flex items-center gap-2">
                           <Microscope className="w-3 h-3" />
                           Chi tiết Phương pháp luận (Methodology Rationale)
                        </div>
                        <p className="text-sm text-slate-300 italic leading-relaxed">"{item.methodology_rationale}"</p>
                     </div>
                  )}

                  {/* Enhanced Math Debug Panel */}
                  {item.math_debug && (
                    <div className="rounded-xl bg-[#0a0f18] border border-slate-800 shadow-xl overflow-hidden mt-4">
                      {/* Terminal Header */}
                      <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
                        <div className="flex items-center gap-2 text-slate-400">
                          <Terminal className="w-4 h-4 text-emerald-500" />
                          <span className="text-xs font-bold text-slate-300 uppercase tracking-widest">Phân tích & Công thức Toán học</span>
                        </div>
                        <div className="flex gap-1.5">
                           <div className="w-2.5 h-2.5 rounded-full bg-red-500/20"></div>
                           <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/20"></div>
                           <div className="w-2.5 h-2.5 rounded-full bg-green-500/20"></div>
                        </div>
                      </div>

                      <div className="p-5 font-mono text-sm space-y-6">
                        
                        {/* Formula Section */}
                        <div>
                           <label className="flex items-center gap-2 text-[10px] text-purple-400 uppercase font-bold mb-2 tracking-wider">
                              <Sigma className="w-3.5 h-3.5" /> 01. Công thức áp dụng (Applied Formula)
                           </label>
                           <div className="p-4 rounded-lg bg-[#0f1623] border border-purple-500/20 text-purple-100 shadow-inner overflow-x-auto">
                              <code className="text-sm font-bold">{item.math_debug.formula}</code>
                           </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Input Variables */}
                            <div>
                               <label className="flex items-center gap-2 text-[10px] text-amber-400 uppercase font-bold mb-2 tracking-wider">
                                 <Variable className="w-3.5 h-3.5" /> 02. Tham số đầu vào (Inputs)
                               </label>
                               <div className="bg-[#0f1623] rounded-lg p-3 border border-amber-500/10 h-full">
                                  {renderMathVariables(item.math_debug.variables)}
                               </div>
                            </div>

                            {/* Derivation Steps */}
                            <div>
                               <label className="flex items-center gap-2 text-[10px] text-blue-400 uppercase font-bold mb-2 tracking-wider">
                                 <Calculator className="w-3.5 h-3.5" /> 03. Các bước tính toán (Steps)
                               </label>
                               <div className="bg-[#0f1623] rounded-lg p-3 border border-blue-500/10 h-full max-h-60 overflow-y-auto custom-scrollbar">
                                  {renderMathSteps(item.math_debug.steps)}
                               </div>
                            </div>
                        </div>

                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default OutcomeList;
