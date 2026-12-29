// ============================================
// AI service — calls the InterviewAI backend, which talks to Gemini
// server-side. No API key is embedded in the frontend bundle.
// ============================================

import type {
  ParsedResume, ParsedJD, ATSScore, InterviewQuestion,
  AnswerEvaluation, CareerCoachAdvice
} from '../types';

// All Gemini calls go through the backend (POST /api/ai/generate), which
// holds GEMINI_API_KEY server-side. The browser never sees an API key.
const API_BASE_URL: string =
  (import.meta as any).env?.VITE_API_BASE_URL ??
  (import.meta as any).env?.VITE_API_URL ??
  'http://localhost:5000/api';

async function generateText(prompt: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL.replace(/\/$/, '')}/ai/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
  } catch {
    throw new Error('Could not reach the InterviewAI backend. Is the server running?');
  }
  const payload = await response.json().catch(() => null) as
    | { success?: boolean; message?: string; data?: { text?: string } }
    | null;
  if (!response.ok || !payload?.success || typeof payload.data?.text !== 'string') {
    throw new Error(payload?.message || `AI request failed (${response.status}).`);
  }
  return payload.data.text;
}

// Extract JSON payload whether wrapped in ```json fences or bare
function extractJsonFromText(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const bare = text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
  if (bare?.[1]) return bare[1].trim();
  return text.trim();
}

// ============================================
// Resume Parsing
// ============================================

export async function parseResume(resumeText: string): Promise<ParsedResume> {
  const fallback: ParsedResume = {
    name: '', email: '', phone: '', skills: [], education: [],
    experience: [], projects: [], certifications: [], summary: '',
  };
  const prompt = `You are an expert resume parser. Extract the following information from the resume text below.\nReturn ONLY valid JSON with this exact structure:\n{\n  "name": "",\n  "email": "",\n  "phone": "",\n  "skills": [],\n  "education": [{"degree": "", "institution": "", "year": "", "gpa": ""}],\n  "experience": [{"title": "", "company": "", "duration": "", "description": "", "highlights": []}],\n  "projects": [{"name": "", "description": "", "technologies": [], "url": ""}],\n  "certifications": [],\n  "summary": ""\n}\n\nResume text:\n${resumeText}`;

  try {
    const text = await generateText(prompt);
    if (!text) throw new Error('Empty response from model');
    try {
      return JSON.parse(extractJsonFromText(text)) as ParsedResume;
    } catch (e) {
      console.warn('[GenAI] parseResume: failed to parse JSON:', e);
      return fallback;
    }
  } catch (err) {
    throw err;
  }
}

// ============================================
// Job Description Parsing
// ============================================

export async function parseJobDescription(jdText: string): Promise<ParsedJD> {
  const fallback: ParsedJD = {
    title: '', requiredSkills: [], preferredSkills: [],
    experienceLevel: '', responsibilities: [], keywords: [], educationRequired: '',
  };
  const prompt = `You are an expert job description analyzer. Extract key information from the JD below.\nReturn ONLY valid JSON:\n{\n  "title": "",\n  "requiredSkills": [],\n  "preferredSkills": [],\n  "experienceLevel": "",\n  "responsibilities": [],\n  "keywords": [],\n  "educationRequired": ""\n}\n\nJob Description:\n${jdText}`;

  try {
    const text = await generateText(prompt);
    try {
      return JSON.parse(extractJsonFromText(text)) as ParsedJD;
    } catch (e) {
      console.warn('[GenAI] parseJobDescription: failed to parse JSON:', e);
      return fallback;
    }
  } catch (err) {
    throw err;
  }
}

// ============================================
// ATS Score Calculation
// ============================================

