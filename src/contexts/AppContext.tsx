// ============================================
// Global App Context - State Management
// ============================================

import { createContext, useContext, useState, useCallback, useEffect, useRef, type ReactNode } from 'react';
import type { User, Resume, JobDescription, Interview, Analytics } from '../types';
import * as storage from '../services/storage';

interface AppContextType {
  user: User | null;
  resumes: Resume[];
  jobDescriptions: JobDescription[];
  interviews: Interview[];
  analytics: Analytics;
  isAuthenticated: boolean;
  darkMode: boolean;
  toggleDarkMode: () => void;
  login: (email: string, password: string) => boolean;
  signup: (email: string, password: string, name: string) => boolean;
  googleLogin: (email: string, name: string, avatar: string) => void;
  logout: () => void;
  addResume: (resume: Resume) => void;
  removeResume: (id: string) => void;
  addJobDescription: (jd: JobDescription) => void;
  removeJobDescription: (id: string) => void;
  addInterview: (interview: Interview) => void;
  updateInterview: (interview: Interview) => void;
  refreshAnalytics: () => void;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(storage.getStoredUser());
  const [resumes, setResumes] = useState<Resume[]>(storage.getResumes());
  const [jobDescriptions, setJobDescriptions] = useState<JobDescription[]>(storage.getJobDescriptions());
  const [interviews, setInterviews] = useState<Interview[]>(storage.getInterviews());
  const [analytics, setAnalytics] = useState<Analytics>(storage.getAnalytics());

  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('darkMode') !== 'false') // glossy dark is the default theme);

  const toggleDarkMode = useCallback(() => {
    setDarkMode(prev => {
      const next = !prev;
      localStorage.setItem('darkMode', String(next));
      document.documentElement.classList.toggle('dark', next);
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const isAuthenticated = !!user;

  const login = useCallback((email: string, password: string): boolean => {
    const u = storage.loginUser(email, password);
    if (u) { setUser(u); return true; }
    return false;
  }, []);

  const signup = useCallback((email: string, password: string, name: string): boolean => {
    const u = storage.signupUser(email, password, name);
    if (u) { setUser(u); return true; }
    return false;
  }, []);

  const googleLogin = useCallback((email: string, name: string, avatar: string) => {
    const u = storage.googleLoginUser(email, name, avatar);
    setUser(u);
  }, []);

  const logout = useCallback(() => {
    storage.logoutUser();
    setUser(null);
  }, []);

  const addResume = useCallback((resume: Resume) => {
    storage.saveResume(resume);
    setResumes(storage.getResumes());
  }, []);

  const removeResume = useCallback((id: string) => {
    storage.deleteResume(id);
    setResumes(storage.getResumes());
  }, []);

  const addJobDescription = useCallback((jd: JobDescription) => {
    storage.saveJobDescription(jd);
    setJobDescriptions(storage.getJobDescriptions());
  }, []);

  const removeJobDescription = useCallback((id: string) => {
    storage.deleteJobDescription(id);
    setJobDescriptions(storage.getJobDescriptions());
  }, []);

  const addInterview = useCallback((interview: Interview) => {
    storage.saveInterview(interview);
    setInterviews(storage.getInterviews());
  }, []);

  // FIX 4: Use a ref to hold the latest user value to avoid stale closure
  // without putting refreshAnalyticsInternal in the useEffect dep array
  const userRef = useRef(user);
  useEffect(() => { userRef.current = user; }, [user]);

  const refreshAnalyticsInternal = useCallback(() => {
    const allInterviews = storage.getInterviews();
    const completed = allInterviews.filter(i => i.status === 'completed' || i.status === 'evaluated');
    const scores = completed.map(i => i.overallScore || 0).filter(s => s > 0);

    const newAnalytics: Analytics = {
      userId: userRef.current?.id || '',
      totalInterviews: allInterviews.length,
      averageScore: scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0,
      scoreTrend: completed.map(i => ({
        date: i.completedAt || i.startedAt,
        score: i.overallScore || 0,
        interviewType: i.type,
      })),
      topicPerformance: [],
      strengthAreas: scores.length > 0 ? ['Technical Knowledge', 'Problem Solving'] : [],
      weakAreas: scores.length > 0 ? ['System Design', 'Behavioral'] : [],
      interviewsCompleted: completed.length,
      totalPracticeTime: completed.length * 15,
      lastInterviewDate: completed[completed.length - 1]?.completedAt,
    };

    storage.updateAnalytics(newAnalytics);
    setAnalytics(newAnalytics);
  }, []); // FIX 4: stable ref — no user dep here, use userRef.current inside

  const updateInterview = useCallback((interview: Interview) => {
    storage.saveInterview(interview);
    setInterviews(storage.getInterviews());
    refreshAnalyticsInternal();
  }, [refreshAnalyticsInternal]);

  const refreshAnalytics = useCallback(() => {
    refreshAnalyticsInternal();
  }, [refreshAnalyticsInternal]);

  // FIX 4: Only depend on interviews — refreshAnalyticsInternal is stable
  useEffect(() => {
    refreshAnalyticsInternal();
  }, [interviews, refreshAnalyticsInternal]);

  return (
    <AppContext.Provider value={{
      user, resumes, jobDescriptions, interviews, analytics,
      isAuthenticated, darkMode, toggleDarkMode, login, signup, googleLogin, logout,
      addResume, removeResume, addJobDescription, removeJobDescription,
      addInterview, updateInterview, refreshAnalytics,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextType {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}