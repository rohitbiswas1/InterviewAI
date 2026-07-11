// ============================================
// Gemini (Google GenAI) Service - API Integration Layer
// Migrated to @google/genai (Google Gen AI SDK)
// ============================================

import { GoogleGenAI } from '@google/genai';
import type {
  ParsedResume, ParsedJD, ATSScore, InterviewQuestion,
  AnswerEvaluation, CareerCoachAdvice
} from '../types';

// Read API key from Vite env at build-time, allow runtime override via localStorage
// Vite env type is declared in src/vite-env.d.ts
const RUNTIME_KEY = (typeof window !== 'undefined' && window.localStorage)
  ? window.localStorage.getItem('VITE_GEMINI_API_KEY')
  : null;
let GEMINI_API_KEY = import.meta.env?.VITE_GEMINI_API_KEY || RUNTIME_KEY || '';

function logMissingKey() {
  if (!GEMINI_API_KEY) console.error('Missing VITE_GEMINI_API_KEY. Set VITE_GEMINI_API_KEY in .env or via in-app settings.');
}

logMissingKey();

let client: any = null;
const DEFAULT_MODEL = (import.meta.env?.VITE_GEMINI_MODEL || 'gemini-2.5-flash').trim();

function getTextFromResponse(response: any): Promise<string> {
  if (!response) return Promise.resolve('');
  // response.text may be function or string
  try {
    if (typeof response.text === 'function') return Promise.resolve(response.text());
    if (typeof response.text === 'string') return Promise.resolve(response.text);
    if (response.response) {
      if (typeof response.response.text === 'function') return Promise.resolve(response.response.text());
      if (typeof response.response.text === 'string') return Promise.resolve(response.response.text);
    }
  } catch (e) {
    // fallback
  }
  return Promise.resolve('');
}

function initGenerative(key: string) {
  if (!key) return;
  GEMINI_API_KEY = key;
  try {
    client = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
    console.info('[GenAI] Initialized client with model:', DEFAULT_MODEL);
  } catch (err) {
    console.error('[GenAI] Initialization failed:', err);
    client = null;
  }
}

if (GEMINI_API_KEY) initGenerative(GEMINI_API_KEY);

export const isMissingApiKey = () => !GEMINI_API_KEY;

export function setRuntimeApiKey(key: string) {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem('VITE_GEMINI_API_KEY', key);
  }
  initGenerative(key);
}

// Helper to normalize and extract JSON from model text responses
function extractJsonFromText(text: string) {
  const match = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const payload = (match && match[1]) ? match[1].trim() : text.trim();
  return payload;
}

function handleApiError(err: any) {
  console.error('[GenAI] API error:', err?.message || err);
  if (err?.status === 401 || err?.status === 403) throw new Error('Invalid or unauthorized API key for Gemini.');
  if (err?.status === 404) throw new Error('Requested model not found. Update to a supported Gemini model.');
  if (err?.name === 'FetchError' || err?.code === 'ENOTFOUND') throw new Error('Network error contacting Gemini API.');
  throw err;
}

// ============================================
// Resume Parsing
// ============================================

export async function parseResume(resumeText: string): Promise<ParsedResume> {
  if (!client) throw new Error('Generative client not initialized. Set VITE_GEMINI_API_KEY.');
  const prompt = `You are an expert resume parser. Extract the following information from the resume text below.\nReturn ONLY valid JSON with this exact structure:\n{\n  "name": "",\n  "email": "",\n  "phone": "",\n  "skills": [],\n  "education": [{"degree": "", "institution": "", "year": "", "gpa": ""}],\n  "experience": [{"title": "", "company": "", "duration": "", "description": "", "highlights": []}],\n  "projects": [{"name": "", "description": "", "technologies": [], "url": ""}],\n  "certifications": [],\n  "summary": ""\n}\n\nResume text:\n${resumeText}`;

  try {
    const result = await client.models.generateContent({ model: DEFAULT_MODEL, contents: prompt });
    const text = await getTextFromResponse(result);
    const clean = extractJsonFromText(text);
    if (!clean) throw new Error('Empty response from model');
    try {
      return JSON.parse(clean) as ParsedResume;
    } catch (e) {
      console.warn('[GenAI] parseResume: failed to parse JSON:', e);
      return { name: '', email: '', phone: '', skills: [], education: [], experience: [], projects: [], certifications: [], summary: '' };
    }
  } catch (err) {
    handleApiError(err);
  }
}

// ============================================
// Job Description Parsing
// ============================================

