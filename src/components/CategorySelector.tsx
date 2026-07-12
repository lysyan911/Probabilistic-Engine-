
import React from 'react';
import { PredictionCategory } from '../types';
import { Dices, TrendingUp, Trophy, Atom, CheckCircle2, UserCheck } from 'lucide-react';
import { RESOURCES } from '../locales';

interface CategorySelectorProps {
  selected: PredictionCategory;
  onSelect: (category: PredictionCategory) => void;
  disabled?: boolean;
  lang: 'vi' | 'en';
}

const CategorySelector: React.FC<CategorySelectorProps> = ({ selected, onSelect, disabled, lang }) => {
  const t = RESOURCES[lang].categories;
  const categories = [
    { id: PredictionCategory.PERSONAL, icon: UserCheck },
    { id: PredictionCategory.GENERAL, icon: Atom },
    { id: PredictionCategory.FINANCE, icon: TrendingUp },
    { id: PredictionCategory.SPORTS, icon: Trophy },
    { id: PredictionCategory.CHANCE, icon: Dices },
  ];

  return (
    <div className="p-2 space-y-2">
      {categories.map((cat) => {
        const config = t[cat.id];
        const Icon = cat.icon;
        const isSelected = selected === cat.id;

        return (
          <button
            key={cat.id}
            onClick={() => onSelect(cat.id)}
            disabled={disabled}
            className={`
              group relative w-full text-left p-3 rounded-xl transition-all duration-300 border
              ${isSelected 
                ? 'bg-indigo-600/10 border-indigo-500/50 shadow-[0_0_15px_rgba(99,102,241,0.15)]' 
                : 'bg-transparent border-transparent hover:bg-white/5 hover:border-white/10'
              }
              ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
            `}
          >
            <div className="flex items-start gap-3">
              <div className={`
                p-2 rounded-lg transition-colors duration-300 flex-shrink-0
                ${isSelected ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/40' : 'bg-slate-800 text-slate-400 group-hover:bg-slate-700 group-hover:text-slate-200'}
              `}>
                <Icon className="w-5 h-5" />
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className={`text-sm font-bold transition-colors ${isSelected ? 'text-white' : 'text-slate-300 group-hover:text-white'}`}>
                    {config.label}
                  </span>
                  {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" />}
                </div>
                <p className={`text-[10px] mt-1 leading-relaxed font-medium truncate ${isSelected ? 'text-indigo-200/70' : 'text-slate-500 group-hover:text-slate-400'}`}>
                  {config.description}
                </p>
              </div>
            </div>
            
            {/* Active Indicator Bar */}
            {isSelected && (
              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-8 bg-indigo-400 rounded-r shadow-[0_0_10px_rgba(129,140,248,0.8)]"></div>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default CategorySelector;
