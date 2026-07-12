
import React, { useState, useEffect } from 'react';
import { Sparkles, Sigma, AlertCircle, ExternalLink, ShieldCheck, BrainCircuit, Zap, History as HistoryIcon, ShieldAlert, Share2, RefreshCcw, Globe, ChevronDown } from 'lucide-react';
import { analyzeEventProbability } from './services/geminiService';
import { Outcome, LoadingState, PredictionCategory, CATEGORY_CONFIG, ContextInput, PredictionResult, MissingVariable, ValidationStatus } from './types';
import ProbabilityChart from './components/ProbabilityChart';
import OutcomeList from './components/OutcomeList';
import CategorySelector from './components/CategorySelector';
import AdvancedInput from './components/AdvancedInput';
import HistorySidebar from './components/HistorySidebar';
import ShareModal from './components/ShareModal';
import { RESOURCES } from './locales';

// --- GUARDRAIL UI TYPES & LOGIC ---

type GuardrailStatus = 'PASS' | 'WARNING' | 'FAIL';

const getGuardrailStatus = (
  reliability: number,
  outcomes: Outcome[],
  globalStatusFromService?: ValidationStatus
): GuardrailStatus => {
  if (outcomes.some(o => o.validation_status === 'FAIL')) return 'FAIL';
  if (reliability < 30) return 'FAIL';
  if (reliability < 60) return 'WARNING';
  if (globalStatusFromService === 'FAIL') return 'FAIL';
  return 'PASS';
};

const getGuardrailMessage = (status: GuardrailStatus, lang: 'vi' | 'en'): string => {
  const r = RESOURCES[lang].guardrail;
  switch (status) {
    case 'PASS': return r.pass.message;
    case 'WARNING': return r.warning.message;
    case 'FAIL': return r.fail.message;
  }
};

