'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Flame, 
  BookOpen, 
  Clock, 
  ArrowRight, 
  HelpCircle, 
  MessageSquare, 
  CheckCircle2, 
  Plus, 
  GraduationCap, 
  Layers, 
  Calendar,
  Sparkles,
  TrendingUp,
  AlertTriangle
} from 'lucide-react';
import { dbService } from '@/services/dbService';
import { SubjectProgress, Quiz, ChatMessage, StudyPlan } from '@/types';

export default function Dashboard() {
  const [progress, setProgress] = useState<SubjectProgress[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [recentChats, setRecentChats] = useState<ChatMessage[]>([]);
  const [studyPlans, setStudyPlans] = useState<StudyPlan[]>([]);
  const [todoTasks, setTodoTasks] = useState<Array<{ planId: string; dayId: string; taskId: string; text: string; completed: boolean; subject: string }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const prg = await dbService.getProgress();
        setProgress(prg);
        
        const qz = await dbService.getQuizzes();
        setQuizzes(qz);

        const ch = await dbService.getChats();
        setRecentChats(ch.slice(-3).reverse()); // show last 3 chats

        const plans = await dbService.getStudyPlans();
        setStudyPlans(plans);

        // Extract today's tasks from the study plan
        const todayStr = new Date().toISOString().split('T')[0];
        const activeTasks: any[] = [];
        plans.forEach(plan => {
          // Find first day that has uncompleted tasks or matches current date
          const today = plan.days.find(d => d.date === todayStr) || plan.days.find(d => d.tasks.some(t => !t.completed));
          if (today) {
            today.tasks.forEach(task => {
              activeTasks.push({
                planId: plan.id,
                dayId: today.id,
                taskId: task.id,
                text: task.text,
                completed: task.completed,
                subject: plan.subject
              });
            });
          }
        });
        setTodoTasks(activeTasks.slice(0, 4)); // limit to 4 tasks
      } catch (err) {
        console.error("Failed to load dashboard data:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleToggleTodo = async (planId: string, dayId: string, taskId: string, currentCompleted: boolean) => {
    try {
      await dbService.updateStudyTask(planId, dayId, taskId, !currentCompleted);
      
      // Update local state
      setTodoTasks(prev => 
        prev.map(t => t.taskId === taskId ? { ...t, completed: !currentCompleted } : t)
      );

      // Refresh progress metrics
      const prg = await dbService.getProgress();
      setProgress(prg);
    } catch (err) {
      console.error("Failed to update task:", err);
    }
  };

  const upcomingQuizzes = quizzes.filter(q => q.score === null);
  const completedQuizzesCount = quizzes.filter(q => q.score !== null).length;

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-slate-800/40 w-1/3 rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-32 bg-slate-800/40 rounded-2xl" />
          <div className="h-32 bg-slate-800/40 rounded-2xl" />
          <div className="h-32 bg-slate-800/40 rounded-2xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-96 bg-slate-800/40 rounded-2xl" />
          <div className="h-96 bg-slate-800/40 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 fade-in">
      
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl glass-panel p-6 sm:p-8 border border-slate-800/50 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="relative z-10 space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            AI Study Companion active
          </span>
          <h1 className="font-heading font-bold text-2xl sm:text-3xl text-white">
            Welcome back, student!
          </h1>
          <p className="text-sm text-slate-400 max-w-xl">
            You have covered <span className="text-[#F8FAFC] font-semibold">65%</span> of your syllabus. Your examination is in <span className="text-secondary font-semibold">14 days</span>. Let's practice.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 z-10">
          <Link href="/library" className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-primary to-secondary hover:from-indigo-500 hover:to-purple-500 text-white font-semibold text-sm transition-all shadow-lg shadow-primary/20">
            <Plus className="w-4 h-4" />
            Upload Notes
          </Link>
          <Link href="/chat" className="flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700/80 text-white font-semibold text-sm transition-all">
            <MessageSquare className="w-4 h-4 text-purple-400" />
            Ask Tutor
          </Link>
        </div>

        {/* Ambient light ring in banner */}
        <div className="absolute right-0 bottom-[-50%] w-64 h-64 rounded-full bg-secondary/15 blur-3xl pointer-events-none" />
      </div>

      {/* Overview Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Stat 1 */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800/40 flex items-center justify-between shadow-lg">
          <div className="space-y-1.5">
            <span className="text-xs text-slate-400 font-semibold tracking-wider uppercase">Study Hours</span>
            <h3 className="font-heading font-bold text-2xl text-white">
              {progress.reduce((acc, curr) => acc + curr.study_hours, 0).toFixed(1)}h
            </h3>
            <span className="text-[10px] text-emerald-400 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              +2.4h since yesterday
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-md">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        {/* Stat 2 */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800/40 flex items-center justify-between shadow-lg">
          <div className="space-y-1.5">
            <span className="text-xs text-slate-400 font-semibold tracking-wider uppercase">Current Streak</span>
            <h3 className="font-heading font-bold text-2xl text-white">5 Days</h3>
            <span className="text-[10px] text-amber-400 font-semibold">Keep it up! Keep burning.</span>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-md">
            <Flame className="w-6 h-6 fill-amber-500/20" />
          </div>
        </div>

        {/* Stat 3 */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800/40 flex items-center justify-between shadow-lg">
          <div className="space-y-1.5">
            <span className="text-xs text-slate-400 font-semibold tracking-wider uppercase">Quizzes Taken</span>
            <h3 className="font-heading font-bold text-2xl text-white">{completedQuizzesCount}</h3>
            <span className="text-[10px] text-slate-400">Average accuracy: 76%</span>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-md">
            <GraduationCap className="w-6 h-6" />
          </div>
        </div>

        {/* Stat 4 */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800/40 flex items-center justify-between shadow-lg">
          <div className="space-y-1.5">
            <span className="text-xs text-slate-400 font-semibold tracking-wider uppercase">Study Plans</span>
            <h3 className="font-heading font-bold text-2xl text-white">{studyPlans.length} Active</h3>
            <span className="text-[10px] text-indigo-400 font-medium">Auto-generated revision</span>
          </div>
          <div className="p-3.5 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 shadow-md">
            <Calendar className="w-6 h-6" />
          </div>
        </div>

      </div>

      {/* Main Grid: Subjects & Tasks Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Subjects Progress */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-heading font-bold text-lg text-slate-100 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" />
              Subjects Progress
            </h2>
            <Link href="/analytics" className="text-xs font-semibold text-primary hover:text-indigo-400 transition-colors flex items-center gap-1">
              View Analytics
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {progress.map((sub) => (
              <div 
                key={sub.id} 
                className="glass-panel glass-panel-hover p-6 rounded-2xl border border-slate-800/40 flex flex-col justify-between shadow-lg relative overflow-hidden"
              >
                <div>
                  <h3 className="font-heading font-bold text-[#F8FAFC] truncate text-base leading-snug">{sub.subject}</h3>
                  <div className="flex items-center gap-4 mt-3">
                    {/* Ring progress */}
                    <div className="relative w-14 h-14 shrink-0">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle 
                          cx="28" 
                          cy="28" 
                          r="24" 
                          className="stroke-slate-800" 
                          strokeWidth="4" 
                          fill="transparent" 
                        />
                        <circle 
                          cx="28" 
                          cy="28" 
                          r="24" 
                          className="stroke-primary" 
                          strokeWidth="4" 
                          fill="transparent" 
                          strokeDasharray={150.79}
                          strokeDashoffset={150.79 - (150.79 * sub.completion) / 100}
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white">
                        {sub.completion}%
                      </div>
                    </div>

                    <div className="space-y-1">
                      <p className="text-xs text-slate-400 flex items-center gap-1.5 font-medium">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        {sub.study_hours}h studied
                      </p>
                      <p className="text-xs text-slate-400 flex items-center gap-1.5 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" />
                        {Math.round(sub.completion / 10)} / 10 units done
                      </p>
                    </div>
                  </div>
                </div>

                {/* Weak & Strong topic lists preview */}
                <div className="mt-5 pt-4 border-t border-slate-800/40 space-y-2 text-xs">
                  {sub.weak_topics.length > 0 && (
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                      <span className="text-slate-400">
                        <strong className="text-rose-400 font-semibold">Focus: </strong>
                        {sub.weak_topics[0]}
                      </span>
                    </div>
                  )}
                  {sub.strong_topics.length > 0 && (
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span className="text-slate-400">
                        <strong className="text-emerald-400 font-semibold">Strong: </strong>
                        {sub.strong_topics[0]}
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-6 flex items-center gap-2">
                  <Link href={`/chat?subject=${encodeURIComponent(sub.subject)}`} className="flex-1 text-center py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700/80 text-xs font-semibold transition-all border border-slate-700/50 text-[#F8FAFC]">
                    Chat Tutor
                  </Link>
                  <Link href={`/quizzes?subject=${encodeURIComponent(sub.subject)}`} className="flex-1 text-center py-2.5 rounded-xl bg-primary/20 hover:bg-primary/30 border border-primary/30 text-primary text-xs font-semibold transition-all">
                    Start Quiz
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Goal/Schedule, Recent Chats */}
        <div className="space-y-8">
          
          {/* Today's Goals checklist */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-800/40 shadow-xl space-y-4">
            <h3 className="font-heading font-bold text-base text-slate-100 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              Today's Study Goals
            </h3>

            {todoTasks.length === 0 ? (
              <div className="py-8 text-center text-slate-500 text-sm">
                No tasks scheduled for today. Run the planner to create a schedule!
              </div>
            ) : (
              <div className="space-y-3">
                {todoTasks.map((todo) => (
                  <div 
                    key={todo.taskId}
                    onClick={() => handleToggleTodo(todo.planId, todo.dayId, todo.taskId, todo.completed)}
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer select-none transition-all ${
                      todo.completed 
                        ? 'bg-slate-900/30 border-slate-800/60 text-slate-500' 
                        : 'bg-slate-900/60 border-slate-800/40 hover:border-slate-700 text-slate-200'
                    }`}
                  >
                    <div className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                      todo.completed ? 'bg-emerald-500 border-emerald-500 text-slate-900' : 'border-slate-600'
                    }`}>
                      {todo.completed && <CheckCircle2 className="w-3.5 h-3.5 text-white fill-emerald-500" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-medium leading-snug ${todo.completed ? 'line-through' : ''}`}>
                        {todo.text}
                      </p>
                      <span className="text-[9px] font-semibold text-slate-500 uppercase tracking-wide mt-1 block">
                        {todo.subject}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            <Link href="/planner" className="w-full text-center py-2.5 rounded-xl border border-slate-800 bg-slate-900/40 hover:bg-slate-900/80 text-xs font-semibold text-slate-300 transition-all flex items-center justify-center gap-1.5">
              Open Planner Calendar
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Quick Quiz widget */}
          {upcomingQuizzes.length > 0 && (
            <div className="glass-panel p-5 rounded-2xl border border-slate-800/40 shadow-xl bg-gradient-to-tr from-purple-950/20 to-slate-900/40 relative overflow-hidden">
              <div className="relative z-10 space-y-3">
                <span className="text-[10px] font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/20 uppercase tracking-wide">
                  Upcoming Quiz
                </span>
                <h4 className="font-heading font-semibold text-sm text-[#F8FAFC]">
                  {upcomingQuizzes[0].title}
                </h4>
                <p className="text-xs text-slate-400 flex items-center gap-1">
                  <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
                  {upcomingQuizzes[0].total} Questions | {upcomingQuizzes[0].difficulty}
                </p>
                <Link href="/quizzes" className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-purple-400 transition-colors pt-2">
                  Take Quiz Now
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="absolute right-[-10px] bottom-[-15px] text-purple-900/10 pointer-events-none">
                <GraduationCap className="w-24 h-24 rotate-12" />
              </div>
            </div>
          )}

          {/* Recent AI Conversations */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-800/40 shadow-xl space-y-4">
            <h3 className="font-heading font-bold text-base text-slate-100 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-purple-400" />
              Recent AI Chats
            </h3>

            {recentChats.length === 0 ? (
              <div className="py-6 text-center text-slate-500 text-sm">
                No recent conversations. Ask a question!
              </div>
            ) : (
              <div className="space-y-3">
                {recentChats.map((chat) => (
                  <Link 
                    key={chat.id}
                    href={`/chat?subject=${encodeURIComponent(chat.subject || '')}`}
                    className="block p-3 rounded-xl bg-slate-900/40 hover:bg-slate-900/80 border border-slate-800/40 hover:border-slate-700/60 transition-all"
                  >
                    <p className="text-xs font-semibold text-[#F8FAFC] truncate">
                      {chat.question}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate mt-1 leading-snug">
                      {chat.answer}
                    </p>
                    <div className="flex items-center justify-between mt-2.5 text-[9px] text-slate-500 font-semibold">
                      <span className="uppercase tracking-wider text-purple-400">{chat.subject}</span>
                      <span>{new Date(chat.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
