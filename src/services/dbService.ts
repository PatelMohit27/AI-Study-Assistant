import { supabase } from '../lib/supabase';
import { 
  AppUser, 
  PDFDocument, 
  ChatMessage, 
  Quiz, 
  Flashcard, 
  StudyPlan, 
  SubjectProgress, 
  AppNotification 
} from '../types';

// Safe checking for client-side window environment
const isClient = typeof window !== 'undefined';

// Mock Data Initializer
const DEFAULT_USER: AppUser = {
  id: 'usr-default',
  name: 'Alex Mercer',
  email: 'alex.mercer@university.edu',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256&auto=format&fit=crop',
  created_at: new Date().toISOString()
};

const DEFAULT_PROGRESS: SubjectProgress[] = [
  {
    id: 'prg-1',
    user_id: 'usr-default',
    subject: 'Computer Networks',
    completion: 68,
    study_hours: 14.5,
    weak_topics: ['Subnetting & VLSM Routing', 'BGP Convergence Routing'],
    strong_topics: ['OSI Model Layers', 'TCP/IP 3-Way Handshake', 'DNS Resolution']
  },
  {
    id: 'prg-2',
    user_id: 'usr-default',
    subject: 'Database Management Systems',
    completion: 82,
    study_hours: 18.2,
    weak_topics: ['Multiversion Concurrency Control', 'Normal Forms (BCNF / 4NF)'],
    strong_topics: ['SQL Joins & Group By', 'Entity-Relationship Diagrams', 'B+ Tree Indexing']
  },
  {
    id: 'prg-3',
    user_id: 'usr-default',
    subject: 'Data Structures & Algorithms',
    completion: 45,
    study_hours: 22.0,
    weak_topics: ['Dynamic Programming Memoization', 'Graph Shortest Paths (Dijkstra)'],
    strong_topics: ['Linked List Manipulation', 'Binary Search Trees', 'Stack & Queue Logic']
  }
];

const DEFAULT_PDFS: PDFDocument[] = [
  {
    id: 'pdf-1',
    user_id: 'usr-default',
    title: 'Computer Networks Syllabus & Routing Notes.pdf',
    file_url: '#',
    subject: 'Computer Networks',
    pages: 28,
    size: '2.4 MB',
    uploaded_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    chapters: ['1. Intro to Networks', '2. Physical & Data Link Layers', '3. Network Layer & Routing Protocols', '4. Transport Layer (TCP/UDP)'],
    important_topics: ['Subnetting & Classless Routing', 'Link-State vs Distance-Vector Algorithms', 'TCP Congestion Control mechanism'],
    difficult_topics: ['BGP Routing Policies & Convergence', 'TCP Sliding Window calculations'],
    faqs: [
      { question: "What is the difference between IPv4 and IPv6?", answer: "IPv4 uses a 32-bit address space supporting ~4.3 billion addresses. IPv6 uses a 128-bit address space, supporting a virtually unlimited number of unique addresses, and features built-in security (IPsec) and better header optimization." },
      { question: "How does Link-State Routing algorithm differ from Distance Vector?", answer: "Link-state (e.g., OSPF) computes routing tables using global map information (Dijkstra) and broadcasts network changes immediately. Distance-vector (e.g., RIP) shares local routing tables with direct neighbors periodically, which leads to slow convergence and 'count-to-infinity' problems." }
    ],
    summary: "This comprehensive study packet details the layers of the ISO OSI model, TCP/IP networking protocols, IP addressing design, and network routing mechanisms. It highlights routing algorithms (Dijkstra and Bellman-Ford) and analyzes reliability processes built into the Transport Layer."
  },
  {
    id: 'pdf-2',
    user_id: 'usr-default',
    title: 'DBMS Normalization & SQL Cheatsheet.pdf',
    file_url: '#',
    subject: 'Database Management Systems',
    pages: 15,
    size: '1.2 MB',
    uploaded_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    chapters: ['1. Relational Model', '2. Entity Relationship Diagram (ERD)', '3. Functional Dependencies', '4. Database Normalization (1NF to BCNF)'],
    important_topics: ['1NF, 2NF, 3NF & Boyce-Codd Normal Form', 'Candidate keys, Super keys, and Lossless joins'],
    difficult_topics: ['Boyce-Codd Normal Form (BCNF) decomposition', 'Dependency preservation check'],
    faqs: [
      { question: "Why do we normalize databases?", answer: "We normalize databases to eliminate data redundancy, prevent update/insert/delete anomalies, and ensure functional dependencies make sense, leading to consistent data layout and lower storage requirements." },
      { question: "What distinguishes 3NF from BCNF?", answer: "A relation is in 3NF if for every Functional Dependency X -> A, either X is a super key or A is a prime attribute. BCNF is stricter: for every X -> A, X MUST be a super key. Thus, BCNF eliminates cases where a prime attribute depends on a non-key attribute." }
    ],
    summary: "A focused manual clarifying the principles of relational database design. It explains dependency mapping, database normalization guidelines, key selection methods, and transaction design. Step-by-step algorithms show how to convert relations into Third Normal Form and Boyce-Codd Normal Form."
  }
];

