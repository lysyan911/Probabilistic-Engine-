
import React, { useState, useEffect } from 'react';
import { PredictionCategory, ContextInput, InvestmentPhase, RiskTolerance, ChanceGameType } from '../types';
import { MapPin, Clock, CloudRain, Search, PlayCircle, TrendingUp, Swords, Dices, Coins, Calculator, ChevronRight, Fingerprint, Users, DollarSign, Target, Banknote, CalendarRange, Plus, Trash2, CalendarClock, Activity, Hourglass, ShieldAlert, Receipt, Info, Flag, ClipboardList, Trophy, Ticket, Percent, ShieldCheck, Gift } from 'lucide-react';
import Spinner from './Spinner';

interface AdvancedInputProps {
  category: PredictionCategory;
  onAnalyze: (data: ContextInput) => void;
  isLoading: boolean;
}

const CURRENCIES = ['USD', 'VND', 'AUD', 'EUR', 'GBP', 'JPY', 'CAD', 'SGD'];

const RISK_OPTIONS: { value: RiskTolerance; label: string }[] = [
  { value: 'VERY_LOW', label: 'Rất thấp (An toàn là trên hết)' },
  { value: 'LOW', label: 'Thấp (Thận trọng)' },
  { value: 'MEDIUM', label: 'Trung bình (Cân bằng)' },
  { value: 'HIGH', label: 'Cao (Ưa mạo hiểm)' },
  { value: 'VERY_HIGH', label: 'Rất cao (Tất tay/High Risk)' },
];

const MATCH_TYPES = [
  "Trận đấu giao hữu / Friendly",
  "Vòng bảng / League match",
  "Knock-out (Loại trực tiếp)",
  "Bán kết / Chung kết",
  "Play-off / Tie quyết định",
  "Bo1 (Best of 1 - eSports)",
  "Bo3 / Bo5 (Best of 3/5 - eSports & tennis)",
  "Khác (Nhập trong ghi chú)"
];

const CHANCE_GAME_TYPES: { value: ChanceGameType; label: string; icon: any }[] = [
  { value: 'LOTTERY', label: 'Xổ số (Kiến thiết / Vietlott / Powerball)', icon: Ticket },
  { value: 'GACHA', label: 'Gacha / Lootbox / Game', icon: Dices },
  { value: 'RAFFLE', label: 'Bốc thăm / Quay số (Raffle)', icon: Gift },
];

// New: UI Component for Variable Education
const VariableInfoNote = () => (
  <div className="mb-6 p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex gap-3">
    <div className="mt-0.5">
      <Info className="w-5 h-5 text-indigo-400" />
    </div>
    <div>
      <h4 className="text-sm font-bold text-indigo-300 mb-1">Lưu ý về biến số</h4>
      <div className="text-xs text-slate-300 leading-relaxed space-y-1">
        <p>Kết quả xác suất được tính dựa trên các biến bạn nhập và dữ liệu nền.</p>
        <ul className="list-disc pl-4 space-y-0.5 text-slate-400">
          <li>Càng mô tả <strong>đúng và đủ</strong> (hồ sơ, môi trường, thời gian, luật chơi...), kết quả càng sát thực tế.</li>
          <li>Bỏ sót biến quan trọng hoặc nhập quá chung chung có thể làm sai số tăng mạnh.</li>
        </ul>
      </div>
    </div>
  </div>
);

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
    
    {/* Tooltip Icon Trigger */}
    <div className="absolute inset-y-0 right-0 pr-3 flex items-center group/tooltip">
       <Info className="w-4 h-4 text-slate-600 hover:text-indigo-400 cursor-help transition-colors" />
       
       {/* Tooltip Content */}
       <div className="absolute bottom-full right-0 mb-2 w-64 p-3 bg-slate-800 border border-slate-700 rounded-lg shadow-xl opacity-0 invisible group-hover/tooltip:opacity-100 group-hover/tooltip:visible transition-all duration-200 z-20 pointer-events-none transform translate-y-2 group-hover/tooltip:translate-y-0">
          <p className="text-xs text-slate-300 leading-snug">
            {tooltip || "Nhập càng cụ thể (nhưng đúng sự thật) thì mô hình càng dễ ước lượng xác suất."}
          </p>
          <div className="absolute bottom-[-4px] right-4 w-2 h-2 bg-slate-800 border-b border-r border-slate-700 rotate-45"></div>
       </div>
    </div>

    <div className="absolute inset-0 rounded-xl ring-1 ring-white/5 pointer-events-none group-hover:ring-white/10 transition-all"></div>
  </div>
);

