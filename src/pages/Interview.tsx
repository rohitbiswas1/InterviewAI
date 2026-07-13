import { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { generateInterviewQuestions, evaluateAnswer, isMissingApiKey, setRuntimeApiKey } from '../services/gemini';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import {
  Mic, Send, Sparkles, Clock, CheckCircle, Loader2,
  ChevronRight, Play, StopCircle, RotateCcw, Target,
  MessageSquare, AlertTriangle
} from 'lucide-react';
import type { Interview, InterviewQuestion, AnswerEvaluation, ChatMessage } from '../types';

type InterviewPhase = 'setup' | 'ready' | 'asking' | 'answering' | 'evaluating' | 'feedback' | 'complete';

export default function InterviewPage() {
  const { user, resumes, jobDescriptions, addInterview, updateInterview } = useApp();
  const navigate = useNavigate();
  const [phase, setPhase] = useState<InterviewPhase>('setup');
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [selectedJdId, setSelectedJdId] = useState('');
  const [interviewType, setInterviewType] = useState<string>('mixed');
  const [questionCount, setQuestionCount] = useState(5);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [evaluation, setEvaluation] = useState<AnswerEvaluation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [timeLeft, setTimeLeft] = useState(120);
  const [isTiming, setIsTiming] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentInterview, setCurrentInterview] = useState<Interview | null>(null);
  const [allEvaluations, setAllEvaluations] = useState<AnswerEvaluation[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [apiSaved, setApiSaved] = useState(false);

  const recognitionRef = useRef<any>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const allEvaluationsRef = useRef<AnswerEvaluation[]>([]);
  const currentInterviewRef = useRef<Interview | null>(null);

  // Keep refs in sync
  useEffect(() => { allEvaluationsRef.current = allEvaluations; }, [allEvaluations]);
  useEffect(() => { currentInterviewRef.current = currentInterview; }, [currentInterview]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Speech recognition setup
  useEffect(() => {
    const win = window as any;
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const recog = new SpeechRecognition();
    recog.lang = 'en-US';
    recog.interimResults = false;
    recog.maxAlternatives = 1;
    recog.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript as string;
      setCurrentAnswer(prev => (prev ? prev + ' ' : '') + transcript);
    };
    recog.onerror = () => setIsRecording(false);
    recog.onend = () => setIsRecording(false);
    recognitionRef.current = recog;
    return () => { try { recog.stop(); } catch { /* ignore */ } };
  }, []);

  const startRecording = () => {
    try { recognitionRef.current?.start(); setIsRecording(true); } catch { /* ignore */ }
  };
  const stopRecording = () => {
    try { recognitionRef.current?.stop(); } catch { /* ignore */ }
    setIsRecording(false);
  };

  // Timer
  useEffect(() => {
    if (!isTiming) return;
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          timerRef.current = null;
          // Auto-submit with whatever is in the textarea at that moment
          setCurrentAnswer(ans => { handleSubmitWithAnswer(ans); return ans; });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isTiming]);

  // Core submit — takes the answer text directly to avoid stale ref issues
  const handleSubmitWithAnswer = useCallback(async (answer: string) => {
    setIsTiming(false);
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }

    // Read questions and index directly from state via ref
    const q = questionsRef.current[currentQuestionIndexRef.current];
    if (!q) return;

    const trimmedAnswer = answer.trim() || '(No answer provided)';

    setMessages(prev => [...prev, {
      id: `msg-${Date.now()}`,
      role: 'candidate',
      content: trimmedAnswer,
      timestamp: new Date().toISOString(),
    }]);

    setPhase('evaluating');
    setLoading(true);

    try {
      const evalResult = await evaluateAnswer(q.text, trimmedAnswer, q.type, q.expectedTopics);
      setEvaluation(evalResult);
      setAllEvaluations(prev => [...prev, evalResult]);

      setMessages(prev => [...prev, {
        id: `msg-${Date.now()}`,
        role: 'system',
        content: `**Score: ${evalResult.score}/10** | Technical: ${evalResult.technicalAccuracy}/10 | Communication: ${evalResult.communication}/10 | Relevance: ${evalResult.relevance}/10\n\n${evalResult.feedback}`,
        timestamp: new Date().toISOString(),
      }]);

      setPhase('feedback');
    } catch (err) {
      console.error('evaluateAnswer failed:', err);
      const detail = err instanceof Error ? err.message : String(err);
      setMessages(prev => [...prev, {
        id: `msg-${Date.now()}`,
        role: 'system',
        content: `⚠️ Failed to evaluate answer (${detail}). Click Next Question to continue.`,
        timestamp: new Date().toISOString(),
      }]);
      setPhase('feedback');
    } finally {
      setLoading(false);
    }
  }, []);

  // Button submit — reads directly from state, not ref
  const handleSubmitAnswer = () => {
    handleSubmitWithAnswer(currentAnswer);
  };

  // Keep refs for timer auto-submit
  const questionsRef = useRef(questions);
  const currentQuestionIndexRef = useRef(currentQuestionIndex);
  useEffect(() => { questionsRef.current = questions; }, [questions]);
  useEffect(() => { currentQuestionIndexRef.current = currentQuestionIndex; }, [currentQuestionIndex]);

  const handleGenerateQuestions = async () => {
    if (!selectedResumeId || !selectedJdId) {
      setError('Please select a resume and job description.');
      return;
    }
    if (isMissingApiKey()) {
      setError('No Gemini API key is set. Paste your API key above, then try again.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const resume = resumes.find(r => r.id === selectedResumeId);
      const jd = jobDescriptions.find(j => j.id === selectedJdId);
      if (!resume || !jd) throw new Error('Selection not found');

      const generated = await generateInterviewQuestions(
        resume.parsedData, jd.parsedData, interviewType, questionCount
      );

      if (!Array.isArray(generated) || generated.length === 0) {
        throw new Error('The AI returned no questions. Try again or check the API key/quota.');
      }

      setQuestions(generated);
      setCurrentQuestionIndex(0);
      setAllEvaluations([]);
      setMessages([]);
      setPhase('ready');

      const interview: Interview = {
        id: `interview-${Date.now()}`,
        userId: user?.id || '',
        resumeId: selectedResumeId,
        jdId: selectedJdId,
        type: interviewType as any,
        status: 'pending',
        rounds: [{ id: 'round-1', roundNumber: 1, type: (interviewType === 'mixed' ? 'technical' : interviewType) as Interview['rounds'][0]['type'], questions: generated }],
        startedAt: new Date().toISOString(),
      };
      setCurrentInterview(interview);
      addInterview(interview);
    } catch (err) {
      console.error('generateInterviewQuestions failed:', err);
      setError(describeGenerationError(err));
    } finally {
      setLoading(false);
    }
  };

  /**
   * Turns raw Gemini API errors into a friendly, actionable message.
   * In particular, detects 429 RESOURCE_EXHAUSTED (free-tier quota) and
   * surfaces the retry delay Google already tells us about, instead of
   * dumping the raw JSON error body on the user.
   */
  function describeGenerationError(err: unknown): string {
    const raw = err instanceof Error ? err.message : String(err);

    // Try to parse a Gemini-style JSON error body, which may be embedded
    // inside err.message as a string.
    let parsed: any = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      if (match) {
        try { parsed = JSON.parse(match[0]); } catch { /* not JSON */ }
      }
    }

    const status = parsed?.error?.status;
    const code = parsed?.error?.code;

    if (status === 'RESOURCE_EXHAUSTED' || code === 429) {
      const retryInfo = parsed?.error?.details?.find(
        (d: any) => d['@type']?.includes('RetryInfo')
      );
      const retrySeconds = retryInfo?.retryDelay
        ? Math.ceil(parseFloat(retryInfo.retryDelay))
        : null;

      const quotaViolation = parsed?.error?.details
        ?.find((d: any) => d['@type']?.includes('QuotaFailure'))
        ?.violations?.[0];
      const dailyLimit = quotaViolation?.quotaDimensions
        ? quotaViolation?.quotaValue
        : null;

      return [
        `You've hit your Gemini API free-tier quota${dailyLimit ? ` (${dailyLimit} requests/day)` : ''}.`,
        retrySeconds
          ? `Try again in about ${retrySeconds}s, or wait for the daily quota to reset.`
          : 'Wait for the daily quota to reset, or use a different API key.',
        'To remove this limit, enable billing on your Google Cloud project — see ai.google.dev/gemini-api/docs/rate-limits.',
      ].join(' ');
    }

    if (status === 'UNAUTHENTICATED' || code === 401 || code === 403) {
      return 'Your Gemini API key was rejected. Double-check it above and make sure it\u2019s active.';
    }

    return `Failed to generate questions: ${raw}`;
  }

  const startQuestion = (index: number, qs: InterviewQuestion[]) => {
    const q = qs[index];
    if (!q) return;
    setCurrentAnswer('');
    setEvaluation(null);
    setTimeLeft(q.timeLimit || 120);
    setPhase('asking');

    setMessages(prev => [...prev, {
      id: `msg-${Date.now()}`,
      role: 'interviewer',
      content: `**Question ${index + 1}/${qs.length}** (${q.difficulty})\n\n${q.text}`,
      timestamp: new Date().toISOString(),
    }]);

    setTimeout(() => {
      setPhase(prev => prev === 'asking' ? 'answering' : prev);
      setIsTiming(true);
    }, 1500);
  };

  const handleStartQuestion = () => startQuestion(0, questions);

  const handleNextQuestion = () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    setIsTiming(false);

    // Use functional update to always get latest index
    setCurrentQuestionIndex(prev => {
      const nextIndex = prev + 1;
      if (nextIndex < questions.length) {
        // Delay so state is committed before startQuestion reads it
        setTimeout(() => startQuestion(nextIndex, questions), 0);
        return nextIndex;
      } else {
        // Last question done — complete
        setTimeout(() => handleCompleteInterview(), 0);
        return prev;
      }
    });
  };

  const handleCompleteInterview = () => {
    setPhase('complete');
    const evals = allEvaluationsRef.current;
    const avgScore = evals.length > 0
      ? evals.reduce((a, b) => a + b.score, 0) / evals.length : 0;

    const interview = currentInterviewRef.current;
    if (interview) {
      const updated = {
        ...interview,
        status: 'completed' as const,
        completedAt: new Date().toISOString(),
        overallScore: Math.round(avgScore * 10) / 10,
      };
      setCurrentInterview(updated);
      updateInterview(updated);
    }
  };

  const handleRestart = () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    setPhase('setup');
    setQuestions([]);
    setCurrentQuestionIndex(0);
    setCurrentAnswer('');
    setEvaluation(null);
    setMessages([]);
    setAllEvaluations([]);
    setCurrentInterview(null);
    setIsTiming(false);
  };

  const interviewTypes = [
    { value: 'mixed', label: '🎯 Mixed', desc: 'All question types' },
    { value: 'technical', label: '💻 Technical', desc: 'Tech & coding questions' },
    { value: 'behavioral', label: '🗣️ Behavioral', desc: 'Soft skills & scenarios' },
    { value: 'hr', label: '👔 HR', desc: 'General HR questions' },
    { value: 'system-design', label: '🏗️ System Design', desc: 'Architecture questions' },
  ];

  // ── Complete screen ──────────────────────────────────────────
  if (phase === 'complete') {
    const evals = allEvaluationsRef.current;
    const avgScore = evals.length > 0 ? evals.reduce((a, b) => a + b.score, 0) / evals.length : 0;

    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <Card padding="lg" className="text-center">
            <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-emerald-500" />
            </div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2">Interview Complete! 🎉</h2>
            <p className="text-slate-500 dark:text-slate-400 mb-8">Great job! Here's your performance summary.</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
              {[
                { label: 'Overall Score', value: `${avgScore.toFixed(1)}/10`, color: 'text-violet-600' },
                { label: 'Questions', value: questions.length, color: 'text-blue-600' },
                { label: 'Avg Technical', value: evals.length > 0 ? `${(evals.reduce((a, b) => a + b.technicalAccuracy, 0) / evals.length).toFixed(1)}/10` : '-', color: 'text-emerald-600' },
                { label: 'Avg Communication', value: evals.length > 0 ? `${(evals.reduce((a, b) => a + b.communication, 0) / evals.length).toFixed(1)}/10` : '-', color: 'text-amber-600' },
              ].map(stat => (
                <div key={stat.label} className="bg-slate-50 dark:bg-slate-700/60 rounded-xl p-4">
                  <p className={`text-xl font-bold ${stat.color}`}>{stat.value}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{stat.label}</p>
                </div>
              ))}
            </div>
            <div className="flex gap-3 justify-center">
              <Button variant="outline" onClick={handleRestart} icon={<RotateCcw className="w-4 h-4" />}>New Interview</Button>
              <Button onClick={() => navigate('/history')} icon={<ChevronRight className="w-4 h-4" />}>View History</Button>
            </div>
          </Card>
        </motion.div>
      </div>
    );
  }

  // ── Main layout ──────────────────────────────────────────────
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">AI Mock Interview</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Practice with an AI interviewer that adapts to your profile</p>
      </motion.div>

      {isMissingApiKey() && (
        <div className="mt-4 p-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-sm">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-1" />
            <div className="flex-1">
              <div className="mb-2"><strong>Missing API key.</strong> Paste your Gemini API key to continue.</div>
              <div className="flex gap-2">
                <input value={apiKeyInput} onChange={e => setApiKeyInput(e.target.value)}
                  placeholder="Paste Gemini API key"
                  className="flex-1 px-3 py-2 rounded-xl border border-amber-200 text-sm bg-white" />
                <button className="px-3 py-2 rounded bg-amber-500 text-white text-sm"
                  onClick={() => { if (apiKeyInput.trim()) { setRuntimeApiKey(apiKeyInput.trim()); setApiSaved(true); } }}>
                  Save
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Get a key at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="underline">aistudio.google.com/apikey</a>
              </p>
              {apiSaved && <p className="text-xs text-emerald-600 mt-1">✓ API key saved.</p>}
            </div>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6 mt-6">
        {/* ── Setup / Progress Panel ── */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="lg:col-span-1">
          <Card padding="lg">
            <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
              <Target className="w-4 h-4 text-violet-500" />
              Interview Setup
            </h3>

            {(phase === 'setup' || phase === 'ready') && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Resume</label>
                  <select value={selectedResumeId} onChange={e => setSelectedResumeId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-sm bg-white dark:bg-slate-700 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500">
                    <option value="">Select resume...</option>
                    {resumes.map(r => <option key={r.id} value={r.id}>{r.fileName || r.parsedData.name || 'Untitled'}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Job Description</label>
                  <select value={selectedJdId} onChange={e => setSelectedJdId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-sm bg-white dark:bg-slate-700 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500">
                    <option value="">Select JD...</option>
                    {jobDescriptions.map(jd => <option key={jd.id} value={jd.id}>{jd.title}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Interview Type</label>
                  <div className="space-y-1.5">
                    {interviewTypes.map(t => (
                      <button key={t.value} onClick={() => setInterviewType(t.value)}
                        className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-all ${interviewType === t.value
                          ? 'bg-violet-50 text-violet-700 dark:text-violet-300 font-medium border border-violet-200 dark:border-violet-700'
                          : 'bg-slate-50 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60 border border-transparent'}`}>
                        {t.label} <span className="text-xs text-slate-400 ml-2">{t.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Questions: <span className="text-violet-600">{questionCount}</span>
                  </label>
                  <input type="range" min={3} max={10} value={questionCount}
                    onChange={e => setQuestionCount(Number(e.target.value))}
                    className="w-full accent-violet-500" />
                  <div className="flex justify-between text-xs text-slate-400"><span>3</span><span>10</span></div>
                </div>
                {error && <p className="text-sm text-red-500 bg-red-50 rounded-xl p-2.5">{error}</p>}
                <Button onClick={handleGenerateQuestions} isLoading={loading} className="w-full" icon={<Sparkles className="w-4 h-4" />}>
                  Generate Questions
                </Button>
              </div>
            )}

            {phase !== 'setup' && (
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">Progress</p>
                  <div className="w-full bg-slate-200 dark:bg-slate-600 rounded-full h-2 mt-2">
                    <div className="bg-violet-500 h-2 rounded-full transition-all"
                      style={{ width: `${((currentQuestionIndex + (phase === 'feedback' ? 1 : 0)) / questions.length) * 100}%` }} />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{currentQuestionIndex + 1} of {questions.length} questions</p>
                </div>
                {questions[currentQuestionIndex] && (
                  <div className="bg-slate-50 dark:bg-slate-700/60 rounded-xl p-3">
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Current</p>
                    <span className={`inline-block mt-1 px-1.5 py-0.5 rounded text-xs mr-1.5 ${questions[currentQuestionIndex].difficulty === 'easy' ? 'bg-emerald-100 text-emerald-700' :
                        questions[currentQuestionIndex].difficulty === 'medium' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                      {questions[currentQuestionIndex].difficulty}
                    </span>
                    <span className="text-xs text-slate-600 dark:text-slate-300">{questions[currentQuestionIndex].category}</span>
                  </div>
                )}
                <Button variant="outline" size="sm" onClick={handleRestart} className="w-full" icon={<RotateCcw className="w-3 h-3" />}>
                  Restart
                </Button>
              </div>
            )}
          </Card>
        </motion.div>

        {/* ── Chat Area ── */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className="lg:col-span-2">
          <Card padding="none" className="overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center">
                  <Mic className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">AI Interviewer</p>
                  <p className="text-xs text-slate-400 capitalize">{interviewType} Interview</p>
                </div>
              </div>
              {isTiming && (
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-500" />
                  <span className={`text-sm font-mono font-bold ${timeLeft <= 30 ? 'text-red-500' : 'text-slate-700 dark:text-slate-200'}`}>
                    {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                  </span>
                </div>
              )}
            </div>

            {/* Messages */}
            <div className="h-[400px] overflow-y-auto p-4 space-y-4 bg-slate-50/50 dark:bg-slate-900/50">
              {phase === 'ready' && (
                <div className="text-center py-12">
                  <div className="w-16 h-16 rounded-2xl bg-violet-100 flex items-center justify-center mx-auto mb-4">
                    <Play className="w-8 h-8 text-violet-500" />
                  </div>
                  <p className="font-semibold text-slate-800 dark:text-slate-100 mb-2">{questions.length} Questions Ready</p>
                  <p className="text-sm text-slate-500 mb-6">AI has generated questions based on your profile</p>
                  <Button onClick={handleStartQuestion} icon={<Play className="w-4 h-4" />}>Start Interview</Button>
                </div>
              )}

              {messages.map(msg => (
                <motion.div key={msg.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === 'candidate' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${msg.role === 'interviewer'
                      ? 'bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100'
                      : msg.role === 'candidate'
                        ? 'bg-violet-500 text-white'
                        : 'bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-700 text-slate-700 dark:text-slate-200'}`}>
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                    <p className="text-[10px] mt-1 opacity-50">{new Date(msg.timestamp).toLocaleTimeString()}</p>
                  </div>
                </motion.div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl px-4 py-3">
                    <Loader2 className="w-4 h-4 text-violet-500 animate-spin" />
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Answer Input */}
            {phase === 'answering' && (
              <div className="p-4 border-t border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800">
                <div className="flex gap-2">
                  <textarea
                    value={currentAnswer}
                    onChange={e => setCurrentAnswer(e.target.value)}
                    placeholder="Type your answer here..."
                    rows={3}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none"
                    onKeyDown={e => { if (e.key === 'Enter' && e.metaKey && currentAnswer.trim()) handleSubmitAnswer(); }}
                  />
                  <div className="flex flex-col gap-2">
                    <Button size="sm" onClick={handleSubmitAnswer} icon={<Send className="w-3 h-3" />} disabled={!currentAnswer.trim()}>
                      Submit
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => { setIsTiming(false); }} icon={<StopCircle className="w-3 h-3" />}>
                      Stop
                    </Button>
                    <Button size="sm" variant={isRecording ? 'danger' : 'ghost'}
                      onClick={() => isRecording ? stopRecording() : startRecording()}
                      icon={<Mic className="w-3 h-3" />}>
                      {isRecording ? 'Stop Mic' : 'Mic'}
                    </Button>
                  </div>
                </div>
                <p className="text-xs text-slate-400 mt-1.5">⌘+Enter to submit</p>
              </div>
            )}

            {/* Feedback / Next */}
            {phase === 'feedback' && (
              <div className="p-4 border-t border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800">
                <div className="flex justify-between items-center">
                  {evaluation && (
                    <span className={`text-sm font-bold ${evaluation.score >= 7 ? 'text-emerald-600' : evaluation.score >= 5 ? 'text-amber-600' : 'text-red-600'}`}>
                      Score: {evaluation.score}/10
                    </span>
                  )}
                  <Button onClick={handleNextQuestion} icon={<ChevronRight className="w-4 h-4" />}>
                    {currentQuestionIndex < questions.length - 1 ? 'Next Question' : 'Finish Interview'}
                  </Button>
                </div>
              </div>
            )}

            {/* Empty state */}
            {phase === 'setup' && (
              <div className="h-[400px] flex items-center justify-center">
                <div className="text-center">
                  <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center mx-auto mb-4">
                    <MessageSquare className="w-8 h-8 text-slate-400" />
                  </div>
                  <p className="font-medium text-slate-600 dark:text-slate-300">Ready to start?</p>
                  <p className="text-sm text-slate-400 mt-1">Configure your interview and generate questions</p>
                </div>
              </div>
            )}
          </Card>
        </motion.div>
      </div>
    </div>
  );
}