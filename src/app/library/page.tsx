'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  UploadCloud, 
  FileText, 
  Trash2, 
  Search, 
  Sparkles, 
  Plus, 
  Loader2, 
  X,
  FileTextIcon,
  MessageSquare,
  GraduationCap,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { dbService } from '@/services/dbService';
import { aiService } from '@/services/aiService';
import { PDFDocument } from '@/types';

export default function Library() {
  const router = useRouter();
  const [documents, setDocuments] = useState<PDFDocument[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('All');
  const [loading, setLoading] = useState(true);

  // Upload Form states
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadSubject, setUploadSubject] = useState('Computer Networks');
  const [customSubject, setCustomSubject] = useState('');
  const [uploadPages, setUploadPages] = useState(12);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStep, setUploadStep] = useState('');

  // Detail Modal states
  const [activeDoc, setActiveDoc] = useState<PDFDocument | null>(null);
  const [detailTab, setDetailTab] = useState<'summary' | 'topics' | 'faqs'>('summary');

  useEffect(() => {
    async function loadDocs() {
      try {
        const docs = await dbService.getPDFs();
        setDocuments(docs);
      } catch (err) {
        console.error("Failed to load documents:", err);
      } finally {
        setLoading(false);
      }
    }
    loadDocs();
  }, []);

  const subjects = ['All', ...Array.from(new Set(documents.map(d => d.subject)))];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      setUploadTitle(selectedFile.name);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file && !uploadTitle) return;

    setUploading(true);
    setUploadProgress(15);
    setUploadStep('Uploading document to Supabase storage...');

    try {
      // Simulate progress stages for local/Supabase UX
      await new Promise(r => setTimeout(r, 600));
      setUploadProgress(45);
      setUploadStep('Extracting text content and formatting...');

      await new Promise(r => setTimeout(r, 600));
      setUploadProgress(75);
      setUploadStep('Running AI semantic analysis (chunking & embeddings)...');

      const subjectName = uploadSubject === 'custom' ? customSubject : uploadSubject;
      
      // Run AI Analyzer to extract study insights
      const aiAnalysis = await aiService.analyzePDF(uploadTitle, subjectName);

      const sizeStr = file ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : '1.5 MB';

      const newDoc = await dbService.addPDF({
        user_id: 'usr-default',
        title: uploadTitle,
        file_url: '#',
        subject: subjectName,
        pages: uploadPages,
        size: sizeStr,
        ...aiAnalysis
      });

      // Add welcome notification
      await dbService.addNotification(
        'Document Analyzed!', 
        `"${uploadTitle}" has been analyzed. Chapters, repeated questions, and study plans are now available.`
      );

      setUploadProgress(100);
      setUploadStep('Finished!');
      await new Promise(r => setTimeout(r, 400));

      setDocuments(prev => [...prev, newDoc]);
      setShowUploadModal(false);
      
      // Reset form
      setFile(null);
      setUploadTitle('');
      setCustomSubject('');
      
      // Auto open the detail panel of the newly uploaded doc
      setActiveDoc(newDoc);
      setDetailTab('summary');
    } catch (err) {
      console.error("Upload failed:", err);
      alert("Error uploading PDF. See console.");
    } finally {
      setUploading(false);
      setUploadProgress(0);
      setUploadStep('');
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // don't open details modal
    if (!confirm("Are you sure you want to delete this document?")) return;
    try {
      await dbService.deletePDF(id);
      setDocuments(prev => prev.filter(d => d.id !== id));
      if (activeDoc?.id === id) setActiveDoc(null);
    } catch (err) {
      console.error(err);
    }
  };

  const filteredDocs = documents.filter(doc => {
    const matchesSearch = doc.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          doc.subject.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSubject = selectedSubject === 'All' || doc.subject === selectedSubject;
    return matchesSearch && matchesSubject;
  });

  return (
    <div className="space-y-6 fade-in">
      
      {/* Header bar and Quick Upload */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-white">Syllabus & Lecture Notes Library</h1>
          <p className="text-sm text-slate-400">Upload your study packets. AI will extract chapters, important concepts, and generate study resources.</p>
        </div>
        <button 
          onClick={() => setShowUploadModal(true)}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-primary to-secondary hover:from-indigo-500 hover:to-purple-500 text-white font-semibold text-sm transition-all shadow-lg"
        >
          <UploadCloud className="w-4 h-4" />
          Upload Document
        </button>
      </div>

      {/* Filter and Search Row */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input 
            type="text" 
            placeholder="Search documents by title or subject..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl glass-input text-sm"
          />
        </div>
        
        {/* Subject filter tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
          {subjects.map((sub) => (
            <button
              key={sub}
              onClick={() => setSelectedSubject(sub)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                selectedSubject === sub 
                  ? 'bg-primary/20 border-primary text-primary' 
                  : 'bg-slate-800/40 border-slate-800/60 text-slate-400 hover:text-slate-200'
              }`}
            >
              {sub}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Docs list & Analysis Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* Documents Table/Grid List */}
        <div className="lg:col-span-2 space-y-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-500 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm">Loading syllabus documents...</p>
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="glass-panel p-12 text-center rounded-2xl border border-slate-800/40 space-y-4 shadow-xl">
              <div className="w-16 h-16 rounded-full bg-slate-800/60 flex items-center justify-center mx-auto text-slate-400">
                <FileText className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="font-heading font-semibold text-base text-slate-200">No documents found</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Upload syllabus PDFs, past exam papers, or lecture guides to extract chapters and start learning.
                </p>
              </div>
              <button 
                onClick={() => setShowUploadModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs font-semibold hover:bg-slate-700 text-white transition-all"
              >
                <Plus className="w-4 h-4 text-primary" />
                Upload first document
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredDocs.map((doc) => {
                const isActive = activeDoc?.id === doc.id;
                return (
                  <div
                    key={doc.id}
                    onClick={() => {
                      setActiveDoc(doc);
                      setDetailTab('summary');
                    }}
                    className={`glass-panel p-5 rounded-2xl border cursor-pointer select-none transition-all flex flex-col justify-between h-44 shadow-lg group ${
                      isActive 
                        ? 'border-primary bg-primary/5 ring-2 ring-primary/20' 
                        : 'border-slate-800/40 hover:border-slate-700/60 bg-slate-900/30'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="p-2.5 rounded-xl bg-slate-800 text-slate-300 group-hover:text-primary transition-colors">
                          <FileTextIcon className="w-5 h-5" />
                        </div>
                        <button 
                          onClick={(e) => handleDelete(doc.id, e)}
                          className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-800/60 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                          title="Delete PDF"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <h3 className="font-heading font-bold text-sm text-[#F8FAFC] leading-snug mt-3.5 line-clamp-2" title={doc.title}>
                        {doc.title}
                      </h3>
                    </div>

                    <div className="flex items-center justify-between pt-4 mt-2 border-t border-slate-800/40 text-[10px] text-slate-500 font-semibold">
                      <span className="bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 rounded-md uppercase tracking-wider">
                        {doc.subject}
                      </span>
                      <span>{doc.pages} pages | {doc.size || '1.5MB'}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* AI PDF Analysis Panel (Right column detail viewer) */}
        <div className="lg:col-span-1">
          {activeDoc ? (
            <div className="glass-panel rounded-2xl border border-slate-800 shadow-xl overflow-hidden sticky top-24 fade-in">
              {/* Header */}
              <div className="p-5 border-b border-slate-800/40 bg-gradient-to-r from-slate-900/60 to-slate-900/30 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <span className="text-[9px] font-bold text-primary uppercase tracking-widest">Document Analysis</span>
                  <h3 className="font-heading font-bold text-sm text-[#F8FAFC] leading-snug line-clamp-2" title={activeDoc.title}>
                    {activeDoc.title}
                  </h3>
                </div>
                <button 
                  onClick={() => setActiveDoc(null)}
                  className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-[#F8FAFC] transition-colors"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Navigation Tabs */}
              <div className="flex border-b border-slate-800/40 px-2 py-1.5 bg-slate-900/10">
                {(['summary', 'topics', 'faqs'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setDetailTab(tab)}
                    className={`flex-1 py-2 text-center rounded-xl text-xs font-semibold capitalize transition-all ${
                      detailTab === tab 
                        ? 'bg-slate-800 text-white border border-slate-700/50' 
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {/* Tab Content Panel */}
              <div className="p-5 max-h-[30rem] overflow-y-auto min-h-[16rem]">
                
                {detailTab === 'summary' && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-1.5 text-xs text-primary font-bold">
                      <Sparkles className="w-4 h-4 fill-primary/10" />
                      <span>AI Generated Digest</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed font-normal">
                      {activeDoc.summary || "No AI summary generated for this document yet."}
                    </p>
                  </div>
                )}

                {detailTab === 'topics' && (
                  <div className="space-y-5">
                    {/* Chapters List */}
                    {activeDoc.chapters && activeDoc.chapters.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Chapters</h4>
                        <div className="space-y-1.5">
                          {activeDoc.chapters.map((ch, idx) => (
                            <div key={idx} className="flex items-center gap-2 text-xs text-slate-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                              <span>{ch}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Focus topics */}
                    {activeDoc.important_topics && activeDoc.important_topics.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-slate-800/40">
                        <h4 className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">High Probability Exam Topics</h4>
                        <div className="flex flex-wrap gap-1.5">
                          {activeDoc.important_topics.map((top, idx) => (
                            <span key={idx} className="px-2 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-medium leading-none">
                              {top}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Difficult topics */}
                    {activeDoc.difficult_topics && activeDoc.difficult_topics.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-slate-800/40">
                        <h4 className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">Difficult Focus Areas</h4>
                        <div className="flex flex-wrap gap-1.5">
                          {activeDoc.difficult_topics.map((top, idx) => (
                            <span key={idx} className="px-2 py-1 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] font-medium leading-none">
                              {top}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {detailTab === 'faqs' && (
                  <div className="space-y-4">
                    {activeDoc.faqs && activeDoc.faqs.length > 0 ? (
                      activeDoc.faqs.map((faq, idx) => (
                        <div key={idx} className="space-y-1.5 p-3.5 rounded-xl bg-slate-900/50 border border-slate-800/60">
                          <p className="text-xs font-bold text-slate-100 flex items-start gap-1.5">
                            <span className="text-purple-400">Q:</span>
                            {faq.question}
                          </p>
                          <p className="text-[11px] text-slate-400 leading-relaxed font-normal pl-4 border-l border-slate-800">
                            {faq.answer}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500 italic text-center py-6">No FAQs compiled for this doc.</p>
                    )}
                  </div>
                )}

              </div>

              {/* Action buttons footer */}
              <div className="p-4 border-t border-slate-800/40 bg-slate-900/30 flex gap-2">
                <button 
                  onClick={() => router.push(`/chat?subject=${encodeURIComponent(activeDoc.subject)}`)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700/80 border border-slate-700/50 text-xs font-semibold text-white transition-all"
                >
                  <MessageSquare className="w-4 h-4 text-purple-400" />
                  Chat PDF
                </button>
                <button 
                  onClick={() => router.push(`/quizzes?subject=${encodeURIComponent(activeDoc.subject)}`)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-primary/20 hover:bg-primary/30 border border-primary/30 text-primary text-xs font-semibold transition-all"
                >
                  <GraduationCap className="w-4 h-4" />
                  Test Quiz
                </button>
              </div>
            </div>
          ) : (
            <div className="hidden lg:flex flex-col items-center justify-center text-center p-8 border border-dashed border-slate-800 rounded-2xl h-80 text-slate-500 gap-3">
              <FileText className="w-8 h-8 text-slate-600" />
              <p className="text-xs max-w-[200px]">Select a document from your library to view AI breakdown insights.</p>
            </div>
          )}
        </div>

      </div>

      {/* Upload Modal Overlay */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl glass-panel border border-slate-800 shadow-2xl overflow-hidden fade-in">
            {/* Header */}
            <div className="px-6 py-5 border-b border-slate-800/40 flex items-center justify-between">
              <h3 className="font-heading font-semibold text-[#F8FAFC] text-base flex items-center gap-2">
                <UploadCloud className="w-5 h-5 text-primary" />
                Upload New Study File
              </h3>
              <button 
                onClick={() => !uploading && setShowUploadModal(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
                disabled={uploading}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            {uploading ? (
              <div className="p-8 flex flex-col items-center justify-center text-center gap-4">
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
                <div className="space-y-1 w-full max-w-xs">
                  <p className="text-xs font-semibold text-[#F8FAFC]">{uploadStep}</p>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-gradient-to-r from-primary to-secondary h-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 font-bold">{uploadProgress}% Complete</span>
                </div>
              </div>
            ) : (
              <form onSubmit={handleUploadSubmit} className="p-6 space-y-4">
                {/* Drag and Drop Container */}
                <div className="border border-dashed border-slate-700/60 hover:border-slate-500 rounded-2xl p-6 text-center cursor-pointer bg-slate-900/30 transition-colors relative">
                  <input 
                    type="file" 
                    accept=".pdf"
                    onChange={handleFileChange}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <div className="space-y-2 flex flex-col items-center">
                    <div className="p-3 rounded-full bg-slate-800/80 text-primary">
                      <UploadCloud className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-200">
                        {file ? file.name : "Click or drag PDF to upload"}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-1">Supports University Syllabus, textbooks, notes up to 25MB</p>
                    </div>
                  </div>
                </div>

                {/* Subject Selector */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Tagged Subject</label>
                  <select 
                    value={uploadSubject}
                    onChange={(e) => setUploadSubject(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl glass-input text-xs"
                  >
                    <option value="Computer Networks">Computer Networks</option>
                    <option value="Database Management Systems">Database Management Systems</option>
                    <option value="Data Structures & Algorithms">Data Structures & Algorithms</option>
                    <option value="custom">+ Create New Subject</option>
                  </select>
                </div>

                {/* Custom Subject Name */}
                {uploadSubject === 'custom' && (
                  <div className="space-y-1.5 fade-in">
                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">New Subject Name</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Operating Systems"
                      value={customSubject}
                      onChange={(e) => setCustomSubject(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl glass-input text-xs"
                      required
                    />
                  </div>
                )}

                {/* Pages Override */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Document Page Count</label>
                  <input 
                    type="number" 
                    value={uploadPages}
                    onChange={(e) => setUploadPages(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl glass-input text-xs"
                    min={1}
                    max={500}
                    required
                  />
                </div>

                <div className="pt-4 border-t border-slate-800/40 flex items-center justify-end gap-3">
                  <button 
                    type="button"
                    onClick={() => setShowUploadModal(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-800 text-xs font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={!file && !uploadTitle}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-semibold text-xs hover:opacity-90 disabled:opacity-50"
                  >
                    Analyze & Parse PDF
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
