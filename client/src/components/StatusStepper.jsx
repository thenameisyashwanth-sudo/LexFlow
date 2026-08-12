import React from 'react';
import { CheckCircle2, Circle } from 'lucide-react';

const STAGES = [
  'New',
  'Consultation Scheduled',
  'Documents Submitted',
  'Case Filed',
  'Hearing',
  'Judgment',
  'Closed'
];

const StatusStepper = ({ currentStatus = 'New' }) => {
  const currentIndex = STAGES.indexOf(currentStatus) !== -1 ? STAGES.indexOf(currentStatus) : 0;

  return (
    <div className="w-full py-4">
      <div className="flex items-center justify-between relative">
        {/* Background Connecting Line */}
        <div className="absolute top-1/2 left-0 right-0 h-1 bg-slate-800 -translate-y-1/2 z-0" />
        
        {/* Active Progress Line */}
        <div
          className="absolute top-1/2 left-0 h-1 bg-gradient-to-r from-amber-500 to-amber-400 -translate-y-1/2 z-0 transition-all duration-500 ease-out"
          style={{ width: `${(currentIndex / (STAGES.length - 1)) * 100}%` }}
        />

        {STAGES.map((stage, idx) => {
          const isCompleted = idx < currentIndex;
          const isCurrent = idx === currentIndex;

          return (
            <div key={stage} className="relative z-10 flex flex-col items-center group">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-all duration-300 ${
                  isCompleted
                    ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30'
                    : isCurrent
                    ? 'bg-slate-900 border-2 border-amber-400 text-amber-400 ring-4 ring-amber-400/20 shadow-lg'
                    : 'bg-slate-900 border border-slate-700 text-slate-500'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
                ) : (
                  <span>{idx + 1}</span>
                )}
              </div>

              <span
                className={`text-[11px] font-semibold mt-2 text-center max-w-[85px] leading-tight transition-colors ${
                  isCurrent
                    ? 'text-amber-400 font-bold'
                    : isCompleted
                    ? 'text-slate-300'
                    : 'text-slate-500'
                }`}
              >
                {stage}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default StatusStepper;
