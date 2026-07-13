// ============================================
// Gemini (Google GenAI) Service - API Integration Layer
// Migrated to @google/genai (Google Gen AI SDK)
// ============================================

import { GoogleGenAI } from '@google/genai';
import type {
  ParsedResume, ParsedJD, ATSScore, InterviewQuestion,
  AnswerEvaluation, CareerCoachAdvice
} from '../types';

// localStorage key overrides .env at runtime
const RUNTIME_KEY = (typeof window !== 'undefined' && window.localStorage)
  ? window.localStorage.getItem('VITE_GEMINI_API_KEY')
  : null;

// Use optional chaining so TS is happy whether or not ImportMeta.env is typed
const ENV_KEY: string = (import.meta as any).env?.VITE_GEMINI_API_KEY ?? '';
let GEMINI_API_KEY: string = RUNTIME_KEY || ENV_KEY || '';

function logMissingKey(): void {
  if (!GEMINI_API_KEY) {
    console.error('Missing VITE_GEMINI_API_KEY. Set it in .env or via in-app settings.');
  }
}

logMissingKey();

let client: GoogleGenAI | null = null;
const GEMINI_MODEL = 'gemini-2.5-flash';

// Synchronously extract text from the model response object
function getTextFromResponse(response: unknown): string {
  if (!response) return '';
  const r = response as Record<string, unknown>;
  try {
    if (typeof r['text'] === 'function') return (r['text'] as () => string)();
    if (typeof r['text'] === 'string') return r['text'];
    if (r['response']) {
      const inner = r['response'] as Record<string, unknown>;
      if (typeof inner['text'] === 'function') return (inner['text'] as () => string)();
      if (typeof inner['text'] === 'string') return inner['text'];
    }
  } catch (_) {
    // fall through
  }
  return '';
}

function initGenerative(key: string): void {
  if (!key) return;
  GEMINI_API_KEY = key;
  try {
    client = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
    console.info('[GenAI] Initialized client with model:', GEMINI_MODEL);
  } catch (err) {
    console.error('[GenAI] Initialization failed:', err);
    client = null;
  }
}

if (GEMINI_API_KEY) initGenerative(GEMINI_API_KEY);

export const isMissingApiKey = (): boolean => !GEMINI_API_KEY;

export function setRuntimeApiKey(key: string): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem('VITE_GEMINI_API_KEY', key);
  }
  initGenerative(key);
}

// Extract JSON payload whether wrapped in ```json fences or bare
function extractJsonFromText(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const bare = text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
  if (bare?.[1]) return bare[1].trim();
  return text.trim();
}

function handleApiError(err: unknown): never {
  const e = err as { message?: string; status?: number; name?: string; code?: string };
  console.error('[GenAI] API error:', e?.message || err);
  if (e?.status === 401 || e?.status === 403) throw new Error('Invalid or unauthorized API key for Gemini.');
  if (e?.status === 404) throw new Error('Requested model not found. Update to a supported Gemini model.');
  if (e?.name === 'FetchError' || e?.code === 'ENOTFOUND') throw new Error('Network error contacting Gemini API.');
  throw err;
}

// Narrows client from null — throws if not initialized
function getClient(): GoogleGenAI {
  if (!client) throw new Error('Generative client not initialized. Set VITE_GEMINI_API_KEY.');
  return client;
}

// ============================================
// Resume Parsing
// ============================================

export async function parseResume(resumeText: string): Promise<ParsedResume> {
  const c = getClient();
  const fallback: ParsedResume = {
    name: '', email: '', phone: '', skills: [], education: [],
    experience: [], projects: [], certifications: [], summary: '',
  };
  const prompt = `You are an expert resume parser. Extract the following information from the resume text below.\nReturn ONLY valid JSON with this exact structure:\n{\n  "name": "",\n  "email": "",\n  "phone": "",\n  "skills": [],\n  "education": [{"degree": "", "institution": "", "year": "", "gpa": ""}],\n  "experience": [{"title": "", "company": "", "duration": "", "description": "", "highlights": []}],\n  "projects": [{"name": "", "description": "", "technologies": [], "url": ""}],\n  "certifications": [],\n  "summary": ""\n}\n\nResume text:\n${resumeText}`;

  try {
    const result = await c.models.generateContent({ model: GEMINI_MODEL, contents: prompt });
    const text = getTextFromResponse(result);
    if (!text) throw new Error('Empty response from model');
    try {
      return JSON.parse(extractJsonFromText(text)) as ParsedResume;
    } catch (e) {
      console.warn('[GenAI] parseResume: failed to parse JSON:', e);
      return fallback;
    }
  } catch (err) {
    return handleApiError(err);
  }
}

// ============================================
// Job Description Parsing
// ============================================

