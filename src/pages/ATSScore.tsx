import { useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../contexts/AppContext';
import { calculateATSScore } from '../services/gemini';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Target, Sparkles, AlertCircle, CheckCircle2, XCircle, Loader2, TrendingUp, Lightbulb } from 'lucide-react';
import type { ATSScore } from '../types';

function CircularScore({ score, label }: { score: number; label: string }) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444';

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-[90px] h-[90px]">
        <svg width="90" height="90" className="transform -rotate-90">
          <circle cx="45" cy="45" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="6" />
          <circle
            cx="45" cy="45" r={radius} fill="none" stroke={color} strokeWidth="6"
            strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset}
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xl font-bold text-slate-800 dark:text-slate-100">{score}%</span>
        </div>
      </div>
      <p className="text-xs text-slate-500 font-medium mt-1">{label}</p>
    </div>
  );
}

export default function ATSScorePage() {
  const { resumes, jobDescriptions } = useApp();
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [selectedJdId, setSelectedJdId] = useState('');
  const [score, setScore] = useState<ATSScore | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCalculate = async () => {
    if (!selectedResumeId || !selectedJdId) {
      setError('Please select both a resume and job description.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const resume = resumes.find(r => r.id === selectedResumeId);
      const jd = jobDescriptions.find(j => j.id === selectedJdId);
      if (!resume || !jd) throw new Error('Selection not found');

      const result = await calculateATSScore(resume.parsedData, jd.parsedData);
      setScore(result);
    } catch {
      setError('Failed to calculate ATS score. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">ATS Score Calculator</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Check how well your resume matches a job description</p>
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-6 mt-6">
        {/* Selection Panel */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="lg:col-span-1">
          <Card padding="lg">
            <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
              <Target className="w-4 h-4 text-violet-500" />
              Select Documents
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Resume</label>
                <select
                  value={selectedResumeId}
                  onChange={e => setSelectedResumeId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-sm bg-white dark:bg-slate-700 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                >
                  <option value="">Select a resume...</option>
                  {resumes.map(r => (
                    <option key={r.id} value={r.id}>{r.fileName || r.parsedData.name || 'Untitled'}</option>
                  ))}
                </select>
                {resumes.length === 0 && (
                  <p className="text-xs text-slate-400 mt-1">No resumes uploaded yet.</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Job Description</label>
                <select
                  value={selectedJdId}
                  onChange={e => setSelectedJdId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-sm bg-white dark:bg-slate-700 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                >
                  <option value="">Select a job description...</option>
                  {jobDescriptions.map(jd => (
                    <option key={jd.id} value={jd.id}>{jd.title} {jd.company ? `- ${jd.company}` : ''}</option>
                  ))}
                </select>
                {jobDescriptions.length === 0 && (
                  <p className="text-xs text-slate-400 mt-1">No JDs analyzed yet.</p>
                )}
              </div>
              {error && <p className="text-sm text-red-500 bg-red-50 rounded-xl p-2.5">{error}</p>}
              <Button
                onClick={handleCalculate}
                isLoading={loading}
                className="w-full"
                icon={<Sparkles className="w-4 h-4" />}
                disabled={!selectedResumeId || !selectedJdId}
              >
                Calculate ATS Score
              </Button>
            </div>
          </Card>

          {score && (
            <div className="mt-4">
              <Card padding="md">
                <div className="flex items-center gap-2 mb-3">
                  <Lightbulb className="w-4 h-4 text-amber-500" />
                  <h4 className="font-semibold text-sm text-slate-800 dark:text-slate-100">Improvement Tips</h4>
                </div>
                <ul className="space-y-2">
                  {score.suggestions.map((s, i) => (
                    <li key={i} className="text-xs text-slate-600 dark:text-slate-300 flex gap-2">
                      <span className="text-violet-500 mt-0.5">•</span> {s}
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          )}
        </motion.div>

        {/* Results Panel */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className="lg:col-span-2">
          <Card padding="lg">
            {loading ? (
              <div className="text-center py-16">
                <Loader2 className="w-12 h-12 text-violet-500 animate-spin mx-auto mb-4" />
                <p className="text-slate-600 dark:text-slate-300 font-medium">Calculating ATS Score...</p>
                <p className="text-sm text-slate-400 mt-1">Comparing skills, experience & keywords</p>
              </div>
            ) : score ? (
              <div className="space-y-6">
                {/* Overall Score */}
                <div className="text-center">
                  <div className="inline-flex items-center justify-center">
                    <CircularScore score={score.overallScore} label="Overall ATS Score" />
                  </div>
                  <p className="text-sm mt-2 font-medium text-slate-600 dark:text-slate-300">
                    {score.overallScore >= 80 ? '🎉 Excellent match!' :
                     score.overallScore >= 60 ? '👍 Good match, some gaps' :
                     '⚠️ Significant gaps to address'}
                  </p>
                </div>

                {/* Score Breakdown */}
                <div>
                  <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">Score Breakdown</h4>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'Skill Match', value: score.skillMatch },
                      { label: 'Experience', value: score.experienceMatch },
                      { label: 'Education', value: score.educationMatch },
                      { label: 'Keywords', value: score.keywordMatch },
                    ].map((item) => (
                      <div key={item.label} className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{item.label}</span>
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">{item.value}%</span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-slate-600 rounded-full h-1.5">
                          <div
                            className={`h-1.5 rounded-full transition-all duration-700 ${
                              item.value >= 80 ? 'bg-emerald-500' :
                              item.value >= 60 ? 'bg-amber-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${item.value}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Skills Match/Mismatch */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      Matched Skills
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {score.matchedSkills.map((s, i) => (
                        <span key={i} className="px-2 py-1 bg-emerald-50 text-emerald-700 dark:text-emerald-300 rounded-lg text-xs font-medium">{s}</span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2 flex items-center gap-1.5">
                      <XCircle className="w-4 h-4 text-red-500" />
                      Missing Skills
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {score.missingSkills.map((s, i) => (
                        <span key={i} className="px-2 py-1 bg-red-50 text-red-600 dark:text-red-400 rounded-lg text-xs font-medium">{s}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Detailed Feedback */}
                {score.detailedFeedback && (
                  <div>
                    <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2 flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 text-violet-500" />
                      Detailed Feedback
                    </h4>
                    <p className="text-sm text-slate-600 dark:text-slate-300 bg-violet-50 dark:bg-violet-900/20 rounded-xl p-4 leading-relaxed">
                      {score.detailedFeedback}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
                  <TrendingUp className="w-8 h-8 text-slate-400" />
                </div>
                <h3 className="font-semibold text-slate-700 dark:text-slate-200">Get Your ATS Score</h3>
                <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
                  Select a resume and job description, then click "Calculate ATS Score" to see how well they match.
                </p>
              </div>
            )}
          </Card>
        </motion.div>
      </div>
    </div>
  );
}