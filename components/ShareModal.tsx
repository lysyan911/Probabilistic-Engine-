
import React, { useRef, useState } from 'react';
import { Download, X, AlertTriangle, Atom, Sigma, Database, ShieldCheck, Microscope } from 'lucide-react';
import { Outcome, PredictionCategory, MissingVariable } from '../types';
import html2canvas from 'html2canvas';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: string;
  outcomes: Outcome[];
  category: PredictionCategory;
  confidence: number;
  groundingUrls?: { title: string; uri: string }[];
  missingVariables?: MissingVariable[]; // New prop
}

const TRANSLATIONS = {
  vi: {
    title: "Chia sẻ Kết quả",
    desc: "Tải xuống ảnh định dạng Story (9:16) để chia sẻ lên Mạng xã hội.",
    download: "Tải ảnh xuống",
    processing: "Đang xử lý...",
    headerSubtitle: "PROBABILISTIC ENGINE V2.5",
    reliabilityLabel: "ĐỘ TIN CẬY",
    scenariosHeader: "KỊCH BẢN DỰ BÁO",
    scientificHeader: "CƠ SỞ KHOA HỌC & THUẬT TOÁN",
    gapHeader: "PHÂN TÍCH KHOẢNG TRỐNG DỮ LIỆU",
    sourceLabel: "Data",
    modelTypeLabel: "Model",
    formulaLabel: "Formula",
    footer: "AI Analysis • Evidence-Based Probability • Non-Gambling Advice"
  },
  en: {
    title: "Share Result",
    desc: "Download Story format (9:16) image to share on Social Media.",
    download: "Download Image",
    processing: "Processing...",
    headerSubtitle: "PROBABILISTIC ENGINE V2.5",
    reliabilityLabel: "RELIABILITY",
    scenariosHeader: "FORECAST SCENARIOS",
    scientificHeader: "SCIENTIFIC BASIS & ALGORITHM",
    gapHeader: "SENSITIVITY & DATA GAPS",
    sourceLabel: "Data",
    modelTypeLabel: "Model",
    formulaLabel: "Formula",
    footer: "AI Analysis • Evidence-Based Probability • Non-Gambling Advice"
  }
};

