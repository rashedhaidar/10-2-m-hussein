import React, { useState, useCallback, useMemo } from 'react';
import { Activity } from '../../types/activity';
import { DayBoxModal } from '../DayBoxModal';
import { useWeekSelection } from '../../hooks/useWeekSelection';
import { ActivityItem } from './ActivityItem';
import { getStorageDateKey } from '../../utils/dateUtils';
import { Target, ChevronDown, ChevronUp } from 'lucide-react';

interface DayContentProps {
  dayIndex: number;
  activities: Activity[];
  onEditActivity: (id: string, updates: Partial<Activity>) => void;
  onDeleteActivity: (id: string) => void;
  setActivityToDelete: React.Dispatch<React.SetStateAction<{id: string, dayIndex: number | null} | null>>;
  setShowConfirmation: React.Dispatch<React.SetStateAction<boolean>>;
  setEditingActivity: React.Dispatch<React.SetStateAction<Activity | null>>;
  showGoals: boolean;
  weekDates: Date[];
}

export function DayContent({ dayIndex, activities, onEditActivity, onDeleteActivity, setActivityToDelete, setShowConfirmation, setEditingActivity, showGoals, weekDates }: DayContentProps) {
  const { weekNumber, year } = useWeekSelection();
  const currentDate = weekDates[dayIndex];
  const storageDateKey = getStorageDateKey(currentDate);
  const [dayBoxOpen, setDayBoxOpen] = useState<number | null>(null);
  const [expandedGoals, setExpandedGoals] = useState<Set<string>>(new Set());
  const [forceExpandAllGoals, setForceExpandAllGoals] = useState(false); // New state for global toggle

  const toggleGoalExpansion = useCallback((goalId: string) => {
    setExpandedGoals(prev => {
        const newSet = new Set(prev);
        if (newSet.has(goalId)) {
            newSet.delete(goalId);
        } else {
            newSet.add(goalId);
        }
        return newSet;
    });
  }, []);

  const handleToggleAllGoals = useCallback(() => {
    setForceExpandAllGoals(prev => !prev);
  }, []);

  const savedGoals = useMemo(() => {
    const goalsData = localStorage.getItem('goals');
    // Ensure goals are parsed correctly, default to empty array if null or invalid JSON
    try {
        return goalsData ? JSON.parse(goalsData) : [];
    } catch (e) {
        console.error("Failed to parse goals from localStorage:", e);
        return [];
    }
  }, []);

  const groupedActivities = useMemo(() => {
    const activitiesForDay = activities.filter(activity => activity.selectedDays?.includes(dayIndex));
    
    const goalGroups: { [goalId: string]: Activity[] } = {};
    const ungrouped: Activity[] = [];

    activitiesForDay.forEach(activity => {
        if (activity.goalId) {
            if (!goalGroups[activity.goalId]) {
                goalGroups[activity.goalId] = [];
            }
            goalGroups[activity.goalId].push(activity);
        } else {
            ungrouped.push(activity);
        }
    });

    // Structure for rendering: array of { type, id, data }
    const structure: { type: 'goal' | 'ungrouped', id: string, data: any }[] = [];

    // Add Goal Groups
    Object.keys(goalGroups).forEach(goalId => {
        const goal = savedGoals.find((g: any) => g.id === goalId);
        if (goal) {
            structure.push({
                type: 'goal',
                id: goalId,
                data: { goal, activities: goalGroups[goalId] }
            });
        } else {
            // Handle orphaned activities (goalId exists but goal is deleted)
            structure.push({
                type: 'ungrouped',
                id: `orphaned-${goalId}`,
                data: { activities: goalGroups[goalId] }
            });
        }
    });

    // Add Ungrouped Activities
    if (ungrouped.length > 0) {
        structure.push({
            type: 'ungrouped',
            id: 'ungrouped',
            data: { activities: ungrouped }
        });
    }

    return structure;
  }, [activities, dayIndex, savedGoals]);

  return (
    <div className="space-y-4">
      {groupedActivities.map((group) => (
        <div key={group.id} className="space-y-2">
          {group.type === 'goal' && group.data.goal && (
            <div className={`p-3 rounded-xl bg-gradient-to-br from-indigo-950/40 to-indigo-800/30 border border-indigo-500/50 shadow-xl`}>
              <div 
                className="flex items-center justify-between text-white cursor-pointer"
                onClick={() => toggleGoalExpansion(group.id)}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <Target size={20} className="text-indigo-300 flex-shrink-0" />
                  <h4 className="font-extrabold text-lg truncate" title={group.data.goal.title}>
                    {group.data.goal.title}
                  </h4>
                </div>
                <button 
                  onClick={(e) => { e.stopPropagation(); toggleGoalExpansion(group.id); }} 
                  className="p-1 text-white/80 hover:text-white ml-2 flex-shrink-0 transition-transform duration-200"
                  aria-label={forceExpandAllGoals || expandedGoals.has(group.id) ? "Collapse activities" : "Expand activities"}
                >
                  {forceExpandAllGoals || expandedGoals.has(group.id) ? <ChevronUp size={22} /> : <ChevronDown size={22} />}
                </button>
              </div>
              {(forceExpandAllGoals || expandedGoals.has(group.id)) && (
                <div className="mt-3 space-y-2 border-t border-indigo-500/30 pt-3">
                  {group.data.activities.map((activity: Activity) => (
                    <div key={activity.id} className="flex items-center justify-between">
                      <ActivityItem
                        activity={activity}
                        dayIndex={dayIndex}
                        onEditActivity={onEditActivity}
                        setActivityToDelete={setActivityToDelete}
                        setShowConfirmation={setShowConfirmation}
                        setEditingActivity={setEditingActivity}
                        showGoals={showGoals}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {group.type === 'ungrouped' && (
            <>
              {group.data.activities.length > 0 && (
                <h4 className="text-white/70 text-sm font-medium border-b border-white/10 pb-1 mt-4">
                  {group.id === 'ungrouped' ? 'أنشطة غير مرتبطة بأهداف' : 'أنشطة يتيمة (هدف محذوف)'}
                </h4>
              )}
              {group.data.activities.map((activity: Activity) => (
                <div key={activity.id} className="flex items-center justify-between">
                  <ActivityItem
                    activity={activity}
                    dayIndex={dayIndex}
                    onEditActivity={onEditActivity}
                    setActivityToDelete={setActivityToDelete}
                    setShowConfirmation={setShowConfirmation}
                    setEditingActivity={setEditingActivity}
                    showGoals={showGoals}
                  />
                </div>
              ))}
            </>
          )}
        </div>
      ))}
      <div className="flex justify-center pt-2 gap-2"> {/* Added gap-2 for spacing */}
        <button
          onClick={handleToggleAllGoals}
          className="text-white/80 hover:text-white transition-colors p-3 rounded-full bg-indigo-600/20 hover:bg-indigo-600/30 flex items-center justify-center shadow-lg border border-indigo-500/50"
          title={forceExpandAllGoals ? "طي جميع الأهداف" : "توسيع جميع الأهداف"}
        >
          {forceExpandAllGoals ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          <span className="font-bold mr-2">الأهداف</span>
        </button>
        <button
          onClick={() => setDayBoxOpen(dayIndex)}
          className="text-white/80 hover:text-white transition-colors p-3 rounded-full bg-teal-600/20 hover:bg-teal-600/30 flex items-center justify-center shadow-lg border border-teal-500/50"
        >
          <span className="font-bold">صندوق اليوم</span>
        </button>
      </div>
      {dayBoxOpen === dayIndex && (
        <DayBoxModal
          dateKey={storageDateKey}
          onClose={() => setDayBoxOpen(null)}
          weekNumber={weekNumber}
          year={year}
          date={currentDate}
        />
      )}
    </div>
  );
}
