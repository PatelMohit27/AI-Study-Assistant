'use client';

import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, 
  User, 
  Key, 
  Database, 
  Check, 
  HelpCircle,
  Eye,
  EyeOff,
  Sparkles,
  RefreshCw
} from 'lucide-react';
import { dbService } from '@/services/dbService';
import { AppUser } from '@/types';

const AVATAR_OPTIONS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=256&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?q=80&w=256&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=256&auto=format&fit=crop'
];

export default function Settings() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [avatarSelect, setAvatarSelect] = useState('');

  // AI settings
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [activeModel, setActiveModel] = useState('gemini-1.5-flash');

  // Saving states
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileStatus, setProfileStatus] = useState('');
  const [aiSaving, setAiSaving] = useState(false);
  const [aiStatus, setAiStatus] = useState('');

  // Supabase checks
  const isSupabaseConnected = !!process.env.NEXT_PUBLIC_SUPABASE_URL;

  useEffect(() => {
    async function loadData() {
      const currentUser = await dbService.getCurrentUser();
      setUser(currentUser);
      setNameInput(currentUser.name);
      setAvatarSelect(currentUser.avatar || AVATAR_OPTIONS[0]);

      // Load Gemini key
      const storedKey = localStorage.getItem('gemini_api_key') || '';
      setApiKey(storedKey);
    }
    loadData();
  }, []);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;

    setProfileSaving(true);
    setProfileStatus('');
    try {
      const updated = await dbService.updateProfile(nameInput, avatarSelect);
      setUser(updated);
      setProfileStatus('Profile updated successfully!');
      
      // Add notification
      await dbService.addNotification(
        'Profile Updated', 
        `Your name has been updated to "${nameInput}".`
      );
      
      // Auto refresh layout header/footer
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('storage'));
      }
    } catch (err) {
      console.error(err);
      setProfileStatus('Failed to update profile.');
    } finally {
      setProfileSaving(false);
      setTimeout(() => setProfileStatus(''), 3000);
    }
  };

  const handleAISave = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiSaving(true);
    setAiStatus('');
    
    try {
      if (apiKey.trim()) {
        localStorage.setItem('gemini_api_key', apiKey.trim());
        setAiStatus('Gemini API key saved! Reloading session...');
      } else {
        localStorage.removeItem('gemini_api_key');
        setAiStatus('API Key removed. Falling back to Mock Tutor.');
      }

      await new Promise(r => setTimeout(r, 1000));
      if (typeof window !== 'undefined') {
        window.location.reload(); // Refresh app to reinitialize AI client
      }
    } catch (err) {
      console.error(err);
      setAiStatus('Error saving key.');
    } finally {
      setAiSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start fade-in">
      
      {/* Left Columns: Forms setup */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Profile Settings Card */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-800/40 shadow-xl space-y-5">
          <h3 className="font-heading font-bold text-sm text-slate-100 flex items-center gap-2">
            <User className="w-5 h-5 text-primary" />
            Student Profile Details
          </h3>

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            {/* Avatars grids selector */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Select Profile Avatar</label>
              <div className="flex gap-4">
                {AVATAR_OPTIONS.map((av, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAvatarSelect(av)}
                    className={`relative w-14 h-14 rounded-2xl overflow-hidden border-2 transition-all shrink-0 ${
                      avatarSelect === av 
                        ? 'border-primary ring-4 ring-primary/20 scale-105 shadow-lg' 
                        : 'border-slate-850 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={av} alt={`Avatar option ${idx + 1}`} className="w-full h-full object-cover" />
                    {avatarSelect === av && (
                      <span className="absolute inset-0 bg-primary/20 flex items-center justify-center text-white">
                        <Check className="w-5 h-5 drop-shadow-md" />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Student Name */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Full Name</label>
              <input 
                type="text" 
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Alex Mercer"
                className="w-full px-3 py-2.5 rounded-xl glass-input text-xs"
                required
              />
            </div>

            {/* Email Address (disabled mock) */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">University Email Address</label>
              <input 
                type="email" 
                value={user?.email || 'alex.mercer@university.edu'}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900/60 border border-slate-900 text-slate-500 text-xs cursor-not-allowed select-none"
                disabled
              />
            </div>

            <div className="pt-2 flex items-center justify-between">
              {profileStatus && (
                <span className={`text-xs font-semibold ${profileStatus.includes('success') ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {profileStatus}
                </span>
              )}
              <button 
                type="submit"
                disabled={profileSaving}
                className="ml-auto px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-dark text-white font-semibold text-xs transition-all shadow-md disabled:opacity-50"
              >
                {profileSaving ? 'Saving...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        </div>

        {/* AI Integration Settings Card */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-800/40 shadow-xl space-y-5">
          <div className="space-y-1">
            <h3 className="font-heading font-bold text-sm text-slate-100 flex items-center gap-2">
              <Key className="w-5 h-5 text-purple-400" />
              Gemini AI Integration Keys
            </h3>
            <p className="text-[11px] text-slate-400">
              Provide your Gemini API key to query live models. If left blank, local mock responses are generated.
            </p>
          </div>

          <form onSubmit={handleAISave} className="space-y-4">
            {/* API key Input */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Gemini API Key</label>
              <div className="relative">
                <input 
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Enter AI_API_KEY..."
                  className="w-full pl-3 pr-10 py-2.5 rounded-xl glass-input text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Model Select */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Default Active Model</label>
              <select 
                value={activeModel}
                onChange={(e) => setActiveModel(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl glass-input text-xs"
              >
                <option value="gemini-1.5-flash">Gemini 1.5 Flash (Fastest, default)</option>
                <option value="gemini-1.5-pro">Gemini 1.5 Pro (Extremely thorough)</option>
                <option value="gemini-2.0-flash-exp">Gemini 2.0 Experimental (Developer preview)</option>
              </select>
            </div>

            <div className="pt-2 flex items-center justify-between">
              {aiStatus && (
                <span className="text-xs font-semibold text-purple-400">
                  {aiStatus}
                </span>
              )}
              <button 
                type="submit"
                disabled={aiSaving}
                className="ml-auto px-5 py-2.5 rounded-xl bg-purple-500 hover:bg-purple-600 text-white font-semibold text-xs transition-all shadow-md disabled:opacity-50 flex items-center gap-1.5"
              >
                {aiSaving ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 fill-white/10" />
                )}
                Save API Settings
              </button>
            </div>
          </form>
        </div>

      </div>

      {/* Right Column: Connection status indicators */}
      <div className="space-y-6">
        
        {/* Connection status panels */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-800/40 shadow-xl space-y-4">
          <h3 className="font-heading font-bold text-sm text-slate-100 flex items-center gap-2">
            <Database className="w-5 h-5 text-indigo-400" />
            Backend Connection Status
          </h3>

          <div className="space-y-3.5 text-xs">
            {/* Supabase status indicator */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/40 border border-slate-800/60">
              <span className="text-slate-400 font-semibold">Supabase PostgreSQL DB</span>
              <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold border ${
                isSupabaseConnected 
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                  : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
              }`}>
                {isSupabaseConnected ? 'Connected' : 'LocalStorage Mock'}
              </span>
            </div>

            {/* AI Status indicator */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/40 border border-slate-800/60">
              <span className="text-slate-400 font-semibold">Gemini Tutor Model</span>
              <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold border ${
                apiKey.trim() 
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                  : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
              }`}>
                {apiKey.trim() ? 'Live Model Connection' : 'Interactive Mock Model'}
              </span>
            </div>

            {/* App build indicator */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/40 border border-slate-800/60">
              <span className="text-slate-400 font-semibold">App Build State</span>
              <span className="px-2 py-0.5 rounded-md text-[9px] font-bold border bg-emerald-500/10 border-emerald-500/20 text-emerald-400">
                Production-Ready
              </span>
            </div>
          </div>
        </div>

        {/* Informative advice cards */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800/40 shadow-xl bg-gradient-to-tr from-indigo-950/20 to-slate-900/40 space-y-2">
          <h4 className="font-heading font-semibold text-xs text-indigo-300 flex items-center gap-1">
            <HelpCircle className="w-4 h-4 text-indigo-400" />
            Where to get a Gemini Key?
          </h4>
          <p className="text-[10px] text-slate-400 leading-relaxed font-normal">
            You can generate a free developer API key via **Google AI Studio** (`aistudio.google.com`). Save it here, and the tutor chat will immediately start using live Gemini models.
          </p>
        </div>

      </div>

    </div>
  );
}
