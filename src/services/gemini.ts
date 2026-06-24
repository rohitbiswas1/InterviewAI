// ============================================
// Gemini AI Service - API Integration Layer
// ============================================

import { GoogleGenerativeAI } from '@google/generative-ai';
import type {
  ParsedResume, ParsedJD, ATSScore, InterviewQuestion,
  AnswerEvaluation, CareerCoachAdvice
} from '../types';

// Runtime API key handling and model selection with fallbacks
// Try build-time Vite env first, then runtime localStorage (for onboarding flow)
// @ts-ignore - Vite provides import.meta.env
const RUNTIME_KEY = (typeof window !== 'undefined' && window.localStorage) ? window.localStorage.getItem('VITE_GEMINI_API_KEY') : null;
let GEMINI_API_KEY = import.meta.env?.VITE_GEMINI_API_KEY || RUNTIME_KEY || '';

function logMissingKey() {
  if (!GEMINI_API_KEY) console.error('Missing VITE_GEMINI_API_KEY. Create a .env file or set in-app (first-run) with VITE_GEMINI_API_KEY=your_key_here');
}

logMissingKey();

let genAI: any = null;
let model: any = null;

function initGenerative(key: string) {
  if (!key) return;
  GEMINI_API_KEY = key;
  genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
  // Prefer a supported stable model; fall back if not available
  try {
    model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  } catch (e) {
    try {
      model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
    } catch (e2) {
      model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    }
  }
}

// Initialize if we have a key at module load
if (GEMINI_API_KEY) initGenerative(GEMINI_API_KEY);

export const isMissingApiKey = () => !GEMINI_API_KEY;

export function setRuntimeApiKey(key: string) {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem('VITE_GEMINI_API_KEY', key);
  }
  initGenerative(key);
}

// ============================================
// Resume Parsing
// ============================================

export async function parseResume(resumeText: string): Promise<ParsedResume> {
  if (!model) throw new Error('Generative model not initialized. Set VITE_GEMINI_API_KEY in .env or in-app settings.');
  const prompt = `You are an expert resume parser. Extract the following information from the resume text below. 
Return ONLY valid JSON with this exact structure:
{
  "name": "",
  "email": "",
  "phone": "",
  "skills": [],
  "education": [{"degree": "", "institution": "", "year": "", "gpa": ""}],
  "experience": [{"title": "", "company": "", "duration": "", "description": "", "highlights": []}],
  "projects": [{"name": "", "description": "", "technologies": [], "url": ""}],
  "certifications": [],
  "summary": ""
}

Resume text:
${resumeText}`;

  const result = await model.generateContent(prompt);
  const response = result.response;
  const text = response.text();
  
  // Extract JSON from markdown code blocks if present
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, text];
  const cleanJson = (jsonMatch[1] || text).trim();
  
  try {
    return JSON.parse(cleanJson) as ParsedResume;
  } catch {
    // Fallback: return basic extraction
    return {
      name: '', email: '', phone: '',
      skills: [], education: [], experience: [],
      projects: [], certifications: [], summary: ''
    };
  }
}

// ============================================
// Job Description Parsing
// ============================================