export async function calculateATSScore(
  resume: ParsedResume,
  jd: ParsedJD,
): Promise<ATSScore> {
  const fallback: ATSScore = {
    overallScore: 0, skillMatch: 0, experienceMatch: 0,
    educationMatch: 0, keywordMatch: 0, missingSkills: [],
    matchedSkills: [], suggestions: [], detailedFeedback: '',
  };
  const prompt = `You are an ATS (Applicant Tracking System) expert. Compare the candidate's resume with the job description.\nGive a detailed analysis. Return ONLY valid JSON:\n{\n  "overallScore": <number 0-100>,\n  "skillMatch": <number 0-100>,\n  "experienceMatch": <number 0-100>,\n  "educationMatch": <number 0-100>,\n  "keywordMatch": <number 0-100>,\n  "missingSkills": ["skill1", "skill2"],\n  "matchedSkills": ["skill1", "skill2"],\n  "suggestions": ["suggestion1", "suggestion2"],\n  "detailedFeedback": "detailed paragraph"\n}\n\nResume Skills: ${JSON.stringify(resume.skills)}\nResume Experience: ${JSON.stringify(resume.experience)}\nResume Education: ${JSON.stringify(resume.education)}\n\nJD Required Skills: ${JSON.stringify(jd.requiredSkills)}\nJD Preferred Skills: ${JSON.stringify(jd.preferredSkills)}\nJD Experience Level: ${jd.experienceLevel}\nJD Keywords: ${JSON.stringify(jd.keywords)}`;

  try {
    const text = await generateText(prompt);
    try {
      return JSON.parse(extractJsonFromText(text)) as ATSScore;
    } catch (e) {
      console.warn('[GenAI] calculateATSScore: failed to parse JSON:', e);
      return fallback;
    }
  } catch (err) {
    throw err;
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
  const prompt = `You are an expert technical interviewer at a top tech company. Generate ${count} ${questionType} interview questions for a candidate.\n\nCandidate Skills: ${JSON.stringify(resume.skills)}\nCandidate Experience: ${JSON.stringify(resume.experience.map(e => e.title + ' at ' + e.company))}\nJob Title: ${jd.title}\nRequired Skills: ${JSON.stringify(jd.requiredSkills)}\nExperience Level: ${jd.experienceLevel}\n\nGenerate questions that:\n- Are appropriate for the candidate's experience level\n- Cover key skills from both resume and JD\n- Are realistic interview questions used by top companies\n- Mix easy, medium, and hard difficulty\n\nReturn ONLY valid JSON array:\n[\n  {\n    "text": "question text",\n    "type": "${questionType}",\n    "category": "specific category",\n    "difficulty": "easy|medium|hard",\n    "expectedTopics": ["topic1"],\n    "timeLimit": <seconds, 120-300>\n  }\n]`;

  try {
    const text = await generateText(prompt);
    try {
      const questions = JSON.parse(extractJsonFromText(text)) as InterviewQuestion[];
      return questions.map((q, i) => ({ ...q, id: `q-${Date.now()}-${i}` }));
    } catch (e) {
      console.warn('[GenAI] generateInterviewQuestions: failed to parse JSON', e);
      return [];
    }
  } catch (err) {
    throw err;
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
  const fallback: AnswerEvaluation = {
    score: 0, technicalAccuracy: 0, communication: 0, confidence: 0,
    relevance: 0, clarity: 0, grammar: 0, feedback: 'Unable to evaluate.',
    betterAnswer: '', improvementSuggestions: [], keyStrengths: [], areasToImprove: [],
  };
  const prompt = `You are an expert interview evaluator. Evaluate the candidate's answer to an interview question.\n\nQuestion: "${question}"\nQuestion Type: ${questionType}\nExpected Topics: ${expectedTopics.join(', ')}\nCandidate's Answer: "${answer}"\n\nReturn ONLY valid JSON:\n{\n  "score": <0-10>,\n  "technicalAccuracy": <0-10>,\n  "communication": <0-10>,\n  "confidence": <0-10>,\n  "relevance": <0-10>,\n  "clarity": <0-10>,\n  "grammar": <0-10>,\n  "feedback": "",\n  "betterAnswer": "",\n  "improvementSuggestions": [],\n  "keyStrengths": [],\n  "areasToImprove": []\n}`;

  try {
    const text = await generateText(prompt);
    try {
      return JSON.parse(extractJsonFromText(text)) as AnswerEvaluation;
    } catch (e) {
      console.warn('[GenAI] evaluateAnswer: failed to parse JSON', e);
      return fallback;
    }
  } catch (err) {
    throw err;
  }
}

// ============================================
// Career Coach
// ============================================

export async function getCareerAdvice(
  resume: ParsedResume,
  targetRole: string,
): Promise<CareerCoachAdvice> {
  const fallback: CareerCoachAdvice = {
    skillsToImprove: [], learningRoadmap: [],
    recommendedProjects: [], interviewTips: [], resumeSuggestions: [],
  };
  const prompt = `You are an expert career coach. Based on the candidate's profile and target role, provide career advice.\n\nCandidate Skills: ${JSON.stringify(resume.skills)}\nCandidate Experience: ${JSON.stringify(resume.experience)}\nTarget Role: ${targetRole}\n\nReturn ONLY valid JSON:\n{\n  "skillsToImprove": [],\n  "learningRoadmap": [],\n  "recommendedProjects": [],\n  "interviewTips": [],\n  "resumeSuggestions": []\n}`;

  try {
    const text = await generateText(prompt);
    try {
      return JSON.parse(extractJsonFromText(text)) as CareerCoachAdvice;
    } catch (e) {
      console.warn('[GenAI] getCareerAdvice: failed to parse JSON', e);
      return fallback;
    }
  } catch (err) {
    throw err;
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
  const prompt = `You are an expert interviewer. Based on the candidate's previous answer, generate a natural follow-up question.\n\nPrevious Question: "${previousQuestion}"\nCandidate Answer: "${previousAnswer}"\nQuestion Type: ${questionType}\n\nReturn ONLY the follow-up question text, no JSON.`;

  try {
    return (await generateText(prompt)).trim();
  } catch (err) {
    throw err;
  }
}

// ============================================
// Speech / Communication Analysis
// ============================================

export async function analyzeCommunicationStyle(
  transcript: string,
): Promise<{ pace: string; clarity: string; fillerWords: number; suggestions: string[] }> {
  const fallback = { pace: 'moderate', clarity: 'medium', fillerWords: 0, suggestions: [] as string[] };
  const prompt = `Analyze the communication style from this interview transcript:\n"${transcript}"\n\nReturn ONLY JSON:\n{\n  "pace": "slow|moderate|fast",\n  "clarity": "low|medium|high",\n  "fillerWords": <number>,\n  "suggestions": []\n}`;

  try {
    const text = await generateText(prompt);
    try {
      return JSON.parse(extractJsonFromText(text));
    } catch (e) {
      console.warn('[GenAI] analyzeCommunicationStyle: failed to parse JSON', e);
      return fallback;
    }
  } catch (err) {
    throw err;
  }
}

export default null;