const GuardrailBadge: React.FC<{ status: GuardrailStatus, lang: 'vi' | 'en' }> = ({ status, lang }) => {
  const r = RESOURCES[lang].guardrail;
  const styleMap = {
    PASS: {
      label: r.pass.label,
      className: 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]',
      icon: ShieldCheck
    },
    WARNING: {
      label: r.warning.label,
      className: 'bg-blue-500/10 text-blue-300 border border-blue-500/40 shadow-[0_0_10px_rgba(59,130,246,0.2)]',
      icon: ShieldCheck
    },
    FAIL: {
      label: r.fail.label,
      className: 'bg-rose-500/10 text-rose-300 border border-rose-500/40 shadow-[0_0_10px_rgba(244,63,94,0.2)]',
      icon: ShieldAlert
    },
  };

  const s = styleMap[status];
  const Icon = s.icon;

  return (
    <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold tracking-wide ${s.className}`}>
      <Icon className="w-3.5 h-3.5" />
      <span>{r.realityCheck}</span>
      <span className="opacity-50">•</span>
      <span>{s.label}</span>
    </div>
  );
};


const App: React.FC = () => {
  // Load language from local storage or default to 'vi'
  const [lang, setLang] = useState<'vi' | 'en'>(() => {
    const saved = localStorage.getItem('app_lang');
    return (saved === 'en' || saved === 'vi') ? saved : 'vi';
  });

  const [category, setCategory] = useState<PredictionCategory>(PredictionCategory.GENERAL);
  const [loadingState, setLoadingState] = useState<LoadingState>(LoadingState.IDLE);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [groundingUrls, setGroundingUrls] = useState<{title: string, uri: string}[]>([]);
  const [verificationNote, setVerificationNote] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [validationWarning, setValidationWarning] = useState<string>('');
  
  const [confidenceScore, setConfidenceScore] = useState<number>(0);
  const [assumptions, setAssumptions] = useState<string[]>([]);
  const [missingVariables, setMissingVariables] = useState<MissingVariable[]>([]);
  const [globalStatus, setGlobalStatus] = useState<ValidationStatus>('PASS');

  const [history, setHistory] = useState<PredictionResult[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [currentEventTitle, setCurrentEventTitle] = useState<string>('');

  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  
  const t = RESOURCES[lang].app;

  // Persist language selection
  useEffect(() => {
    localStorage.setItem('app_lang', lang);
  }, [lang]);

  useEffect(() => {
    const savedHistory = localStorage.getItem('prediction_history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to load history", e);
      }
    }
  }, []);

  const saveToHistory = (result: PredictionResult) => {
    if (result.is_valid_context === false) return;

    const newEntry = {
      ...result,
      id: Date.now().toString(),
      timestamp: Date.now(),
      category: category
    };
    
    const updatedHistory = [newEntry, ...history].slice(20); 
    setHistory(updatedHistory);
    localStorage.setItem('prediction_history', JSON.stringify(updatedHistory));
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('prediction_history');
  };

  const handleHistorySelect = (item: PredictionResult) => {
    setCategory(item.category || PredictionCategory.GENERAL);
    setOutcomes(item.outcomes);
    setGroundingUrls(item.groundingUrls || []);
    setVerificationNote(item.verification_analysis || '');
    setConfidenceScore(item.confidence_score || 0);
    setAssumptions(item.assumptions || []);
    setMissingVariables(item.missing_variables || []);
    setGlobalStatus(item.global_validation_status || 'PASS');
    setCurrentEventTitle(item.originalEvent);
    setValidationWarning('');
    setLoadingState(LoadingState.SUCCESS);
  };

  const handleAnalyze = async (inputData: ContextInput) => {
    setLoadingState(LoadingState.LOADING);
    setErrorMessage('');
    setOutcomes([]);
    setGroundingUrls([]);
    setVerificationNote('');
    setValidationWarning('');
    setConfidenceScore(0);
    setAssumptions([]);
    setMissingVariables([]);
    setGlobalStatus('PASS');
    setCurrentEventTitle(inputData.event || 'Unknown Event');

    try {
      const results = await analyzeEventProbability(inputData, category, lang);
      
      if (results.is_valid_context === false) {
        setValidationWarning(results.validation_warning || "Dữ liệu đầu vào không khả thi.");
        setLoadingState(LoadingState.INVALID_INPUT);
        return;
      }

      setOutcomes(results.outcomes);
      setGroundingUrls(results.groundingUrls || []);
      setVerificationNote(results.verification_analysis || '');
      setConfidenceScore(results.confidence_score || 0);
      setAssumptions(results.assumptions || []);
      setMissingVariables(results.missing_variables || []);
      setGlobalStatus(results.global_validation_status || 'PASS');
      setLoadingState(LoadingState.SUCCESS);
      
      saveToHistory(results);
      
    } catch (error: any) {
      setLoadingState(LoadingState.ERROR);
      setErrorMessage(error.message || t.systemError);
    }
  };

  const handleCategorySelect = (cat: PredictionCategory) => {
    setCategory(cat);
    setOutcomes([]); 
    setLoadingState(LoadingState.IDLE);
    setGroundingUrls([]);
    setVerificationNote('');
    setCurrentEventTitle('');
    setValidationWarning('');
    setConfidenceScore(0);
    setAssumptions([]);
    setMissingVariables([]);
    setGlobalStatus('PASS');
  };

  const guardrailStatus = outcomes.length > 0 
    ? getGuardrailStatus(confidenceScore, outcomes, globalStatus)
    : 'PASS';

  return (
    <div className="min-h-screen bg-[#050b14] text-slate-200 selection:bg-cyan-500/30 selection:text-cyan-200 overflow-x-hidden font-sans">
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[20%] w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[120px] mix-blend-screen"></div>
        <div className="absolute bottom-[-10%] right-[-5%] w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[100px] mix-blend-screen"></div>
        <div className="absolute top-[40%] left-[-10%] w-[400px] h-[400px] bg-teal-600/5 rounded-full blur-[80px] mix-blend-screen"></div>
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.15]"></div>
      </div>

      <HistorySidebar 
        isOpen={isHistoryOpen} 
        onClose={() => setIsHistoryOpen(false)} 
        history={history}
        onSelect={handleHistorySelect}
        onClear={clearHistory}
        lang={lang}
      />

      <ShareModal 
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        event={currentEventTitle}
        outcomes={outcomes}
        category={category}
        confidence={confidenceScore}
        groundingUrls={groundingUrls}
        missingVariables={missingVariables}
        lang={lang}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        
        {/* Header Section */}
        <header className="flex flex-col md:flex-row justify-between items-center mb-12 relative gap-6 z-50">
          {/* Logo Area */}
          <div className="flex-1 w-full md:w-auto">
            <div className="inline-flex items-center gap-4 mb-2">
               <div className="p-2.5 bg-gradient-to-br from-indigo-600 to-blue-600 rounded-xl shadow-lg shadow-indigo-500/30">
                  <Sigma className="w-8 h-8 text-white" />
               </div>
               <div>
                  <h1 className="text-2xl md:text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-white via-indigo-100 to-indigo-200 tracking-tight">
                    {t.title}
                  </h1>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    <p className="text-[10px] text-slate-400 font-mono uppercase tracking-widest">{t.version}</p>
                  </div>
               </div>
            </div>
            <p className="mt-2 text-slate-400 text-sm max-w-md leading-relaxed">
               {t.subtitle}
            </p>
          </div>

          {/* Right Side Actions */}
          <div className="flex flex-wrap items-center gap-4 w-full md:w-auto justify-end">
             
             {/* Explicit Language Switcher */}
             <div className="flex p-1 bg-slate-900/80 backdrop-blur-md border border-slate-700 rounded-lg shadow-lg">
                <button
                  onClick={() => setLang('vi')}
                  className={`px-4 py-2 rounded-md text-xs font-bold transition-all duration-300 ${
                    lang === 'vi' 
                    ? 'bg-indigo-600 text-white shadow-md' 
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  Tiếng Việt
                </button>
                <button
                  onClick={() => setLang('en')}
                  className={`px-4 py-2 rounded-md text-xs font-bold transition-all duration-300 ${
                    lang === 'en' 
                    ? 'bg-indigo-600 text-white shadow-md' 
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  English
                </button>
             </div>

             <button 
                onClick={() => setIsHistoryOpen(true)}
                className="group relative px-5 py-2.5 rounded-xl bg-slate-900/50 border border-slate-700 hover:border-indigo-500/50 hover:bg-indigo-500/10 transition-all duration-300 flex items-center justify-center gap-2 shadow-lg whitespace-nowrap"
             >
                <HistoryIcon className="w-4 h-4 text-slate-400 group-hover:text-indigo-400" />
                <span className="text-sm font-medium text-slate-300 group-hover:text-white">{t.history}</span>
                {history.length > 0 && (
                <span className="absolute -top-2 -right-2 w-5 h-5 bg-indigo-500 rounded-full text-[10px] font-bold flex items-center justify-center text-white shadow-md animate-bounce">
                    {history.length}
                </span>
                )}
             </button>
          </div>
        </header>

        {/* Main Interactive Area */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
          
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-slate-900/40 backdrop-blur-md rounded-2xl border border-white/5 p-1 shadow-xl">
              <div className="px-4 py-3 border-b border-white/5 mb-2">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                  <BrainCircuit className="w-4 h-4" />
                  Model Configuration
                </h3>
              </div>
              <CategorySelector 
                selected={category} 
                onSelect={handleCategorySelect} 
                disabled={loadingState === LoadingState.LOADING}
                lang={lang}
              />
            </div>
          </div>

          <div className="lg:col-span-8">
             <AdvancedInput 
                category={category} 
                onAnalyze={handleAnalyze} 
                isLoading={loadingState === LoadingState.LOADING}
                lang={lang}
              />
          </div>
        </div>

        {/* Error Feedback */}
        {loadingState === LoadingState.ERROR && (
          <div className="max-w-2xl mx-auto mb-12 animate-fade-in">
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-center gap-4 text-red-200 shadow-[0_0_20px_rgba(239,68,68,0.1)]">
              <AlertCircle className="w-6 h-6 flex-shrink-0 text-red-400" />
              <div>
                <h4 className="font-bold text-sm text-red-400 uppercase">{t.systemError}</h4>
                <p className="text-sm mt-1 opacity-90">{errorMessage}</p>
                <button 
                  onClick={() => handleAnalyze({} as any)} 
                  className="mt-3 text-xs flex items-center gap-1.5 px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 rounded border border-red-500/20 transition-colors"
                >
                  <RefreshCcw className="w-3 h-3" />
                  {t.retry}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Logic Rejection Feedback */}
        {loadingState === LoadingState.INVALID_INPUT && (
          <div className="max-w-3xl mx-auto mb-12 animate-slide-up">
            <div className="relative overflow-hidden rounded-2xl bg-amber-950/20 border border-amber-500/30 p-8 shadow-[0_0_40px_rgba(245,158,11,0.1)]">
              <div className="flex flex-col md:flex-row gap-6 items-start">
                <div className="flex-shrink-0 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
                  <ShieldAlert className="w-10 h-10 text-amber-500" />
                </div>
                <div className="flex-1">
                   <div className="flex items-center gap-3 mb-3">
                      <h3 className="text-xl font-bold text-white">{RESOURCES[lang].guardrail.failedTitle}</h3>
                      <span className="bg-amber-500/20 text-amber-300 text-[10px] px-2 py-1 rounded border border-amber-500/20 font-mono uppercase tracking-wide">{RESOURCES[lang].guardrail.logicRejected}</span>
                   </div>
                   <p className="text-slate-300 leading-relaxed mb-4">
                     {RESOURCES[lang].guardrail.rejectionDesc}
                   </p>
                   
                   <div className="bg-black/30 rounded-xl p-4 border border-amber-500/10">
                     <h5 className="text-xs font-bold text-amber-400 uppercase tracking-widest mb-2">{RESOURCES[lang].guardrail.aiReason}</h5>
                     <p className="text-sm text-amber-100/80 font-mono">
                       "{validationWarning}"
                     </p>
                   </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Results Area */}
        {loadingState === LoadingState.SUCCESS && outcomes.length > 0 ? (
          <div className="animate-slide-up space-y-8">
            
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
               {currentEventTitle && (
                <div className="flex items-center gap-3 px-2">
                   <div className="w-1.5 h-8 bg-gradient-to-b from-indigo-400 to-purple-500 rounded-full"></div>
                   <h2 className="text-xl md:text-2xl font-bold text-white">
                     {RESOURCES[lang].outcome.resultHeader} <span className="text-indigo-200">"{currentEventTitle}"</span>
                   </h2>
                </div>
               )}
               
               <button 
                 onClick={() => setIsShareModalOpen(true)}
                 className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold text-sm shadow-lg hover:shadow-indigo-500/30 transition-all hover:scale-105"
               >
                 <Share2 className="w-4 h-4" />
                 {t.share}
               </button>
            </div>

            {/* Verification Header */}
            <div className={`relative overflow-hidden rounded-2xl border backdrop-blur-xl p-6 transition-all duration-500 ${
              guardrailStatus === 'FAIL' ? 'border-rose-500/20 bg-rose-950/10 shadow-[0_0_30px_rgba(244,63,94,0.05)]' :
              guardrailStatus === 'WARNING' ? 'border-blue-500/20 bg-blue-950/10 shadow-[0_0_30px_rgba(59,130,246,0.05)]' :
              'border-emerald-500/20 bg-emerald-950/10 shadow-[0_0_30px_rgba(16,185,129,0.05)]'
            }`}>
              <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
                 <ShieldCheck className={`w-32 h-32 ${
                    guardrailStatus === 'FAIL' ? 'text-rose-500' :
                    guardrailStatus === 'WARNING' ? 'text-blue-500' :
                    'text-emerald-500'
                 }`} />
              </div>
              <div className="relative z-10 flex gap-5 items-start">
                 <div className={`flex-shrink-0 p-3 rounded-full h-fit border ${
                    guardrailStatus === 'FAIL' ? 'bg-rose-500/10 border-rose-500/20' :
                    guardrailStatus === 'WARNING' ? 'bg-blue-500/10 border-blue-500/20' :
                    'bg-emerald-500/10 border-emerald-500/20'
                 }`}>
                    {guardrailStatus === 'FAIL' 
                      ? <ShieldAlert className="w-6 h-6 text-rose-400" />
                      : <ShieldCheck className={`w-6 h-6 ${guardrailStatus === 'WARNING' ? 'text-blue-400' : 'text-emerald-400'}`} />
                    }
                 </div>

                 <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                       <GuardrailBadge status={guardrailStatus} lang={lang} />
                    </div>
                    
                    <div className="text-sm text-slate-300 leading-relaxed space-y-3">
                       <p className={`font-medium ${
                          guardrailStatus === 'FAIL' ? 'text-rose-200' : 
                          guardrailStatus === 'WARNING' ? 'text-blue-200' : 
                          'text-emerald-100/90'
                       }`}>
                          {getGuardrailMessage(guardrailStatus, lang)}
                       </p>
                       
                       {verificationNote && (
                         <div className={`text-xs pt-3 mt-2 border-t flex flex-col gap-1 ${
                            guardrailStatus === 'FAIL' ? 'border-rose-500/20 text-rose-300/70' :
                            guardrailStatus === 'WARNING' ? 'border-blue-500/20 text-blue-300/70' :
                            'border-emerald-500/20 text-emerald-300/70'
                         }`}>
                            <span className="font-bold opacity-100 uppercase tracking-wide text-[10px]">{RESOURCES[lang].guardrail.aiReason}</span> 
                            <span className="font-mono">"{verificationNote}"</span>
                         </div>
                       )}
                    </div>
                 </div>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
              <div className="xl:col-span-5 order-2 xl:order-1">
                <div className="sticky top-8 space-y-6">
                  <ProbabilityChart data={outcomes} />
                  
                  <div className="bg-slate-900/50 backdrop-blur border border-indigo-500/10 rounded-xl p-5 shadow-lg">
                     <h5 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                       <Zap className="w-3 h-3 text-yellow-400" />
                       {RESOURCES[lang].outcome.activeSources}
                     </h5>
                     
                     {groundingUrls.length > 0 ? (
                        <div className="space-y-2">
                          {groundingUrls.map((url, idx) => (
                            <a 
                              key={idx}
                              href={url.uri} 
                              target="_blank" 
                              rel="noreferrer" 
                              className="group flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800/80 transition-colors border border-transparent hover:border-slate-700/50"
                            >
                              <div className="w-6 h-6 rounded bg-blue-500/10 flex items-center justify-center flex-shrink-0">
                                <ExternalLink className="w-3 h-3 text-blue-400" />
                              </div>
                              <span className="text-xs text-slate-300 group-hover:text-blue-300 truncate transition-colors font-medium">
                                {url.title}
                              </span>
                            </a>
                          ))}
                        </div>
                     ) : (
                       <p className="text-xs text-slate-500 italic">{RESOURCES[lang].outcome.internalModel}</p>
                     )}
                  </div>
                </div>
              </div>

              <div className="xl:col-span-7 order-1 xl:order-2">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-bold text-white">{RESOURCES[lang].outcome.detailAnalysis}</h3>
                  <div className="bg-slate-800/80 backdrop-blur px-4 py-2 rounded-full border border-slate-700/50 text-xs font-mono text-indigo-300 shadow-sm">
                    {RESOURCES[lang].outcome.mode}: {RESOURCES[lang].categories[category].label}
                  </div>
                </div>
                <OutcomeList 
                  data={outcomes} 
                  confidence={confidenceScore} 
                  assumptions={assumptions} 
                  missingVariables={missingVariables}
                  lang={lang}
                />
              </div>
            </div>
          </div>
        ) : (
          loadingState === LoadingState.SUCCESS && outcomes.length === 0 && (
            <div className="mt-16 text-center animate-fade-in">
               <div className="inline-block p-6 rounded-full bg-slate-800/50 mb-4 border border-slate-700">
                  <BrainCircuit className="w-16 h-16 text-slate-500" />
               </div>
               <h3 className="text-lg font-bold text-slate-300 mb-2">{t.noModelFound}</h3>
               <p className="text-slate-400 text-sm max-w-md mx-auto leading-relaxed">
                 {t.noModelDesc}
               </p>
            </div>
          )
        )}

        {loadingState === LoadingState.IDLE && (
          <div className="mt-16 text-center opacity-20 pointer-events-none">
             <div className="inline-block p-6 rounded-full bg-slate-800/50 mb-4">
                <BrainCircuit className="w-16 h-16 text-slate-400" />
             </div>
             <p className="text-sm font-mono tracking-widest text-slate-500 uppercase">{t.systemStandby}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
