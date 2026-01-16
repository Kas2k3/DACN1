export interface VideoInfo {
  id: string;
  title: string;
  description?: string;
  filename: string;
  duration: number;
  uploadedAt: string;
  status: 'processing' | 'ready' | 'error';
  videoUrl?: string;
  thumbnailUrl?: string;
  summary?: {
    text: string;
    keyPoints: string[];
    generatedAt: string;
  };
  quiz?: {
    questions: QuizQuestion[];
    generatedAt: string;
  };
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  references?: Reference[];
}

export interface Reference {
  text: string;
  startTime: number;
  endTime: number;
  score?: number;
}

export interface Summary {
  text: string;
  keyPoints: string[];
  generatedAt?: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation?: string;
}

export interface Quiz {
  questions: QuizQuestion[];
  generatedAt?: string;
}
