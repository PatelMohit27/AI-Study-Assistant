'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { 
  GraduationCap, 
  HelpCircle, 
  Clock, 
  ChevronRight, 
  Check, 
  X as CloseIcon, 
  RefreshCw, 
  Loader2, 
  Sparkles,
  Award,
  BookOpen,
  Calendar,
  AlertTriangle,
  Play
} from 'lucide-react';
import { dbService } from '@/services/dbService';
import { aiService } from '@/services/aiService';
import { Quiz, QuizQuestion, SubjectProgress } from '@/types';

// Wrapping in Suspense to safely load useSearchParams in Next.js App Router
export default function QuizzesPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[60vh] text-slate-500">
        Loading Quizzes Module...
      </div>
    }>
      <QuizzesContent />
    </Suspense>
  );
}

function QuizzesContent() {
  const searchParams = useSearchParams();
  const activeSubjectParam = searchParams.get('subject');

  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Generator Setup Form states
  const [setupSubject, setSetupSubject] = useState('Computer Networks');
  const [setupCount, setSetupCount] = useState(5);
  const [setupDifficulty, setSetupDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [generating, setGenerating] = useState(false);
  const [genStep, setGenStep] = useState('');

  // Active Quiz Playing states
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null); // "A", "B", "C", "D"
  const [hasCheckedAnswer, setHasCheckedAnswer] = useState(false);
  const [scoreCount, setScoreCount] = useState(0);
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [timerInterval, setTimerInterval] = useState<NodeJS.Timeout | null>(null);

  // Final Results screen states
  const [quizFinished, setQuizFinished] = useState(false);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({}); // maps questionIdx to chosenOption

  useEffect(() => {
    async function loadQuizzes() {
      try {
        const history = await dbService.getQuizzes();
        setQuizzes(history);

        const progressList = await dbService.getProgress();
        const subs = progressList.map(p => p.subject);
        setSubjects(subs);

        // Preselect subject if URL has param
        if (activeSubjectParam) {
          const matched = subs.find(s => s.toLowerCase() === activeSubjectParam.toLowerCase());
          if (matched) setSetupSubject(matched);
        }
      } catch (err) {
        console.error("Failed to load quizzes:", err);
      } finally {
        setLoading(false);
      }
    }
    loadQuizzes();
  }, [activeSubjectParam]);

  // Quiz Timer management
  useEffect(() => {
    if (activeQuiz && !quizFinished) {
      const interval = setInterval(() => {
        setSecondsElapsed(prev => prev + 1);
      }, 1000);
      setTimerInterval(interval);
      return () => clearInterval(interval);
    } else {
      if (timerInterval) clearInterval(timerInterval);
    }
  }, [activeQuiz, quizFinished]);

  const handleStartGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setGenStep('Querying Gemini AI Model for topic details...');

    try {
      await new Promise(r => setTimeout(r, 600));
      setGenStep('Structuring quiz format and multiple-choice questions...');

      await new Promise(r => setTimeout(r, 600));
      setGenStep('Validating answer keys and drafting explanations...');

      const quizData = await aiService.generateQuiz(setupSubject, setupCount, setupDifficulty);
      const savedQuiz = await dbService.saveQuiz(quizData);

      // Start quiz immediately
      setActiveQuiz(savedQuiz);
      setCurrentQuestionIdx(0);
      setSelectedOption(null);
      setHasCheckedAnswer(false);
      setScoreCount(0);
      setSecondsElapsed(0);
      setQuizFinished(false);
      setUserAnswers({});

      // Notify user
      await dbService.addNotification(
        'Quiz Ready!', 
        `Your AI quiz for "${setupSubject}" (${setupDifficulty}) is ready. Test your concepts now.`
      );
    } catch (err) {
      console.error(err);
      alert("Error generating quiz. Please try again.");
    } finally {
      setGenerating(false);
      setGenStep('');
    }
  };

  const handleStartLocalQuiz = (quiz: Quiz) => {
    // Retake a completed quiz or run a saved one
    setActiveQuiz(quiz);
    setCurrentQuestionIdx(0);
    setSelectedOption(null);
    setHasCheckedAnswer(false);
    setScoreCount(0);
    setSecondsElapsed(0);
    setQuizFinished(false);
    setUserAnswers({});
  };

  const handleSelectOption = (opt: string) => {
    if (hasCheckedAnswer) return; // locked
    setSelectedOption(opt);
  };

  const handleCheckAnswer = () => {
    if (!selectedOption || !activeQuiz || !activeQuiz.questions) return;
    setHasCheckedAnswer(true);

    const question = activeQuiz.questions[currentQuestionIdx];
    const isCorrect = selectedOption === question.correct_answer;

    // Track user answer
    setUserAnswers(prev => ({ ...prev, [currentQuestionIdx]: selectedOption }));

    if (isCorrect) {
      setScoreCount(prev => prev + 1);
    }
  };

  const handleNextQuestion = () => {
    if (!activeQuiz || !activeQuiz.questions) return;

    if (currentQuestionIdx < activeQuiz.questions.length - 1) {
      setCurrentQuestionIdx(prev => prev + 1);
      setSelectedOption(null);
      setHasCheckedAnswer(false);
    } else {
      // Finished all questions!
      handleFinishQuiz();
    }
  };

  const handleFinishQuiz = async () => {
    if (!activeQuiz) return;
    setQuizFinished(true);

    try {
      // Save score updates to DB
      const updatedQuiz = await dbService.updateQuizScore(activeQuiz.id, scoreCount);
      
      // Update history list
      const history = await dbService.getQuizzes();
      setQuizzes(history);

      // Trigger achievement notification if scored 100%
      if (scoreCount === activeQuiz.total) {
        await dbService.addNotification(
          'Quiz Master Badge Unlocked!', 
          `Excellent work! You achieved 100% accuracy on "${activeQuiz.title}".`
        );
      }
    } catch (err) {
      console.error("Failed to finish quiz:", err);
    }
  };

  const handleExitQuiz = () => {
    setActiveQuiz(null);
    setQuizFinished(false);
  };

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Helper mock explanation mapping based on subject
  const getAnswerExplanation = (question: QuizQuestion) => {
    const qText = question.question.toLowerCase();
    if (qText.includes('osi layer') || qText.includes('routing')) {
      return `OSI Layer 3 (Network Layer) handles end-to-end packet delivery, including logical IP addressing and path routing. Physical frame transmission takes place at Layer 2 (Data Link) and bit stream streaming at Layer 1 (Physical).`;
    }
    if (qText.includes('class b')) {
      return `Class B IP addresses start with a prefix of 128 to 191. The default mask uses 16 network bits (255.255.0.0), leaving 16 bits for client host configurations.`;
    }
    if (qText.includes('transitive')) {
      return `Third Normal Form (3NF) requires a database to be in 2NF, and no non-key attribute can transitively depend on the primary key (i.e. all columns must depend direct on the key itself).`;
    }
    if (qText.includes('atomic')) {
      return `First Normal Form (1NF) states that all relational cells must contain atomic, single indivisible data fields. No nested arrays or collection objects.`;
    }
    if (qText.includes('dijkstra')) {
      return `Dijkstra's algorithm employs a greedy methodology to search for the shortest path from a single source to all vertices. Edges must be non-negative.`;
    }
    return `Correct answer is ${question.correct_answer}. The other choices violate structural rules or design invariants for this college subject matter. Review syllabus notes for details.`;
  };

  return (
    <div className="space-y-6 fade-in">
      
      {/* Dynamic Screen selection: setup view OR playing view OR results view */}

      {!activeQuiz ? (
        /* ================= SETUP AND HISTORY VIEW ================= */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          
          {/* Left Columns: Quiz Generator Setup Form */}
          <div className="lg:col-span-1 glass-panel p-6 rounded-3xl border border-slate-800/40 shadow-xl space-y-5">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-primary uppercase tracking-widest flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 fill-primary/10 animate-pulse" />
                Gemini AI Engine
              </span>
              <h2 className="font-heading font-bold text-lg text-white">Generate Study Quiz</h2>
              <p className="text-xs text-slate-400 leading-relaxed font-normal">
                AI parses your library notes for the subject, creates random exam-grade questions, and evaluates answers.
              </p>
            </div>

            {generating ? (
              <div className="py-12 flex flex-col items-center justify-center text-center gap-3 bg-slate-900/20 rounded-2xl border border-slate-800">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <p className="text-xs font-semibold text-slate-200">{genStep}</p>
              </div>
            ) : (
              <form onSubmit={handleStartGenerate} className="space-y-4">
                {/* Subject dropdown */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Target Subject</label>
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

                {/* Difficulty options */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Difficulty Level</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Easy', 'Medium', 'Hard'] as const).map((diff) => (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => setSetupDifficulty(diff)}
                        className={`py-2 text-center rounded-xl text-xs font-semibold border transition-all ${
                          setupDifficulty === diff 
                            ? 'bg-primary/20 border-primary text-primary' 
                            : 'bg-slate-900/40 border-slate-800/60 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {diff}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Questions Count slider */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                    <span>Number of Questions</span>
                    <span className="text-primary font-bold">{setupCount} Questions</span>
                  </div>
                  <input 
                    type="range" 
                    min={3} 
                    max={10} 
                    step={1} 
                    value={setupCount}
                    onChange={(e) => setSetupCount(Number(e.target.value))}
                    className="w-full h-1.5 rounded-lg bg-slate-800 accent-primary cursor-pointer"
                  />
                  <div className="flex justify-between text-[9px] text-slate-500 font-bold">
                    <span>3 Min</span>
                    <span>10 Max</span>
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-primary to-secondary hover:from-indigo-500 hover:to-purple-500 text-white font-semibold text-sm transition-all shadow-lg"
                >
                  <GraduationCap className="w-5 h-5" />
                  Generate AI Quiz
                </button>
              </form>
            )}
          </div>

          {/* Right Columns: Quiz history */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="font-heading font-bold text-lg text-slate-100 flex items-center gap-2">
              <Award className="w-5 h-5 text-[#7C3AED]" />
              Quiz Performance History
            </h2>

            {loading ? (
              <div className="flex items-center justify-center py-20 text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin text-primary mr-2" />
                <span className="text-sm">Loading quiz history...</span>
              </div>
            ) : quizzes.length === 0 ? (
              <div className="glass-panel p-12 text-center rounded-2xl border border-slate-800/40 text-slate-500">
                <HelpCircle className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                <p className="text-sm font-semibold">No quizzes found</p>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">Select a subject and run the generator to take your first quiz.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {quizzes.map((q) => {
                  const hasTaken = q.score !== null;
                  const scorePercent = hasTaken ? Math.round((q.score! / q.total) * 100) : 0;
                  
                  return (
                    <div 
                      key={q.id} 
                      className="glass-panel p-5 rounded-2xl border border-slate-800/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg hover:border-slate-800/80 transition-all bg-slate-900/20"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold border ${
                            q.difficulty === 'Easy' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                            q.difficulty === 'Medium' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' :
                            'bg-red-500/10 border-red-500/20 text-red-400'
                          }`}>
                            {q.difficulty}
                          </span>
                          <span className="text-[10px] text-slate-500 font-semibold uppercase">{q.subject}</span>
                        </div>
                        <h3 className="font-heading font-semibold text-sm text-[#F8FAFC] leading-snug">{q.title}</h3>
                        {hasTaken && q.completed_at && (
                          <span className="text-[9px] text-slate-500 flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            Completed on {new Date(q.completed_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-4 w-full sm:w-auto shrink-0 justify-between sm:justify-end border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-800/40">
                        {hasTaken ? (
                          <div className="flex items-center gap-3">
                            {/* Score bubble */}
                            <div className="text-right">
                              <span className="text-xs text-slate-400">Score</span>
                              <p className="font-heading font-bold text-sm text-[#F8FAFC]">{q.score} / {q.total}</p>
                            </div>
                            {/* Percentage badge */}
                            <span className={`w-11 h-11 rounded-full flex items-center justify-center text-xs font-bold ring-2 ${
                              scorePercent >= 80 ? 'bg-emerald-500/10 ring-emerald-500/20 text-emerald-400' :
                              scorePercent >= 50 ? 'bg-amber-500/10 ring-amber-500/20 text-amber-400' :
                              'bg-red-500/10 ring-red-500/20 text-red-400'
                            }`}>
                              {scorePercent}%
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500 italic">Not taken yet</span>
                        )}

                        <button 
                          onClick={() => handleStartLocalQuiz(q)}
                          className="flex items-center gap-1.5 px-4.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700/80 text-xs font-semibold text-[#F8FAFC] transition-all shadow-inner"
                        >
                          <Play className="w-3.5 h-3.5 text-primary shrink-0 fill-primary/10" />
                          {hasTaken ? 'Retake' : 'Start'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      ) : activeQuiz && !quizFinished ? (
        /* ================= ACTIVE INTERACTIVE PLAY SCREEN ================= */
        <div className="max-w-2xl mx-auto glass-panel border border-slate-800 shadow-2xl rounded-3xl overflow-hidden fade-in">
          
          {/* Title and Progress Bar */}
          <div className="p-5 border-b border-slate-800/40 bg-gradient-to-r from-slate-900/60 to-slate-900/30">
            <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-3">
              <span>Question {currentQuestionIdx + 1} of {activeQuiz.questions?.length || activeQuiz.total}</span>
              <div className="flex items-center gap-1 text-slate-300">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                <span>{formatTime(secondsElapsed)}</span>
              </div>
            </div>
            
            {/* Progress line */}
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-primary h-full transition-all duration-300"
                style={{ width: `${((currentQuestionIdx) / (activeQuiz.questions?.length || activeQuiz.total)) * 100}%` }}
              />
            </div>
          </div>

          {/* Active Question Card */}
          {activeQuiz.questions && activeQuiz.questions[currentQuestionIdx] && (
            <div className="p-6 space-y-6">
              {/* Question Text */}
              <h3 className="font-heading font-semibold text-base sm:text-lg text-slate-100 leading-snug">
                {activeQuiz.questions[currentQuestionIdx].question}
              </h3>

              {/* Multiple Choice Options */}
              <div className="space-y-3">
                {([
                  { key: 'A', text: activeQuiz.questions[currentQuestionIdx].option_a },
                  { key: 'B', text: activeQuiz.questions[currentQuestionIdx].option_b },
                  { key: 'C', text: activeQuiz.questions[currentQuestionIdx].option_c },
                  { key: 'D', text: activeQuiz.questions[currentQuestionIdx].option_d }
                ]).map((opt) => {
                  const isSelected = selectedOption === opt.key;
                  const isCorrect = opt.key === activeQuiz.questions![currentQuestionIdx].correct_answer;
                  
                  let optStyle = 'border-slate-800 bg-slate-900/40 text-slate-300 hover:border-slate-700/60';
                  
                  if (hasCheckedAnswer) {
                    if (isCorrect) {
                      optStyle = 'border-emerald-500 bg-emerald-500/10 text-emerald-400 font-semibold ring-2 ring-emerald-500/20';
                    } else if (isSelected) {
                      optStyle = 'border-red-500 bg-red-500/10 text-red-400 font-semibold ring-2 ring-red-500/20';
                    } else {
                      optStyle = 'border-slate-800 bg-transparent text-slate-500 opacity-60';
                    }
                  } else if (isSelected) {
                    optStyle = 'border-primary bg-primary/10 text-primary font-semibold ring-2 ring-primary/20';
                  }

                  return (
                    <button
                      key={opt.key}
                      onClick={() => handleSelectOption(opt.key)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 text-xs flex items-center gap-3 group font-medium ${optStyle}`}
                      disabled={hasCheckedAnswer}
                    >
                      {/* Option letter bubble */}
                      <span className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 border text-xs font-bold transition-colors ${
                        hasCheckedAnswer && isCorrect ? 'bg-emerald-500 border-emerald-500 text-slate-900' :
                        hasCheckedAnswer && isSelected ? 'bg-red-500 border-red-500 text-slate-900' :
                        isSelected ? 'bg-primary border-primary text-white' :
                        'bg-slate-800/80 border-slate-700 text-slate-400 group-hover:text-slate-200'
                      }`}>
                        {opt.key}
                      </span>
                      <span>{opt.text}</span>
                    </button>
                  );
                })}
              </div>

              {/* Explanatory text panel if answered */}
              {hasCheckedAnswer && (
                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1.5 fade-in">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-primary uppercase tracking-wide">
                    <Sparkles className="w-3.5 h-3.5 fill-primary/10" />
                    <span>Tutor Explanation</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed font-normal">
                    {getAnswerExplanation(activeQuiz.questions[currentQuestionIdx])}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Action buttons footer */}
          <div className="px-6 py-4 border-t border-slate-800/40 bg-slate-900/30 flex items-center justify-between">
            <button 
              onClick={handleExitQuiz}
              className="px-4 py-2.5 rounded-xl border border-slate-800 hover:bg-slate-800 text-xs font-semibold text-slate-400 hover:text-slate-200"
            >
              Exit Quiz
            </button>

            {!hasCheckedAnswer ? (
              <button 
                onClick={handleCheckAnswer}
                disabled={!selectedOption}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-semibold text-xs disabled:opacity-50"
              >
                Check Answer
              </button>
            ) : (
              <button 
                onClick={handleNextQuestion}
                className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-dark text-white font-semibold text-xs flex items-center gap-1"
              >
                {currentQuestionIdx < activeQuiz.questions!.length - 1 ? 'Next' : 'Finish Results'}
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>

        </div>
      ) : (
        /* ================= DETAILED FINAL RESULTS SCREEN ================= */
        <div className="max-w-2xl mx-auto glass-panel border border-slate-800 shadow-2xl rounded-3xl overflow-hidden fade-in space-y-6 p-6 sm:p-8">
          
          {/* Header Performance score */}
          <div className="text-center space-y-3 pb-6 border-b border-slate-800/40">
            <div className="w-16 h-16 rounded-full bg-primary/15 border border-primary/20 text-primary flex items-center justify-center mx-auto mb-2 animate-bounce">
              <Award className="w-9 h-9" />
            </div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Performance Assessment</span>
            <h2 className="font-heading font-bold text-2xl text-white">
              {scoreCount === activeQuiz.total ? 'Excellent Masterclass!' :
               scoreCount >= activeQuiz.total / 2 ? 'Great Attempt!' : 'Needs Revision'}
            </h2>
            <p className="text-xs text-slate-400">
              You scored <span className="text-white font-bold">{scoreCount}</span> out of <span className="text-white font-bold">{activeQuiz.total}</span> correct. Time elapsed: <span className="font-semibold text-purple-400">{formatTime(secondsElapsed)}</span>.
            </p>
            
            {/* Score Ring */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
              <Check className="w-4 h-4" />
              <span>Accuracy: {Math.round((scoreCount / activeQuiz.total) * 100)}%</span>
            </div>
          </div>

          {/* Question by question performance review */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Exam Questions Review</h3>
            
            {activeQuiz.questions && activeQuiz.questions.map((q, idx) => {
              const userOpt = userAnswers[idx];
              const isCorrect = userOpt === q.correct_answer;
              
              return (
                <div 
                  key={idx} 
                  className={`p-4 rounded-2xl border flex gap-3 ${
                    isCorrect 
                      ? 'bg-emerald-500/5 border-emerald-500/10' 
                      : 'bg-red-500/5 border-red-500/10'
                  }`}
                >
                  {/* Correctness mark icon */}
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border text-[10px] font-bold ${
                    isCorrect 
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' 
                      : 'bg-red-500/15 border-red-500/30 text-red-400'
                  }`}>
                    {isCorrect ? <Check className="w-3.5 h-3.5" /> : <CloseIcon className="w-3 h-3" />}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <p className="text-xs font-bold text-slate-200 leading-snug">{q.question}</p>
                    <div className="text-[11px] text-slate-400 space-y-1">
                      <p>
                        Your Answer: <span className={isCorrect ? 'text-emerald-400 font-semibold' : 'text-red-400 font-semibold'}>
                          {userOpt} - {userOpt === 'A' ? q.option_a : userOpt === 'B' ? q.option_b : userOpt === 'C' ? q.option_c : q.option_d}
                        </span>
                      </p>
                      {!isCorrect && (
                        <p>
                          Correct Answer: <span className="text-emerald-400 font-semibold">
                            {q.correct_answer} - {q.correct_answer === 'A' ? q.option_a : q.correct_answer === 'B' ? q.option_b : q.correct_answer === 'C' ? q.option_c : q.option_d}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Action buttons */}
          <div className="pt-6 border-t border-slate-800/40 flex items-center gap-3">
            <button
              onClick={() => handleStartLocalQuiz(activeQuiz)}
              className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl border border-slate-800 hover:bg-slate-800 text-xs font-semibold text-white transition-all"
            >
              <RefreshCw className="w-4 h-4 text-purple-400" />
              Retake Quiz
            </button>
            <button
              onClick={handleExitQuiz}
              className="flex-1 py-3 rounded-xl bg-primary hover:bg-primary-dark text-white font-semibold text-xs transition-all text-center"
            >
              Save & Exit
            </button>
          </div>

        </div>
      )}

    </div>
  );
}
