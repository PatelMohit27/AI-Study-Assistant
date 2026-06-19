'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { 
  Send, 
  Bot, 
  User, 
  Sparkles, 
  HelpCircle, 
  MessageSquare, 
  Trash2, 
  FileText,
  ChevronRight,
  BookOpen,
  ArrowLeft
} from 'lucide-react';
import { dbService } from '@/services/dbService';
import { aiService } from '@/services/aiService';
import { ChatMessage, SubjectProgress, PDFDocument } from '@/types';

// Main component wraps client contents in Suspense to safely load useSearchParams
export default function ChatPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[60vh] text-slate-500">
        Loading AI Chat Session...
      </div>
    }>
      <ChatContent />
    </Suspense>
  );
}

function ChatContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeSubjectParam = searchParams.get('subject');

  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'bot'; text: string; id: string; time: string }>>([]);
  const [inputText, setInputText] = useState('');
  const [subjects, setSubjects] = useState<string[]>([]);
  const [documents, setDocuments] = useState<PDFDocument[]>([]);
  
  // Chat settings
  const [activeContext, setActiveContext] = useState<{ type: 'subject' | 'general'; value: string }>({ type: 'general', value: 'General Tutor' });
  const [isTyping, setIsTyping] = useState(false);
  
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Suggestions list based on selected context
  const getSuggestions = () => {
    const val = activeContext.value.toLowerCase();
    if (val.includes('network')) {
      return ['Explain OSI Layer 7 Model', 'Compare TCP and UDP differences', 'What is the purpose of the ARP protocol?'];
    }
    if (val.includes('database') || val.includes('dbms')) {
      return ['Summarize database normalization (1NF to BCNF)', 'What are ACID properties in transaction design?', 'How does a B+ Tree index work?'];
    }
    if (val.includes('data structure') || val.includes('dsa')) {
      return ['What is Dynamic Programming memoization?', 'How does Dijkstra algorithm find shortest path?', 'Compare Binary Search tree and Hash Map'];
    }
    return ['What is Cache Memory?', 'Explain Stack data structure', 'How should I schedule study for exams?'];
  };

  // Load chats, subjects and documents
  useEffect(() => {
    async function loadResources() {
      try {
        const progressList = await dbService.getProgress();
        setSubjects(progressList.map(p => p.subject));

        const docs = await dbService.getPDFs();
        setDocuments(docs);

        // Determine initial context from URL
        if (activeSubjectParam) {
          const matchedSub = progressList.find(p => p.subject.toLowerCase() === activeSubjectParam.toLowerCase());
          if (matchedSub) {
            setActiveContext({ type: 'subject', value: matchedSub.subject });
            await loadChatHistory(matchedSub.subject);
            return;
          }
        }
        
        // Default to General
        await loadChatHistory();
      } catch (err) {
        console.error("Failed to load resources:", err);
      }
    }
    loadResources();
  }, [activeSubjectParam]);

  // Load chat history from storage
  const loadChatHistory = async (subject?: string) => {
    try {
      const history = await dbService.getChats(subject);
      const mapped = history.flatMap(ch => [
        { sender: 'user' as const, text: chatFormat(ch.question), id: `${ch.id}-q`, time: ch.created_at },
        { sender: 'bot' as const, text: ch.answer, id: `${ch.id}-a`, time: ch.created_at }
      ]);
      
      if (mapped.length === 0) {
        // Add welcome message if no history
        const name = subject ? `the **${subject}** syllabus` : 'University Courses';
        setMessages([
          {
            sender: 'bot',
            text: `Hello! I am your AI Study Tutor. I have loaded context for ${name}. \n\nHow can I help you study? You can ask me to summarize chapters, explain complex protocols, or practice exam questions. Select a subject topic on the left to focus our context.`,
            id: 'welcome',
            time: new Date().toISOString()
          }
        ]);
      } else {
        setMessages(mapped);
      }
      scrollToBottom();
    } catch (err) {
      console.error("Failed to load history:", err);
    }
  };

  const chatFormat = (text: string) => {
    return text.replace(/\\n/g, '\n');
  };

  // Auto-scroll to bottom of chat
  const scrollToBottom = () => {
    setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSelectContext = async (type: 'subject' | 'general', value: string) => {
    setActiveContext({ type, value });
    setMessages([]);
    await loadChatHistory(type === 'subject' ? value : undefined);
  };

  const handleSend = async (textToSend?: string) => {
    const prompt = (textToSend || inputText).trim();
    if (!prompt) return;

    if (!textToSend) setInputText('');

    const userMsgId = `user-${Date.now()}`;
    const newMsg = {
      sender: 'user' as const,
      text: prompt,
      id: userMsgId,
      time: new Date().toISOString()
    };

    setMessages(prev => [...prev, newMsg]);
    setIsTyping(true);

    try {
      // Find matching document content if subject context matches
      let docTextContext = '';
      if (activeContext.type === 'subject') {
        const docMatches = documents.filter(d => d.subject.toLowerCase() === activeContext.value.toLowerCase());
        if (docMatches.length > 0) {
          docTextContext = docMatches.map(d => `${d.title} summary: ${d.summary}`).join('\n');
        }
      }

      // Generate AI answer
      const answer = await aiService.askAI(prompt, {
        subject: activeContext.type === 'subject' ? activeContext.value : undefined,
        documentText: docTextContext
      });

      // Save to database
      await dbService.saveChat(prompt, answer, activeContext.type === 'subject' ? activeContext.value : undefined);

      const botMsg = {
        sender: 'bot' as const,
        text: answer,
        id: `bot-${Date.now()}`,
        time: new Date().toISOString()
      };

      setMessages(prev => [...prev, botMsg]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, {
        sender: 'bot',
        text: "Sorry, I ran into an error generating that answer. Please try again.",
        id: `err-${Date.now()}`,
        time: new Date().toISOString()
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleClearHistory = async () => {
    if (!confirm("Are you sure you want to clear the conversation history for this context?")) return;
    try {
      const subject = activeContext.type === 'subject' ? activeContext.value : undefined;
      await dbService.clearChats(subject);
      setMessages([
        {
          sender: 'bot',
          text: `Cleared conversation. Ask a question to begin a new session.`,
          id: 'cleared',
          time: new Date().toISOString()
        }
      ]);
    } catch (err) {
      console.error(err);
    }
  };

  // Safe rendering of bold text and bullet lists in mock messages
  const renderMessageContent = (text: string) => {
    return text.split('\n').map((line, idx) => {
      // Simple table check
      if (line.trim().startsWith('|')) {
        const cells = line.split('|').filter(c => c.trim() !== '').map(c => c.trim());
        if (cells.length > 1 && !line.includes('---')) {
          return (
            <div key={idx} className="flex border-b border-slate-800 py-1.5 text-[11px] gap-2">
              {cells.map((cell, cIdx) => (
                <div key={cIdx} className="flex-1 font-semibold text-slate-300">{cell}</div>
              ))}
            </div>
          );
        }
        return null;
      }
      
      // Render bullet list
      if (line.trim().startsWith('-') || line.trim().startsWith('*')) {
        const bulletText = line.replace(/^[-*]\s+/, '');
        return (
          <ul key={idx} className="list-disc pl-5 mt-1 text-xs">
            <li>{renderBoldText(bulletText)}</li>
          </ul>
        );
      }
      
      // Render ordered list
      if (/^\d+\.\s+/.test(line.trim())) {
        const listText = line.replace(/^\d+\.\s+/, '');
        const match = line.match(/^(\d+)\./);
        const num = match ? match[1] : '1';
        return (
          <ol key={idx} className="list-decimal pl-5 mt-1 text-xs" start={parseInt(num)}>
            <li>{renderBoldText(listText)}</li>
          </ol>
        );
      }

      // Render standard paragraph
      return (
        <p key={idx} className="text-xs leading-relaxed mt-1.5">
          {renderBoldText(line)}
        </p>
      );
    });
  };

  // Bold text helper
  const renderBoldText = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={index} className="font-bold text-white">{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  return (
    <div className="glass-panel border border-slate-800/40 rounded-3xl h-[82vh] overflow-hidden flex shadow-2xl relative">
      
      {/* Context Sidebar (Desktop list) */}
      <aside className="hidden md:flex md:flex-col md:w-72 border-r border-slate-800/50 bg-[#0F172A]/40 overflow-hidden shrink-0">
        
        {/* Title */}
        <div className="p-4 border-b border-slate-800/40 flex items-center justify-between">
          <h3 className="font-heading font-bold text-sm text-slate-100 flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-primary" />
            Study Context
          </h3>
        </div>

        {/* List items */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3.5">
          
          {/* General option */}
          <div className="space-y-1">
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest pl-2">General AI Helper</span>
            <button
              onClick={() => handleSelectContext('general', 'General Tutor')}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition-all ${
                activeContext.type === 'general'
                  ? 'bg-primary/20 border border-primary/30 text-[#F8FAFC]'
                  : 'text-slate-400 hover:bg-slate-800/30 hover:text-slate-200'
              }`}
            >
              <Bot className="w-4 h-4 text-purple-400 shrink-0" />
              General AI Tutor
            </button>
          </div>

          {/* Subjects Option */}
          <div className="space-y-1.5 pt-2 border-t border-slate-800/40">
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest pl-2">Class Subjects</span>
            {subjects.length === 0 ? (
              <p className="text-[10px] text-slate-500 italic pl-2">No subjects loaded</p>
            ) : (
              subjects.map((sub) => (
                <button
                  key={sub}
                  onClick={() => handleSelectContext('subject', sub)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition-all truncate ${
                    activeContext.type === 'subject' && activeContext.value === sub
                      ? 'bg-primary/20 border border-primary/30 text-[#F8FAFC]'
                      : 'text-slate-400 hover:bg-slate-800/30 hover:text-slate-200'
                  }`}
                  title={sub}
                >
                  <BookOpen className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span className="truncate">{sub}</span>
                </button>
              ))
            )}
          </div>

          {/* Connected Documents preview list */}
          {activeContext.type === 'subject' && (
            <div className="space-y-1.5 pt-2 border-t border-slate-800/40">
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest pl-2">Linked Library Files</span>
              {documents.filter(d => d.subject.toLowerCase() === activeContext.value.toLowerCase()).length === 0 ? (
                <p className="text-[10px] text-slate-600 italic pl-2">No documents linked.</p>
              ) : (
                documents
                  .filter(d => d.subject.toLowerCase() === activeContext.value.toLowerCase())
                  .map((doc) => (
                    <div key={doc.id} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900/40 border border-slate-800/40 text-[10px] text-slate-400">
                      <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="truncate" title={doc.title}>{doc.title}</span>
                    </div>
                  ))
              )}
            </div>
          )}

        </div>

        {/* Clear Chats Footer */}
        <div className="p-3 border-t border-slate-800/40 bg-slate-900/20">
          <button 
            onClick={handleClearHistory}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-[10px] font-semibold text-rose-500 hover:bg-rose-500/10 transition-colors border border-rose-500/15"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Chat History
          </button>
        </div>
      </aside>

      {/* Main Chat Interface */}
      <section className="flex-1 flex flex-col h-full bg-[#0F172A]/10 overflow-hidden">
        
        {/* Active Title bar */}
        <div className="p-4 border-b border-slate-800/40 flex items-center justify-between bg-slate-900/30">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10 text-primary border border-primary/20">
              {activeContext.type === 'general' ? <Bot className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
            </div>
            <div>
              <h4 className="font-heading font-semibold text-xs text-[#F8FAFC] leading-snug">
                Tutor AI Context: <span className="text-primary">{activeContext.value}</span>
              </h4>
              <p className="text-[10px] text-slate-500">
                {activeContext.type === 'general' 
                  ? 'General tutor assistance' 
                  : `Focusing queries around ${activeContext.value} syllabus`}
              </p>
            </div>
          </div>
          
          {/* Quick return button for smaller viewports */}
          <button 
            onClick={() => router.push('/')}
            className="md:hidden p-2 rounded-lg bg-slate-800/60 border border-slate-700/50 hover:bg-slate-800 text-slate-200"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Messages list log */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            return (
              <div 
                key={msg.id}
                className={`flex gap-3 max-w-[85%] sm:max-w-[75%] ${isUser ? 'ml-auto flex-row-reverse' : ''}`}
              >
                {/* Avatar Icon */}
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 ${
                  isUser 
                    ? 'bg-secondary/15 border-secondary/35 text-secondary' 
                    : 'bg-primary/10 border-primary/20 text-primary'
                }`}>
                  {isUser ? <User className="w-4.5 h-4.5" /> : <Bot className="w-4.5 h-4.5" />}
                </div>

                {/* Message Body */}
                <div className={`p-4 rounded-2xl shadow-lg border ${
                  isUser 
                    ? 'bg-gradient-to-tr from-primary to-indigo-700 border-primary/25 rounded-tr-none text-white' 
                    : 'bg-slate-900/60 border-slate-800/60 rounded-tl-none text-[#F8FAFC]'
                }`}>
                  <div className="space-y-1">
                    {renderMessageContent(msg.text)}
                  </div>
                  
                  <span className={`text-[8px] mt-2 block text-right font-medium ${isUser ? 'text-indigo-200' : 'text-slate-500'}`}>
                    {new Date(msg.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            );
          })}

          {/* Typing Loading State */}
          {isTyping && (
            <div className="flex gap-3 max-w-[70%]">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center border bg-primary/10 border-primary/20 text-primary shrink-0">
                <Bot className="w-4.5 h-4.5" />
              </div>
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/60 rounded-tl-none flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Suggestion prompt chips */}
        <div className="px-4 py-2 flex items-center gap-2 overflow-x-auto max-w-full bg-slate-900/10">
          <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
          {getSuggestions().map((sug, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(sug)}
              className="px-3.5 py-1.5 rounded-full border border-slate-800 hover:border-slate-700 bg-slate-900/40 text-slate-400 hover:text-slate-200 text-[10px] font-semibold whitespace-nowrap transition-colors"
            >
              {sug}
            </button>
          ))}
        </div>

        {/* Chat input box */}
        <div className="p-4 border-t border-slate-800/40 bg-slate-900/30">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder={
                activeContext.type === 'subject' 
                  ? `Ask a question about ${activeContext.value}...` 
                  : 'Ask AI Tutor a question...'
              }
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              className="flex-1 px-4 py-3 rounded-xl glass-input text-xs"
            />
            <button
              onClick={() => handleSend()}
              disabled={!inputText.trim()}
              className="p-3 rounded-xl bg-gradient-to-r from-primary to-secondary hover:from-indigo-500 hover:to-purple-500 text-white font-semibold transition-all disabled:opacity-50"
            >
              <Send className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

      </section>

    </div>
  );
}
