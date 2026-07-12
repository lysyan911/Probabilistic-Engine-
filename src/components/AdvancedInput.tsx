
import React, { useState, useEffect } from 'react';
import { PredictionCategory, ContextInput, InvestmentPhase, RiskTolerance, ChanceGameType } from '../types';
import { MapPin, Clock, CloudRain, Search, PlayCircle, TrendingUp, Swords, Dices, Coins, Calculator, ChevronRight, Fingerprint, Users, DollarSign, Target, Banknote, CalendarRange, Plus, Trash2, CalendarClock, Activity, Hourglass, ShieldAlert, Receipt, Info, Flag, ClipboardList, Trophy, Ticket, Percent, ShieldCheck, Gift } from 'lucide-react';
import Spinner from './Spinner';
import { RESOURCES } from '../locales';

interface AdvancedInputProps {
  category: PredictionCategory;
  onAnalyze: (data: ContextInput) => void;
  isLoading: boolean;
  lang: 'vi' | 'en';
}

const CURRENCIES = ['USD', 'VND', 'AUD', 'EUR', 'GBP', 'JPY', 'CAD', 'SGD'];

const MATCH_TYPES = [
  "Friendly / Giao hữu",
  "League match / Vòng bảng",
  "Knock-out / Loại trực tiếp",
  "Semi-Final / Final",
  "Play-off / Tie",
  "Bo1 (Best of 1 - eSports)",
  "Bo3 / Bo5 (Best of 3/5 - eSports & tennis)",
  "Other"
];

// Updated InputField with Tooltip support
const InputField = ({ icon: Icon, tooltip, ...props }: any) => (
  <div className="relative group">
    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
      <Icon className="h-5 w-5 text-slate-500 group-focus-within:text-indigo-400 transition-colors duration-300" />
    </div>
    <input
      {...props}
      className="block w-full pl-12 pr-10 py-4 bg-[#0f1623] border border-slate-700/50 rounded-xl text-slate-200 placeholder-slate-500 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-300 outline-none shadow-inner"
    />
    
    <div className="absolute inset-y-0 right-0 pr-3 flex items-center group/tooltip">
       <Info className="w-4 h-4 text-slate-600 hover:text-indigo-400 cursor-help transition-colors" />
       
       <div className="absolute bottom-full right-0 mb-2 w-64 p-3 bg-slate-800 border border-slate-700 rounded-lg shadow-xl opacity-0 invisible group-hover/tooltip:opacity-100 group-hover/tooltip:visible transition-all duration-200 z-20 pointer-events-none transform translate-y-2 group-hover/tooltip:translate-y-0">
          <p className="text-xs text-slate-300 leading-snug">
            {tooltip}
          </p>
          <div className="absolute bottom-[-4px] right-4 w-2 h-2 bg-slate-800 border-b border-r border-slate-700 rotate-45"></div>
       </div>
    </div>

    <div className="absolute inset-0 rounded-xl ring-1 ring-white/5 pointer-events-none group-hover:ring-white/10 transition-all"></div>
  </div>
);

