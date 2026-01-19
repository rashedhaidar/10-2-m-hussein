import React, { useState, useRef, useContext, useEffect, useCallback, useMemo } from 'react';
import { Activity } from '../types/activity';
import { LIFE_DOMAINS } from '../types/domains';
import { useWeekSelection } from '../hooks/useWeekSelection';
import { DAYS } from '../constants/days';
import { Brain, Award, Calendar, Download, Upload, Check, X, AlertTriangle, FileDown, FileUp, Eye, EyeOff, Plus, BookOpen, MessageSquare, Sparkles, Zap, Target, Heart, Users, DollarSign, Globe, Feather, BarChart3 } from 'lucide-react';
import { ProgressView } from './ProgressView';
import { WeekSelector } from './WeekSelector';
import { ActivityContext } from '../context/ActivityContext';
import { formatDate, getCurrentWeekDates, getDateOfWeek, getTotalWeeks, getStorageDateKey } from '../utils/dateUtils';
import { makeLinksClickable } from '../utils/linkUtils';
import { AIInsights } from './AIInsights';

interface EvaluationProps {
  activities: Activity[];
}

export function Evaluation({ activities }: EvaluationProps) {
  const weekSelection = useWeekSelection();
  const { selectedDate, weekNumber, year, changeWeek } = weekSelection;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { addActivity, updateActivity, deleteActivity } = useContext(ActivityContext);
  
  const [filterScope, setFilterScope] = useState<'week' | 'month' | 'all'>('week'); 
  const [showDomains, setShowDomains] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const [achievements, setAchievements] = useState<string[]>([]);
  const [transactions, setTransactions] = useState<any[]>(() => {
    const saved = localStorage.getItem('financialTransactions');
    return saved ? JSON.parse(saved) : [];
  });

  const weekStartDate = useMemo(() => getDateOfWeek(weekNumber, year), [weekNumber, year]);
  const weekDates = useMemo(() => getCurrentWeekDates(weekStartDate), [weekStartDate]);

  // Load achievements when week/year changes
  useEffect(() => {
    const savedAchievements = localStorage.getItem(`achievements-${weekNumber}-${year}`);
    if (savedAchievements) {
      try {
        setAchievements(JSON.parse(savedAchievements));
      } catch (e) {
        setAchievements([]);
      }
    } else {
      setAchievements([]);
    }
  }, [weekNumber, year]);

  const calculateDomainProgress = useCallback((domainId: string, activitiesToUse: Activity[]) => {
    const domainActivities = activitiesToUse.filter(a => a.domainId === domainId);
    if (domainActivities.length === 0) return { completed: 0, total: 0, percentage: 0 };

    let totalCount = 0;
    let completedCount = 0;

    domainActivities.forEach(activity => {
      totalCount += activity.selectedDays.length;
      completedCount += activity.selectedDays.filter(dayIndex => activity.completedDays && activity.completedDays[dayIndex]).length;
    });

    return {
      completed: completedCount,
      total: totalCount,
      percentage: totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0,
    };
  }, []);

  const overallCompletionRate = useCallback((activitiesToUse: Activity[]) => {
    const totalActivities = activitiesToUse.reduce((acc, activity) => acc + activity.selectedDays.length, 0);
    if (totalActivities === 0) return { completed: 0, total: 0, percentage: 0 };

    let completedCount = 0;
    activitiesToUse.forEach(activity => {
      completedCount += activity.selectedDays.filter(dayIndex => activity.completedDays && activity.completedDays[dayIndex]).length;
    });
    return {
      completed: completedCount,
      total: totalActivities,
      percentage: Math.round((completedCount / totalActivities) * 100),
    };
  }, []);

  const handleExport = useCallback((format: 'text' | 'json') => {
    const allData = {
      activities: activities,
      goals: JSON.parse(localStorage.getItem('goals') || '[]'),
      achievements: {},
      transactions: transactions,
      freeWriting: {},
      decisions: {},
      positiveNotes: {},
    };
  
    const currentYear = new Date().getFullYear();
    const startYear = currentYear - 1;
    const endYear = currentYear + 1;

    for (let y = startYear; y <= endYear; y++) {
      const weeksInYear = getTotalWeeks(y);
      for (let w = 1; w <= weeksInYear; w++) {
        const weekKey = `${w}-${y}`;
        const savedAch = localStorage.getItem(`achievements-${weekKey}`);
        if (savedAch) allData.achievements[weekKey] = JSON.parse(savedAch);
  
        const wStart = getDateOfWeek(w, y);
        const wDates = getCurrentWeekDates(wStart);
        
        wDates.forEach((date) => {
          const dateKey = getStorageDateKey(date);
          const fw = localStorage.getItem(`freeWriting-${dateKey}`);
          const dec = localStorage.getItem(`decisions-${dateKey}`);
          const pn = localStorage.getItem(`positiveNotes-${dateKey}`);
          
          if (fw) allData.freeWriting[dateKey] = fw;
          if (dec) allData.decisions[dateKey] = dec;
          if (pn) allData.positiveNotes[dateKey] = JSON.parse(pn);
        });
      }
    }
  
    const dataStr = JSON.stringify(allData, null, 2);
    const blob = new Blob([dataStr], { type: format === 'json' ? 'application/json' : 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `life_tracker_backup_${new Date().toISOString().split('T')[0]}.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [activities, transactions]);

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const importedData = JSON.parse(event.target?.result as string);
  
        if (importedData.activities) {
          localStorage.setItem('activities', JSON.stringify(importedData.activities));
        }
        if (importedData.goals) {
          localStorage.setItem('goals', JSON.stringify(importedData.goals));
        }
        if (importedData.achievements) {
          Object.entries(importedData.achievements).forEach(([key, val]) => {
            localStorage.setItem(`achievements-${key}`, JSON.stringify(val));
          });
        }
        if (importedData.transactions) {
          localStorage.setItem('financialTransactions', JSON.stringify(importedData.transactions));
        }
        if (importedData.freeWriting) {
          Object.entries(importedData.freeWriting).forEach(([key, val]) => {
            localStorage.setItem(`freeWriting-${key}`, val as string);
          });
        }
        if (importedData.decisions) {
          Object.entries(importedData.decisions).forEach(([key, val]) => {
            localStorage.setItem(`decisions-${key}`, val as string);
          });
        }
        if (importedData.positiveNotes) {
          Object.entries(importedData.positiveNotes).forEach(([key, val]) => {
            localStorage.setItem(`positiveNotes-${key}`, JSON.stringify(val));
          });
        }
  
        alert('تم استيراد البيانات بنجاح!');
        window.location.reload();
      } catch (error) {
        alert('خطأ في قراءة الملف. تأكد من أنه ملف JSON صحيح.');
      }
    };
    reader.readAsText(file);
  }, []);

  const handleAchievementChange = (index: number, value: string) => {
    const newAchievements = [...achievements];
    newAchievements[index] = value;
    setAchievements(newAchievements);
    localStorage.setItem(`achievements-${weekNumber}-${year}`, JSON.stringify(newAchievements));
  };

  const handleAddAchievement = () => setAchievements([...achievements, '']);
  
  const handleRemoveAchievement = (index: number) => {
    const newAchievements = achievements.filter((_, i) => i !== index);
    setAchievements(newAchievements);
    localStorage.setItem(`achievements-${weekNumber}-${year}`, JSON.stringify(newAchievements));
  };

  const domainStyleMap = useMemo(() => ({
    'professional': { color: '#00FFFF', icon: Zap, name: 'المهني' },
    'educational': { color: '#BF00FF', icon: BookOpen, name: 'التعليمي' },
    'health': { color: '#39FF14', icon: Heart, name: 'الصحي' },
    'family': { color: '#FF1493', icon: Users, name: 'العائلي' },
    'social': { color: '#FF8C00', icon: Globe, name: 'الاجتماعي' },
    'financial': { color: '#00FA9A', icon: DollarSign, name: 'المالي' },
    'personal': { color: '#1E90FF', icon: Feather, name: 'الشخصي' },
    'spiritual': { color: '#FFFFFF', icon: Target, name: 'الروحي' },
  }), []);

  const filteredActivities = useMemo(() => {
    if (filterScope === 'week') {
      return activities.filter(a => a.weekNumber === weekNumber && a.year === year);
    }
    if (filterScope === 'month') {
      return activities.filter(a => {
        const d = new Date(a.createdAt);
        return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
      });
    }
    return activities;
  }, [activities, filterScope, weekNumber, year, selectedMonth, selectedYear]);

  const filteredOverallRate = useMemo(() => overallCompletionRate(filteredActivities), [filteredActivities, overallCompletionRate]);

  const mergedActivities = useMemo(() => {
    const merged: Record<string, { title: string; domainId: string; planned: number; completed: number }> = {};
    filteredActivities.forEach(a => {
      if (!merged[a.title]) {
        merged[a.title] = { title: a.title, domainId: a.domainId, planned: 0, completed: 0 };
      }
      merged[a.title].planned += a.selectedDays.length;
      if (a.completedDays) {
        merged[a.title].completed += a.selectedDays.filter(dayIdx => a.completedDays![dayIdx]).length;
      }
    });
    return Object.values(merged);
  }, [filteredActivities]);

  return (
    <div className="p-6 bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 rounded-2xl shadow-2xl text-white border border-white/10" dir="rtl">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center justify-between mb-8 gap-4 border-b border-white/10 pb-6">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-fuchsia-500/20 rounded-2xl border border-fuchsia-500/30">
            <BarChart3 className="text-fuchsia-400" size={32} />
          </div>
          <div>
            <h2 className="text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-white to-fuchsia-300">
              لوحة تقييم الأداء
            </h2>
            <p className="text-white/50 text-sm">تحليل شامل لإنجازاتك وأهدافك</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowDomains(!showDomains)} 
            className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 transition-all border border-white/10"
            title={showDomains ? "إخفاء المجالات" : "إظهار المجالات"}
          >
            {showDomains ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
          
          <div className="relative">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 p-2.5 rounded-xl flex items-center gap-2 transition-all border border-emerald-500/30"
            >
              <Download size={20} />
              <span className="hidden md:inline font-bold">البيانات</span>
            </button>
            {dropdownOpen && (
              <div className="absolute top-full left-0 mt-2 bg-slate-900 border border-white/10 rounded-xl shadow-2xl z-50 w-56 overflow-hidden backdrop-blur-xl">
                <button onClick={() => { handleExport('json'); setDropdownOpen(false); }} className="w-full text-right p-4 hover:bg-white/5 flex items-center justify-between gap-2 border-b border-white/5">
                  <span>تصدير JSON</span> <FileDown size={18} className="text-blue-400" />
                </button>
                <button onClick={() => { fileInputRef.current?.click(); setDropdownOpen(false); }} className="w-full text-right p-4 hover:bg-white/5 flex items-center justify-between gap-2">
                  <span>استيراد بيانات</span> <FileUp size={18} className="text-emerald-400" />
                </button>
              </div>
            )}
            <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileChange} accept=".json" />
          </div>
        </div>
      </div>

      {/* Scope Selector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        <div className="lg:col-span-7 flex flex-wrap gap-2 p-1.5 bg-black/40 rounded-2xl border border-white/5">
          {[
            { id: 'week', label: 'الأسبوع الحالي' },
            { id: 'month', label: 'الشهر المحدد' },
            { id: 'all', label: 'كافة الأنشطة' }
          ].map((scope) => (
            <button
              key={scope.id}
              onClick={() => setFilterScope(scope.id as any)}
              className={`flex-1 px-6 py-3 rounded-xl text-sm font-bold transition-all ${
                filterScope === scope.id 
                ? 'bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white shadow-lg shadow-fuchsia-500/20' 
                : 'text-white/50 hover:text-white hover:bg-white/5'
              }`}
            >
              {scope.label}
            </button>
          ))}
        </div>

        <div className="lg:col-span-5 flex items-center justify-end gap-3">
          {filterScope === 'week' && (
            <WeekSelector currentDate={selectedDate} onWeekChange={changeWeek} />
          )}
          {filterScope === 'month' && (
            <div className="flex gap-2 w-full">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                className="flex-1 bg-black/40 text-white rounded-xl px-4 py-3 border border-white/10 focus:ring-2 focus:ring-fuchsia-500 outline-none"
              >
                {["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"].map((m, i) => (
                  <option key={i} value={i}>{m}</option>
                ))}
              </select>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                className="w-32 bg-black/40 text-white rounded-xl px-4 py-3 border border-white/10 focus:ring-2 focus:ring-fuchsia-500 outline-none"
              >
                {[2023, 2024, 2025].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Main Stats */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 mb-8">
        <div className="xl:col-span-2 bg-gradient-to-br from-fuchsia-600/10 to-purple-600/10 p-8 rounded-3xl border border-fuchsia-500/20 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-fuchsia-500/10 blur-[100px] -z-10" />
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="relative">
              <svg className="w-48 h-48 transform -rotate-90">
                <circle cx="96" cy="96" r="88" stroke="currentColor" strokeWidth="12" fill="transparent" className="text-white/5" />
                <circle 
                  cx="96" cy="96" r="88" stroke="currentColor" strokeWidth="12" fill="transparent" 
                  strokeDasharray={552.92}
                  strokeDashoffset={552.92 - (552.92 * filteredOverallRate.percentage) / 100}
                  className="text-fuchsia-500 transition-all duration-1000 ease-out"
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-5xl font-black text-white">{filteredOverallRate.percentage}%</span>
                <span className="text-white/40 text-xs font-bold uppercase tracking-widest">معدل الإنجاز</span>
              </div>
            </div>
            
            <div className="flex-1 space-y-6">
              <div>
                <h3 className="text-2xl font-bold mb-2">ملخص الأداء</h3>
                <p className="text-white/60 leading-relaxed">
                  لقد قمت بإكمال <span className="text-fuchsia-400 font-bold">{filteredOverallRate.completed}</span> نشاطاً من أصل <span className="text-white font-bold">{filteredOverallRate.total}</span> نشاطاً مخططاً له.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-black/20 p-4 rounded-2xl border border-white/5">
                  <div className="text-white/40 text-xs mb-1">الأنشطة المكتملة</div>
                  <div className="text-2xl font-bold text-emerald-400">{filteredOverallRate.completed}</div>
                </div>
                <div className="bg-black/20 p-4 rounded-2xl border border-white/5">
                  <div className="text-white/40 text-xs mb-1">قيد التنفيذ</div>
                  <div className="text-2xl font-bold text-amber-400">{filteredOverallRate.total - filteredOverallRate.completed}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-slate-800/40 p-6 rounded-3xl border border-white/10">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
            <Sparkles className="text-amber-400" size={20} />
            توزيع المجالات
          </h3>
          <div className="space-y-4">
            {LIFE_DOMAINS.slice(0, 5).map(domain => {
              const prog = calculateDomainProgress(domain.id, filteredActivities);
              const style = domainStyleMap[domain.id as keyof typeof domainStyleMap];
              return (
                <div key={domain.id} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-white/70">{domain.name}</span>
                    <span className="font-bold" style={{ color: style.color }}>{prog.percentage}%</span>
                  </div>
                  <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                    <div 
                      className="h-full transition-all duration-1000" 
                      style={{ width: `${prog.percentage}%`, backgroundColor: style.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* AI Insights Integration - FIXED: Passing weekSelection prop */}
      <div className="mb-8">
        <AIInsights activities={filteredActivities} weekSelection={weekSelection} />
      </div>

      {/* Domain Details Grid */}
      {showDomains && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {LIFE_DOMAINS.map(domain => {
            const progress = calculateDomainProgress(domain.id, filteredActivities);
            const style = domainStyleMap[domain.id as keyof typeof domainStyleMap];
            const DomainIcon = style.icon;
            const domainActivities = mergedActivities.filter(a => a.domainId === domain.id);

            if (domainActivities.length === 0) return null;

            return (
              <div key={domain.id} className="bg-slate-800/30 rounded-2xl border border-white/5 overflow-hidden hover:border-white/20 transition-all group">
                <div className="p-5 border-b border-white/5 flex items-center justify-between bg-white/5">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg" style={{ backgroundColor: `${style.color}20` }}>
                      <DomainIcon size={20} style={{ color: style.color }} />
                    </div>
                    <h4 className="font-bold text-lg">{domain.name}</h4>
                  </div>
                  <span className="text-xs font-black px-3 py-1 rounded-full bg-black/40" style={{ color: style.color }}>
                    {progress.percentage}%
                  </span>
                </div>
                <div className="p-4">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-white/30 text-right">
                        <th className="pb-3 font-medium">النشاط</th>
                        <th className="pb-3 font-medium text-center">الإنجاز</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {domainActivities.map((activity, idx) => (
                        <tr key={idx} className="group/row">
                          <td className="py-3 text-white/80 group-hover/row:text-white transition-colors">{activity.title}</td>
                          <td className="py-3 text-center font-mono">
                            <span className={activity.completed === activity.planned ? 'text-emerald-400' : 'text-white/50'}>
                              {activity.completed}/{activity.planned}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Achievements Section */}
      <div className="bg-gradient-to-br from-amber-500/10 to-orange-500/10 p-8 rounded-3xl border border-amber-500/20">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-amber-500/20 rounded-2xl">
              <Award className="text-amber-400" size={28} />
            </div>
            <h3 className="text-2xl font-bold text-amber-100">أبرز إنجازات الأسبوع</h3>
          </div>
          <button
            onClick={handleAddAchievement}
            className="bg-amber-500 hover:bg-amber-600 text-black font-black px-6 py-2.5 rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-amber-500/20"
          >
            <Plus size={20} />
            إضافة إنجاز
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {achievements.map((achievement, index) => (
            <div key={index} className="group relative flex items-center bg-black/40 p-4 rounded-2xl border border-white/5 focus-within:border-amber-500/50 transition-all">
              <span className="text-amber-500/50 font-black text-xl ml-4">#{index + 1}</span>
              <input
                type="text"
                value={achievement}
                onChange={(e) => handleAchievementChange(index, e.target.value)}
                className="flex-grow bg-transparent border-none text-white placeholder:text-white/20 focus:ring-0 outline-none text-lg"
                placeholder="اكتب إنجازاً تفتخر به..."
              />
              <button
                onClick={() => handleRemoveAchievement(index)}
                className="p-2 text-white/20 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
              >
                <X size={20} />
              </button>
            </div>
          ))}
          {achievements.length === 0 && (
            <div className="md:col-span-2 py-12 text-center border-2 border-dashed border-white/5 rounded-3xl">
              <p className="text-white/30">لا توجد إنجازات مسجلة لهذا الأسبوع بعد.</p>
            </div>
          )}
        </div>
      </div>

      {/* Daily Logs (Only for Week Scope) */}
      {filterScope === 'week' && (
        <div className="mt-12 space-y-8">
          <div className="bg-slate-800/30 rounded-3xl border border-white/5 overflow-hidden">
            <div className="p-6 border-b border-white/5 flex items-center gap-3 bg-white/5">
              <MessageSquare className="text-blue-400" size={24} />
              <h3 className="text-xl font-bold">القرارات اليومية</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-black/20">
                    {DAYS.map((day, i) => (
                      <th key={day} className="p-4 text-right border-l border-white/5 min-w-[200px]">
                        <div className="text-white/40 text-xs mb-1">{formatDate(weekDates[i])}</div>
                        <div className="text-white font-bold">{day}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    {weekDates.map((date, i) => {
                      const decisions = localStorage.getItem(`decisions-${getStorageDateKey(date)}`);
                      return (
                        <td key={i} className="p-4 border-l border-white/5 align-top h-40">
                          <div 
                            className="text-sm text-white/70 leading-relaxed line-clamp-6"
                            dangerouslySetInnerHTML={{ __html: makeLinksClickable(decisions || '---') }}
                          />
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-slate-800/30 rounded-3xl border border-white/5 overflow-hidden">
            <div className="p-6 border-b border-white/5 flex items-center gap-3 bg-white/5">
              <Sparkles className="text-pink-400" size={24} />
              <h3 className="text-xl font-bold">النقاط الإيجابية</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-black/20">
                    {DAYS.map((day, i) => (
                      <th key={day} className="p-4 text-right border-l border-white/5 min-w-[200px]">
                        <div className="text-white/40 text-xs mb-1">{formatDate(weekDates[i])}</div>
                        <div className="text-white font-bold">{day}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    {weekDates.map((date, i) => {
                      const notes = localStorage.getItem(`positiveNotes-${getStorageDateKey(date)}`);
                      let parsedNotes: string[] = [];
                      if (notes) try { parsedNotes = JSON.parse(notes); } catch (e) {}
                      return (
                        <td key={i} className="p-4 border-l border-white/5 align-top h-40">
                          <ul className="space-y-2">
                            {parsedNotes.length > 0 ? parsedNotes.map((n, idx) => (
                              <li key={idx} className="text-xs text-white/60 flex gap-2">
                                <span className="text-pink-500">•</span>
                                <span dangerouslySetInnerHTML={{ __html: makeLinksClickable(n) }} />
                              </li>
                            )) : <li className="text-white/20 text-xs">لا يوجد</li>}
                          </ul>
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
