import { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { generateInterviewQuestions, evaluateAnswer, isMissingApiKey, generateFollowUp, setRuntimeApiKey } from '../services/gemini';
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
  const [followUp, setFollowUp] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef<any>(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [apiSaved, setApiSaved] = useState(false);
  useEffect(() => {
    // Initialize Web Speech API recognition if available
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

    recog.onerror = (e: any) => {
      console.warn('Speech recognition error', e);
      setIsRecording(false);
    };

    recog.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = recog;
    return () => {
      try { recog.stop(); } catch { /* ignore */ }
      recognitionRef.current = null;
    };
  }, []);

  const startRecording = () => {
    const r = recognitionRef.current;
    if (!r) return;
    try {
      r.start();
      setIsRecording(true);
    } catch (e) {
      console.warn('Failed to start recognition', e);
    }
  };

  const stopRecording = () => {
    const r = recognitionRef.current;
    if (!r) return;
    try {
      r.stop();
    } catch { /* ignore */ }
    setIsRecording(false);
  };

  // FIX 9: Keep a ref in sync with allEvaluations so handleCompleteInterview
  // always reads the latest value, regardless of React's batching order.
  const allEvaluationsRef = useRef<AnswerEvaluation[]>([]);
  useEffect(() => { allEvaluationsRef.current = allEvaluations; }, [allEvaluations]);

  const chatEndRef = useRef<HTMLDivElement>(null);;
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Refs for stale-closure-safe access inside timer callback
  const currentAnswerRef = useRef(currentAnswer);
  useEffect(() => { currentAnswerRef.current = currentAnswer; }, [currentAnswer]);

  const questionsRef = useRef(questions);
  useEffect(() => { questionsRef.current = questions; }, [questions]);

  const currentQuestionIndexRef = useRef(currentQuestionIndex);
  useEffect(() => { currentQuestionIndexRef.current = currentQuestionIndex; }, [currentQuestionIndex]);

  const handleSubmitAnswer = useCallback(async (answerOverride?: string) => {
    setIsTiming(false);
    // FIX 7: Always clear the timer interval immediately when submitting
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const q = questionsRef.current[currentQuestionIndexRef.current];
    if (!q) return;

    const answer = answerOverride ?? currentAnswerRef.current;

    setMessages(prev => [...prev, {
      id: `msg-${Date.now()}`,
      role: 'candidate',
      content: answer || '(No answer provided)',
      timestamp: new Date().toISOString(),
    }]);

    // If a follow-up question is active, evaluate that specifically
    if (followUp) {
      setPhase('evaluating');
      setLoading(true);
      try {
        const evalResult = await evaluateAnswer(followUp, answer, q.type, q.expectedTopics);
        setEvaluation(evalResult);
        setAllEvaluations(prev => [...prev, evalResult]);

        setMessages(prev => [...prev, {
          id: `msg-${Date.now()}`,
          role: 'system',
          content: `**Follow-up Score: ${evalResult.score}/10**\n\n${evalResult.feedback}`,
          timestamp: new Date().toISOString(),
        }]);
      } catch {
        setMessages(prev => [...prev, {
          id: `msg-${Date.now()}`,
          role: 'system',
          content: '⚠️ Failed to evaluate follow-up answer. Moving on.',
          timestamp: new Date().toISOString(),
        }]);
      } finally {
        setLoading(false);
        setFollowUp(null);
        setPhase('feedback');
      }
      return;
    }

    // Otherwise this is the primary answer to the question
    setPhase('evaluating');
    setLoading(true);

    try {
      const evalResult = await evaluateAnswer(q.text, answer, q.type, q.expectedTopics);
      setEvaluation(evalResult);
      setAllEvaluations(prev => [...prev, evalResult]);

      setMessages(prev => [...prev, {
        id: `msg-${Date.now()}`,
        role: 'system',
        content: `**Score: ${evalResult.score}/10** | Technical: ${evalResult.technicalAccuracy} | Communication: ${evalResult.communication} | Relevance: ${evalResult.relevance}\n\n${evalResult.feedback}`,
        timestamp: new Date().toISOString(),
      }]);

      // Generate an optional follow-up question and inject into the chat
      try {
        const fu = await generateFollowUp(q.text, answer, q.type);
        if (fu && fu.trim()) {
          setFollowUp(fu.trim());
          setMessages(prev => [...prev, {
            id: `msg-${Date.now()}`,
            role: 'interviewer',
            content: fu.trim(),
            timestamp: new Date().toISOString(),
          }]);
          // Move to answering state so user can respond to the follow-up
          setPhase('answering');
          setCurrentAnswer('');
          setIsTiming(true);
          setLoading(false);
          return;
        }
      } catch {
        // ignore follow-up generation errors
      }

      setPhase('feedback');
    } catch {
      setMessages(prev => [...prev, {
        id: `msg-${Date.now()}`,
        role: 'system',
        content: '⚠️ Failed to evaluate answer. Please try the next question.',
        timestamp: new Date().toISOString(),
      }]);
      setPhase('feedback');
    } finally {
      setLoading(false);
    }
  }, []); // stable — uses refs internally

  const handleSubmitRef = useRef(handleSubmitAnswer);
  useEffect(() => { handleSubmitRef.current = handleSubmitAnswer; }, [handleSubmitAnswer]);

  useEffect(() => {
    if (isTiming && timeLeft > 0) {
      // FIX 7: Clear any existing interval before starting a new one to
      // prevent two intervals coexisting when a question changes quickly.
      if (timerRef.current) clearInterval(timerRef.current);

      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            handleSubmitRef.current(currentAnswerRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isTiming]);

  const handleGenerateQuestions = async () => {
    if (!selectedResumeId || !selectedJdId) {
      setError('Please select a resume and job description.');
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
      setQuestions(generated);
      setCurrentQuestionIndex(0);
      setPhase('ready');

      const interview: Interview = {
        id: `interview-${Date.now()}`,
        userId: user?.id || '',
        resumeId: selectedResumeId,
        jdId: selectedJdId,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        type: interviewType as any,
        status: 'pending',
        rounds: [{ id: `round-1`, roundNumber: 1, type: (interviewType === 'mixed' ? 'technical' : interviewType) as Interview['rounds'][0]['type'], questions: generated }],
        startedAt: new Date().toISOString(),
      };
      setCurrentInterview(interview);
      addInterview(interview);
    } catch {
      setError('Failed to generate questions. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartQuestion = () => {
    const q = questions[currentQuestionIndex];
    setPhase('asking');
    setCurrentAnswer('');
    setEvaluation(null);
    setTimeLeft(q.timeLimit || 120);

    setMessages(prev => [...prev, {
      id: `msg-${Date.now()}`,
      role: 'interviewer',
      content: `**Question ${currentQuestionIndex + 1}/${questions.length}** (${q.difficulty})\n\n${q.text}`,
      timestamp: new Date().toISOString(),
    }]);

    setTimeout(() => {
      setPhase('answering');
      setIsTiming(true);
    }, 1500);
  };

  const handleNextQuestion = () => {
    // FIX 7: Clear timer before advancing to the next question
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsTiming(false);

    if (currentQuestionIndex < questions.length - 1) {
      const nextIndex = currentQuestionIndex + 1;
      setCurrentQuestionIndex(nextIndex);
      const q = questions[nextIndex];
      setCurrentAnswer('');
      setEvaluation(null);
      setTimeLeft(q.timeLimit || 120);
      setPhase('asking');

      setMessages(prev => [...prev, {
        id: `msg-${Date.now()}`,
        role: 'interviewer',
        content: `**Question ${nextIndex + 1}/${questions.length}** (${q.difficulty})\n\n${q.text}`,
        timestamp: new Date().toISOString(),
      }]);

      setTimeout(() => {
        setPhase('answering');
        setIsTiming(true);
      }, 1500);
    } else {
      handleCompleteInterview();
    }
  };

  const handleCompleteInterview = () => {
    setPhase('complete');
    // FIX 9: Read from ref so the last evaluation is always included,
    // regardless of React batching order between setAllEvaluations and here.
    const evals = allEvaluationsRef.current;
    const avgScore = evals.length > 0
      ? evals.reduce((a, b) => a + b.score, 0) / evals.length
      : 0;

    if (currentInterview) {
      const updated = {
        ...currentInterview,
        status: 'completed' as const,
        completedAt: new Date().toISOString(),
        overallScore: Math.round(avgScore * 10) / 10,
      };
      setCurrentInterview(updated);
      updateInterview(updated);
    }
  };

  const handleRestart = () => {
    // FIX 7: Clean up timer on restart
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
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

  // Phase: Complete
  if (phase === 'complete') {
    // FIX 9: Use ref value for accurate final score
    const evals = allEvaluationsRef.current;
    const avgScore = evals.length > 0
      ? evals.reduce((a, b) => a + b.score, 0) / evals.length
      : 0;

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
              <Button variant="outline" onClick={handleRestart} icon={<RotateCcw className="w-4 h-4" />}>
                New Interview
              </Button>
              {/* FIX 8: "View Full Report" now navigates to the History page */}
              <Button onClick={() => navigate('/history')} icon={<ChevronRight className="w-4 h-4" />}>
                View Full Report
              </Button>
            </div>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">AI Mock Interview</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Practice with an AI interviewer that adapts to your profile</p>
      </motion.div>

      {/* FIX 10: Visible API key missing banner */}
      {isMissingApiKey() && (
        <div className="mt-4 p-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-sm">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-1" />
            <div className="flex-1">
              <div className="mb-2"><strong>Missing API key.</strong> Paste your Gemini API key to continue.</div>
              <div className="flex gap-2">
                <input value={apiKeyInput} onChange={e => setApiKeyInput(e.target.value)} placeholder="Paste API key here"
                  className="flex-1 px-3 py-2 rounded-xl border border-amber-200 text-sm bg-white" />
                <button className="px-3 py-2 rounded bg-amber-500 text-white" onClick={() => { if (apiKeyInput.trim()) { setRuntimeApiKey(apiKeyInput.trim()); setApiSaved(true); } }}>
                  Save
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-2">Get a key at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="underline">aistudio.google.com/apikey</a></p>
              {apiSaved && <p className="text-xs text-emerald-600 mt-2">API key saved. The AI features should initialize automatically.</p>}
            </div>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6 mt-6">
        {/* Setup / Controls Panel */}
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
                      <button
                        key={t.value}
                        onClick={() => setInterviewType(t.value)}
                        className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-all ${interviewType === t.value ? 'bg-violet-50 text-violet-700 dark:text-violet-300 font-medium border border-violet-200 dark:border-violet-700' : 'bg-slate-50 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60 border border-transparent'
                          }`}
                      >
                        {t.label}
                        <span className="text-xs text-slate-400 dark:text-slate-500 ml-2">{t.desc}</span>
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

            {/* Progress in interview */}
            {(phase !== 'setup') && (
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">Progress</p>
                  <div className="w-full bg-slate-200 dark:bg-slate-600 rounded-full h-2 mt-2">
                    <div className="bg-violet-500 h-2 rounded-full transition-all" style={{ width: `${((currentQuestionIndex + (phase === 'feedback' ? 1 : 0)) / questions.length) * 100}%` }} />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{currentQuestionIndex + 1} of {questions.length} questions</p>
                </div>

                {questions[currentQuestionIndex] && (
                  <div className="bg-slate-50 dark:bg-slate-700/60 rounded-xl p-3">
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Current Question</p>
                    <p className="text-sm text-slate-700 dark:text-slate-200 mt-1">
                      <span className={`inline-block px-1.5 py-0.5 rounded text-xs mr-1.5 ${questions[currentQuestionIndex].difficulty === 'easy' ? 'bg-emerald-100 text-emerald-700' :
                          questions[currentQuestionIndex].difficulty === 'medium' ? 'bg-amber-100 text-amber-700' :
                            'bg-red-100 text-red-700'
                        }`}>
                        {questions[currentQuestionIndex].difficulty}
                      </span>
                      {questions[currentQuestionIndex].category}
                    </p>
                  </div>
                )}

                <Button variant="outline" size="sm" onClick={handleRestart} className="w-full" icon={<RotateCcw className="w-3 h-3" />}>
                  Restart
                </Button>
              </div>
            )}
          </Card>
        </motion.div>

        {/* Interview Chat Area */}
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
              {phase === 'ready' && questions.length > 0 && (
                <div className="text-center py-12">
                  <div className="w-16 h-16 rounded-2xl bg-violet-100 flex items-center justify-center mx-auto mb-4">
                    <Play className="w-8 h-8 text-violet-500" />
                  </div>
                  <p className="font-semibold text-slate-800 dark:text-slate-100 mb-2">{questions.length} Questions Ready</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">AI has generated personalized questions based on your profile</p>
                  <Button onClick={handleStartQuestion} icon={<Play className="w-4 h-4" />}>
                    Start Interview
                  </Button>
                </div>
              )}

              {messages.map(msg => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === 'candidate' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${msg.role === 'interviewer' ? 'bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100' :
                      msg.role === 'candidate' ? 'bg-violet-500 text-white' :
                        'bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-700 text-slate-700 dark:text-slate-200'
                    }`}>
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

            {/* Input Area */}
            {(phase === 'answering') && (
              <div className="p-4 border-t border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800">
                <div className="flex gap-2">
                  <textarea
                    value={currentAnswer}
                    onChange={e => setCurrentAnswer(e.target.value)}
                    placeholder="Type your answer..."
                    rows={2}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none"
                    onKeyDown={e => {
                      if (e.key === 'Enter' && e.metaKey && currentAnswer.trim()) handleSubmitAnswer();
                    }}
                  />
                  <div className="flex flex-col gap-2">
                    <Button size="sm" onClick={() => handleSubmitAnswer()} icon={<Send className="w-3 h-3" />} disabled={!currentAnswer.trim()}>
                      Submit
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setIsTiming(false)} icon={<StopCircle className="w-3 h-3" />}>
                      Stop
                    </Button>
                    <Button size="sm" variant={isRecording ? 'destructive' : 'ghost'} onClick={() => { if (isRecording) stopRecording(); else startRecording(); }} icon={<Mic className="w-3 h-3" />}>
                      {isRecording ? 'Stop Mic' : 'Start Mic'}
                    </Button>
                  </div>
                </div>
                <p className="text-xs text-slate-400 mt-1.5">Press ⌘+Enter to submit</p>
              </div>
            )}

            {/* Feedback Action */}
            {phase === 'feedback' && (
              <div className="p-4 border-t border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800">
                <div className="flex justify-between items-center">
                  {evaluation && (
                    <div className="flex items-center gap-3">
                      <span className={`text-sm font-bold ${evaluation.score >= 7 ? 'text-emerald-600' : evaluation.score >= 5 ? 'text-amber-600' : 'text-red-600'}`}>
                        Score: {evaluation.score}/10
                      </span>
                    </div>
                  )}
                  <Button onClick={handleNextQuestion} icon={<ChevronRight className="w-4 h-4" />}>
                    {currentQuestionIndex < questions.length - 1 ? 'Next Question' : 'Finish Interview'}
                  </Button>
                </div>
              </div>
            )}

            {/* Empty State */}
            {phase === 'setup' && (
              <div className="h-[400px] flex items-center justify-center">
                <div className="text-center">
                  <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center mx-auto mb-4">
                    <MessageSquare className="w-8 h-8 text-slate-400" />
                  </div>
                  <p className="font-medium text-slate-600 dark:text-slate-300">Ready to start?</p>
                  <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">Configure your interview settings and generate questions</p>
                </div>
              </div>
            )}
          </Card>
        </motion.div>
      </div>
    </div>
  );
}