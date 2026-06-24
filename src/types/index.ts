// ============================================
// AI Interview Assistant - Type Definitions
// ============================================

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  createdAt: string;
}

export interface Resume {
  id: string;
  userId: string;
  fileName: string;
  rawText: string;
  parsedData: ParsedResume;
  uploadedAt: string;
}

export interface ParsedResume {
  name: string;
  email: string;
  phone: string;
  skills: string[];
  education: Education[];
  experience: Experience[];
  projects: Project[];
  certifications: string[];
  summary: string;
}

export interface Education {
  degree: string;
  institution: string;
  year: string;
  gpa?: string;
}

export interface Experience {
  title: string;
  company: string;
  duration: string;
  description: string;
  highlights: string[];
}

export interface Project {
  name: string;
  description: string;
  technologies: string[];
  url?: string;
}

export interface JobDescription {
  id: string;
  userId: string;
  title: string;
  company: string;
  rawText: string;
  parsedData: ParsedJD;
  createdAt: string;
}

export interface ParsedJD {
  title: string;
  requiredSkills: string[];
  preferredSkills: string[];
  experienceLevel: string;
  responsibilities: string[];
  keywords: string[];
  educationRequired: string;
}

export interface ATSScore {
  overallScore: number;
  skillMatch: number;
  experienceMatch: number;
  educationMatch: number;
  keywordMatch: number;
  missingSkills: string[];
  matchedSkills: string[];
  suggestions: string[];
  detailedFeedback: string;
}

export interface Interview {
  id: string;
  userId: string;
  resumeId: string;
  jdId: string;
  type: InterviewType;
  status: InterviewStatus;
  rounds: InterviewRound[];
  startedAt: string;
  completedAt?: string;
  overallScore?: number;
}

export type InterviewType = 'hr' | 'technical' | 'coding' | 'behavioral' | 'system-design' | 'mixed';

export type InterviewStatus = 'pending' | 'in-progress' | 'completed' | 'evaluated';

export interface InterviewRound {
  id: string;
  roundNumber: number;
  type: QuestionType;
  questions: InterviewQuestion[];
  completedAt?: string;
  roundScore?: number;
}

export interface InterviewQuestion {
  id: string;
  text: string;
  type: QuestionType;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  expectedTopics: string[];
  timeLimit: number;
  userAnswer?: string;
  evaluation?: AnswerEvaluation;
  followUpQuestions?: string[];
}

export type QuestionType = 'hr' | 'technical' | 'coding' | 'behavioral' | 'scenario' | 'system-design';

export interface AnswerEvaluation {
  score: number;
  technicalAccuracy: number;
  communication: number;
  confidence: number;
  relevance: number;
  clarity: number;
  grammar: number;
  feedback: string;
  betterAnswer: string;
  improvementSuggestions: string[];
  keyStrengths: string[];
  areasToImprove: string[];
}

export interface Analytics {
  userId: string;
  totalInterviews: number;
  averageScore: number;
  scoreTrend: ScoreTrend[];
  topicPerformance: TopicPerformance[];
  strengthAreas: string[];
  weakAreas: string[];
  interviewsCompleted: number;
  totalPracticeTime: number;
  lastInterviewDate?: string;
}

export interface ScoreTrend {
  date: string;
  score: number;
  interviewType: InterviewType;
}

export interface TopicPerformance {
  topic: string;
  score: number;
  attempts: number;
  trend: 'up' | 'down' | 'stable';
}

export interface CareerCoachAdvice {
  skillsToImprove: string[];
  learningRoadmap: LearningStep[];
  recommendedProjects: RecommendedProject[];
  interviewTips: string[];
  resumeSuggestions: string[];
}

export interface LearningStep {
  topic: string;
  priority: 'high' | 'medium' | 'low';
  estimatedTime: string;
  resources: string[];
}

export interface RecommendedProject {
  title: string;
  description: string;
  technologies: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  relevance: string;
}

export interface ChatMessage {
  id: string;
  role: 'interviewer' | 'candidate' | 'system';
  content: string;
  timestamp: string;
  audioUrl?: string;
}

export interface AppState {
  user: User | null;
  resumes: Resume[];
  jobDescriptions: JobDescription[];
  interviews: Interview[];
  currentInterview: Interview | null;
  analytics: Analytics | null;
  isAuthenticated: boolean;
}
