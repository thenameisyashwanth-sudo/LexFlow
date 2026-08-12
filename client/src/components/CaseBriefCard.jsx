import React from 'react';
import { AlertCircle, Tag, Calendar, Users, FileText, Sparkles } from 'lucide-react';

const CaseBriefCard = ({ caseData, onClick }) => {
  if (!caseData) return null;

  const priorityColor = (priority) => {
    switch (priority) {
      case 'Urgent':
        return 'bg-rose-500/20 text-rose-400 border-rose-500/30';
      case 'High':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      case 'Medium':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      default:
        return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  };

  const entities = caseData.legal_entities_extracted || {};

  return (
    <div 
      onClick={onClick}
      className="glass-card glass-card-hover rounded-2xl p-5 border border-slate-800 cursor-pointer flex flex-col justify-between"
    >
      <div>
        {/* Header Badges */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 border border-slate-700">
            <Tag className="w-3 h-3 mr-1.5 text-amber-400" />
            {caseData.category_name || 'General Legal'}
          </span>

          <span className={`inline-flex items-center text-xs font-bold px-2.5 py-1 rounded-lg border ${priorityColor(caseData.assessed_priority || caseData.priority)}`}>
            <AlertCircle className="w-3 h-3 mr-1" />
            {caseData.assessed_priority || caseData.priority} Priority
          </span>
        </div>

        {/* Case Title */}
        <h3 className="text-base font-bold text-white mb-2 line-clamp-2 leading-snug group-hover:text-amber-400 transition-colors">
          {caseData.title}
        </h3>

        {/* Key Facts Summary */}
        {caseData.key_facts && (
          <p className="text-xs text-slate-300 line-clamp-3 mb-4 leading-relaxed bg-slate-900/60 p-3 rounded-xl border border-slate-800/80">
            {caseData.key_facts}
          </p>
        )}

        {/* Extracted Entities Pills */}
        {(entities.dates || entities.parties || entities.grievance) && (
          <div className="space-y-2 mb-4 text-[11px]">
            {entities.parties && entities.parties.length > 0 && (
              <div className="flex items-start space-x-1.5 text-slate-400">
                <Users className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span className="truncate">
                  <strong className="text-slate-300">Parties:</strong> {Array.isArray(entities.parties) ? entities.parties.join(', ') : entities.parties}
                </span>
              </div>
            )}

            {entities.dates && entities.dates.length > 0 && (
              <div className="flex items-start space-x-1.5 text-slate-400">
                <Calendar className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                <span className="truncate">
                  <strong className="text-slate-300">Timeline:</strong> {Array.isArray(entities.dates) ? entities.dates.join(', ') : entities.dates}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
        <div className="flex items-center space-x-1">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Status: <strong className="text-slate-200">{caseData.status}</strong></span>
        </div>
        <span>{new Date(caseData.created_at || Date.now()).toLocaleDateString()}</span>
      </div>
    </div>
  );
};

export default CaseBriefCard;