export async function parseJobDescription(jdText: string): Promise<ParsedJD> {
  const c = getClient();
  const fallback: ParsedJD = {
    title: '', requiredSkills: [], preferredSkills: [],
    experienceLevel: '', responsibilities: [], keywords: [], educationRequired: '',
  };
  const prompt = `You are an expert job description analyzer. Extract key information from the JD below.\nReturn ONLY valid JSON:\n{\n  "title": "",\n  "requiredSkills": [],\n  "preferredSkills": [],\n  "experienceLevel": "",\n  "responsibilities": [],\n  "keywords": [],\n  "educationRequired": ""\n}\n\nJob Description:\n${jdText}`;

  try {
    const result = await c.models.generateContent({ model: GEMINI_MODEL, contents: prompt });
    const text = getTextFromResponse(result);
    try {
      return JSON.parse(extractJsonFromText(text)) as ParsedJD;
    } catch (e) {
      console.warn('[GenAI] parseJobDescription: failed to parse JSON:', e);
      return fallback;
    }
  } catch (err) {
    return handleApiError(err);
  }
}

// ============================================
// ATS Score Calculation
// ============================================

export async function calculateATSScore(
  resume: ParsedResume,
  jd: ParsedJD,
): Promise<ATSScore> {
  const c = getClient();
  const fallback: ATSScore = {
    overallScore: 0, skillMatch: 0, experienceMatch: 0,
    educationMatch: 0, keywordMatch: 0, missingSkills: [],
    matchedSkills: [], suggestions: [], detailedFeedback: '',
  };
  const prompt = `You are an ATS (Applicant Tracking System) expert. Compare the candidate's resume with the job description.\nGive a detailed analysis. Return ONLY valid JSON:\n{\n  "overallScore": <number 0-100>,\n  "skillMatch": <number 0-100>,\n  "experienceMatch": <number 0-100>,\n  "educationMatch": <number 0-100>,\n  "keywordMatch": <number 0-100>,\n  "missingSkills": ["skill1", "skill2"],\n  "matchedSkills": ["skill1", "skill2"],\n  "suggestions": ["suggestion1", "suggestion2"],\n  "detailedFeedback": "detailed paragraph"\n}\n\nResume Skills: ${JSON.stringify(resume.skills)}\nResume Experience: ${JSON.stringify(resume.experience)}\nResume Education: ${JSON.stringify(resume.education)}\n\nJD Required Skills: ${JSON.stringify(jd.requiredSkills)}\nJD Preferred Skills: ${JSON.stringify(jd.preferredSkills)}\nJD Experience Level: ${jd.experienceLevel}\nJD Keywords: ${JSON.stringify(jd.keywords)}`;

  try {
    const result = await c.models.generateContent({ model: GEMINI_MODEL, contents: prompt });
    const text = getTextFromResponse(result);
    try {
      return JSON.parse(extractJsonFromText(text)) as ATSScore;
    } catch (e) {
      console.warn('[GenAI] calculateATSScore: failed to parse JSON:', e);
      return fallback;
    }
  } catch (err) {
    return handleApiError(err);
  }
}

// ============================================
// Interview Question Generator
// ============================================

export async function generateInterviewQuestions(
  resume: ParsedResume,
  jd: ParsedJD,
  questionType: string,
  count = 5,
): Promise<InterviewQuestion[]> {
  const c = getClient();
  const prompt = `You are an expert technical interviewer at a top tech company. Generate ${count} ${questionType} interview questions for a candidate.\n\nCandidate Skills: ${JSON.stringify(resume.skills)}\nCandidate Experience: ${JSON.stringify(resume.experience.map(e => e.title + ' at ' + e.company))}\nJob Title: ${jd.title}\nRequired Skills: ${JSON.stringify(jd.requiredSkills)}\nExperience Level: ${jd.experienceLevel}\n\nGenerate questions that:\n- Are appropriate for the candidate's experience level\n- Cover key skills from both resume and JD\n- Are realistic interview questions used by top companies\n- Mix easy, medium, and hard difficulty\n\nReturn ONLY valid JSON array:\n[\n  {\n    "text": "question text",\n    "type": "${questionType}",\n    "category": "specific category",\n    "difficulty": "easy|medium|hard",\n    "expectedTopics": ["topic1"],\n    "timeLimit": <seconds, 120-300>\n  }\n]`;

  try {
    const result = await c.models.generateContent({ model: GEMINI_MODEL, contents: prompt });
    const text = getTextFromResponse(result);
    try {
      const questions = JSON.parse(extractJsonFromText(text)) as InterviewQuestion[];
      return questions.map((q, i) => ({ ...q, id: `q-${Date.now()}-${i}` }));
    } catch (e) {
      console.warn('[GenAI] generateInterviewQuestions: failed to parse JSON', e);
      return [];
    }
  } catch (err) {
    return handleApiError(err);
  }
}

// ============================================
// Answer Evaluation
// ============================================

export async function evaluateAnswer(
  question: string,
  answer: string,
  questionType: string,
  expectedTopics: string[],
): Promise<AnswerEvaluation> {
  const c = getClient();
  const fallback: AnswerEvaluation = {
    score: 0, technicalAccuracy: 0, communication: 0, confidence: 0,
    relevance: 0, clarity: 0, grammar: 0, feedback: 'Unable to evaluate.',
    betterAnswer: '', improvementSuggestions: [], keyStrengths: [], areasToImprove: [],
  };
  const prompt = `You are an expert interview evaluator. Evaluate the candidate's answer to an interview question.\n\nQuestion: "${question}"\nQuestion Type: ${questionType}\nExpected Topics: ${expectedTopics.join(', ')}\nCandidate's Answer: "${answer}"\n\nReturn ONLY valid JSON:\n{\n  "score": <0-10>,\n  "technicalAccuracy": <0-10>,\n  "communication": <0-10>,\n  "confidence": <0-10>,\n  "relevance": <0-10>,\n  "clarity": <0-10>,\n  "grammar": <0-10>,\n  "feedback": "",\n  "betterAnswer": "",\n  "improvementSuggestions": [],\n  "keyStrengths": [],\n  "areasToImprove": []\n}`;

  try {
    const result = await c.models.generateContent({ model: GEMINI_MODEL, contents: prompt });
    const text = getTextFromResponse(result);
    try {
      return JSON.parse(extractJsonFromText(text)) as AnswerEvaluation;
    } catch (e) {
      console.warn('[GenAI] evaluateAnswer: failed to parse JSON', e);
      return fallback;
    }
  } catch (err) {
    return handleApiError(err);
  }
}

// ============================================
// Career Coach
// ============================================

export async function getCareerAdvice(
  resume: ParsedResume,
  targetRole: string,
): Promise<CareerCoachAdvice> {
  const c = getClient();
  const fallback: CareerCoachAdvice = {
    skillsToImprove: [], learningRoadmap: [],
    recommendedProjects: [], interviewTips: [], resumeSuggestions: [],
  };
  const prompt = `You are an expert career coach. Based on the candidate's profile and target role, provide career advice.\n\nCandidate Skills: ${JSON.stringify(resume.skills)}\nCandidate Experience: ${JSON.stringify(resume.experience)}\nTarget Role: ${targetRole}\n\nReturn ONLY valid JSON:\n{\n  "skillsToImprove": [],\n  "learningRoadmap": [],\n  "recommendedProjects": [],\n  "interviewTips": [],\n  "resumeSuggestions": []\n}`;

  try {
    const result = await c.models.generateContent({ model: GEMINI_MODEL, contents: prompt });
    const text = getTextFromResponse(result);
    try {
      return JSON.parse(extractJsonFromText(text)) as CareerCoachAdvice;
    } catch (e) {
      console.warn('[GenAI] getCareerAdvice: failed to parse JSON', e);
      return fallback;
    }
  } catch (err) {
    return handleApiError(err);
  }
}

// ============================================
// Follow-up Question Generator
// ============================================

export async function generateFollowUp(
  previousQuestion: string,
  previousAnswer: string,
  questionType: string,
): Promise<string> {
  const c = getClient();
  const prompt = `You are an expert interviewer. Based on the candidate's previous answer, generate a natural follow-up question.\n\nPrevious Question: "${previousQuestion}"\nCandidate Answer: "${previousAnswer}"\nQuestion Type: ${questionType}\n\nReturn ONLY the follow-up question text, no JSON.`;

  try {
    const result = await c.models.generateContent({ model: GEMINI_MODEL, contents: prompt });
    return getTextFromResponse(result).trim();
  } catch (err) {
    return handleApiError(err);
  }
}

// ============================================
// Speech / Communication Analysis
// ============================================

export async function analyzeCommunicationStyle(
  transcript: string,
): Promise<{ pace: string; clarity: string; fillerWords: number; suggestions: string[] }> {
  const c = getClient();
  const fallback = { pace: 'moderate', clarity: 'medium', fillerWords: 0, suggestions: [] as string[] };
  const prompt = `Analyze the communication style from this interview transcript:\n"${transcript}"\n\nReturn ONLY JSON:\n{\n  "pace": "slow|moderate|fast",\n  "clarity": "low|medium|high",\n  "fillerWords": <number>,\n  "suggestions": []\n}`;

  try {
    const result = await c.models.generateContent({ model: GEMINI_MODEL, contents: prompt });
    const text = getTextFromResponse(result);
    try {
      return JSON.parse(extractJsonFromText(text));
    } catch (e) {
      console.warn('[GenAI] analyzeCommunicationStyle: failed to parse JSON', e);
      return fallback;
    }
  } catch (err) {
    return handleApiError(err);
  }
}

export default null;