const DEFAULT_QUIZZES: Quiz[] = [
  {
    id: 'q-1',
    user_id: 'usr-default',
    title: 'Computer Networks - OSI Layers & Subnetting',
    subject: 'Computer Networks',
    score: 8,
    total: 10,
    difficulty: 'Medium',
    completed_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    questions: [
      {
        id: 'qq-1-1',
        quiz_id: 'q-1',
        question: 'Which OSI layer is responsible for routing packets across different network domains?',
        option_a: 'Data Link Layer',
        option_b: 'Network Layer',
        option_c: 'Transport Layer',
        option_d: 'Application Layer',
        correct_answer: 'B'
      },
      {
        id: 'qq-1-2',
        quiz_id: 'q-1',
        question: 'What is the default subnet mask for a Class B IP network address?',
        option_a: '255.0.0.0',
        option_b: '255.255.0.0',
        option_c: '255.255.255.0',
        option_d: '255.255.255.255',
        correct_answer: 'B'
      }
    ]
  },
  {
    id: 'q-2',
    user_id: 'usr-default',
    title: 'DBMS normalization basics',
    subject: 'Database Management Systems',
    score: null,
    total: 5,
    difficulty: 'Easy',
    completed_at: null,
    questions: [
      {
        id: 'qq-2-1',
        quiz_id: 'q-2',
        question: 'Which normal form requires the elimination of transitive functional dependencies?',
        option_a: '1NF',
        option_b: '2NF',
        option_c: '3NF',
        option_d: 'BCNF',
        correct_answer: 'C'
      },
      {
        id: 'qq-2-2',
        quiz_id: 'q-2',
        question: 'What does atomic attributes mean in First Normal Form (1NF)?',
        option_a: 'Values cannot contain duplicates',
        option_b: 'Values must be single, indivisible fields',
        option_c: 'Values must be unique keys',
        option_d: 'Values must reference a foreign table',
        correct_answer: 'B'
      }
    ]
  }
];

const DEFAULT_FLASHCARDS: Flashcard[] = [
  { id: 'fc-1', user_id: 'usr-default', subject: 'Computer Networks', front: 'What is DHCP?', back: 'Dynamic Host Configuration Protocol. Automatically assigns IP addresses, subnet masks, default gateways, and DNS servers to client nodes.', mastered: true },
  { id: 'fc-2', user_id: 'usr-default', subject: 'Computer Networks', front: 'Explain three-way handshake in TCP.', back: 'The sequence of packets: SYN, SYN-ACK, and ACK, used to establish a reliable logical connection between client and server before data transmission begins.', mastered: false },
  { id: 'fc-3', user_id: 'usr-default', subject: 'Database Management Systems', front: 'What does ACID stand for in DBMS?', back: 'Atomicity (all or nothing), Consistency (preserves database rules), Isolation (independent transactions), and Durability (permanently saved).', mastered: true },
  { id: 'fc-4', user_id: 'usr-default', subject: 'Database Management Systems', front: 'What is a Foreign Key?', back: 'A field (or collection of fields) in a table that uniquely identifies a row of another table, enforcing referential integrity.', mastered: false },
  { id: 'fc-5', user_id: 'usr-default', subject: 'Data Structures & Algorithms', front: 'What is the time complexity of binary search?', back: 'O(log n) because the search space is divided in half at each successive comparison step.', mastered: false }
];

