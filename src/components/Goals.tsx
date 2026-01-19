import React, { useState, useCallback, useMemo } from 'react';
    import { Plus, Trash2, Edit2, Check, Target, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
    import { Activity } from '../types/activity';
    import { LIFE_DOMAINS } from '../types/domains';
    import { useWeekSelection } from '../hooks/useWeekSelection';
    import { ActivityContext } from '../context/ActivityContext';
    import { makeLinksClickable } from '../utils/linkUtils';
    import { formatDate } from '../utils/dateUtils';

    interface GoalsProps {
      activities: Activity[];
    }

    interface Goal {
      id: string;
      domainId: string;
      title: string;
      description?: string;
      targetCount?: number;
      createdAt: string;
      dueDate?: string;
      completed?: boolean;
    }

    export function Goals({ activities }: GoalsProps) {
      const { weekNumber, year } = useWeekSelection();
      const { addActivity, updateActivity, deleteActivity } = React.useContext(ActivityContext);
      const [goals, setGoals] = useState<Goal[]>(() => {
        const saved = localStorage.getItem('goals');
        return saved ? JSON.parse(saved) : [];
      });
      const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
      const [newGoal, setNewGoal] = useState<Omit<Goal, 'id' | 'createdAt' | 'completed'>>({
        domainId: 'personal',
        title: '',
        description: '',
        targetCount: undefined,
        dueDate: '',
      });
      const [selectedDomainFilter, setSelectedDomainFilter] = useState<string | null>(null);
      const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);

      React.useEffect(() => {
        localStorage.setItem('goals', JSON.stringify(goals));
      }, [goals]);

      const handleAddGoal = useCallback((e: React.FormEvent) => {
        e.preventDefault();
        if (!newGoal.title) return;

        const goal: Goal = {
          id: crypto.randomUUID(),
          ...newGoal,
          createdAt: new Date().toISOString(),
          completed: false,
        };
        setGoals(prev => [...prev, goal]);
        setNewGoal({ domainId: 'personal', title: '', description: '', targetCount: undefined, dueDate: '' });
      }, [newGoal]);

      const handleEditGoal = useCallback((goal: Goal) => {
        setEditingGoal(goal);
        setNewGoal(goal);
      }, []);

      const handleUpdateGoal = useCallback((e: React.FormEvent) => {
        e.preventDefault();
        if (!editingGoal) return;

        setGoals(prev =>
          prev.map(goal =>
            goal.id === editingGoal.id ? { ...newGoal, id: editingGoal.id, createdAt: editingGoal.createdAt, completed: editingGoal.completed } : goal
          )
        );
        setEditingGoal(null);
        setNewGoal({ domainId: 'personal', title: '', description: '', targetCount: undefined, dueDate: '' });
      }, [editingGoal, newGoal]);

      const handleDeleteGoal = useCallback((id: string) => {
        setGoals(prev => prev.filter(goal => goal.id !== id));
      }, []);

      const handleGoalSelect = useCallback((goal: Goal) => {
        if (editingGoal) {
          setNewGoal(prev => ({ ...prev, domainId: goal.domainId }));
        }
      }, [editingGoal, setNewGoal]);

      const handleActivitySelect = useCallback((activity: Activity, goal: Goal) => {
        updateActivity(activity.id, { goalId: goal.id });
      }, [updateActivity]);

      const calculateGoalProgress = useCallback((goal: Goal) => {
        const goalActivities = activities.filter(activity => activity.goalId === goal.id);
        if (goalActivities.length === 0) return { completed: 0, total: 0, percentage: 0 };

        let totalCount = 0;
        let completedCount = 0;

        goalActivities.forEach(activity => {
          totalCount += activity.selectedDays.length;
          completedCount += activity.selectedDays.filter(dayIndex => activity.completedDays && activity.completedDays[dayIndex]).length;
        });

        return {
          completed: completedCount,
          total: totalCount,
          percentage: Math.round((completedCount / totalCount) * 100),
        };
      }, [activities]);

      const inputClasses = "w-full p-2 border rounded-md bg-black/20 text-white border-amber-400/30 placeholder-white/50 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 focus:outline-none";

      const filteredGoals = useMemo(() => {
        if (!selectedDomainFilter) return goals;
        return goals.filter(goal => goal.domainId === selectedDomainFilter);
      }, [goals, selectedDomainFilter]);

      const handleToggleCompleted = useCallback((goal: Goal) => {
        setGoals(prev =>
          prev.map(g =>
            g.id === goal.id ? { ...g, completed: !g.completed } : g
          )
        );
      }, [setGoals]);

      const handleToggleExpand = useCallback((goalId: string) => {
        setExpandedGoalId(prev => (prev === goalId ? null : goalId));
      }, []);

      const domainColors = useMemo(() => ({
        'professional': 'rgba(245,245,220,0.1)',
        'educational': 'rgba(255,255,0,0.1)',
        'health': 'rgba(144,238,144,0.1)',
        'family': 'rgba(255,0,0,0.1)',
        'social': 'rgba(210,180,140,0.1)',
        'financial': 'rgba(0,100,0,0.1)',
        'personal': 'rgba(0,0,255,0.1)',
        'spiritual': 'rgba(64,224,208,0.1)',
      }), []);

      const getActivitiesForGoal = useCallback((goalId: string) => {
        return activities.filter(activity => activity.goalId === goalId);
      }, [activities]);

      return (
        <div className="space-y-6">
          <div className="bg-black/20 p-6 rounded-lg">
            <form onSubmit={editingGoal ? handleUpdateGoal : handleAddGoal} className="space-y-4">
              <div className="flex gap-2">
                <select
                  value={newGoal.domainId}
                  onChange={(e) => setNewGoal(prev => ({ ...prev, domainId: e.target.value }))}
                  className={inputClasses}
                >
                  {LIFE_DOMAINS.map(domain => (
                    <option key={domain.id} value={domain.id}>{domain.name}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newGoal.title}
                  onChange={(e) => setNewGoal(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="اسم الهدف"
                  className={inputClasses}
                  dir="rtl"
                />
              </div>
              <textarea
                value={newGoal.description || ''}
                onChange={(e) => setNewGoal(prev => ({ ...prev, description: e.target.value }))}
                placeholder="وصف الهدف"
                className={inputClasses}
                dir="rtl"
              />
              <input
                type="number"
                value={newGoal.targetCount || ''}
                onChange={(e) => setNewGoal(prev => ({ ...prev, targetCount: e.target.value ? parseInt(e.target.value) : undefined }))}
                placeholder="العدد المستهدف"
                className={inputClasses}
                dir="rtl"
              />
              <input
                type="date"
                value={newGoal.dueDate || ''}
                onChange={(e) => setNewGoal(prev => ({ ...prev, dueDate: e.target.value }))}
                className={inputClasses}
                dir="rtl"
              />
              <button
                type="submit"
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-black p-2 rounded-md hover:from-amber-600 hover:to-orange-600 transition-all flex items-center justify-center gap-2 font-medium"
              >
                {editingGoal ? 'تعديل الهدف' : 'إضافة هدف'}
                {editingGoal ? <Edit2 size={20} /> : <Plus size={20} />}
              </button>
            </form>
          </div>
          <div className="flex items-center justify-between mb-4">
            <select
              value={selectedDomainFilter || 'all'}
              onChange={(e) => setSelectedDomainFilter(e.target.value === 'all' ? null : e.target.value)}
              className="bg-black/20 text-white rounded-lg px-3 py-1 border border-white/10 focus:border-white focus:ring-1 focus:ring-white text-sm md:text-base"
              dir="rtl"
            >
              <option value="all">جميع المجالات</option>
              {LIFE_DOMAINS.map(domain => (
                <option key={domain.id} value={domain.id}>{domain.name}</option>
              ))}
            </select>
          </div>
          <div className="space-y-4">
            {filteredGoals.map(goal => {
              const domain = LIFE_DOMAINS.find(d => d.id === goal.domainId);
              const progress = calculateGoalProgress(goal);
              const isExpired = goal.dueDate && new Date(goal.dueDate) < new Date();
              const isExpanded = expandedGoalId === goal.id;
              const goalActivities = getActivitiesForGoal(goal.id);
              const domainColorClass = domain?.color || 'gray';

              return (
                <div key={goal.id} className={`p-4 rounded-lg shadow-lg transition-all duration-300`} style={{ backgroundColor: domainColors[goal.domainId] || 'rgba(55, 65, 81, 0.3)' }}>
                  
                  {/* Goal Header */}
                  <div className="flex items-center justify-between mb-2 cursor-pointer" onClick={() => handleToggleExpand(goal.id)}>
                    <div className="flex items-center gap-2 flex-grow min-w-0">
                      {domain?.icon && <domain.icon size={24} className={`text-${domainColorClass}-400`} />}
                      <h3 className="text-xl font-bold text-white truncate" dir="rtl">
                        {goal.title}
                      </h3>
                    </div>
                    
                    <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                      {/* Toggle Button */}
                      <button
                        onClick={(e) => { e.stopPropagation(); handleToggleExpand(goal.id); }}
                        className={`p-1 rounded-full bg-white/10 text-white hover:bg-white/20 transition-transform duration-300`}
                        aria-expanded={isExpanded}
                        aria-controls={`activities-${goal.id}`}
                      >
                        {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                      </button>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-1">
                        {isExpired && !goal.completed && <span className="text-red-400 text-xs ml-1" title="انتهت المدة">⚠️</span>}
                        {goal.completed && <span className="text-green-400 text-xs ml-1" title="مكتمل">✅</span>}
                        <button
                          onClick={(e) => { e.stopPropagation(); handleToggleCompleted(goal); }}
                          className={`p-1 rounded-full transition-colors ${
                            goal.completed 
                              ? 'bg-green-500 text-white hover:bg-green-600' 
                              : 'bg-white/10 text-white hover:bg-white/20'
                          }`}
                          title={goal.completed ? "إلغاء الإكمال" : "إكمال الهدف"}
                        >
                          <Check size={18} />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleEditGoal(goal); }}
                          className={`text-amber-400/70 hover:text-amber-400 transition-colors p-1`}
                          title="تعديل"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDeleteGoal(goal.id); }}
                          className="text-red-400/70 hover:text-red-400 transition-colors p-1"
                          title="حذف"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  </div>
                  
                  {/* Goal Details */}
                  <div className="text-sm text-white/80 mb-2 space-y-1" dir="rtl">
                    <p dangerouslySetInnerHTML={{ __html: makeLinksClickable(goal.description || '') }} />
                    {goal.dueDate && (
                      <div className="flex items-center gap-1">
                        <Calendar size={14} className="text-white/50" />
                        <span>تاريخ الاستحقاق: {formatDate(new Date(goal.dueDate))}</span>
                      </div>
                    )}
                    {goal.targetCount !== undefined && (
                        <div className="flex items-center gap-1">
                            <Target size={14} className="text-white/50" />
                            <span>الهدف الكمي: {goal.targetCount}</span>
                        </div>
                    )}
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-3 pt-2 border-t border-white/10">
                    <div className="flex justify-between mb-1">
                        <span className="text-base font-medium text-white">التقدم</span>
                        <span className="text-base font-medium text-white">{progress.percentage}% ({progress.completed}/{progress.total})</span>
                    </div>
                    <div className="w-full bg-white/20 rounded-full h-2.5">
                        <div 
                            className={`h-2.5 rounded-full transition-all duration-500 ${progress.percentage === 100 ? 'bg-green-500' : 'bg-amber-400'}`} 
                            style={{ width: `${progress.percentage}%` }}
                        ></div>
                    </div>
                  </div>

                  {/* Activities Section (Conditional Rendering) */}
                  <div 
                    id={`activities-${goal.id}`}
                    className={`mt-4 pt-3 border-t border-white/20 transition-all duration-500 ease-in-out overflow-hidden ${
                      isExpanded ? 'max-h-screen opacity-100' : 'max-h-0 opacity-0'
                    }`}
                  >
                    <h4 className="text-lg font-semibold text-amber-300 mb-2" dir="rtl">الأنشطة المرتبطة:</h4>
                    {goalActivities.length > 0 ? (
                      <div className="space-y-3">
                        {goalActivities.map(activity => (
                          <div key={activity.id} className={`p-3 rounded-lg bg-black/30 border border-white/10 shadow-inner`}>
                            <div className="flex items-center justify-between">
                                <p className="text-white font-medium" dir="rtl">{activity.title}</p>
                                <button
                                    onClick={() => handleActivitySelect(activity, goal)}
                                    className="text-xs bg-blue-500/70 hover:bg-blue-500 text-white px-2 py-1 rounded transition"
                                    title="إلغاء الربط بالهدف"
                                >
                                    إلغاء الربط
                                </button>
                            </div>
                            <p className="text-xs text-white/60 mt-1" dir="rtl">{LIFE_DOMAINS.find(d => d.id === activity.domainId)?.name}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-white/60 text-sm italic" dir="rtl">لا توجد أنشطة مرتبطة بهذا الهدف حاليًا.</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }
