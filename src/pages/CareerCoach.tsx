import { useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../contexts/AppContext';
import { getCareerAdvice } from '../services/gemini';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { 
  Brain, Target, Loader2, Lightbulb, 
  Rocket, FileText, TrendingUp, Map
} from 'lucide-react';
import type { CareerCoachAdvice } from '../types';

export default function CareerCoach() {
  const { resumes } = useApp();
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [advice, setAdvice] = useState<CareerCoachAdvice | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGetAdvice = async () => {
    if (!selectedResumeId || !targetRole.trim()) {
      setError('Please select a resume and enter a target role.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const resume = resumes.find(r => r.id === selectedResumeId);
      if (!resume) throw new Error('Resume not found');
      const result = await getCareerAdvice(resume.parsedData, targetRole);
      setAdvice(result);
    } catch {
      setError('Failed to generate career advice. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">AI Career Coach</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Get personalized career guidance powered by AI</p>
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-6 mt-6">
        {/* Input Panel */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="lg:col-span-1">
          <Card padding="lg">
            <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
              <Target className="w-4 h-4 text-pink-500" />
              Career Goals
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Your Resume</label>
                <select value={selectedResumeId} onChange={e => setSelectedResumeId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-sm bg-white dark:bg-slate-700 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500">
                  <option value="">Select resume...</option>
                  {resumes.map(r => <option key={r.id} value={r.id}>{r.fileName || r.parsedData.name || 'Untitled'}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Target Role</label>
                <input
                  type="text"
                  value={targetRole}
                  onChange={e => setTargetRole(e.target.value)}
                  placeholder="e.g. Senior ML Engineer at Google"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
              {error && <p className="text-sm text-red-500 bg-red-50 rounded-xl p-2.5">{error}</p>}
              <Button onClick={handleGetAdvice} isLoading={loading} className="w-full"
                icon={<Brain className="w-4 h-4" />}
                disabled={!selectedResumeId || !targetRole.trim()}>
                Get Career Advice
              </Button>
            </div>
          </Card>
        </motion.div>

        {/* Results Panel */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className="lg:col-span-2">
          {loading ? (
            <Card padding="lg" className="text-center py-16">
              <Loader2 className="w-12 h-12 text-pink-500 animate-spin mx-auto mb-4" />
              <p className="text-slate-600 dark:text-slate-300 font-medium">Generating career roadmap...</p>
              <p className="text-sm text-slate-400 mt-1">Analysing your profile and market trends</p>
            </Card>
          ) : advice ? (
            <div className="space-y-4">
              {/* Skills to Improve */}
              <Card padding="lg">
                <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-3 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-pink-500" />
                  Skills to Improve
                </h3>
                <div className="flex flex-wrap gap-2">
                  {advice.skillsToImprove.map((skill, i) => (
                    <span key={i} className="px-3 py-1.5 bg-pink-50 text-pink-700 dark:text-pink-300 rounded-xl text-sm font-medium">{skill}</span>
                  ))}
                </div>
              </Card>

              {/* Learning Roadmap */}
              <Card padding="lg">
                <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-3 flex items-center gap-2">
                  <Map className="w-4 h-4 text-violet-500" />
                  Learning Roadmap
                </h3>
                <div className="space-y-3">
                  {advice.learningRoadmap.map((step, i) => (
                    <div key={i} className="flex gap-3 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-white text-xs font-bold ${
                        step.priority === 'high' ? 'bg-red-500' :
                        step.priority === 'medium' ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}>
                        {i + 1}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm text-slate-800 dark:text-slate-100">{step.topic}</p>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                            step.priority === 'high' ? 'bg-red-50 text-red-600 dark:text-red-400' :
                            step.priority === 'medium' ? 'bg-amber-50 text-amber-600 dark:text-amber-400' :
                            'bg-emerald-50 text-emerald-600 dark:text-emerald-400'
                          }`}>{step.priority}</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{step.estimatedTime}</p>
                        {step.resources.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {step.resources.map((r, j) => (
                              <span key={j} className="text-[10px] text-violet-600 bg-violet-50 px-2 py-0.5 rounded-full">{r.slice(0, 40)}...</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Recommended Projects */}
              {advice.recommendedProjects.length > 0 && (
                <Card padding="lg">
                  <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-3 flex items-center gap-2">
                    <Rocket className="w-4 h-4 text-orange-500" />
                    Recommended Projects
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {advice.recommendedProjects.map((proj, i) => (
                      <div key={i} className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4">
                        <div className="flex items-start justify-between mb-2">
                          <p className="font-medium text-sm text-slate-800 dark:text-slate-100">{proj.title}</p>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                            proj.difficulty === 'advanced' ? 'bg-red-50 text-red-600 dark:text-red-400' :
                            proj.difficulty === 'intermediate' ? 'bg-amber-50 text-amber-600 dark:text-amber-400' :
                            'bg-emerald-50 text-emerald-600 dark:text-emerald-400'
                          }`}>{proj.difficulty}</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">{proj.description}</p>
                        <div className="flex flex-wrap gap-1">
                          {proj.technologies.map(tech => (
                            <span key={tech} className="text-[10px] bg-white dark:bg-slate-600 text-slate-600 dark:text-slate-200 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-500">{tech}</span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {/* Interview Tips */}
              {advice.interviewTips.length > 0 && (
                <Card padding="lg">
                  <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-3 flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-amber-500" />
                    Interview Preparation Tips
                  </h3>
                  <ul className="space-y-2">
                    {advice.interviewTips.map((tip, i) => (
                      <li key={i} className="text-sm text-slate-600 dark:text-slate-300 flex gap-2">
                        <span className="text-amber-500 mt-0.5">💡</span> {tip}
                      </li>
                    ))}
                  </ul>
                </Card>
              )}

              {/* Resume Suggestions */}
              {advice.resumeSuggestions.length > 0 && (
                <Card padding="lg">
                  <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-3 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-500" />
                    Resume Suggestions
                  </h3>
                  <ul className="space-y-2">
                    {advice.resumeSuggestions.map((s, i) => (
                      <li key={i} className="text-sm text-slate-600 dark:text-slate-300 flex gap-2">
                        <span className="text-blue-500 mt-0.5">✨</span> {s}
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </div>
          ) : (
            <Card padding="lg" className="text-center py-16">
              <div className="w-16 h-16 rounded-2xl bg-pink-50 flex items-center justify-center mx-auto mb-4">
                <Brain className="w-8 h-8 text-pink-400" />
              </div>
              <h3 className="font-semibold text-slate-700 dark:text-slate-200">Your AI Career Coach</h3>
              <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
                Select your resume and enter your target role to receive personalized career guidance, learning roadmap, and interview tips.
              </p>
            </Card>
          )}
        </motion.div>
      </div>
    </div>
  );
}