const AdvancedInput: React.FC<AdvancedInputProps> = ({ category, onAnalyze, isLoading }) => {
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

  // Local state for adding a new phase
  const [newPhase, setNewPhase] = useState<InvestmentPhase>({
    amount: '',
    frequency: 'monthly',
    period: ''
  });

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
            <InputField disabled={isLoading} icon={Search} type="text" placeholder="Sự kiện cá nhân (VD: Bị giáo viên gọi, Bị tai nạn, Trúng tuyển...)" value={inputData.event} onChange={(e: any) => handleChange('event', e.target.value)} />
            <InputField disabled={isLoading} icon={Fingerprint} type="text" placeholder="Hồ sơ của bạn (VD: Học sinh giỏi, Ngồi bàn đầu, Mắt cận, Đi xe máy...)" value={inputData.entityA} onChange={(e: any) => handleChange('entityA', e.target.value)} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InputField disabled={isLoading} icon={Users} type="text" placeholder="Môi trường (VD: Lớp 40 HS, Giờ cao điểm...)" value={inputData.conditions} onChange={(e: any) => handleChange('conditions', e.target.value)} />
              <InputField disabled={isLoading} icon={MapPin} type="text" placeholder="Địa điểm/Bối cảnh (VD: Melbourne, Trường X...)" value={inputData.location} onChange={(e: any) => handleChange('location', e.target.value)} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <InputField 
                  disabled={isLoading} 
                  icon={CalendarClock} 
                  type="text" 
                  placeholder="Khung thời gian (VD: Trong 1 năm, Học kỳ này...)" 
                  value={inputData.timeHorizon} 
                  onChange={(e: any) => handleChange('timeHorizon', e.target.value)} 
                  tooltip="Xác suất tích lũy thay đổi lớn theo thời gian (VD: 1 ngày vs 1 năm)."
               />
               <div className="relative">
                 <InputField 
                    disabled={isLoading} 
                    icon={Activity} 
                    type="text" 
                    placeholder="Tần suất (VD: 2 lần/ngày, 5 ngày/tuần...)" 
                    value={inputData.exposureFrequency} 
                    onChange={(e: any) => handleChange('exposureFrequency', e.target.value)} 
                    tooltip="Số lần bạn tiếp xúc với rủi ro quyết định trực tiếp đến kết quả."
                 />
                 <span className="absolute right-12 top-4 text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700 pointer-events-none">OPTIONAL</span>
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
              placeholder="Sự kiện cần dự đoán (Định lượng: Mưa > 20mm, Kẹt xe > 30p, Nhiệt độ > 40°C...)" 
              value={inputData.event} 
              onChange={(e: any) => handleChange('event', e.target.value)} 
              tooltip="Mô tả định lượng (số liệu cụ thể) giúp chọn mô hình toán chính xác hơn."
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InputField 
                disabled={isLoading} 
                icon={MapPin} 
                type="text" 
                placeholder="Địa điểm (Phạm vi: Ngã tư X, Tuyến đường Y, Vùng ven biển...)" 
                value={inputData.location} 
                onChange={(e: any) => handleChange('location', e.target.value)} 
              />
              <InputField 
                disabled={isLoading} 
                icon={Clock} 
                type="text" 
                placeholder="Mốc thời gian bắt đầu (VD: 17h chiều nay, Sáng mai 7h...)" 
                value={inputData.time} 
                onChange={(e: any) => handleChange('time', e.target.value)} 
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <InputField 
                  disabled={isLoading} 
                  icon={Hourglass} 
                  type="text" 
                  placeholder="Khung thời gian dự báo (Horizon) (VD: trong 1 giờ tới, 24h tới...)" 
                  value={inputData.timeHorizon} 
                  onChange={(e: any) => handleChange('timeHorizon', e.target.value)} 
               />
               <InputField 
                  disabled={isLoading} 
                  icon={CloudRain} 
                  type="text" 
                  placeholder="Điều kiện biên/Xu hướng (VD: Đang mưa lớn 2h, Tuần này có công trình...)" 
                  value={inputData.conditions} 
                  onChange={(e: any) => handleChange('conditions', e.target.value)} 
                  tooltip="Những yếu tố đang diễn ra ảnh hưởng cực lớn đến xác suất ngắn hạn."
               />
            </div>
          </div>
        );

      case PredictionCategory.SPORTS:
        return (
          <div className="space-y-4">
             {/* Entities */}
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative">
                <InputField 
                  disabled={isLoading} 
                  icon={Swords} 
                  type="text" 
                  placeholder="Đội/VĐV A (VD: Man Utd, Novak Djokovic, T1…)" 
                  value={inputData.entityA} 
                  onChange={(e: any) => handleChange('entityA', e.target.value)} 
                />
                <InputField 
                  disabled={isLoading} 
                  icon={Swords} 
                  type="text" 
                  placeholder="Đội/VĐV B (VD: Liverpool, Carlos Alcaraz, Gen.G…)" 
                  value={inputData.entityB} 
                  onChange={(e: any) => handleChange('entityB', e.target.value)} 
                />
                
                {/* A vs A Validation Warning */}
                {inputData.entityA && inputData.entityB && inputData.entityA === inputData.entityB && (
                   <div className="absolute -bottom-5 left-0 w-full flex justify-center">
                      <span className="text-[10px] font-bold text-red-400 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20">
                        Cảnh báo: Đội A và B đang trùng nhau
                      </span>
                   </div>
                )}
             </div>

             {/* Event */}
             <div className="mt-2">
                <InputField 
                  disabled={isLoading} 
                  icon={Search} 
                  type="text" 
                  placeholder="Sự kiện dự đoán (VD: Ai thắng? Tỉ số? Tài/Xỉu? Kèo chấp?…)" 
                  value={inputData.event} 
                  onChange={(e: any) => handleChange('event', e.target.value)} 
                />
             </div>

             {/* New: Form & Match Type */}
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <InputField 
                 disabled={isLoading} 
                 icon={ClipboardList} 
                 type="text" 
                 placeholder="Form gần đây & lực lượng (VD: 5 trận gần nhất W-W-D-L-W...)" 
                 value={inputData.recentForm} 
                 onChange={(e: any) => handleChange('recentForm', e.target.value)} 
                 tooltip="Nhập thông tin về phong độ gần đây và lực lượng hiện tại: chuỗi trận thắng/thua/hòa, lịch thi đấu, chấn thương..."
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
                   <option value="" disabled>Tính chất trận đấu (Optional)</option>
                   {MATCH_TYPES.map(type => (
                     <option key={type} value={type}>{type}</option>
                   ))}
                </select>
                
                {/* Tooltip for Select */}
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center group/tooltip z-20 pointer-events-auto">
                   <Info className="w-4 h-4 text-slate-600 hover:text-indigo-400 cursor-help transition-colors" />
                   <div className="absolute bottom-full right-0 mb-2 w-64 p-3 bg-slate-800 border border-slate-700 rounded-lg shadow-xl opacity-0 invisible group-hover/tooltip:opacity-100 group-hover/tooltip:visible transition-all duration-200 z-30 pointer-events-none transform translate-y-2 group-hover/tooltip:translate-y-0">
                      <p className="text-xs text-slate-300 leading-snug">
                        Tính chất trận đấu ảnh hưởng mạnh đến động lực và chiến thuật (VD: Chung kết sẽ ít rủi ro hơn giao hữu).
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
                placeholder="Thông tin thêm (VD: Sân nhà, thời tiết, chấn thương nhẹ…)" 
                value={inputData.conditions} 
                onChange={(e: any) => handleChange('conditions', e.target.value)} 
             />
          </div>
        );

      case PredictionCategory.FINANCE:
        return (
          <div className="space-y-4">
            <div className="flex gap-4">
               <div className="flex-1">
                 <InputField disabled={isLoading} icon={TrendingUp} type="text" placeholder="Mã tài sản/ETF (VD: S&P 500 ETF, VN30...)" value={inputData.event} onChange={(e: any) => handleChange('event', e.target.value)} />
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
                 <InputField disabled={isLoading} icon={DollarSign} type="text" placeholder="Số tiền ban đầu (VD: 1000)" value={inputData.currentPrice} onChange={(e: any) => handleChange('currentPrice', e.target.value)} />
                 <span className="absolute right-12 top-4 text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700 pointer-events-none">LUMP SUM</span>
              </div>
              <div className="relative">
                 <InputField disabled={isLoading} icon={Target} type="text" placeholder="Mục tiêu (VD: 50000)" value={inputData.targetPrice} onChange={(e: any) => handleChange('targetPrice', e.target.value)} />
                 <span className="absolute right-12 top-4 text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700 pointer-events-none">GOAL</span>
              </div>
            </div>

            {/* Dynamic Contribution Phases */}
            <div className="rounded-xl border border-slate-700/50 bg-[#0b101b]/50 p-4">
              <div className="flex items-center gap-2 mb-3 text-sm font-bold text-slate-300">
                <CalendarRange className="w-4 h-4 text-indigo-400" />
                Lộ trình góp vốn (DCA theo giai đoạn)
              </div>
              
              <div className="space-y-3 mb-4">
                {(inputData.investmentPhases || []).map((phase, idx) => (
                  <div key={idx} className="flex items-center gap-3 bg-slate-800/50 p-2 rounded-lg border border-slate-700 animate-fade-in">
                    <div className="flex-1 text-sm text-slate-300">
                      <span className="text-indigo-300 font-bold">+{phase.amount} {inputData.currency}</span>/{phase.frequency === 'monthly' ? 'tháng' : 'năm'}
                      <span className="mx-2 text-slate-500">|</span>
                      Trong giai đoạn: <span className="text-white">{phase.period}</span>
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
                    Chưa có lộ trình góp vốn thêm.
                  </div>
                )}
              </div>

              <div className="flex gap-2 items-center">
                <div className="flex-1">
                   <input 
                      type="text"
                      placeholder="Số tiền (VD: 100)"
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
                    <option value="monthly">/ Tháng</option>
                    <option value="yearly">/ Năm</option>
                  </select>
                </div>
                <div className="flex-1">
                   <input 
                      type="text"
                      placeholder="Giai đoạn (VD: 2024-2026)"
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
              <InputField disabled={isLoading} icon={Clock} type="text" placeholder="Tổng thời gian đầu tư (VD: 10 năm...)" value={inputData.time} onChange={(e: any) => handleChange('time', e.target.value)} />
              <InputField disabled={isLoading} icon={CloudRain} type="text" placeholder="Tác động vĩ mô (VD: Lạm phát 4%...)" value={inputData.conditions} onChange={(e: any) => handleChange('conditions', e.target.value)} />
            </div>

            {/* Risk & Fees (New Row) */}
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
                   <option value="" disabled>Mức chấp nhận rủi ro (Optional)</option>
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
                    placeholder="Chi phí & Thuế (VD: Phí 0.1%, Thuế 10%...)" 
                    value={inputData.feesAndTaxes} 
                    onChange={(e: any) => handleChange('feesAndTaxes', e.target.value)} 
                 />
                 <span className="absolute right-12 top-4 text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700 pointer-events-none">OPTIONAL</span>
              </div>
            </div>
          </div>
        );

      case PredictionCategory.CHANCE:
      default:
        return (
          <div className="space-y-4">
             {/* GAME TYPE SELECTOR */}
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
                 <InputField disabled={isLoading} icon={Ticket} type="text" placeholder="Tên trò chơi (VD: Powerball, Vietlott 6/55...)" value={inputData.event} onChange={(e: any) => handleChange('event', e.target.value)} />
                 <InputField disabled={isLoading} icon={MapPin} type="text" placeholder="Khu vực (VD: Úc, Mỹ, Việt Nam...)" value={inputData.location} onChange={(e: any) => handleChange('location', e.target.value)} />
               </>
             )}

             {inputData.chanceType === 'GACHA' && (
               <>
                 <InputField disabled={isLoading} icon={Dices} type="text" placeholder="Tên Banner / Vật phẩm (VD: Yasuo, Char 5 sao...)" value={inputData.event} onChange={(e: any) => handleChange('event', e.target.value)} />
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <InputField disabled={isLoading} icon={Percent} type="text" placeholder="Tỷ lệ trúng (VD: 0.6%, 1/90...)" value={inputData.dropRate} onChange={(e: any) => handleChange('dropRate', e.target.value)} tooltip="Nhập % hoặc phân số (VD: 0.006)" />
                    <InputField disabled={isLoading} icon={ShieldCheck} type="text" placeholder="Bảo hiểm (Pity) (VD: 90 lượt...)" value={inputData.pityLimit} onChange={(e: any) => handleChange('pityLimit', e.target.value)} tooltip="Số lần quay tối đa để chắc chắn trúng (Hard Pity)." />
                 </div>
               </>
             )}

             {inputData.chanceType === 'RAFFLE' && (
               <>
                 <InputField disabled={isLoading} icon={Gift} type="text" placeholder="Tên sự kiện (VD: Bốc thăm công ty, Giveaway...)" value={inputData.event} onChange={(e: any) => handleChange('event', e.target.value)} />
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <InputField disabled={isLoading} icon={Users} type="text" placeholder="Tổng số phiếu/người (Total Pool) (VD: 500...)" value={inputData.totalPool} onChange={(e: any) => handleChange('totalPool', e.target.value)} />
                    <InputField disabled={isLoading} icon={Trophy} type="text" placeholder="Tổng số giải (Total Winners) (VD: 3...)" value={inputData.totalWinners} onChange={(e: any) => handleChange('totalWinners', e.target.value)} />
                 </div>
               </>
             )}

             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="relative">
                  <InputField disabled={isLoading} icon={Coins} type="text" placeholder="Chi phí mỗi lượt (VD: $2, 160 Gems...)" value={inputData.budget} onChange={(e: any) => handleChange('budget', e.target.value)} />
                  <span className="absolute right-12 top-4 text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700 pointer-events-none">OPTIONAL</span>
                </div>
                <div className="relative">
                  <InputField 
                     disabled={isLoading} 
                     icon={Calculator} 
                     type="text" 
                     placeholder={inputData.chanceType === 'RAFFLE' ? "Số phiếu bạn có (VD: 1, 5...)" : "Số lượt chơi (VD: 10, 50...)"} 
                     value={inputData.volume} 
                     onChange={(e: any) => handleChange('volume', e.target.value)} 
                  />
                   <span className="absolute right-12 top-4 text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700 pointer-events-none uppercase">
                      {inputData.chanceType === 'RAFFLE' ? 'TICKETS' : inputData.chanceType === 'GACHA' ? 'PULLS' : 'ENTRIES'}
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
      {/* Glowing Border Container */}
      <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-2xl opacity-30 blur transition duration-1000 group-hover:opacity-100 animate-tilt"></div>
      
      <div className="relative bg-[#0b101b] rounded-2xl p-6 md:p-8 border border-slate-700/50 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
           <h3 className="text-lg font-medium text-white flex items-center gap-2">
             <span className="w-1.5 h-6 bg-indigo-500 rounded-full"></span>
             Nhập Biến Số Đầu Vào
           </h3>
           {isLoading && <span className="text-xs text-indigo-400 animate-pulse font-mono">PROCESSING DATA...</span>}
        </div>

        {/* Variable Education Note */}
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
                      KÍCH HOẠT PHÂN TÍCH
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