const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose, event, outcomes, category, confidence, groundingUrls = [], missingVariables = [] }) => {
  const storyRef = useRef<HTMLDivElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [lang, setLang] = useState<'vi' | 'en'>('vi');

  if (!isOpen) return null;

  const handleDownload = async () => {
    if (!storyRef.current) return;
    setIsGenerating(true);
    try {
      const canvas = await html2canvas(storyRef.current, {
        scale: 2, 
        backgroundColor: '#0f172a',
        useCORS: true,
        logging: false,
      });
      
      const image = canvas.toDataURL("image/png");
      const link = document.createElement('a');
      link.href = image;
      link.download = `prob-story-${Date.now()}.png`;
      link.click();
    } catch (error) {
      console.error("Failed to generate image", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const t = TRANSLATIONS[lang];
  
  const primaryOutcome = outcomes[0];
  
  // Formula Extraction
  let formulaDisplay = "f(x)";
  if (primaryOutcome?.math_debug?.formula) {
    // Truncate if too long
    formulaDisplay = primaryOutcome.math_debug.formula.length > 40 
      ? primaryOutcome.math_debug.formula.substring(0, 38) + "..." 
      : primaryOutcome.math_debug.formula;
  }

  // Model Name
  let modelDisplay = primaryOutcome?.scientific_basis || "Stochastic Model";

  // Sources Extraction
  let sourcesDisplay = "Internal Knowledge Base";
  if (groundingUrls && groundingUrls.length > 0) {
    const domains = groundingUrls.slice(0, 2).map(u => {
      try { return new URL(u.uri).hostname.replace('www.', ''); } catch (e) { return 'Web Data'; }
    });
    sourcesDisplay = domains.join(', ') + (groundingUrls.length > 2 ? '...' : '');
  }

  // Top Missing Variables (Limit to 2)
  const topMissingVars = missingVariables.slice(0, 2);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 overflow-y-auto">
      <div className="bg-[#0f172a] rounded-2xl w-full max-w-5xl flex flex-col md:flex-row overflow-hidden border border-slate-700 shadow-2xl h-[90vh] max-h-[900px]">
        
        {/* Left Side: Controls */}
        <div className="p-8 flex-1 flex flex-col justify-center items-start space-y-8 bg-slate-900 border-r border-slate-800">
          <div>
            <h3 className="text-2xl font-bold text-white mb-2">{t.title}</h3>
            <p className="text-slate-400 text-sm leading-relaxed">{t.desc}</p>
          </div>

          <div className="w-full bg-slate-800 p-1.5 rounded-xl flex border border-slate-700">
            <button
              onClick={() => setLang('vi')}
              className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${lang === 'vi' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Tiếng Việt
            </button>
            <button
              onClick={() => setLang('en')}
              className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${lang === 'en' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-200'}`}
            >
              English
            </button>
          </div>

          <div className="flex flex-col gap-3 w-full">
            <button 
              onClick={handleDownload}
              disabled={isGenerating}
              className="w-full flex items-center justify-center gap-3 py-4 px-6 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-indigo-500/20 text-lg"
            >
              {isGenerating ? (
                <span className="animate-pulse">{t.processing}</span>
              ) : (
                <>
                  <Download className="w-6 h-6" />
                  {t.download}
                </>
              )}
            </button>
            <button 
              onClick={onClose}
              className="w-full py-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors font-medium flex items-center justify-center gap-2"
            >
              <X className="w-5 h-5" />
              Close
            </button>
          </div>
        </div>

        {/* Right Side: Canvas Container */}
        <div className="relative bg-[#050b14] p-10 flex justify-center items-center overflow-auto flex-1">
           
           {/* THE STORY CANVAS (9:16 Ratio) - 400px x 711px */}
           <div 
             ref={storyRef}
             className="relative w-[400px] h-[711px] flex-shrink-0 bg-[#0b101b] overflow-hidden shadow-2xl flex flex-col font-sans select-none"
           >
              {/* Background Assets */}
              <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.08] pointer-events-none z-0"></div>
              <div className="absolute top-[-15%] right-[-30%] w-[500px] h-[500px] bg-indigo-600/20 rounded-full blur-[120px]"></div>
              <div className="absolute bottom-[-10%] left-[-20%] w-[400px] h-[400px] bg-teal-600/10 rounded-full blur-[100px]"></div>
              
              {/* 1. HEADER */}
              <div className="relative z-10 p-6 pb-2">
                 <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-white/10 rounded-lg">
                            <Atom className="w-4 h-4 text-indigo-400" />
                        </div>
                        <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                            {t.headerSubtitle}
                        </span>
                    </div>
                    {/* Reliability Badge */}
                    <div className={`
                        flex items-center gap-2 px-3 py-1 rounded-full border backdrop-blur-md
                        ${confidence >= 80 ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 
                          confidence >= 50 ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400' :
                          'bg-red-500/10 border-red-500/30 text-red-400'}
                    `}>
                        <ShieldCheck className="w-3 h-3" />
                        <span className="text-[10px] font-bold tracking-wider">{t.reliabilityLabel} {confidence}%</span>
                    </div>
                 </div>
                 
                 <h1 className="text-2xl font-bold text-white leading-tight mb-2 line-clamp-3">
                   {event}
                 </h1>
                 <div className="w-12 h-1 bg-gradient-to-r from-indigo-500 to-teal-400 rounded-full"></div>
              </div>

              {/* 2. SCENARIOS (Visual Bars) */}
              <div className="relative z-10 px-6 py-4">
                 <h2 className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <div className="w-1 h-1 rounded-full bg-slate-500"></div> {t.scenariosHeader}
                 </h2>
                 <div className="space-y-3">
                    {outcomes.slice(0, 3).map((item, idx) => {
                       const isTop = idx === 0;
                       return (
                           <div key={idx} className="relative">
                               <div className="flex justify-between items-end mb-1">
                                   <span className={`text-xs font-medium leading-none truncate max-w-[75%] ${isTop ? 'text-white' : 'text-slate-400'}`}>
                                       {item.scenario}
                                   </span>
                                   <span className={`text-lg font-bold leading-none ${isTop ? 'text-indigo-400' : 'text-slate-500'}`}>
                                       {Math.round(item.probability ?? 0)}%
                                   </span>
                               </div>
                               <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                                   <div 
                                      className={`h-full rounded-full ${isTop ? 'bg-gradient-to-r from-indigo-500 to-purple-500' : 'bg-slate-600'}`}
                                      style={{ width: `${Math.min(item.probability ?? 0, 100)}%` }}
                                   ></div>
                               </div>
                           </div>
                       );
                    })}
                 </div>
              </div>

              {/* 3. SCIENTIFIC BASIS (Highlighted Box) */}
              <div className="relative z-10 px-6 py-2">
                 <div className="bg-slate-900/60 border border-indigo-500/30 rounded-xl p-4 backdrop-blur-md relative overflow-hidden">
                    {/* Decorative Corner */}
                    <div className="absolute top-0 right-0 w-8 h-8 bg-indigo-500/10 rounded-bl-xl border-b border-l border-indigo-500/20 flex items-center justify-center">
                        <Microscope className="w-4 h-4 text-indigo-400 opacity-70" />
                    </div>

                    <h2 className="text-[9px] font-bold text-indigo-300 uppercase tracking-widest mb-3 flex items-center gap-2">
                       <Sigma className="w-3 h-3" /> {t.scientificHeader}
                    </h2>

                    <div className="grid grid-cols-2 gap-y-3 gap-x-2">
                        <div className="col-span-2">
                            <span className="text-[8px] text-slate-500 uppercase font-bold block mb-0.5">{t.modelTypeLabel}</span>
                            <span className="text-xs text-white font-mono bg-indigo-950/50 px-2 py-1 rounded border border-indigo-500/20 block truncate">
                                {modelDisplay}
                            </span>
                        </div>
                        <div className="col-span-2">
                            <span className="text-[8px] text-slate-500 uppercase font-bold block mb-0.5">{t.formulaLabel}</span>
                            <code className="text-[10px] text-indigo-200 font-mono block bg-black/20 px-2 py-1 rounded border border-slate-700/50 truncate">
                                {formulaDisplay}
                            </code>
                        </div>
                        <div className="col-span-2 border-t border-slate-700/50 pt-2 mt-1">
                             <div className="flex items-center gap-2">
                                <Database className="w-3 h-3 text-emerald-500" />
                                <span className="text-[10px] text-slate-400">
                                    {t.sourceLabel}: <span className="text-emerald-400 font-medium">{sourcesDisplay}</span>
                                </span>
                             </div>
                        </div>
                    </div>
                 </div>
              </div>

              {/* 4. SENSITIVITY / GAP ANALYSIS (Warning Box) */}
              <div className="relative z-10 px-6 py-3 flex-1">
                 <h2 className="text-[9px] font-bold text-amber-500/80 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <AlertTriangle className="w-3 h-3" /> {t.gapHeader}
                 </h2>
                 
                 {topMissingVars.length > 0 ? (
                     <div className="space-y-2">
                         {topMissingVars.map((mv, i) => (
                             <div key={i} className="flex items-start gap-2.5 p-2 rounded-lg bg-amber-500/5 border border-amber-500/10">
                                 <div className="w-1 h-8 bg-amber-500/40 rounded-full flex-shrink-0 mt-0.5"></div>
                                 <div className="min-w-0">
                                     <div className="text-[10px] font-bold text-amber-200 uppercase truncate">
                                         {mv.name}
                                     </div>
                                     <div className="text-[9px] text-amber-100/60 leading-tight line-clamp-2">
                                         {mv.description}
                                     </div>
                                 </div>
                             </div>
                         ))}
                     </div>
                 ) : (
                     <div className="text-[10px] text-slate-500 italic p-2 border border-dashed border-slate-700 rounded text-center">
                         Hệ thống không phát hiện khoảng trống dữ liệu lớn.
                     </div>
                 )}
              </div>

              {/* FOOTER */}
              <div className="relative z-10 p-4 border-t border-slate-800 bg-[#050b14] text-center mt-auto">
                 <p className="text-[8px] text-slate-500 font-medium uppercase tracking-wider">
                    {t.footer}
                 </p>
              </div>

           </div>
        </div>

      </div>
    </div>
  );
};

export default ShareModal;