export async function parseJobDescription(jdText: string): Promise<ParsedJD> {
  if (!client) throw new Error('Generative client not initialized.');
  const prompt = `You are an expert job description analyzer. Extract key information from the JD below.\nReturn ONLY valid JSON:\n{\n  "title": "",\n  "requiredSkills": [],\n  "preferredSkills": [],\n  "experienceLevel": "",\n  "responsibilities": [],\n  "keywords": [],\n  "educationRequired": ""\n}\n\nJob Description:\n${jdText}`;

  try {
    const result = await client.models.generateContent({ model: DEFAULT_MODEL, contents: prompt });
    const text = await getTextFromResponse(result);
    const clean = extractJsonFromText(text);
    try {
      return JSON.parse(clean) as ParsedJD;
    } catch (e) {
      console.warn('[GenAI] parseJobDescription: failed to parse JSON:', e);
      return { title: '', requiredSkills: [], preferredSkills: [], experienceLevel: '', responsibilities: [], keywords: [], educationRequired: '' };
    }
  } catch (err) {
    handleApiError(err);
  }
}

// ============================================
// ATS Score Calculation
// ============================================

export async function calculateATSScore(
  resume: ParsedResume,
  jd: ParsedJD
): Promise<ATSScore> {
  if (!client) throw new Error('Generative client not initialized.');
  const prompt = `You are an ATS (Applicant Tracking System) expert. Compare the candidate's resume with the job description.\nGive a detailed analysis. Return ONLY valid JSON:\n{\n  "overallScore": <number 0-100>,\n  "skillMatch": <number 0-100>,\n  "experienceMatch": <number 0-100>,\n  "educationMatch": <number 0-100>,\n  "keywordMatch": <number 0-100>,\n  "missingSkills": ["skill1", "skill2"],\n  "matchedSkills": ["skill1", "skill2"],\n  "suggestions": ["suggestion1", "suggestion2"],\n  "detailedFeedback": "detailed paragraph"\n}\n\nResume Skills: ${JSON.stringify(resume.skills)}\nResume Experience: ${JSON.stringify(resume.experience)}\nResume Education: ${JSON.stringify(resume.education)}\n\nJD Required Skills: ${JSON.stringify(jd.requiredSkills)}\nJD Preferred Skills: ${JSON.stringify(jd.preferredSkills)}\nJD Experience Level: ${jd.experienceLevel}\nJD Keywords: ${JSON.stringify(jd.keywords)}`;

  try {
    const result = await client.models.generateContent({ model: DEFAULT_MODEL, contents: prompt });
    const text = await getTextFromResponse(result);
    const clean = extractJsonFromText(text);
    try {
      return JSON.parse(clean) as ATSScore;
    } catch (e) {
      console.warn('[GenAI] calculateATSScore: failed to parse JSON:', e);
      return { overallScore: 0, skillMatch: 0, experienceMatch: 0, educationMatch: 0, keywordMatch: 0, missingSkills: [], matchedSkills: [], suggestions: [], detailedFeedback: '' };
    }
  } catch (err) {
    handleApiError(err);
  }
}

// ============================================
// Interview Question Generator
// ============================================

export async function generateInterviewQuestions(
  resume: ParsedResume,
  jd: ParsedJD,
  questionType: string,
  count: number = 5
): Promise<InterviewQuestion[]> {
  if (!client) throw new Error('Generative client not initialized.');
  const prompt = `You are an expert technical interviewer at a top tech company. Generate ${count} ${questionType} interview questions for a candidate.\n\nCandidate Skills: ${JSON.stringify(resume.skills)}\nCandidate Experience: ${JSON.stringify(resume.experience.map(e => e.title + ' at ' + e.company))}\nJob Title: ${jd.title}\nRequired Skills: ${JSON.stringify(jd.requiredSkills)}\nExperience Level: ${jd.experienceLevel}\n\nGenerate questions that:\n- Are appropriate for the candidate's experience level\n- Cover key skills from both resume and JD\n- Are realistic interview questions used by top companies\n- Mix easy, medium, and hard difficulty\n\nReturn ONLY valid JSON array:\n[\n  {\n    "text": "question text",\n    "type": "${questionType}",\n    "category": "specific category",\n    "difficulty": "easy|medium|hard",\n    "expectedTopics": ["topic1"],\n    "timeLimit": <seconds, 120-300>\n  }\n]`; 

  try {
    const result = await client.models.generateContent({ model: DEFAULT_MODEL, contents: prompt });
    const text = await getTextFromResponse(result);
    const clean = extractJsonFromText(text);
    try {
      const questions = JSON.parse(clean) as InterviewQuestion[];
      return questions.map((q, i) => ({ ...q, id: `q-${Date.now()}-${i}` }));
    } catch (e) {
      console.warn('[GenAI] generateInterviewQuestions: failed to parse JSON', e);
      return [];
    }
  } catch (err) {
    handleApiError(err);
  }
}

