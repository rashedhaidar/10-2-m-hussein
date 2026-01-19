import React from 'react';
    import { Plus, Calendar } from 'lucide-react';
    import { DAYS } from '../../constants/days';
    import { formatDate } from '../../utils/dateUtils';
    import { DayProgressIndicator } from '../DayProgressIndicator';

    interface TableHeaderProps {
      onSelectDay: (dayIndex: number) => void;
      calculateDayProgress: (dayIndex: number) => number;
      weekDates: Date[];
    }

    export function TableHeader({ onSelectDay, calculateDayProgress, weekDates }: TableHeaderProps) {
      return (
        <tr className="bg-slate-800/80 backdrop-blur-sm sticky top-0 z-10">
          {DAYS.map((day, index) => (
            <th key={day} className="p-2 text-white border-l border-white/10 text-center">
              <div className="flex items-center justify-center flex-col">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <span className="text-sm font-medium">{day}</span>
                  <button
                    onClick={() => onSelectDay(index)}
                    className="p-1 rounded-full text-teal-400 hover:bg-white/10 transition-colors"
                    title={`إضافة نشاط ليوم ${day}`}
                  >
                    <Plus size={16} />
                  </button>
                </div>
                <span className="text-xs text-white/60 mb-2">
                  {weekDates && formatDate(weekDates[index])}
                </span>
                <DayProgressIndicator percentage={calculateDayProgress(index)}/>
              </div>
            </th>
          ))}
        </tr>
      );
    }