export async function parseJobDescription(jdText: string): Promise<ParsedJD> {
  if (!model) throw new Error('Generative model not initialized.');
  const prompt = `You are an expert job description analyzer. Extract key information from the JD below.
Return ONLY valid JSON:
{
  "title": "",
  "requiredSkills": [],
  "preferredSkills": [],
  "experienceLevel": "",
  "responsibilities": [],
  "keywords": [],
  "educationRequired": ""
}

Job Description:
${jdText}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, text];
  const cleanJson = (jsonMatch[1] || text).trim();
  
  try {
    return JSON.parse(cleanJson) as ParsedJD;
  } catch {
    return {
      title: '', requiredSkills: [], preferredSkills: [],
      experienceLevel: '', responsibilities: [], keywords: [],
      educationRequired: ''
    };
  }
}

// ============================================
// ATS Score Calculation
// ============================================

export async function calculateATSScore(
  resume: ParsedResume,
  jd: ParsedJD
): Promise<ATSScore> {
  if (!model) throw new Error('Generative model not initialized.');
  const prompt = `You are an ATS (Applicant Tracking System) expert. Compare the candidate's resume with the job description.
Give a detailed analysis. Return ONLY valid JSON:
{
  "overallScore": <number 0-100>,
  "skillMatch": <number 0-100>,
  "experienceMatch": <number 0-100>,
  "educationMatch": <number 0-100>,
  "keywordMatch": <number 0-100>,
  "missingSkills": ["skill1", "skill2"],
  "matchedSkills": ["skill1", "skill2"],
  "suggestions": ["suggestion1", "suggestion2"],
  "detailedFeedback": "detailed paragraph"
}

Resume Skills: ${JSON.stringify(resume.skills)}
Resume Experience: ${JSON.stringify(resume.experience)}
Resume Education: ${JSON.stringify(resume.education)}

JD Required Skills: ${JSON.stringify(jd.requiredSkills)}
JD Preferred Skills: ${JSON.stringify(jd.preferredSkills)}
JD Experience Level: ${jd.experienceLevel}
JD Keywords: ${JSON.stringify(jd.keywords)}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, text];
  const cleanJson = (jsonMatch[1] || text).trim();
  
  try {
    return JSON.parse(cleanJson) as ATSScore;
  } catch {
    return {
      overallScore: 0, skillMatch: 0, experienceMatch: 0,
      educationMatch: 0, keywordMatch: 0,
      missingSkills: [], matchedSkills: [],
      suggestions: [], detailedFeedback: ''
    };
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
  if (!model) throw new Error('Generative model not initialized.');
  const prompt = `You are an expert technical interviewer at a top tech company. Generate ${count} ${questionType} interview questions for a candidate.

Candidate Skills: ${JSON.stringify(resume.skills)}
Candidate Experience: ${JSON.stringify(resume.experience.map(e => e.title + ' at ' + e.company))}
Job Title: ${jd.title}
Required Skills: ${JSON.stringify(jd.requiredSkills)}
Experience Level: ${jd.experienceLevel}

Generate questions that:
- Are appropriate for the candidate's experience level
- Cover key skills from both resume and JD
- Are realistic interview questions used by top companies
- Mix easy, medium, and hard difficulty

Return ONLY valid JSON array:
[
  {
    "text": "question text",
    "type": "${questionType}",
    "category": "specific category",
    "difficulty": "easy|medium|hard",
    "expectedTopics": ["topic1"],
    "timeLimit": <seconds, 120-300>
  }
]`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, text];
  const cleanJson = (jsonMatch[1] || text).trim();
  
  try {
    const questions = JSON.parse(cleanJson) as InterviewQuestion[];
    return questions.map((q, i) => ({
      ...q,
      id: `q-${Date.now()}-${i}`,
    }));
  } catch {
    return [];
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
  if (!model) throw new Error('Generative model not initialized.');
  const prompt = `You are an expert interview evaluator. Evaluate the candidate's answer to an interview question.

Question: "${question}"
Question Type: ${questionType}
Expected Topics: ${expectedTopics.join(', ')}
Candidate's Answer: "${answer}"

Evaluate on:
- Technical Accuracy (1-10): Is the answer technically correct?
- Communication (1-10): Is it well-communicated and structured?
- Confidence (1-10): Does the answer sound confident?
- Relevance (1-10): How relevant is the answer to the question?
- Clarity (1-10): Is the answer clear and easy to follow?
- Grammar (1-10): Is the grammar and language appropriate?

Return ONLY valid JSON:
{
  "score": <overall 0-10>,
  "technicalAccuracy": <0-10>,
  "communication": <0-10>,
  "confidence": <0-10>,
  "relevance": <0-10>,
  "clarity": <0-10>,
  "grammar": <0-10>,
  "feedback": "constructive feedback paragraph",
  "betterAnswer": "a model answer example",
  "improvementSuggestions": ["suggestion1", "suggestion2"],
  "keyStrengths": ["strength1"],
  "areasToImprove": ["area1"]
}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, text];
  const cleanJson = (jsonMatch[1] || text).trim();
  
  try {
    return JSON.parse(cleanJson) as AnswerEvaluation;
  } catch {
    return {
      score: 0, technicalAccuracy: 0, communication: 0,
      confidence: 0, relevance: 0, clarity: 0, grammar: 0,
      feedback: 'Unable to evaluate.', betterAnswer: '',
      improvementSuggestions: [], keyStrengths: [], areasToImprove: []
    };
  }
}

// ============================================
// Career Coach
// ============================================

export async function getCareerAdvice(
  resume: ParsedResume,
  targetRole: string
): Promise<CareerCoachAdvice> {
  if (!model) throw new Error('Generative model not initialized.');
  const prompt = `You are an expert career coach. Based on the candidate's profile and target role, provide career advice.

Candidate Skills: ${JSON.stringify(resume.skills)}
Candidate Experience: ${JSON.stringify(resume.experience)}
Target Role: ${targetRole}

Return ONLY valid JSON:
{
  "skillsToImprove": ["skill1", "skill2"],
  "learningRoadmap": [
    {"topic": "topic", "priority": "high|medium|low", "estimatedTime": "2 weeks", "resources": ["url"]}
  ],
  "recommendedProjects": [
    {"title": "project", "description": "desc", "technologies": ["tech"], "difficulty": "beginner|intermediate|advanced", "relevance": "why relevant"}
  ],
  "interviewTips": ["tip1", "tip2"],
  "resumeSuggestions": ["suggestion1"]
}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, text];
  const cleanJson = (jsonMatch[1] || text).trim();
  
  try {
    return JSON.parse(cleanJson) as CareerCoachAdvice;
  } catch {
    return {
      skillsToImprove: [], learningRoadmap: [],
      recommendedProjects: [], interviewTips: [], resumeSuggestions: []
    };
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
  if (!model) throw new Error('Generative model not initialized.');
  const prompt = `You are an expert interviewer. Based on the candidate's previous answer, generate a natural follow-up question.

Previous Question: "${previousQuestion}"
Candidate Answer: "${previousAnswer}"
Question Type: ${questionType}

Generate ONE follow-up question that:
- Digs deeper into the candidate's answer
- Is natural and conversational
- Probes for more specific details

Return ONLY the follow-up question text, no JSON, no explanation.`;

  const result = await model.generateContent(prompt);
  return result.response.text().trim();
}

// ============================================
// Speech Analysis (mock - would use Whisper in backend)
// ============================================

export async function analyzeCommunicationStyle(
  transcript: string
): Promise<{ pace: string; clarity: string; fillerWords: number; suggestions: string[] }> {
  if (!model) throw new Error('Generative model not initialized.');
  const prompt = `Analyze the communication style from this interview transcript:
"${transcript}"

Return ONLY JSON:
{
  "pace": "fast|moderate|slow",
  "clarity": "high|medium|low",
  "fillerWords": <count>,
  "suggestions": ["tip1"]
}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, text];
  
  try {
    return JSON.parse((jsonMatch[1] || text).trim());
  } catch {
    return { pace: 'moderate', clarity: 'medium', fillerWords: 0, suggestions: [] };
  }
}
