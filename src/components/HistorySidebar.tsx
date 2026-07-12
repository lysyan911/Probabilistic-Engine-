
import React from 'react';
import { PredictionResult, PredictionCategory } from '../types';
import { History, Clock, Trash2, ChevronRight, X } from 'lucide-react';
import { RESOURCES } from '../locales';

interface HistorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
  history: PredictionResult[];
  onSelect: (item: PredictionResult) => void;
  onClear: () => void;
  lang: 'vi' | 'en';
}

const HistorySidebar: React.FC<HistorySidebarProps> = ({ 
  isOpen, 
  onClose, 
  history, 
  onSelect,
  onClear,
  lang
}) => {
  const t = RESOURCES[lang].history;
  const categories = RESOURCES[lang].categories;

  return (
    <>
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity"
          onClick={onClose}
        ></div>
      )}

      <div className={`
        fixed top-0 right-0 h-full w-80 md:w-96 bg-[#0a0f1c] border-l border-slate-800 shadow-2xl z-50
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : 'translate-x-full'}
      `}>
        <div className="flex flex-col h-full">
          <div className="p-6 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-500/10 rounded-lg border border-indigo-500/20">
                <History className="w-5 h-5 text-indigo-400" />
              </div>
              <h3 className="font-bold text-slate-200">{t.title}</h3>
            </div>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-slate-800 rounded-full text-slate-400 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {history.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <Clock className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p className="text-sm">{t.empty}</p>
              </div>
            ) : (
              history.map((item) => (
                <div 
                  key={item.id}
                  onClick={() => {
                    onSelect(item);
                    onClose();
                  }}
                  className="group p-4 rounded-xl bg-slate-900/50 border border-slate-800 hover:border-indigo-500/50 hover:bg-indigo-500/5 cursor-pointer transition-all duration-200"
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                      {categories[item.category || PredictionCategory.GENERAL].label}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {new Date(item.timestamp || Date.now()).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US')}
                    </span>
                  </div>
                  <h4 className="text-sm font-medium text-slate-300 group-hover:text-white line-clamp-2 mb-2">
                    {item.originalEvent}
                  </h4>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{item.outcomes.length} {t.scenarios}</span>
                    <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity text-indigo-400" />
                  </div>
                </div>
              ))
            )}
          </div>

          {history.length > 0 && (
            <div className="p-4 border-t border-slate-800 bg-[#050b14]">
              <button 
                onClick={onClear}
                className="w-full py-3 flex items-center justify-center gap-2 rounded-xl border border-red-500/20 text-red-400 hover:bg-red-500/10 transition-colors text-sm font-medium"
              >
                <Trash2 className="w-4 h-4" />
                {t.clear}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default HistorySidebar;