const AdvancedInput: React.FC<AdvancedInputProps> = ({ category, onAnalyze, isLoading, lang }) => {
  const [inputData, setInputData] = useState<ContextInput>({
    event: '',
    location: '',
    time: '',
    timeHorizon: '',
    exposureFrequency: '',
    conditions: '',
    entityA: '',
    entityB: '',
    recentForm: '',
    matchImportance: '',
    budget: '',
    volume: '',
    currentPrice: '',
    targetPrice: '',
    currency: 'USD',
    investmentPhases: [],
    riskTolerance: undefined,
    feesAndTaxes: '',
    chanceType: 'LOTTERY',
    dropRate: '',
    pityLimit: '',
    totalPool: '',
    totalWinners: '',
  });

  const [newPhase, setNewPhase] = useState<InvestmentPhase>({
    amount: '',
    frequency: 'monthly',
    period: ''
  });

  const t = RESOURCES[lang].input;

  const RISK_OPTIONS: { value: RiskTolerance; label: string }[] = [
    { value: 'VERY_LOW', label: t.options.risk.VERY_LOW },
    { value: 'LOW', label: t.options.risk.LOW },
    { value: 'MEDIUM', label: t.options.risk.MEDIUM },
    { value: 'HIGH', label: t.options.risk.HIGH },
    { value: 'VERY_HIGH', label: t.options.risk.VERY_HIGH },
  ];

  const CHANCE_GAME_TYPES: { value: ChanceGameType; label: string; icon: any }[] = [
    { value: 'LOTTERY', label: t.options.chance.LOTTERY, icon: Ticket },
    { value: 'GACHA', label: t.options.chance.GACHA, icon: Dices },
    { value: 'RAFFLE', label: t.options.chance.RAFFLE, icon: Gift },
  ];

  const VariableInfoNote = () => (
    <div className="mb-6 p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex gap-3">
      <div className="mt-0.5">
        <Info className="w-5 h-5 text-indigo-400" />
      </div>
      <div>
        <h4 className="text-sm font-bold text-indigo-300 mb-1">{t.variableNoteTitle}</h4>
        <div className="text-xs text-slate-300 leading-relaxed space-y-1">
          <p>{t.variableNoteDesc}</p>
        </div>
      </div>
    </div>
  );

  useEffect(() => {
    setInputData(prev => ({
      event: prev.event,
      location: '',
      time: '',
      timeHorizon: '',
      exposureFrequency: '',
      conditions: '',
      entityA: '',
      entityB: '',
      recentForm: '',
      matchImportance: '',
      budget: '',
      volume: '',
      currentPrice: '',
      targetPrice: '',
      currency: 'USD',
      investmentPhases: [],
      riskTolerance: undefined,
      feesAndTaxes: '',
      chanceType: 'LOTTERY',
      dropRate: '',
      pityLimit: '',
      totalPool: '',
      totalWinners: '',
    }));
    setNewPhase({ amount: '', frequency: 'monthly', period: '' });
  }, [category]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputData.event && !inputData.entityA) return;
    onAnalyze(inputData);
  };

  const handleChange = (field: keyof ContextInput, value: string) => {
    setInputData(prev => ({ ...prev, [field]: value }));
  };

  const addPhase = () => {
    if (!newPhase.amount || !newPhase.period) return;
    setInputData(prev => ({
      ...prev,
      investmentPhases: [...(prev.investmentPhases || []), { ...newPhase }]
    }));
    setNewPhase({ amount: '', frequency: 'monthly', period: '' });
  };

  const removePhase = (index: number) => {
    setInputData(prev => ({
      ...prev,
      investmentPhases: (prev.investmentPhases || []).filter((_, i) => i !== index)
    }));
  };

  const renderFields = () => {
    switch (category) {
      case PredictionCategory.PERSONAL:
        return (
          <div className="space-y-4">
            <InputField disabled={isLoading} icon={Search} type="text" placeholder={t.placeholders.event} value={inputData.event} onChange={(e: any) => handleChange('event', e.target.value)} tooltip={t.variableNoteDesc} />
            <InputField disabled={isLoading} icon={Fingerprint} type="text" placeholder={t.placeholders.entityA} value={inputData.entityA} onChange={(e: any) => handleChange('entityA', e.target.value)} tooltip={t.variableNoteDesc} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InputField disabled={isLoading} icon={Users} type="text" placeholder={t.placeholders.conditions} value={inputData.conditions} onChange={(e: any) => handleChange('conditions', e.target.value)} tooltip={t.variableNoteDesc} />
              <InputField disabled={isLoading} icon={MapPin} type="text" placeholder={t.placeholders.location} value={inputData.location} onChange={(e: any) => handleChange('location', e.target.value)} tooltip={t.variableNoteDesc} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <InputField 
                  disabled={isLoading} 
                  icon={CalendarClock} 
                  type="text" 
                  placeholder={t.placeholders.timeHorizon} 
                  value={inputData.timeHorizon} 
                  onChange={(e: any) => handleChange('timeHorizon', e.target.value)} 
                  tooltip={t.variableNoteDesc}
               />
               <div className="relative">
                 <InputField 
                    disabled={isLoading} 
                    icon={Activity} 
                    type="text" 
                    placeholder={t.placeholders.exposureFrequency} 
                    value={inputData.exposureFrequency} 
                    onChange={(e: any) => handleChange('exposureFrequency', e.target.value)} 
                    tooltip={t.variableNoteDesc}
                 />
                 <span className="absolute right-12 top-4 text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700 pointer-events-none">{t.labels.optional}</span>
               </div>
            </div>
          </div>
        );

      case PredictionCategory.GENERAL:
        return (
          <div className="space-y-4">
            <InputField 
              disabled={isLoading} 
              icon={Search} 
              type="text" 
              placeholder={t.placeholders.event} 
              value={inputData.event} 
              onChange={(e: any) => handleChange('event', e.target.value)} 
              tooltip={t.variableNoteDesc}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InputField 
                disabled={isLoading} 
                icon={MapPin} 
                type="text" 
                placeholder={t.placeholders.location} 
                value={inputData.location} 
                onChange={(e: any) => handleChange('location', e.target.value)} 
                tooltip={t.variableNoteDesc}
              />
              <InputField 
                disabled={isLoading} 
                icon={Clock} 
                type="text" 
                placeholder={t.placeholders.time} 
                value={inputData.time} 
                onChange={(e: any) => handleChange('time', e.target.value)} 
                tooltip={t.variableNoteDesc}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <InputField 
                  disabled={isLoading} 
                  icon={Hourglass} 
                  type="text" 
                  placeholder={t.placeholders.timeHorizon} 
                  value={inputData.timeHorizon} 
                  onChange={(e: any) => handleChange('timeHorizon', e.target.value)} 
                  tooltip={t.variableNoteDesc}
               />
               <InputField 
                  disabled={isLoading} 
                  icon={CloudRain} 
                  type="text" 
                  placeholder={t.placeholders.conditions} 
                  value={inputData.conditions} 
                  onChange={(e: any) => handleChange('conditions', e.target.value)} 
                  tooltip={t.variableNoteDesc}
               />
            </div>
          </div>
        );

      case PredictionCategory.SPORTS:
        return (
          <div className="space-y-4">
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative">
                <InputField 
                  disabled={isLoading} 
                  icon={Swords} 
                  type="text" 
                  placeholder={t.placeholders.entityA} 
                  value={inputData.entityA} 
                  onChange={(e: any) => handleChange('entityA', e.target.value)} 
                  tooltip={t.variableNoteDesc}
                />
                <InputField 
                  disabled={isLoading} 
                  icon={Swords} 
                  type="text" 
                  placeholder={t.placeholders.entityB} 
                  value={inputData.entityB} 
                  onChange={(e: any) => handleChange('entityB', e.target.value)} 
                  tooltip={t.variableNoteDesc}
                />
             </div>

             <div className="mt-2">
                <InputField 
                  disabled={isLoading} 
                  icon={Search} 
                  type="text" 
                  placeholder={t.placeholders.event} 
                  value={inputData.event} 
                  onChange={(e: any) => handleChange('event', e.target.value)} 
                  tooltip={t.variableNoteDesc}
                />
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <InputField 
                 disabled={isLoading} 
                 icon={ClipboardList} 
                 type="text" 
                 placeholder={t.placeholders.recentForm} 
                 value={inputData.recentForm} 
                 onChange={(e: any) => handleChange('recentForm', e.target.value)} 
                 tooltip={t.variableNoteDesc}
               />

               <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
                   <Flag className="h-5 w-5 text-slate-500 group-focus-within:text-indigo-400" />
                </div>
                <select
                   value={inputData.matchImportance || ''}
                   onChange={(e) => handleChange('matchImportance', e.target.value)}
                   disabled={isLoading}
                   className="block w-full pl-12 pr-10 py-4 bg-[#0f1623] border border-slate-700/50 rounded-xl text-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-300 outline-none shadow-inner appearance-none cursor-pointer hover:bg-slate-900"
                >
                   <option value="" disabled>{t.placeholders.matchImportance}</option>
                   {MATCH_TYPES.map(type => (
                     <option key={type} value={type}>{type}</option>
                   ))}
                </select>
                
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center group/tooltip z-20 pointer-events-auto">
                   <Info className="w-4 h-4 text-slate-600 hover:text-indigo-400 cursor-help transition-colors" />
                   <div className="absolute bottom-full right-0 mb-2 w-64 p-3 bg-slate-800 border border-slate-700 rounded-lg shadow-xl opacity-0 invisible group-hover/tooltip:opacity-100 group-hover/tooltip:visible transition-all duration-200 z-30 pointer-events-none transform translate-y-2 group-hover/tooltip:translate-y-0">
                      <p className="text-xs text-slate-300 leading-snug">
                        {t.variableNoteDesc}
                      </p>
                      <div className="absolute bottom-[-4px] right-4 w-2 h-2 bg-slate-800 border-b border-r border-slate-700 rotate-45"></div>
                   </div>
                   <div className="absolute inset-y-0 right-8 flex items-center pointer-events-none text-slate-500 pr-2">
                    <svg className="h-4 w-4 fill-current" viewBox="0 0 20 20"><path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" /></svg>
                   </div>
                </div>
                <div className="absolute inset-0 rounded-xl ring-1 ring-white/5 pointer-events-none group-hover:ring-white/10 transition-all"></div>
               </div>
             </div>

             <InputField 
                disabled={isLoading} 
                icon={CloudRain} 
                type="text" 
                placeholder={t.placeholders.conditions} 
                value={inputData.conditions} 
                onChange={(e: any) => handleChange('conditions', e.target.value)} 
                tooltip={t.variableNoteDesc}
             />
          </div>
        );

      case PredictionCategory.FINANCE:
        return (
          <div className="space-y-4">
            <div className="flex gap-4">
               <div className="flex-1">
                 <InputField disabled={isLoading} icon={TrendingUp} type="text" placeholder={t.placeholders.event} value={inputData.event} onChange={(e: any) => handleChange('event', e.target.value)} tooltip={t.variableNoteDesc} />
               </div>
               <div className="w-32 relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                    <Banknote className="h-5 w-5 text-indigo-400" />
                  </div>
                  <select 
                    value={inputData.currency} 
                    onChange={(e) => handleChange('currency', e.target.value)}
                    disabled={isLoading}
                    className="block w-full pl-10 pr-8 py-4 bg-[#0f1623] border border-slate-700/50 rounded-xl text-indigo-300 font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-300 outline-none shadow-inner appearance-none cursor-pointer hover:bg-slate-900"
                  >
                    {CURRENCIES.map(curr => (
                      <option key={curr} value={curr}>{curr}</option>
                    ))}
                  </select>
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-500">
                    <svg className="h-4 w-4 fill-current" viewBox="0 0 20 20"><path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" /></svg>
                  </div>
               </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative">
                 <InputField disabled={isLoading} icon={DollarSign} type="text" placeholder={t.placeholders.currentPrice} value={inputData.currentPrice} onChange={(e: any) => handleChange('currentPrice', e.target.value)} tooltip={t.variableNoteDesc} />
                 <span className="absolute right-12 top-4 text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700 pointer-events-none">{t.labels.lumpSum}</span>
              </div>
              <div className="relative">
                 <InputField disabled={isLoading} icon={Target} type="text" placeholder={t.placeholders.targetPrice} value={inputData.targetPrice} onChange={(e: any) => handleChange('targetPrice', e.target.value)} tooltip={t.variableNoteDesc} />
                 <span className="absolute right-12 top-4 text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700 pointer-events-none">{t.labels.goal}</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-700/50 bg-[#0b101b]/50 p-4">
              <div className="flex items-center gap-2 mb-3 text-sm font-bold text-slate-300">
                <CalendarRange className="w-4 h-4 text-indigo-400" />
                Invest Phases (DCA)
              </div>
              
              <div className="space-y-3 mb-4">
                {(inputData.investmentPhases || []).map((phase, idx) => (
                  <div key={idx} className="flex items-center gap-3 bg-slate-800/50 p-2 rounded-lg border border-slate-700 animate-fade-in">
                    <div className="flex-1 text-sm text-slate-300">
                      <span className="text-indigo-300 font-bold">+{phase.amount} {inputData.currency}</span>/{phase.frequency === 'monthly' ? 'mo' : 'yr'}
                      <span className="mx-2 text-slate-500">|</span>
                      Period: <span className="text-white">{phase.period}</span>
                    </div>
                    <button 
                      type="button"
                      onClick={() => removePhase(idx)}
                      className="p-1.5 hover:bg-red-500/20 hover:text-red-400 text-slate-500 rounded transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                
                {(!inputData.investmentPhases || inputData.investmentPhases.length === 0) && (
                  <div className="text-center py-4 text-xs text-slate-500 italic border border-dashed border-slate-800 rounded-lg">
                    No phases added.
                  </div>
                )}
              </div>

              <div className="flex gap-2 items-center">
                <div className="flex-1">
                   <input 
                      type="text"
                      placeholder="Amount"
                      value={newPhase.amount}
                      onChange={(e) => setNewPhase({...newPhase, amount: e.target.value})}
                      className="w-full bg-[#0f1623] border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:border-indigo-500 outline-none"
                   />
                </div>
                <div className="w-24">
                  <select
                    value={newPhase.frequency}
                    onChange={(e) => setNewPhase({...newPhase, frequency: e.target.value as 'monthly' | 'yearly'})}
                    className="w-full bg-[#0f1623] border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:border-indigo-500 outline-none"
                  >
                    <option value="monthly">/ Mo</option>
                    <option value="yearly">/ Yr</option>
                  </select>
                </div>
                <div className="flex-1">
                   <input 
                      type="text"
                      placeholder="Period (e.g. 2024-2026)"
                      value={newPhase.period}
                      onChange={(e) => setNewPhase({...newPhase, period: e.target.value})}
                      className="w-full bg-[#0f1623] border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:border-indigo-500 outline-none"
                   />
                </div>
                <button
                  type="button"
                  onClick={addPhase}
                  disabled={!newPhase.amount || !newPhase.period}
                  className="p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InputField disabled={isLoading} icon={Clock} type="text" placeholder={t.placeholders.time} value={inputData.time} onChange={(e: any) => handleChange('time', e.target.value)} tooltip={t.variableNoteDesc} />
              <InputField disabled={isLoading} icon={CloudRain} type="text" placeholder={t.placeholders.conditions} value={inputData.conditions} onChange={(e: any) => handleChange('conditions', e.target.value)} tooltip={t.variableNoteDesc} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
                   <ShieldAlert className="h-5 w-5 text-slate-500 group-focus-within:text-indigo-400" />
                </div>
                <select
                   value={inputData.riskTolerance || ''}
                   onChange={(e) => handleChange('riskTolerance', e.target.value)}
                   disabled={isLoading}
                   className="block w-full pl-12 pr-4 py-4 bg-[#0f1623] border border-slate-700/50 rounded-xl text-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-300 outline-none shadow-inner appearance-none cursor-pointer hover:bg-slate-900"
                >
                   <option value="" disabled>Risk Tolerance</option>
                   {RISK_OPTIONS.map(opt => (
                     <option key={opt.value} value={opt.value}>{opt.label}</option>
                   ))}
                </select>
                <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-slate-500">
                   <svg className="h-4 w-4 fill-current" viewBox="0 0 20 20"><path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" /></svg>
                </div>
                <div className="absolute inset-0 rounded-xl ring-1 ring-white/5 pointer-events-none group-hover:ring-white/10 transition-all"></div>
              </div>

              <div className="relative">
                 <InputField 
                    disabled={isLoading} 
                    icon={Receipt} 
                    type="text" 
                    placeholder={t.placeholders.feesAndTaxes} 
                    value={inputData.feesAndTaxes} 
                    onChange={(e: any) => handleChange('feesAndTaxes', e.target.value)} 
                    tooltip={t.variableNoteDesc}
                 />
                 <span className="absolute right-12 top-4 text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700 pointer-events-none">{t.labels.optional}</span>
              </div>
            </div>
          </div>
        );

      case PredictionCategory.CHANCE:
      default:
        return (
          <div className="space-y-4">
             <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
                   <Dices className="h-5 w-5 text-indigo-400" />
                </div>
                <select
                   value={inputData.chanceType || 'LOTTERY'}
                   onChange={(e) => handleChange('chanceType', e.target.value)}
                   disabled={isLoading}
                   className="block w-full pl-12 pr-4 py-4 bg-[#0f1623] border border-slate-700/50 rounded-xl text-slate-200 font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-300 outline-none shadow-inner appearance-none cursor-pointer hover:bg-slate-900"
                >
                   {CHANCE_GAME_TYPES.map(opt => (
                     <option key={opt.value} value={opt.value}>{opt.label}</option>
                   ))}
                </select>
                <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-slate-500">
                   <svg className="h-4 w-4 fill-current" viewBox="0 0 20 20"><path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" /></svg>
                </div>
                <div className="absolute inset-0 rounded-xl ring-1 ring-white/5 pointer-events-none group-hover:ring-white/10 transition-all"></div>
             </div>

             {inputData.chanceType === 'LOTTERY' && (
               <>
                 <InputField disabled={isLoading} icon={Ticket} type="text" placeholder={t.placeholders.event} value={inputData.event} onChange={(e: any) => handleChange('event', e.target.value)} tooltip={t.variableNoteDesc} />
                 <InputField disabled={isLoading} icon={MapPin} type="text" placeholder={t.placeholders.location} value={inputData.location} onChange={(e: any) => handleChange('location', e.target.value)} tooltip={t.variableNoteDesc} />
               </>
             )}

             {inputData.chanceType === 'GACHA' && (
               <>
                 <InputField disabled={isLoading} icon={Dices} type="text" placeholder={t.placeholders.event} value={inputData.event} onChange={(e: any) => handleChange('event', e.target.value)} tooltip={t.variableNoteDesc} />
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <InputField disabled={isLoading} icon={Percent} type="text" placeholder={t.placeholders.dropRate} value={inputData.dropRate} onChange={(e: any) => handleChange('dropRate', e.target.value)} tooltip={t.variableNoteDesc} />
                    <InputField disabled={isLoading} icon={ShieldCheck} type="text" placeholder={t.placeholders.pityLimit} value={inputData.pityLimit} onChange={(e: any) => handleChange('pityLimit', e.target.value)} tooltip={t.variableNoteDesc} />
                 </div>
               </>
             )}

             {inputData.chanceType === 'RAFFLE' && (
               <>
                 <InputField disabled={isLoading} icon={Gift} type="text" placeholder={t.placeholders.event} value={inputData.event} onChange={(e: any) => handleChange('event', e.target.value)} tooltip={t.variableNoteDesc} />
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <InputField disabled={isLoading} icon={Users} type="text" placeholder={t.placeholders.totalPool} value={inputData.totalPool} onChange={(e: any) => handleChange('totalPool', e.target.value)} tooltip={t.variableNoteDesc} />
                    <InputField disabled={isLoading} icon={Trophy} type="text" placeholder={t.placeholders.totalWinners} value={inputData.totalWinners} onChange={(e: any) => handleChange('totalWinners', e.target.value)} tooltip={t.variableNoteDesc} />
                 </div>
               </>
             )}

             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="relative">
                  <InputField disabled={isLoading} icon={Coins} type="text" placeholder={t.placeholders.budget} value={inputData.budget} onChange={(e: any) => handleChange('budget', e.target.value)} tooltip={t.variableNoteDesc} />
                  <span className="absolute right-12 top-4 text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700 pointer-events-none">{t.labels.optional}</span>
                </div>
                <div className="relative">
                  <InputField 
                     disabled={isLoading} 
                     icon={Calculator} 
                     type="text" 
                     placeholder={t.placeholders.volume} 
                     value={inputData.volume} 
                     onChange={(e: any) => handleChange('volume', e.target.value)} 
                     tooltip={t.variableNoteDesc}
                  />
                   <span className="absolute right-12 top-4 text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700 pointer-events-none uppercase">
                      {inputData.chanceType === 'RAFFLE' ? t.labels.tickets : inputData.chanceType === 'GACHA' ? t.labels.pulls : t.labels.entries}
                   </span>
                </div>
             </div>
          </div>
        );
    }
  };

  const isReady = () => {
    if (category === PredictionCategory.SPORTS) return !!inputData.entityA && !!inputData.entityB && !!inputData.event;
    return !!inputData.event;
  };

  return (
    <form onSubmit={handleSubmit} className="w-full relative">
      <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-2xl opacity-30 blur transition duration-1000 group-hover:opacity-100 animate-tilt"></div>
      
      <div className="relative bg-[#0b101b] rounded-2xl p-6 md:p-8 border border-slate-700/50 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
           <h3 className="text-lg font-medium text-white flex items-center gap-2">
             <span className="w-1.5 h-6 bg-indigo-500 rounded-full"></span>
             {t.title}
           </h3>
           {isLoading && <span className="text-xs text-indigo-400 animate-pulse font-mono">{t.processing}</span>}
        </div>

        <VariableInfoNote />

        {renderFields()}
        
        <div className="mt-8">
          <button
            type="submit"
            disabled={!isReady() || isLoading}
            className={`
              relative w-full group overflow-hidden rounded-xl p-[1px] transition-all duration-300
              ${!isReady() || isLoading ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-[0_0_20px_rgba(79,70,229,0.4)]'}
            `}
          >
            <div className={`absolute inset-0 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 transition-all duration-300 ${isReady() ? 'opacity-100' : 'opacity-0'}`}></div>
            <div className="relative bg-slate-900 rounded-xl px-6 py-4 flex items-center justify-center gap-3 transition-all duration-300 group-hover:bg-opacity-90">
               {isLoading ? (
                  <Spinner />
               ) : (
                  <>
                    <span className={`font-bold text-lg tracking-wide ${isReady() ? 'text-white' : 'text-slate-500'}`}>
                      {t.analyzeBtn}
                    </span>
                    <ChevronRight className={`w-5 h-5 ${isReady() ? 'text-white' : 'text-slate-500'}`} />
                  </>
               )}
            </div>
          </button>
        </div>
      </div>
    </form>
  );
};

export default AdvancedInput;
