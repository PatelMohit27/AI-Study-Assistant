'use client';

import React, { useState, useEffect } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from 'recharts';
import { 
  BarChart3, 
  Clock, 
  GraduationCap, 
  Award, 
  BookOpen, 
  TrendingUp, 
  CheckCircle2, 
  AlertTriangle,
  Trophy,
  Flame,
  Search,
  Zap
} from 'lucide-react';
import { dbService } from '@/services/dbService';
import { SubjectProgress, Quiz } from '@/types';

// Mock charts data
const STUDY_HOURS_DATA = [
  { day: 'Mon', hours: 2.5 },
  { day: 'Tue', hours: 3.2 },
  { day: 'Wed', hours: 1.8 },
  { day: 'Thu', hours: 4.5 },
  { day: 'Fri', hours: 3.0 },
  { day: 'Sat', hours: 5.2 },
  { day: 'Sun', hours: 4.0 },
];

const ACCURACY_DATA = [
  { topic: 'OSI Layers', accuracy: 88 },
  { topic: 'Subnetting', accuracy: 42 },
  { topic: 'SQL Normalization', accuracy: 55 },
  { topic: 'SQL Queries', accuracy: 92 },
  { topic: 'Hash Tables', accuracy: 78 },
  { topic: 'BST search', accuracy: 80 },
  { topic: 'Graph Shortest Paths', accuracy: 48 },
];

