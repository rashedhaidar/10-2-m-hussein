import React, { useCallback } from 'react';
import { Activity } from '../../types/activity';
import { Check, Edit2, Trash2, Target, Clock, Link } from 'lucide-react';
import { ActivityProgress } from '../ActivityProgress';
import { makeLinksClickable } from '../../utils/linkUtils';
import { LIFE_DOMAINS } from '../../types/domains';

interface ActivityItemProps {
  activity: Activity;
  dayIndex: number;
  onEditActivity: (id: string, updates: Partial<Activity>) => void;
  setActivityToDelete: React.Dispatch<React.SetStateAction<{id: string, dayIndex: number | null} | null>>;
  setShowConfirmation: React.Dispatch<React.SetStateAction<boolean>>;
  setEditingActivity: React.Dispatch<React.SetStateAction<Activity | null>>;
  showGoals: boolean;
}

export function ActivityItem({
  activity,
  dayIndex,
  onEditActivity,
  setActivityToDelete,
  setShowConfirmation,
  setEditingActivity,
  showGoals,
}: ActivityItemProps) {
  const isCompleted = activity.completedDays?.[dayIndex] || false;
  const domain = LIFE_DOMAINS.find(d => d.id === activity.domainId);
  const domainColor = domain?.color || '#FFFFFF';

  const handleToggleCompletion = useCallback(() => {
    onEditActivity(activity.id, {
      completedDays: {
        ...activity.completedDays,
        [dayIndex]: !isCompleted,
      },
    });
  }, [activity, dayIndex, isCompleted, onEditActivity]);

  const handleDeleteClick = useCallback(() => {
    setActivityToDelete({ id: activity.id, dayIndex });
    setShowConfirmation(true);
  }, [activity.id, dayIndex, setActivityToDelete, setShowConfirmation]);

  const handleEditClick = useCallback(() => {
    setEditingActivity(activity);
  }, [activity, setEditingActivity]);

  return (
    <div
      id={`activity-${activity.id}-${dayIndex}`}
      className={`w-full p-3 rounded-lg transition-all duration-300 border-r-4 shadow-lg relative ${
        isCompleted ? 'bg-emerald-900/30 border-emerald-500' : 'bg-slate-800/70 border-white/10 hover:bg-slate-700/60'
      }`}
      style={{ borderRightColor: domainColor }}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0 pr-10"> {/* Added padding right for buttons */}
          <h4 className={`text-sm font-bold mb-1 ${isCompleted ? 'text-white/70 line-through' : 'text-white'}`}>
            {activity.title}
          </h4>
          {activity.description && (
            <p
              className="text-xs text-white/50 leading-snug mb-2 overflow-hidden whitespace-normal"
              dangerouslySetInnerHTML={{ __html: makeLinksClickable(activity.description) }}
            />
          )}
          <div className="flex flex-wrap items-center gap-2 mt-1">
            {showGoals && activity.goalId && (
              <div className="flex items-center text-xs font-medium text-indigo-300 bg-indigo-900/50 px-2 py-0.5 rounded-full">
                <Target size={12} className="ml-1" />
                <span>هدف</span>
              </div>
            )}
            {activity.reminder && (
                <div className="flex items-center text-xs font-medium text-yellow-300 bg-yellow-900/50 px-2 py-0.5 rounded-full">
                    <Clock size={12} className="ml-1" />
                    <span>تذكير</span>
                </div>
            )}
            {activity.link && (
                <a href={activity.link} target="_blank" rel="noopener noreferrer" className="flex items-center text-xs font-medium text-blue-300 hover:text-blue-200 bg-blue-900/50 px-2 py-0.5 rounded-full transition-colors">
                    <Link size={12} className="ml-1" />
                    <span>رابط</span>
                </a>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-1 ml-2 flex-shrink-0">
          <button
            onClick={handleEditClick}
            className="p-1.5 rounded-full text-white/60 hover:text-blue-400 hover:bg-white/10 transition-colors"
            title="تعديل"
          >
            <Edit2 size={16} />
          </button>
          <button
            onClick={handleDeleteClick}
            className="p-1.5 rounded-full text-white/60 hover:text-red-400 hover:bg-white/10 transition-colors"
            title="حذف"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {/* Completion/Progress */}
      <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/10">
        {activity.targetCount && activity.targetCount > 0 ? (
          <ActivityProgress
            currentCount={activity.currentCount || 0}
            targetCount={activity.targetCount}
            color={domainColor}
          />
        ) : (
          <div className="text-xs text-white/50" style={{ color: domainColor }}>
            {domain?.name || 'عام'}
          </div>
        )}

        <button
          onClick={handleToggleCompletion}
          className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-200 shadow-md ${
            isCompleted ? 'bg-emerald-500 text-black hover:bg-emerald-400' : 'bg-white/10 text-white/70 hover:bg-white/20'
          }`}
          title={isCompleted ? 'إلغاء الإنجاز' : 'إنجاز'}
        >
          <Check size={16} />
        </button>
      </div>
    </div>
  );
}
