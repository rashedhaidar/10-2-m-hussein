import React, { useState, useCallback, useMemo, useRef } from 'react';
    import { Plus, Bell, Trash2, Check, ChevronDown, ChevronUp, X, Edit2, Target, Eye, EyeOff, Search, Calendar as CalendarIcon } from 'lucide-react';
    import { Activity } from '../../types/activity';
    import { LIFE_DOMAINS } from '../../types/domains';
    import { ActivityProgress } from '../ActivityProgress';
    import { WeekSelector } from '../WeekSelector';
    import { useWeekSelection } from '../../hooks/useWeekSelection';
    import { DAYS } from '../../constants/days';
    import { WeekDisplay } from '../WeekDisplay';
    import { getDateOfWeek, getCurrentWeekDates, formatDate } from '../../utils/dateUtils';
    import { ActivityForm } from '../ActivityForm';
    import { ActivityContext } from '../../context/ActivityContext';
    import { makeLinksClickable } from '../../utils/linkUtils';
    import { DayBoxModal } from '../DayBoxModal';
    import { SearchInput } from './SearchInput';
    import { DayContent } from './DayContent';
    import { TableHeader } from './TableHeader';

    interface WeeklyScheduleProps {
      activities: Activity[];
      onToggleReminder: (activityId: string, dayIndex: number) => void;
      onEditActivity: (id: string, updates: Partial<Activity>) => void;
      onDeleteActivity: (id: string) => void;
    }

    export function WeeklySchedule({
      activities,
      onToggleReminder,
      onEditActivity,
      onDeleteActivity,
    }: WeeklyScheduleProps) {
      const { selectedDate, weekNumber, year, changeWeek } = useWeekSelection();
      const [selectedDay, setSelectedDay] = useState<number | null>(null);
      const [showConfirmation, setShowConfirmation] = useState(false);
      const [activityToDelete, setActivityToDelete] = useState<{id: string, dayIndex: number | null} | null>(null);
      const [hoveredDay, setHoveredDay] = useState<number | null>(null);
      const { addActivity } = React.useContext(ActivityContext);
      const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
      const [showGoals, setShowGoals] = useState(false);
      const [searchTerm, setSearchTerm] = useState('');
      const [searchResults, setSearchResults] = useState<any[]>([]);
      const [searchActive, setSearchActive] = useState(false);
      const searchInputRef = useRef<HTMLInputElement>(null);

      const weekStartDate = useMemo(() => getDateOfWeek(weekNumber, year), [weekNumber, year]);
      const weekDates = useMemo(() => getCurrentWeekDates(weekStartDate), [weekStartDate]);

      const currentWeekActivities = useMemo(() => activities.filter(activity =>
        activity.weekNumber === weekNumber &&
        activity.year === year
      ), [activities, weekNumber, year]);

      const handleAddActivity = useCallback((activity: Omit<Activity, 'id' | 'createdAt' | 'domainId'>) => {
        if (selectedDay !== null) {
          addActivity({
            ...activity,
            selectedDays: [selectedDay],
            weekNumber,
            year
          });
          setSelectedDay(null);
        }
      }, [selectedDay, addActivity, weekNumber, year]);

      const handleEditActivity = useCallback((activity: Activity) => {
        setEditingActivity(activity);
      }, []);

      const confirmDelete = useCallback(() => {
        if (activityToDelete) {
          const { id, dayIndex } = activityToDelete;
          if (dayIndex !== null) {
            onEditActivity(id, {
              completedDays: {
                ...activities.find(a => a.id === id)?.completedDays,
                [dayIndex]: false
              }
            });
          } else {
            onDeleteActivity(id);
          }
          setActivityToDelete(null);
          setShowConfirmation(false);
        }
      }, [activityToDelete, onEditActivity, onDeleteActivity, activities]);

      const cancelDelete = useCallback(() => {
        setActivityToDelete(null);
        setShowConfirmation(false);
      }, []);

      const handleSaveActivity = useCallback((updatedActivity: Activity) => {
        onEditActivity(editingActivity!.id, updatedActivity);
        setEditingActivity(null);
      }, [onEditActivity, editingActivity]);

      const toggleShowGoals = useCallback(() => {
        setShowGoals(!showGoals);
      }, [showGoals]);

      const calculateDayProgress = useCallback((dayIndex: number) => {
        const dayActivities = currentWeekActivities.filter(activity => activity.selectedDays?.includes(dayIndex));
        if (dayActivities.length === 0) return 0;

        let totalCount = 0;
        let completedCount = 0;

        dayActivities.forEach(activity => {
          totalCount += 1;
          if (activity.completedDays && activity.completedDays[dayIndex]) {
            completedCount += 1;
          }
        });

        return Math.round((completedCount / totalCount) * 100);
      }, [currentWeekActivities]);

      const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const term = e.target.value;
        setSearchTerm(term);
        if (term) {
          const results = activities.reduce((acc, activity) => {
            const activityWeekStartDate = getDateOfWeek(activity.weekNumber, activity.year);
            const activityWeekDates = getCurrentWeekDates(activityWeekStartDate);

            if (
              activity.title.toLowerCase().includes(term.toLowerCase()) ||
              (activity.description && activity.description.toLowerCase().includes(term.toLowerCase()))
            ) {
              activity.selectedDays.forEach(dayIndex => {
                acc.push({
                  activity,
                  dayIndex,
                  date: activityWeekDates[dayIndex],
                  weekNumber: activity.weekNumber,
                  year: activity.year
                });
              });
            }
            return acc;
          }, [] as { activity: Activity, dayIndex: number, date: Date, weekNumber: number, year: number }[]);
          setSearchResults(results);
        } else {
          setSearchResults([]);
        }
      };

      const handleSearchResultClick = (activity: Activity, dayIndex: number, weekNumber: number, year: number, date: Date) => {
        // Navigate to the correct week if necessary
        if (weekNumber !== selectedDate.getFullYear() || year !== selectedDate.getFullYear()) {
          changeWeek(weekNumber, year);
        }
        
        // Wait for week change to potentially update state, then scroll
        setTimeout(() => {
            const activityElement = document.getElementById(`activity-${activity.id}-${dayIndex}`);
            if (activityElement) {
              activityElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
              setSearchTerm('');
              setSearchResults([]);
              setSearchActive(false);
            }
        }, 100); // Small delay to allow week change to propagate
      };

      const handleSearchClick = () => {
        setSearchActive(true);
        if (searchInputRef.current) {
          searchInputRef.current.focus();
        }
      };

      const handleSearchBlur = () => {
        // Use a timeout to allow click events on search results to register before hiding the dropdown
        setTimeout(() => {
          if (searchTerm && searchResults.length > 0) {
            // Keep active if results are present and user might click one
          } else {
            setSearchActive(false);
          }
        }, 150);
      };

      return (
        <div className="space-y-6 p-4" dir="rtl">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2 w-full md:w-auto">
                <CalendarIcon size={24} className="text-white/80"/>
                <WeekSelector
                  currentDate={selectedDate}
                  onWeekChange={changeWeek}
                />
            </div>
            <div className="w-full md:w-1/3">
                <SearchInput
                  searchTerm={searchTerm}
                  onSearchChange={handleSearchChange}
                  onSearchClick={handleSearchClick}
                  onSearchBlur={handleSearchBlur}
                  searchResults={searchResults}
                  onSearchResultClick={handleSearchResultClick}
                  searchInputRef={searchInputRef}
                  searchActive={searchActive}
                  setSearchActive={setSearchActive}
                  resultCount={searchResults.length}
                />
            </div>
          </div>
          
          <div className="overflow-x-auto shadow-2xl rounded-xl border border-white/10">
            <table className="w-full border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-slate-800/80 backdrop-blur-sm sticky top-0 z-10">
                  {DAYS.map((day, dayIndex) => (
                    <th key={day} className="p-2 text-white border-l border-white/10 last:border-l-0 text-center">
                      <div className="flex items-center justify-center flex-col">
                        <div className="flex items-center justify-center gap-1 mb-1">
                          <span className="text-sm font-medium">{day}</span>
                          <button
                            onClick={() => setSelectedDay(dayIndex)}
                            className="p-1 rounded-full text-teal-400 hover:bg-white/10 transition-colors"
                            title={`إضافة نشاط ليوم ${day}`}
                          >
                            <Plus size={16} />
                          </button>
                        </div>
                        <span className="text-xs text-white/60 mb-1">
                          {weekDates && formatDate(weekDates[dayIndex])}
                        </span>
                        <DayProgressIndicator percentage={calculateDayProgress(dayIndex)}/>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="bg-slate-900/50">
                  {DAYS.map((_, dayIndex) => (
                    <td
                      key={dayIndex}
                      className={`p-3 border-l border-white/10 align-top transition-all duration-300 ${hoveredDay !== null && hoveredDay !== dayIndex ? 'opacity-60' : 'opacity-100'}`}
                      onMouseEnter={() => setHoveredDay(dayIndex)}
                      onMouseLeave={() => setHoveredDay(null)}
                    >
                      {selectedDay === dayIndex && (
                        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
                          <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-6 rounded-2xl w-full max-w-lg relative shadow-2xl border border-teal-500/50">
                            <button
                              onClick={() => setSelectedDay(null)}
                              className="absolute top-4 left-4 text-white/70 hover:text-white p-1 rounded-full hover:bg-white/10 transition-colors"
                            >
                              <X size={24} />
                            </button>
                            <h2 className="text-2xl font-extrabold text-white mb-6 text-right border-b border-white/10 pb-2">
                              إضافة نشاط ليوم {DAYS[dayIndex]}
                            </h2>
                            <ActivityForm
                              onSubmit={handleAddActivity}
                              weekNumber={weekNumber}
                              year={year}
                              initialDomainId={null}
                              hideDomainsSelect={false}
                              selectedDay={selectedDay}
                            />
                          </div>
                        </div>
                      )}
                      <DayContent
                        dayIndex={dayIndex}
                        activities={currentWeekActivities}
                        onEditActivity={onEditActivity}
                        onDeleteActivity={onDeleteActivity}
                        setActivityToDelete={setActivityToDelete}
                        setShowConfirmation={setShowConfirmation}
                        setEditingActivity={setEditingActivity}
                        showGoals={showGoals}
                        weekDates={weekDates}
                      />
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <div className="flex justify-center mt-4">
            <button
              onClick={toggleShowGoals}
              className="p-3 rounded-full hover:bg-white/10 text-white/70 hover:text-white transition-colors shadow-md border border-white/10"
              title={showGoals ? "إخفاء الأهداف" : "إظهار الأهداف"}
            >
              {showGoals ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
          {editingActivity && (
            <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
              <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-6 rounded-2xl w-full max-w-lg relative shadow-2xl border border-purple-500/50">
                <button
                  onClick={() => setEditingActivity(null)}
                  className="absolute top-4 left-4 text-white/70 hover:text-white p-1 rounded-full hover:bg-white/10 transition-colors"
                >
                  <X size={24} />
                </button>
                <h2 className="text-2xl font-extrabold text-white mb-6 text-right border-b border-white/10 pb-2">
                  تعديل النشاط
                </h2>
                <ActivityForm
                  onSubmit={(updatedActivity) => {
                    handleSaveActivity({ ...editingActivity, ...updatedActivity });
                  }}
                  initialDomainId={editingActivity.domainId}
                  weekNumber={editingActivity.weekNumber}
                  year={editingActivity.year}
                  activity={editingActivity}
                />
              </div>
            </div>
          )}
          {showConfirmation && (
            <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm">
              <div className="bg-slate-800 p-6 rounded-xl shadow-2xl border border-red-500/50 max-w-sm w-full">
                <h3 className="text-xl font-bold text-white mb-3">تأكيد الحذف</h3>
                <p className="mb-6 text-white/80">هل أنت متأكد من أنك تريد إلغاء هذا النشاط؟ (سيتم إزالته من هذا اليوم فقط إذا كان مكتملًا)</p>
                <div className="flex justify-end gap-4">
                  <button onClick={cancelDelete} className="bg-gray-600 hover:bg-gray-500 text-white font-semibold py-2 px-4 rounded-lg transition">
                    إلغاء
                  </button>
                  <button onClick={confirmDelete} className="bg-red-600 hover:bg-red-500 text-white font-semibold py-2 px-4 rounded-lg transition shadow-md">
                    نعم، احذف
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      );
    }
