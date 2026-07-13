// ============================================
// Local Storage Service - Simulates Database
// In production, this would be replaced with MongoDB/API calls
// ============================================

import type {
  User, Resume, JobDescription, Interview,
  Analytics
} from '../types';

const KEYS = {
  USER: 'ai_interview_user',
  USERS_DB: 'ai_interview_users_db',   // FIX 3: persisted user registry
  RESUMES: 'ai_interview_resumes',
  JOB_DESCRIPTIONS: 'ai_interview_jds',
  INTERVIEWS: 'ai_interview_interviews',
  ANALYTICS: 'ai_interview_analytics',
  AUTH_TOKEN: 'ai_interview_token',
};

// ============================================
// Generic CRUD
// ============================================

function getItem<T>(key: string, defaultValue: T): T {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setItem<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

// ============================================
// FIX 3: User registry (persisted credentials)
// ============================================

interface StoredCredential {
  id: string;
  email: string;
  // WARNING: btoa is Base64 encoding, NOT a cryptographic hash.
  // Stored passwords are trivially reversible via atob() in DevTools.
  // Before any real deployment, replace hashPassword() with crypto.subtle.digest('SHA-256', ...)
  passwordHash: string;
  name: string;
  avatar: string;
  createdAt: string;
}

function getUsersDB(): StoredCredential[] {
  return getItem<StoredCredential[]>(KEYS.USERS_DB, []);
}

function saveUsersDB(users: StoredCredential[]): void {
  setItem(KEYS.USERS_DB, users);
}

function hashPassword(password: string): string {
  return btoa(password);
}

// ============================================
// User / Auth
// ============================================

export function getStoredUser(): User | null {
  return getItem<User | null>(KEYS.USER, null);
}

export function setStoredUser(user: User | null): void {
  setItem(KEYS.USER, user);
}

export function getAuthToken(): string | null {
  return localStorage.getItem(KEYS.AUTH_TOKEN);
}

export function setAuthToken(token: string | null): void {
  if (token) localStorage.setItem(KEYS.AUTH_TOKEN, token);
  else localStorage.removeItem(KEYS.AUTH_TOKEN);
}

export function loginUser(email: string, password: string): User | null {
  // FIX 3: Check against persisted user registry
  if (!email || password.length < 6) return null;

  const usersDB = getUsersDB();
  const stored = usersDB.find(u => u.email.toLowerCase() === email.toLowerCase());

  if (!stored) return null; // User not found — must sign up first
  if (stored.passwordHash !== hashPassword(password)) return null; // Wrong password

  const user: User = {
    id: stored.id,
    email: stored.email,
    name: stored.name,
    avatar: stored.avatar,
    createdAt: stored.createdAt,
  };
  setStoredUser(user);
  setAuthToken(`token-${Date.now()}`);
  return user;
}

export function signupUser(email: string, password: string, name: string): User | null {
  if (!email || password.length < 6 || !name) return null;

  // FIX 3: Prevent duplicate accounts
  const usersDB = getUsersDB();
  const existing = usersDB.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existing) return null; // Email already registered

  const newCred: StoredCredential = {
    id: `user-${Date.now()}`,
    email,
    passwordHash: hashPassword(password),
    name,
    avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${email}`,
    createdAt: new Date().toISOString(),
  };
  usersDB.push(newCred);
  saveUsersDB(usersDB);

  const user: User = {
    id: newCred.id,
    email: newCred.email,
    name: newCred.name,
    avatar: newCred.avatar,
    createdAt: newCred.createdAt,
  };
  setStoredUser(user);
  setAuthToken(`token-${Date.now()}`);
  return user;
}

export function logoutUser(): void {
  setStoredUser(null);
  setAuthToken(null);
}

export function googleLoginUser(email: string, name: string, avatar: string): User {
  const usersDB = getUsersDB();
  let stored = usersDB.find(u => u.email.toLowerCase() === email.toLowerCase());

  if (!stored) {
    stored = {
      id: `user-${Date.now()}`,
      email,
      passwordHash: '',
      name,
      avatar,
      createdAt: new Date().toISOString(),
    };
    usersDB.push(stored);
    saveUsersDB(usersDB);
  }

  const user: User = {
    id: stored.id,
    email: stored.email,
    name: stored.name || name,
    avatar: avatar || stored.avatar,
    createdAt: stored.createdAt,
  };
  setStoredUser(user);
  setAuthToken(`token-${Date.now()}`);
  return user;
}

// ============================================
// Resumes
// ============================================

export function getResumes(): Resume[] {
  return getItem<Resume[]>(KEYS.RESUMES, []);
}

export function saveResume(resume: Resume): void {
  const resumes = getResumes();
  const idx = resumes.findIndex(r => r.id === resume.id);
  if (idx >= 0) resumes[idx] = resume;
  else resumes.push(resume);
  setItem(KEYS.RESUMES, resumes);
}

export function deleteResume(id: string): void {
  const resumes = getResumes().filter(r => r.id !== id);
  setItem(KEYS.RESUMES, resumes);
}

// ============================================
// Job Descriptions
// ============================================

export function getJobDescriptions(): JobDescription[] {
  return getItem<JobDescription[]>(KEYS.JOB_DESCRIPTIONS, []);
}

export function saveJobDescription(jd: JobDescription): void {
  const jds = getJobDescriptions();
  const idx = jds.findIndex(j => j.id === jd.id);
  if (idx >= 0) jds[idx] = jd;
  else jds.push(jd);
  setItem(KEYS.JOB_DESCRIPTIONS, jds);
}

export function deleteJobDescription(id: string): void {
  const jds = getJobDescriptions().filter(j => j.id !== id);
  setItem(KEYS.JOB_DESCRIPTIONS, jds);
}

// ============================================
// Interviews
// ============================================

export function getInterviews(): Interview[] {
  return getItem<Interview[]>(KEYS.INTERVIEWS, []);
}

export function saveInterview(interview: Interview): void {
  const interviews = getInterviews();
  const idx = interviews.findIndex(i => i.id === interview.id);
  if (idx >= 0) interviews[idx] = interview;
  else interviews.push(interview);
  setItem(KEYS.INTERVIEWS, interviews);
}

export function getInterview(id: string): Interview | undefined {
  return getInterviews().find(i => i.id === id);
}

// ============================================
// Analytics
// ============================================

export function getAnalytics(): Analytics {
  return getItem<Analytics>(KEYS.ANALYTICS, {
    userId: '',
    totalInterviews: 0,
    averageScore: 0,
    scoreTrend: [],
    topicPerformance: [],
    strengthAreas: [],
    weakAreas: [],
    interviewsCompleted: 0,
    totalPracticeTime: 0,
  });
}

export function updateAnalytics(analytics: Analytics): void {
  setItem(KEYS.ANALYTICS, analytics);
}