const TROPHIES = [
  { id: 't-1', name: '7-Day Streak', desc: 'Study for 7 consecutive days', icon: Flame, unlocked: false, color: 'text-amber-500 bg-amber-500/10 border-amber-500/20' },
  { id: 't-2', name: 'Quiz Master', desc: 'Score 100% on any study quiz', icon: Trophy, unlocked: true, color: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20' },
  { id: 't-3', name: 'Library Worm', desc: 'Upload 5 syllabus documents', icon: BookOpen, unlocked: true, color: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20' },
  { id: 't-4', name: 'Flashcard Wizard', desc: 'Master a deck of 10 flashcards', icon: Zap, unlocked: true, color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' }
];

export default function Analytics() {
  const [mounted, setMounted] = useState(false);
  const [progress, setProgress] = useState<SubjectProgress[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setMounted(true);
    async function loadData() {
      try {
        const prg = await dbService.getProgress();
        setProgress(prg);

        const qz = await dbService.getQuizzes();
        setQuizzes(qz);
      } catch (err) {
        console.error("Failed to load progress:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const totalHours = progress.reduce((acc, curr) => acc + curr.study_hours, 0);
  const completedQuizzes = quizzes.filter(q => q.score !== null);
  
  // Calculate average accuracy percentage
  let averageAccuracy = 0;
  if (completedQuizzes.length > 0) {
    const totalCorrect = completedQuizzes.reduce((acc, q) => acc + (q.score || 0), 0);
    const totalQuestions = completedQuizzes.reduce((acc, q) => acc + q.total, 0);
    averageAccuracy = Math.round((totalCorrect / totalQuestions) * 100);
  } else {
    averageAccuracy = 76; // mock baseline
  }

  // Compile subject progress for charts
  const subjectProgressChartData = progress.map(p => ({
    name: p.subject.split(' ').map(w => w[0]).join(''), // abbreviation
    fullName: p.subject,
    Completion: p.completion,
    Hours: p.study_hours
  }));

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-slate-500">
        <Clock className="w-6 h-6 animate-spin text-primary mr-2" />
        <span className="text-sm">Loading analytics dashboards...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 fade-in">
      
      {/* Overview Analytics Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Metric 1 */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800/40 flex items-center justify-between shadow-lg">
          <div className="space-y-1.5">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Time Studied</span>
            <h3 className="font-heading font-bold text-2xl text-white">{totalHours.toFixed(1)}h</h3>
            <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-semibold">
              <TrendingUp className="w-3.5 h-3.5" />
              +5.4h study this week
            </span>
          </div>
          <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 text-primary">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800/40 flex items-center justify-between shadow-lg">
          <div className="space-y-1.5">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Quiz Accuracy</span>
            <h3 className="font-heading font-bold text-2xl text-white">{averageAccuracy}%</h3>
            <span className="text-[10px] text-slate-400 font-medium">GTU syllabus target: 80%</span>
          </div>
          <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
            <GraduationCap className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800/40 flex items-center justify-between shadow-lg">
          <div className="space-y-1.5">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Unities Mastered</span>
            <h3 className="font-heading font-bold text-2xl text-white">
              {progress.filter(p => p.completion >= 80).length} / {progress.length}
            </h3>
            <span className="text-[10px] text-indigo-400 font-semibold">Ready for final exams</span>
          </div>
          <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 4 */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800/40 flex items-center justify-between shadow-lg">
          <div className="space-y-1.5">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Badges Earned</span>
            <h3 className="font-heading font-bold text-2xl text-white">
              {TROPHIES.filter(t => t.unlocked).length} / {TROPHIES.length}
            </h3>
            <span className="text-[10px] text-amber-500 font-semibold flex items-center gap-1">
              <Award className="w-3.5 h-3.5 fill-amber-500/20" />
              Trophy Room Updated
            </span>
          </div>
          <div className="p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-500">
            <Trophy className="w-6 h-6" />
          </div>
        </div>

      </div>

      {/* Recharts Graphical Dashboards */}
      {mounted && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Chart 1: Study hours timeline */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-800/40 shadow-xl space-y-4">
            <div className="space-y-1">
              <h3 className="font-heading font-bold text-sm text-slate-100 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-primary" />
                Study Time Distribution (Daily)
              </h3>
              <p className="text-[11px] text-slate-400">Hours spent studying PDFs and chatting with the AI Tutor.</p>
            </div>
            
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={STUDY_HOURS_DATA} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="day" stroke="#475569" fontSize={11} tickLine={false} />
                  <YAxis stroke="#475569" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ background: '#1E293B', borderColor: '#475569', borderRadius: '12px' }}
                    labelStyle={{ color: '#F8FAFC', fontWeight: 'bold', fontSize: '11px' }}
                    itemStyle={{ color: '#818CF8', fontSize: '11px' }}
                  />
                  <Area type="monotone" dataKey="hours" name="Study Hours" stroke="#4F46E5" strokeWidth={2.5} fillOpacity={1} fill="url(#colorHours)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Topic-wise Quiz Runtimes Accuracy */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-800/40 shadow-xl space-y-4">
            <div className="space-y-1">
              <h3 className="font-heading font-bold text-sm text-slate-100 flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-purple-400" />
                Concept Accuracy Breakdown (%)
              </h3>
              <p className="text-[11px] text-slate-400">Evaluation scores mapped across syllabus chapters.</p>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ACCURACY_DATA} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <XAxis dataKey="topic" stroke="#475569" fontSize={9} tickLine={false} />
                  <YAxis stroke="#475569" fontSize={11} tickLine={false} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{ background: '#1E293B', borderColor: '#475569', borderRadius: '12px' }}
                    labelStyle={{ color: '#F8FAFC', fontWeight: 'bold', fontSize: '11px' }}
                    itemStyle={{ color: '#C084FC', fontSize: '11px' }}
                  />
                  <Bar dataKey="accuracy" name="Accuracy %" fill="#7C3AED" radius={[6, 6, 0, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
      )}

      {/* Grid: Weak/Strong Concept lists & Gamified Trophies */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Strengths & Weaknesses checklists */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-3xl border border-slate-800/40 shadow-xl space-y-5">
          <h3 className="font-heading font-bold text-sm text-slate-100 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-400" />
            Active Course Concepts Check
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Strongest */}
            <div className="space-y-3">
              <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest pl-1">Strongest Topics</span>
              <div className="space-y-2">
                {progress.flatMap(p => p.strong_topics.map(t => ({ topic: t, subject: p.subject }))).map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/10 text-xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-slate-200">{item.topic}</p>
                      <span className="text-[9px] text-slate-500 font-bold uppercase mt-0.5 block">{item.subject}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Weakest */}
            <div className="space-y-3">
              <span className="text-[10px] font-bold text-rose-400 uppercase tracking-widest pl-1">Topics Needing Review</span>
              <div className="space-y-2">
                {progress.flatMap(p => p.weak_topics.map(t => ({ topic: t, subject: p.subject }))).map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-500/5 border border-rose-500/10 text-xs">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-200 truncate">{item.topic}</p>
                      <span className="text-[9px] text-slate-500 font-bold uppercase mt-0.5 block">{item.subject}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Achievements Trophy Case */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-800/40 shadow-xl space-y-4">
          <h3 className="font-heading font-bold text-sm text-slate-100 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-500" />
            Unlocked Badges
          </h3>

          <div className="space-y-3">
            {TROPHIES.map((trophy) => (
              <div 
                key={trophy.id}
                className={`p-3.5 rounded-2xl border flex items-center gap-3.5 transition-all ${
                  trophy.unlocked 
                    ? 'bg-slate-900/40 border-slate-800' 
                    : 'opacity-50 border-slate-900/60 bg-transparent'
                }`}
              >
                {/* Badge Icon bubble */}
                <div className={`p-2.5 rounded-xl shrink-0 border ${trophy.color}`}>
                  <trophy.icon className="w-5 h-5" />
                </div>
                
                <div className="min-w-0">
                  <h4 className="font-heading font-bold text-xs text-[#F8FAFC]">{trophy.name}</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">{trophy.desc}</p>
                  <span className="text-[8px] font-bold uppercase tracking-wider mt-1 block">
                    {trophy.unlocked ? (
                      <span className="text-emerald-400">Unlocked</span>
                    ) : (
                      <span className="text-slate-500">Locked</span>
                    )}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