const DEFAULT_STUDY_PLANS: StudyPlan[] = [
  {
    id: 'sp-1',
    user_id: 'usr-default',
    subject: 'Computer Networks',
    start_date: new Date().toISOString().split('T')[0],
    end_date: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    totalDays: 7,
    days: [
      {
        id: 'spd-1-1',
        dayNumber: 1,
        date: new Date().toISOString().split('T')[0],
        topic: 'OSI Reference Model & Physical Media',
        tasks: [
          { id: 't-1-1-1', text: 'Read OSI vs TCP/IP slides', completed: true },
          { id: 't-1-1-2', text: 'Define responsibilities of all 7 layers', completed: false }
        ]
      },
      {
        id: 'spd-1-2',
        dayNumber: 2,
        date: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        topic: 'IP Subnetting & Addressing Logic',
        tasks: [
          { id: 't-1-2-1', text: 'Practice Classless Subnetting exercises', completed: false },
          { id: 't-1-2-2', text: 'Complete Mock Quiz on Subnet Masks', completed: false }
        ]
      },
      {
        id: 'spd-1-3',
        dayNumber: 3,
        date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        topic: 'Routing Protocols: OSPF & BGP',
        tasks: [
          { id: 't-1-3-1', text: 'Compare link-state and distance-vector engines', completed: false }
        ]
      }
    ]
  }
];

const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  { id: 'nt-1', user_id: 'usr-default', title: 'Welcome to AI Study Assistant!', message: 'Upload notes/syllabi in the Library tab and prompt the AI to begin!', read: false, created_at: new Date().toISOString() },
  { id: 'nt-2', user_id: 'usr-default', title: 'Syllabus Analyzed', message: 'Analysis of "Computer Networks Syllabus & Routing Notes.pdf" is ready.', read: true, created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() }
];

const DEFAULT_CHATS: ChatMessage[] = [
  {
    id: 'ch-1',
    user_id: 'usr-default',
    question: 'Can you briefly explain what a MAC Address is?',
    answer: 'A Media Access Control (MAC) address is a unique 48-bit physical identifier burned into a network interface card (NIC) by the manufacturer. It operates at the Data Link Layer (OSI Layer 2) to facilitate frame delivery on local physical segments.',
    created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    subject: 'Computer Networks'
  }
];

// Helper to fetch local storage safely
function getLocal<T>(key: string, defaultValue: T): T {
  if (!isClient) return defaultValue;
  const stored = localStorage.getItem(key);
  if (!stored) {
    localStorage.setItem(key, JSON.stringify(defaultValue));
    return defaultValue;
  }
  try {
    return JSON.parse(stored);
  } catch (e) {
    return defaultValue;
  }
}

function setLocal<T>(key: string, value: T): void {
  if (!isClient) return;
  localStorage.setItem(key, JSON.stringify(value));
}

