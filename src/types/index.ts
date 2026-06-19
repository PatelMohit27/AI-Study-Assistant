export interface AppUser {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  created_at: string;
}

export interface PDFDocument {
  id: string;
  user_id: string;
  title: string;
  file_url: string;
  subject: string;
  pages: number;
  uploaded_at: string;
  size?: string;
  // AI analysis metadata
  chapters?: string[];
  important_topics?: string[];
  difficult_topics?: string[];
  faqs?: Array<{ question: string; answer: string }>;
  summary?: string;
}

export interface PDFChunk {
  id: string;
  pdf_id: string;
  content: string;
  chunk_number: number;
}

export interface ChatMessage {
  id: string;
  user_id: string;
  question: string;
  answer: string;
  created_at: string;
  subject?: string;
}

export interface QuizQuestion {
  id: string;
  quiz_id: string;
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: string; // "A" | "B" | "C" | "D"
}

export interface Quiz {
  id: string;
  user_id: string;
  title: string;
  subject: string;
  score: number | null; // null if not taken yet
  total: number;
  completed_at: string | null;
  questions?: QuizQuestion[];
  difficulty: "Easy" | "Medium" | "Hard";
}

export interface Flashcard {
  id: string;
  user_id: string;
  front: string;
  back: string;
  subject: string;
  mastered: boolean;
}

export interface StudyPlanDay {
  id: string;
  dayNumber: number;
  date: string;
  topic: string;
  tasks: Array<{ id: string; text: string; completed: boolean }>;
}

export interface StudyPlan {
  id: string;
  user_id: string;
  subject: string;
  start_date: string;
  end_date: string;
  totalDays: number;
  days: StudyPlanDay[];
}

export interface SubjectProgress {
  id: string;
  user_id: string;
  subject: string;
  completion: number; // 0 to 100
  weak_topics: string[];
  strong_topics: string[];
  study_hours: number;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  read: boolean;
  created_at: string;
}
