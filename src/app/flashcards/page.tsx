'use client';

import React, { useState, useEffect } from 'react';
import { 
  Layers, 
  ChevronLeft, 
  ChevronRight, 
  RotateCw, 
  Check, 
  X as CloseIcon, 
  Plus, 
  Sparkles, 
  BookOpen, 
  Trash2,
  AlertCircle
} from 'lucide-react';
import { dbService } from '@/services/dbService';
import { Flashcard, SubjectProgress } from '@/types';

export default function Flashcards() {
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [selectedSubject, setSelectedSubject] = useState('All');
  
  // Player states
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Form states
  const [showAddForm, setShowAddForm] = useState(false);
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newSubject, setNewSubject] = useState('Computer Networks');

  useEffect(() => {
    async function loadCards() {
      try {
        const list = await dbService.getFlashcards();
        setCards(list);

        const progressList = await dbService.getProgress();
        setSubjects(progressList.map(p => p.subject));
      } catch (err) {
        console.error("Failed to load cards:", err);
      }
    }
    loadCards();
  }, []);

  const handleSelectSubject = (sub: string) => {
    setSelectedSubject(sub);
    setCurrentIdx(0);
    setIsFlipped(false);
  };

  const filteredCards = cards.filter(c => 
    selectedSubject === 'All' || c.subject.toLowerCase() === selectedSubject.toLowerCase()
  );

  const activeCard = filteredCards[currentIdx];

  const handleNext = () => {
    if (currentIdx < filteredCards.length - 1) {
      setCurrentIdx(prev => prev + 1);
      setIsFlipped(false);
    }
  };

  const handlePrev = () => {
    if (currentIdx > 0) {
      setCurrentIdx(prev => prev - 1);
      setIsFlipped(false);
    }
  };

  const handleToggleMastered = async () => {
    if (!activeCard) return;
    try {
      const updated = await dbService.toggleFlashcardMastered(activeCard.id);
      
      // Update local state
      setCards(prev => prev.map(c => c.id === activeCard.id ? updated : c));

      // Trigger notification if deck is fully mastered
      const subjectCards = cards.filter(c => c.subject === activeCard.subject);
      const newlyMasteredCount = subjectCards.filter(c => c.id === activeCard.id ? !c.mastered : c.mastered).length;
      if (newlyMasteredCount === subjectCards.length) {
        await dbService.addNotification(
          'Deck Mastered!', 
          `Congratulations! You have mastered all flashcards in the "${activeCard.subject}" deck.`
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteCard = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Delete this card permanently?")) return;
    try {
      await dbService.deleteFlashcard(id);
      setCards(prev => prev.filter(c => c.id !== id));
      if (currentIdx >= filteredCards.length - 1 && currentIdx > 0) {
        setCurrentIdx(prev => prev - 1);
      }
      setIsFlipped(false);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;

    try {
      const newCard = await dbService.addFlashcard({
        user_id: 'usr-default',
        front: newFront,
        back: newBack,
        subject: newSubject
      });

      setCards(prev => [...prev, newCard]);
      setNewFront('');
      setNewBack('');
      setShowAddForm(false);
      
      // Select the subject of the new card to view it
      setSelectedSubject(newSubject);
      setCurrentIdx(filteredCards.length); // go to end of list
      setIsFlipped(false);
    } catch (err) {
      console.error(err);
    }
  };

  // Stats for the active deck
  const masteredCount = filteredCards.filter(c => c.mastered).length;
  const masteredPercentage = filteredCards.length > 0 
    ? Math.round((masteredCount / filteredCards.length) * 100) 
    : 0;

  return (
    <div className="space-y-6 fade-in">
      
      {/* Header section and Quick Add button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-white">Interactive Flashcards Deck</h1>
          <p className="text-sm text-slate-400">Review core course terms. Mark cards as mastered to sync your subject progress.</p>
        </div>
        <button 
          onClick={() => setShowAddForm(true)}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-primary to-secondary hover:from-indigo-500 hover:to-purple-500 text-white font-semibold text-sm transition-all shadow-lg"
        >
          <Plus className="w-4 h-4" />
          Add Custom Card
        </button>
      </div>

      {/* Subject Selector row */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
        <button
          onClick={() => handleSelectSubject('All')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
            selectedSubject === 'All' 
              ? 'bg-primary/20 border-primary text-primary' 
              : 'bg-slate-800/40 border-slate-800/60 text-slate-400 hover:text-slate-200'
          }`}
        >
          All Cards ({cards.length})
        </button>
        {subjects.map((sub) => {
          const count = cards.filter(c => c.subject.toLowerCase() === sub.toLowerCase()).length;
          return (
            <button
              key={sub}
              onClick={() => handleSelectSubject(sub)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                selectedSubject === sub 
                  ? 'bg-primary/20 border-primary text-primary' 
                  : 'bg-slate-800/40 border-slate-800/60 text-slate-400 hover:text-slate-200'
              }`}
            >
              {sub} ({count})
            </button>
          );
        })}
      </div>

      {/* Main deck area */}
      {filteredCards.length === 0 ? (
        <div className="glass-panel p-12 text-center rounded-2xl border border-slate-800/40 text-slate-500 max-w-xl mx-auto shadow-xl">
          <Layers className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <p className="text-sm font-semibold">No flashcards found</p>
          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">Create custom cards or analyze syllabus documents in the library to populate them.</p>
          <button 
            onClick={() => setShowAddForm(true)}
            className="mt-4 px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs font-semibold hover:bg-slate-700 text-white transition-all"
          >
            Add first flashcard
          </button>
        </div>
      ) : (
        <div className="max-w-xl mx-auto space-y-6">
          
          {/* Deck Stats bar */}
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 px-2 select-none">
            <span>Card {currentIdx + 1} of {filteredCards.length}</span>
            <span className="flex items-center gap-1.5 text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 font-bold">
              <Check className="w-3.5 h-3.5" />
              {masteredPercentage}% Deck Mastered
            </span>
          </div>

          {/* Interactive 3D Card Box */}
          <div 
            onClick={() => setIsFlipped(!isFlipped)}
            className="relative h-80 w-full cursor-pointer select-none rounded-3xl group shadow-2xl"
            style={{ perspective: '1000px' }}
          >
            {/* Outer rotatable shell */}
            <div 
              className="absolute inset-0 h-full w-full rounded-3xl transition-transform duration-500 shadow-xl"
              style={{ 
                transformStyle: 'preserve-3d', 
                transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)' 
              }}
            >
              {/* Card Front Side */}
              <div 
                className="absolute inset-0 h-full w-full rounded-3xl glass-panel p-8 flex flex-col justify-between items-center text-center border border-slate-800 bg-[#1E293B]/40 backface-hidden"
                style={{ backfaceVisibility: 'hidden' }}
              >
                <div className="flex items-center justify-between w-full text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                  <span>{activeCard.subject}</span>
                  {activeCard.mastered && (
                    <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded">Mastered</span>
                  )}
                </div>

                <div className="space-y-4 px-4">
                  <span className="text-[9px] font-bold text-primary uppercase tracking-widest block">Question / Term</span>
                  <p className="font-heading font-semibold text-base sm:text-lg text-slate-100 leading-snug">
                    {activeCard.front}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold group-hover:text-slate-400 transition-colors">
                  <RotateCw className="w-4 h-4 animate-spin-slow" />
                  <span>Click to Flip Card</span>
                </div>
              </div>

              {/* Card Back Side */}
              <div 
                className="absolute inset-0 h-full w-full rounded-3xl glass-panel p-8 flex flex-col justify-between items-center text-center border border-primary/20 bg-slate-900/60 backface-hidden"
                style={{ 
                  backfaceVisibility: 'hidden', 
                  transform: 'rotateY(180deg)' 
                }}
              >
                <div className="flex items-center justify-between w-full text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                  <span>Definition / Answer</span>
                  <button 
                    onClick={(e) => handleDeleteCard(activeCard.id, e)}
                    className="p-1 rounded bg-slate-800/80 border border-slate-700/60 text-slate-500 hover:text-red-400 hover:bg-slate-800 transition-all"
                    title="Delete Card"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-normal px-2 overflow-y-auto max-h-48 my-auto">
                  {activeCard.back}
                </p>

                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold">
                  <RotateCw className="w-4 h-4" />
                  <span>Click to Flip Back</span>
                </div>
              </div>

            </div>
          </div>

          {/* Navigation and Study state controls */}
          <div className="flex items-center justify-between select-none">
            {/* Left Prev Arrow */}
            <button
              onClick={handlePrev}
              disabled={currentIdx === 0}
              className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-850 text-slate-300 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            {/* Study state buttons */}
            <div className="flex gap-3">
              <button
                onClick={handleToggleMastered}
                className={`px-5 py-3 rounded-2xl text-xs font-semibold transition-all border flex items-center gap-1.5 ${
                  activeCard.mastered
                    ? 'bg-slate-800 border-slate-700/50 text-slate-400 hover:text-slate-200'
                    : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                }`}
              >
                <Check className="w-4 h-4 shrink-0" />
                {activeCard.mastered ? 'Move to Review' : 'Mark as Mastered'}
              </button>
            </div>

            {/* Right Next Arrow */}
            <button
              onClick={handleNext}
              disabled={currentIdx === filteredCards.length - 1}
              className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-850 text-slate-300 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

        </div>
      )}

      {/* Add Custom Card Dialog Overlay */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl glass-panel border border-slate-800 shadow-2xl overflow-hidden fade-in">
            {/* Header */}
            <div className="px-6 py-5 border-b border-slate-800/40 flex items-center justify-between">
              <h3 className="font-heading font-semibold text-[#F8FAFC] text-base flex items-center gap-2">
                <Plus className="w-5 h-5 text-primary" />
                Create Custom Flashcard
              </h3>
              <button 
                onClick={() => setShowAddForm(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <CloseIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAddSubmit} className="p-6 space-y-4">
              {/* Subject selector */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Target subject</label>
                <select 
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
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

              {/* Front Text */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Front Text (Question/Term)</label>
                <textarea 
                  value={newFront}
                  onChange={(e) => setNewFront(e.target.value)}
                  placeholder="e.g. What is Boyce-Codd Normal Form (BCNF)?"
                  rows={2}
                  className="w-full px-3 py-2 rounded-xl glass-input text-xs"
                  required
                />
              </div>

              {/* Back Text */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Back Text (Definition/Answer)</label>
                <textarea 
                  value={newBack}
                  onChange={(e) => setNewBack(e.target.value)}
                  placeholder="e.g. A relation schema is in BCNF if for every functional dependency X -> Y, X is a superkey of R."
                  rows={3}
                  className="w-full px-3 py-2 rounded-xl glass-input text-xs"
                  required
                />
              </div>

              <div className="pt-4 border-t border-slate-800/40 flex items-center justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-800 text-xs font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-semibold text-xs hover:opacity-90"
                >
                  Save Card
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