export const dbService = {
  // --- USERS ---
  async getCurrentUser(): Promise<AppUser> {
    if (supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        return {
          id: user.id,
          name: user.user_metadata.full_name || user.email?.split('@')[0] || 'User',
          email: user.email || '',
          avatar: user.user_metadata.avatar_url || undefined,
          created_at: user.created_at
        };
      }
    }
    return getLocal<AppUser>('study_user', DEFAULT_USER);
  },

  async updateProfile(name: string, avatar?: string): Promise<AppUser> {
    if (supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data, error } = await supabase.auth.updateUser({
          data: { full_name: name, avatar_url: avatar }
        });
        if (error) throw error;
        return {
          id: user.id,
          name: data.user.user_metadata.full_name,
          email: data.user.email || '',
          avatar: data.user.user_metadata.avatar_url,
          created_at: user.created_at
        };
      }
    }
    const user = getLocal<AppUser>('study_user', DEFAULT_USER);
    user.name = name;
    if (avatar) user.avatar = avatar;
    setLocal('study_user', user);
    return user;
  },

  // --- SUBJECT PROGRESS ---
  async getProgress(): Promise<SubjectProgress[]> {
    if (supabase) {
      const { data, error } = await supabase.from('progress').select('*');
      if (!error && data) return data;
    }
    return getLocal<SubjectProgress[]>('study_progress', DEFAULT_PROGRESS);
  },

  async updateProgress(subject: string, updates: Partial<SubjectProgress>): Promise<SubjectProgress> {
    const list = await this.getProgress();
    let itemIndex = list.findIndex(p => p.subject.toLowerCase() === subject.toLowerCase());
    
    if (itemIndex === -1) {
      const newItem: SubjectProgress = {
        id: `prg-${Date.now()}`,
        user_id: 'usr-default',
        subject,
        completion: updates.completion || 0,
        study_hours: updates.study_hours || 0,
        weak_topics: updates.weak_topics || [],
        strong_topics: updates.strong_topics || []
      };
      list.push(newItem);
      itemIndex = list.length - 1;
    } else {
      list[itemIndex] = { ...list[itemIndex], ...updates };
    }
    
    setLocal('study_progress', list);
    
    if (supabase) {
      const user = await this.getCurrentUser();
      const dbPayload = { ...list[itemIndex], user_id: user.id };
      await supabase.from('progress').upsert(dbPayload);
    }
    
    return list[itemIndex];
  },

  // --- PDF DOCUMENTS ---
  async getPDFs(): Promise<PDFDocument[]> {
    if (supabase) {
      const { data, error } = await supabase.from('pdfs').select('*');
      if (!error && data) return data;
    }
    return getLocal<PDFDocument[]>('study_pdfs', DEFAULT_PDFS);
  },

  async addPDF(doc: Omit<PDFDocument, 'id' | 'uploaded_at'>): Promise<PDFDocument> {
    const list = await this.getPDFs();
    const newDoc: PDFDocument = {
      ...doc,
      id: `pdf-${Date.now()}`,
      uploaded_at: new Date().toISOString()
    };
    list.push(newDoc);
    setLocal('study_pdfs', list);

    if (supabase) {
      const { data, error } = await supabase.from('pdfs').insert([newDoc]).select();
      if (!error && data) return data[0];
    }
    return newDoc;
  },

  async updatePDF(id: string, updates: Partial<PDFDocument>): Promise<PDFDocument> {
    const list = await this.getPDFs();
    const idx = list.findIndex(d => d.id === id);
    if (idx === -1) throw new Error("Document not found");
    list[idx] = { ...list[idx], ...updates };
    setLocal('study_pdfs', list);

    if (supabase) {
      await supabase.from('pdfs').update(updates).eq('id', id);
    }
    return list[idx];
  },

  async deletePDF(id: string): Promise<void> {
    const list = await this.getPDFs();
    const filtered = list.filter(d => d.id !== id);
    setLocal('study_pdfs', filtered);
    if (supabase) {
      await supabase.from('pdfs').delete().eq('id', id);
    }
  },

  // --- CHATS ---
  async getChats(subject?: string): Promise<ChatMessage[]> {
    if (supabase) {
      let query = supabase.from('chats').select('*');
      if (subject) query = query.eq('subject', subject);
      const { data, error } = await query.order('created_at', { ascending: true });
      if (!error && data) return data;
    }
    const chats = getLocal<ChatMessage[]>('study_chats', DEFAULT_CHATS);
    if (subject) {
      return chats.filter(c => c.subject?.toLowerCase() === subject.toLowerCase());
    }
    return chats;
  },

  async saveChat(question: string, answer: string, subject?: string): Promise<ChatMessage> {
    const list = getLocal<ChatMessage[]>('study_chats', DEFAULT_CHATS);
    const user = await this.getCurrentUser();
    const newChat: ChatMessage = {
      id: `ch-${Date.now()}`,
      user_id: user.id,
      question,
      answer,
      created_at: new Date().toISOString(),
      subject
    };
    list.push(newChat);
    setLocal('study_chats', list);

    if (supabase) {
      await supabase.from('chats').insert([newChat]);
    }
    return newChat;
  },

  async clearChats(subject?: string): Promise<void> {
    if (subject) {
      const chats = getLocal<ChatMessage[]>('study_chats', DEFAULT_CHATS);
      const filtered = chats.filter(c => c.subject?.toLowerCase() !== subject.toLowerCase());
      setLocal('study_chats', filtered);
      if (supabase) await supabase.from('chats').delete().eq('subject', subject);
    } else {
      setLocal('study_chats', []);
      if (supabase) await supabase.from('chats').delete().neq('id', '0');
    }
  },

  // --- QUIZZES ---
  async getQuizzes(): Promise<Quiz[]> {
    if (supabase) {
      const { data, error } = await supabase.from('quizzes').select('*, questions:quiz_questions(*)');
      if (!error && data) return data;
    }
    return getLocal<Quiz[]>('study_quizzes', DEFAULT_QUIZZES);
  },

  async saveQuiz(quiz: Omit<Quiz, 'id' | 'completed_at' | 'score' | 'user_id'> & { user_id?: string, score?: number | null, completed_at?: string | null }): Promise<Quiz> {
    const list = await this.getQuizzes();
    const quizId = `q-${Date.now()}`;
    const user = await this.getCurrentUser();
    const newQuestions = (quiz.questions || []).map((q, idx) => ({
      ...q,
      id: `qq-${Date.now()}-${idx}`,
      quiz_id: quizId
    }));
    const newQuiz: Quiz = {
      score: null,
      completed_at: null,
      user_id: quiz.user_id || user.id,
      ...quiz,
      id: quizId,
      questions: newQuestions
    };
    list.push(newQuiz);
    setLocal('study_quizzes', list);

    if (supabase) {
      const { questions, ...quizData } = newQuiz;
      const { error: quizErr } = await supabase.from('quizzes').insert([quizData]);
      if (!quizErr && questions) {
        await supabase.from('quiz_questions').insert(questions);
      }
    }
    return newQuiz;
  },

  async updateQuizScore(id: string, score: number): Promise<Quiz> {
    const list = await this.getQuizzes();
    const idx = list.findIndex(q => q.id === id);
    if (idx === -1) throw new Error("Quiz not found");
    list[idx].score = score;
    list[idx].completed_at = new Date().toISOString();
    setLocal('study_quizzes', list);

    if (supabase) {
      await supabase.from('quizzes').update({
        score,
        completed_at: list[idx].completed_at
      }).eq('id', id);
    }

    // Increment Subject Progress study time + completion
    const quiz = list[idx];
    const progressList = await this.getProgress();
    const prg = progressList.find(p => p.subject.toLowerCase() === quiz.subject.toLowerCase());
    if (prg) {
      const correctRatio = score / quiz.total;
      const progressBump = Math.round(correctRatio * 10);
      const newCompletion = Math.min(100, prg.completion + progressBump);
      const studyHourBump = 0.5; // add 30 mins
      await this.updateProgress(quiz.subject, {
        completion: newCompletion,
        study_hours: prg.study_hours + studyHourBump
      });
    }

    return list[idx];
  },

  async deleteQuiz(id: string): Promise<void> {
    const list = await this.getQuizzes();
    const filtered = list.filter(q => q.id !== id);
    setLocal('study_quizzes', filtered);
    if (supabase) {
      await supabase.from('quizzes').delete().eq('id', id);
    }
  },

  // --- FLASHCARDS ---
  async getFlashcards(subject?: string): Promise<Flashcard[]> {
    if (supabase) {
      let query = supabase.from('flashcards').select('*');
      if (subject) query = query.eq('subject', subject);
      const { data, error } = await query;
      if (!error && data) return data;
    }
    const cards = getLocal<Flashcard[]>('study_flashcards', DEFAULT_FLASHCARDS);
    if (subject) {
      return cards.filter(c => c.subject.toLowerCase() === subject.toLowerCase());
    }
    return cards;
  },

  async addFlashcard(card: Omit<Flashcard, 'id' | 'mastered'>): Promise<Flashcard> {
    const list = getLocal<Flashcard[]>('study_flashcards', DEFAULT_FLASHCARDS);
    const newCard: Flashcard = {
      ...card,
      id: `fc-${Date.now()}`,
      mastered: false
    };
    list.push(newCard);
    setLocal('study_flashcards', list);

    if (supabase) {
      await supabase.from('flashcards').insert([newCard]);
    }
    return newCard;
  },

  async toggleFlashcardMastered(id: string): Promise<Flashcard> {
    const list = getLocal<Flashcard[]>('study_flashcards', DEFAULT_FLASHCARDS);
    const idx = list.findIndex(c => c.id === id);
    if (idx === -1) throw new Error("Flashcard not found");
    list[idx].mastered = !list[idx].mastered;
    setLocal('study_flashcards', list);

    if (supabase) {
      await supabase.from('flashcards').update({ mastered: list[idx].mastered }).eq('id', id);
    }
    return list[idx];
  },

  async deleteFlashcard(id: string): Promise<void> {
    const list = getLocal<Flashcard[]>('study_flashcards', DEFAULT_FLASHCARDS);
    const filtered = list.filter(c => c.id !== id);
    setLocal('study_flashcards', filtered);
    if (supabase) {
      await supabase.from('flashcards').delete().eq('id', id);
    }
  },

  // --- STUDY PLANS ---
  async getStudyPlans(): Promise<StudyPlan[]> {
    if (supabase) {
      const { data, error } = await supabase.from('study_plans').select('*');
      if (!error && data) return data;
    }
    return getLocal<StudyPlan[]>('study_plans', DEFAULT_STUDY_PLANS);
  },

  async saveStudyPlan(plan: Omit<StudyPlan, 'id'>): Promise<StudyPlan> {
    const list = await this.getStudyPlans();
    const newPlan: StudyPlan = {
      ...plan,
      id: `sp-${Date.now()}`
    };
    list.push(newPlan);
    setLocal('study_plans', list);

    if (supabase) {
      await supabase.from('study_plans').insert([newPlan]);
    }
    return newPlan;
  },

  async updateStudyTask(planId: string, dayId: string, taskId: string, completed: boolean): Promise<StudyPlan> {
    const list = await this.getStudyPlans();
    const planIdx = list.findIndex(p => p.id === planId);
    if (planIdx === -1) throw new Error("Plan not found");
    
    const dayIdx = list[planIdx].days.findIndex(d => d.id === dayId);
    if (dayIdx === -1) throw new Error("Day not found");
    
    const taskIdx = list[planIdx].days[dayIdx].tasks.findIndex(t => t.id === taskId);
    if (taskIdx === -1) throw new Error("Task not found");

    list[planIdx].days[dayIdx].tasks[taskIdx].completed = completed;
    setLocal('study_plans', list);

    if (supabase) {
      await supabase.from('study_plans').update({ days: list[planIdx].days }).eq('id', planId);
    }

    // Adjust subject progress automatically
    const plan = list[planIdx];
    let totalTasks = 0;
    let completedTasks = 0;
    plan.days.forEach(d => {
      d.tasks.forEach(t => {
        totalTasks++;
        if (t.completed) completedTasks++;
      });
    });

    if (totalTasks > 0) {
      const ratio = completedTasks / totalTasks;
      const progressList = await this.getProgress();
      const prg = progressList.find(p => p.subject.toLowerCase() === plan.subject.toLowerCase());
      if (prg) {
        const baseCompletion = 40; // start plan baseline
        const newCompletion = Math.min(100, Math.max(prg.completion, Math.round(baseCompletion + (ratio * 60))));
        await this.updateProgress(plan.subject, {
          completion: newCompletion,
          study_hours: prg.study_hours + 0.2 // add 12 mins for doing task
        });
      }
    }

    return list[planIdx];
  },

  async deleteStudyPlan(id: string): Promise<void> {
    const list = await this.getStudyPlans();
    const filtered = list.filter(p => p.id !== id);
    setLocal('study_plans', filtered);
    if (supabase) {
      await supabase.from('study_plans').delete().eq('id', id);
    }
  },

  // --- NOTIFICATIONS ---
  async getNotifications(): Promise<AppNotification[]> {
    if (supabase) {
      const { data, error } = await supabase.from('notifications').select('*').order('created_at', { ascending: false });
      if (!error && data) return data;
    }
    return getLocal<AppNotification[]>('study_notifications', DEFAULT_NOTIFICATIONS);
  },

  async addNotification(title: string, message: string): Promise<AppNotification> {
    const list = await this.getNotifications();
    const user = await this.getCurrentUser();
    const newNotif: AppNotification = {
      id: `nt-${Date.now()}`,
      user_id: user.id,
      title,
      message,
      read: false,
      created_at: new Date().toISOString()
    };
    list.unshift(newNotif);
    setLocal('study_notifications', list);

    if (supabase) {
      await supabase.from('notifications').insert([newNotif]);
    }
    return newNotif;
  },

  async markNotificationRead(id: string): Promise<void> {
    const list = await this.getNotifications();
    const idx = list.findIndex(n => n.id === id);
    if (idx !== -1) {
      list[idx].read = true;
      setLocal('study_notifications', list);
      if (supabase) {
        await supabase.from('notifications').update({ read: true }).eq('id', id);
      }
    }
  },

  async markAllNotificationsRead(): Promise<void> {
    const list = await this.getNotifications();
    const updated = list.map(n => ({ ...n, read: true }));
    setLocal('study_notifications', updated);
    if (supabase) {
      await supabase.from('notifications').update({ read: true }).neq('id', '0');
    }
  },

  async deleteNotification(id: string): Promise<void> {
    const list = await this.getNotifications();
    const filtered = list.filter(n => n.id !== id);
    setLocal('study_notifications', filtered);
    if (supabase) {
      await supabase.from('notifications').delete().eq('id', id);
    }
  }
};