// ============================================
// Answer Evaluation
// ============================================

export async function evaluateAnswer(
  question: string,
  answer: string,
  questionType: string,
  expectedTopics: string[]
): Promise<AnswerEvaluation> {
  if (!client) throw new Error('Generative client not initialized.');
  const prompt = `You are an expert interview evaluator. Evaluate the candidate's answer to an interview question.\n\nQuestion: "${question}"\nQuestion Type: ${questionType}\nExpected Topics: ${expectedTopics.join(', ')}\nCandidate's Answer: "${answer}"\n\nReturn ONLY valid JSON with scoring and feedback.`;

  try {
    const result = await client.models.generateContent({ model: DEFAULT_MODEL, contents: prompt });
    const text = await getTextFromResponse(result);
    const clean = extractJsonFromText(text);
    try {
      return JSON.parse(clean) as AnswerEvaluation;
    } catch (e) {
      console.warn('[GenAI] evaluateAnswer: failed to parse JSON', e);
      return { score: 0, technicalAccuracy: 0, communication: 0, confidence: 0, relevance: 0, clarity: 0, grammar: 0, feedback: 'Unable to evaluate.', betterAnswer: '', improvementSuggestions: [], keyStrengths: [], areasToImprove: [] };
    }
  } catch (err) {
    handleApiError(err);
  }
}

// ============================================
// Career Coach
// ============================================

export async function getCareerAdvice(
  resume: ParsedResume,
  targetRole: string
): Promise<CareerCoachAdvice> {
  if (!client) throw new Error('Generative client not initialized.');
  const prompt = `You are an expert career coach. Based on the candidate's profile and target role, provide career advice.\n\nCandidate Skills: ${JSON.stringify(resume.skills)}\nCandidate Experience: ${JSON.stringify(resume.experience)}\nTarget Role: ${targetRole}\n\nReturn ONLY valid JSON.`;

  try {
    const result = await client.models.generateContent({ model: DEFAULT_MODEL, contents: prompt });
    const text = await getTextFromResponse(result);
    const clean = extractJsonFromText(text);
    try {
      return JSON.parse(clean) as CareerCoachAdvice;
    } catch (e) {
      console.warn('[GenAI] getCareerAdvice: failed to parse JSON', e);
      return { skillsToImprove: [], learningRoadmap: [], recommendedProjects: [], interviewTips: [], resumeSuggestions: [] };
    }
  } catch (err) {
    handleApiError(err);
  }
}

// ============================================
// Follow-up Question Generator
// ============================================

export async function generateFollowUp(
  previousQuestion: string,
  previousAnswer: string,
  questionType: string
): Promise<string> {
  if (!client) throw new Error('Generative client not initialized.');
  const prompt = `You are an expert interviewer. Based on the candidate's previous answer, generate a natural follow-up question.\n\nPrevious Question: "${previousQuestion}"\nCandidate Answer: "${previousAnswer}"\nQuestion Type: ${questionType}\n\nReturn ONLY the follow-up question text, no JSON.`;

  try {
    const result = await client.models.generateContent({ model: DEFAULT_MODEL, contents: prompt });
    const text = await getTextFromResponse(result);
    return text.trim();
  } catch (err) {
    handleApiError(err);
  }
}

// ============================================
// Speech Analysis (mock)
// ============================================

export async function analyzeCommunicationStyle(
  transcript: string
): Promise<{ pace: string; clarity: string; fillerWords: number; suggestions: string[] }> {
  if (!client) throw new Error('Generative client not initialized.');
  const prompt = `Analyze the communication style from this interview transcript:\n"${transcript}"\n\nReturn ONLY JSON with pace, clarity, fillerWords and suggestions.`;

  try {
    const result = await client.models.generateContent({ model: DEFAULT_MODEL, contents: prompt });
    const text = await getTextFromResponse(result);
    const clean = extractJsonFromText(text);
    try {
      return JSON.parse(clean);
    } catch (e) {
      console.warn('[GenAI] analyzeCommunicationStyle: failed to parse JSON', e);
      return { pace: 'moderate', clarity: 'medium', fillerWords: 0, suggestions: [] };
    }
  } catch (err) {
    handleApiError(err);
  }
}

export default null;
