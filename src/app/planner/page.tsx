'use client';

import React, { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, 
  Sparkles, 
  Check, 
  Trash2, 
  Loader2, 
  Plus, 
  Clock,
  BookOpen,
  ArrowRight,
  TrendingUp,
  Award
} from 'lucide-react';
import { dbService } from '@/services/dbService';
import { aiService } from '@/services/aiService';
import { StudyPlan } from '@/types';

export default function Planner() {
  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Setup Generator Form states
  const [setupSubject, setSetupSubject] = useState('Computer Networks');
  const [setupDays, setSetupDays] = useState(7);
  const [generating, setGenerating] = useState(false);
  const [genStep, setGenStep] = useState('');

  // Active view state
  const [activePlanId, setActivePlanId] = useState<string | null>(null);

  useEffect(() => {
    async function loadPlans() {
      try {
        const storedPlans = await dbService.getStudyPlans();
        setPlans(storedPlans);
        if (storedPlans.length > 0) {
          setActivePlanId(storedPlans[0].id);
        }

        const progressList = await dbService.getProgress();
        setSubjects(progressList.map(p => p.subject));
      } catch (err) {
        console.error("Failed to load plans:", err);
      } finally {
        setLoading(false);
      }
    }
    loadPlans();
  }, []);

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setGenStep('Analyzing exam syllabus concepts...');

    try {
      await new Promise(r => setTimeout(r, 600));
      setGenStep('Structuring dynamic day-by-day milestones...');

      await new Promise(r => setTimeout(r, 600));
      setGenStep('Curating study checklists and tasks...');

      const newPlanData = await aiService.generateStudyPlan(setupSubject, setupDays);
      const savedPlan = await dbService.saveStudyPlan({
        user_id: 'usr-default',
        ...newPlanData
      });

      setPlans(prev => [...prev, savedPlan]);
      setActivePlanId(savedPlan.id);

      // Add Notification
      await dbService.addNotification(
        'Study Plan Created', 
        `Your AI study plan for "${setupSubject}" is ready. Open the Planner tab to see your schedule.`
      );
    } catch (err) {
      console.error(err);
      alert("Error generating study plan. Try again.");
    } finally {
      setGenerating(false);
      setGenStep('');
    }
  };

  const handleToggleTask = async (planId: string, dayId: string, taskId: string, currentVal: boolean) => {
    try {
      const updatedPlan = await dbService.updateStudyTask(planId, dayId, taskId, !currentVal);
      setPlans(prev => prev.map(p => p.id === planId ? updatedPlan : p));
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeletePlan = async (id: string) => {
    if (!confirm("Are you sure you want to delete this study schedule?")) return;
    try {
      await dbService.deleteStudyPlan(id);
      const remaining = plans.filter(p => p.id !== id);
      setPlans(remaining);
      setActivePlanId(remaining.length > 0 ? remaining[0].id : null);
    } catch (err) {
      console.error(err);
    }
  };

  const activePlan = plans.find(p => p.id === activePlanId);

  // Compute tasks stats
  const getTasksStats = (plan: StudyPlan) => {
    let total = 0;
    let completed = 0;
    plan.days.forEach(d => {
      d.tasks.forEach(t => {
        total++;
        if (t.completed) completed++;
      });
    });
    return {
      total,
      completed,
      percentage: total > 0 ? Math.round((completed / total) * 100) : 0
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin text-primary mr-2" />
        <span className="text-sm">Loading planner schedules...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      
      {/* Header section */}
      <div>
        <h1 className="font-heading font-bold text-2xl text-white">AI Study Schedule Planner</h1>
        <p className="text-sm text-slate-400">Construct day-by-day revision maps. Check off items to build your exam readiness profile.</p>
      </div>

      {plans.length === 0 ? (
        /* ================= EMPTY STATE / SETUP SCREEN ================= */
        <div className="max-w-xl mx-auto glass-panel p-8 rounded-3xl border border-slate-800/40 shadow-xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center mx-auto mb-1 animate-pulse">
              <CalendarIcon className="w-6 h-6" />
            </div>
            <h2 className="font-heading font-bold text-lg text-white">Generate Study Plan</h2>
            <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
              Our AI scheduler maps your course syllabi, spacing out topics daily to prevent cognitive overload.
            </p>
          </div>

          {generating ? (
            <div className="py-12 flex flex-col items-center justify-center text-center gap-3 bg-slate-900/20 rounded-2xl border border-slate-800">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-xs font-semibold text-slate-200">{genStep}</p>
            </div>
          ) : (
            <form onSubmit={handleGeneratePlan} className="space-y-4">
              {/* Subject Select */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Target subject</label>
                <select 
                  value={setupSubject}
                  onChange={(e) => setSetupSubject(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl glass-input text-xs"
                >
                  {subjects.length > 0 ? (
                    subjects.map(sub => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))
                  ) : (
                    <>
                      <option value="Computer Networks">Computer Networks</option>
                      <option value="Database Management Systems">Database Management Systems</option>
                      <option value="Data Structures & Algorithms">Data Structures & Algorithms</option>
                    </>
                  )}
                </select>
              </div>

              {/* Days duration button */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Plan Duration</label>
                <div className="grid grid-cols-3 gap-2">
                  {[3, 7, 14].map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setSetupDays(days)}
                      className={`py-2 text-center rounded-xl text-xs font-semibold border transition-all ${
                        setupDays === days 
                          ? 'bg-primary/20 border-primary text-primary' 
                          : 'bg-slate-900/40 border-slate-800/60 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {days} Days
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-semibold text-sm transition-all shadow-lg hover:opacity-95"
              >
                <Sparkles className="w-4 h-4 fill-white/10" />
                Generate Study Schedule
              </button>
            </form>
          )}
        </div>
      ) : (
        /* ================= ACTIVE PLANS VIEW ================= */
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          
          {/* Left Column: Study plans list sidebar */}
          <div className="lg:col-span-1 space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-1">Study Schedules</h3>
            <div className="space-y-2">
              {plans.map((p) => {
                const isActive = p.id === activePlanId;
                const stats = getTasksStats(p);
                return (
                  <div
                    key={p.id}
                    onClick={() => setActivePlanId(p.id)}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all shadow-md flex items-center justify-between gap-3 ${
                      isActive 
                        ? 'border-primary bg-primary/5 ring-2 ring-primary/10' 
                        : 'border-slate-800/40 bg-slate-900/30 hover:border-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <h4 className="font-heading font-semibold text-xs text-[#F8FAFC] truncate" title={p.subject}>{p.subject}</h4>
                      <span className="text-[10px] text-slate-500 mt-1 block">
                        {p.totalDays} Days | {stats.completed}/{stats.total} Tasks
                      </span>
                    </div>
                    {/* Tiny percentage ring */}
                    <div className="shrink-0 w-8 h-8 rounded-full bg-slate-800/60 border border-slate-700 flex items-center justify-center text-[9px] font-bold text-slate-300">
                      {stats.percentage}%
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick button to create another plan */}
            <button
              onClick={() => {
                // Delete plans to trigger setup view, or handle custom modal.
                // To keep it simple, we reset state to empty-plans view by removing all locally.
                // Or we can let them add new plans easily by simply clearing plan selection.
                setActivePlanId(null);
                setPlans([]);
              }}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-dashed border-slate-800 text-slate-500 hover:text-slate-300 hover:border-slate-700 text-xs font-semibold transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              Create New Plan
            </button>
          </div>

          {/* Right Column: Detailed Days timeline */}
          {activePlan && (
            <div className="lg:col-span-3 space-y-6">
              
              {/* Plan Active Summary */}
              <div className="glass-panel p-5 rounded-2xl border border-slate-800/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-gradient-to-tr from-slate-950/20 to-slate-900/10 shadow-lg">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-primary uppercase tracking-widest">Active Study Plan</span>
                    <span className="text-[9px] font-bold text-slate-500 uppercase">
                      {activePlan.start_date} to {activePlan.end_date}
                    </span>
                  </div>
                  <h2 className="font-heading font-bold text-base text-white">
                    {activePlan.subject} Study Roadmap ({activePlan.totalDays} Days)
                  </h2>
                </div>

                <div className="flex items-center gap-4 w-full sm:w-auto shrink-0 justify-between sm:justify-end border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-800/40">
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 block">Progress</span>
                    <p className="font-heading font-bold text-sm text-white">
                      {getTasksStats(activePlan).completed} / {getTasksStats(activePlan).total} Tasks
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeletePlan(activePlan.id)}
                    className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700 hover:text-red-400 hover:bg-slate-800 transition-colors"
                    title="Delete Study Plan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Day checklist grid */}
              <div className="space-y-5">
                {activePlan.days.map((day) => {
                  const dayCompleted = day.tasks.every(t => t.completed);
                  return (
                    <div 
                      key={day.id} 
                      className={`p-5 rounded-2xl border transition-all ${
                        dayCompleted 
                          ? 'border-emerald-500/10 bg-emerald-500/5' 
                          : 'border-slate-800/50 bg-slate-900/30'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800/40">
                        <div className="flex items-baseline gap-2">
                          <h4 className="font-heading font-bold text-xs text-white">Day {day.dayNumber}:</h4>
                          <span className="text-xs font-semibold text-slate-300">{day.topic}</span>
                        </div>
                        <span className="text-[9px] text-slate-500 font-semibold uppercase">
                          {new Date(day.date).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </span>
                      </div>

                      {/* Tasks checkbox list */}
                      <div className="space-y-2.5">
                        {day.tasks.map((task) => (
                          <div
                            key={task.id}
                            onClick={() => handleToggleTask(activePlan.id, day.id, task.id, task.completed)}
                            className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer select-none transition-colors ${
                              task.completed
                                ? 'bg-slate-950/20 border-slate-900 text-slate-500'
                                : 'bg-slate-900/40 border-slate-800/60 text-slate-200 hover:border-slate-700'
                            }`}
                          >
                            <div className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              task.completed ? 'bg-emerald-500 border-emerald-500 text-slate-900' : 'border-slate-600'
                            }`}>
                              {task.completed && <Check className="w-3.5 h-3.5 text-white" />}
                            </div>
                            <span className={`text-xs font-medium leading-snug ${task.completed ? 'line-through' : ''}`}>
                              {task.text}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          )}
        </div>
      )}

    </div>
  );
}
