import { useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../contexts/AppContext';
import { parseJobDescription } from '../services/gemini';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Sparkles, Target, Briefcase, BookOpen, Hash, Loader2, Trash2, FileText } from 'lucide-react';
import type { JobDescription, ParsedJD } from '../types';

export default function JobDescriptionPage() {
  const { user, addJobDescription, jobDescriptions, removeJobDescription } = useApp();
  const [jdText, setJdText] = useState('');
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [parsedData, setParsedData] = useState<ParsedJD | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAnalyze = async () => {
    if (!jdText.trim()) {
      setError('Please paste a job description.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const parsed = await parseJobDescription(jdText);
      setParsedData(parsed);
    } catch {
      setError('Failed to analyze. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!parsedData || !user) return;
    const jd: JobDescription = {
      id: `jd-${Date.now()}`,
      userId: user.id,
      title: title || parsedData.title || 'Untitled',
      company: company || 'Unknown',
      rawText: jdText,
      parsedData,
      createdAt: new Date().toISOString(),
    };
    addJobDescription(jd);
    setJdText('');
    setTitle('');
    setCompany('');
    setParsedData(null);
  };

  const myJDs = jobDescriptions.filter(j => j.userId === user?.id);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Job Description Analyzer</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Paste a job description and let AI extract key requirements</p>
      </motion.div>

      <div className="grid lg:grid-cols-2 gap-6 mt-6">
        {/* Input Section */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
          <Card padding="lg">
            <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-4">Job Details</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Job Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder="e.g. Senior Frontend Engineer"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Company</label>
                  <input
                    type="text"
                    value={company}
                    onChange={e => setCompany(e.target.value)}
                    placeholder="e.g. Google"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Job Description</label>
                <textarea
                  value={jdText}
                  onChange={e => setJdText(e.target.value)}
                  placeholder="Paste the full job description here..."
                  rows={12}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none"
                />
              </div>
              {error && <p className="text-sm text-red-500">{error}</p>}
              <Button onClick={handleAnalyze} isLoading={loading} className="w-full" icon={<Sparkles className="w-4 h-4" />}>
                Analyze with AI
              </Button>
            </div>
          </Card>

          {/* Saved JDs */}
          {myJDs.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-slate-700 mb-3">Saved Job Descriptions</h3>
              <div className="space-y-2">
                {myJDs.map((jd) => (
                  <div key={jd.id} className="flex items-center justify-between p-3 bg-white dark:bg-slate-700/50 rounded-xl border border-slate-100 dark:border-slate-600">
                    <div className="flex items-center gap-3">
                      <FileText className="w-4 h-4 text-emerald-500" />
                      <div>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{jd.title}</p>
                        <p className="text-xs text-slate-400">{jd.company} • {new Date(jd.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <button onClick={() => removeJobDescription(jd.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-slate-400 hover:text-red-500">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>

        {/* Results Section */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
          <Card padding="lg">
            {loading ? (
              <div className="text-center py-12">
                <Loader2 className="w-10 h-10 text-emerald-500 animate-spin mx-auto mb-4" />
                <p className="text-slate-600 dark:text-slate-300 font-medium">Analyzing job description...</p>
              </div>
            ) : parsedData ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-500" />
                    Analysis Results
                  </h3>
                  <Button size="sm" variant="outline" onClick={handleSave}>Save</Button>
                </div>

                {parsedData.title && (
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-slate-400" />
                    <span className="font-medium text-slate-800 dark:text-slate-100">{parsedData.title}</span>
                    <span className="text-sm text-slate-500">• {parsedData.experienceLevel}</span>
                  </div>
                )}

                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Target className="w-3 h-3" /> Required Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {parsedData.requiredSkills.map((s, i) => (
                      <span key={i} className="px-2.5 py-1 bg-emerald-50 text-emerald-700 dark:text-emerald-300 rounded-lg text-xs font-medium">{s}</span>
                    ))}
                  </div>
                </div>

                {parsedData.preferredSkills.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Preferred Skills</p>
                    <div className="flex flex-wrap gap-1.5">
                      {parsedData.preferredSkills.map((s, i) => (
                        <span key={i} className="px-2.5 py-1 bg-amber-50 text-amber-700 dark:text-amber-300 rounded-lg text-xs font-medium">{s}</span>
                      ))}
                    </div>
                  </div>
                )}

                {parsedData.responsibilities.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <BookOpen className="w-3 h-3" /> Responsibilities
                    </p>
                    <ul className="space-y-1.5">
                      {parsedData.responsibilities.map((r, i) => (
                        <li key={i} className="text-sm text-slate-600 dark:text-slate-300 flex gap-2">
                          <span className="text-emerald-400 mt-1">•</span> {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Hash className="w-3 h-3" /> Keywords
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {parsedData.keywords.map((kw, i) => (
                      <span key={i} className="px-2.5 py-1 bg-slate-100 dark:bg-slate-600 text-slate-600 dark:text-slate-300 rounded-lg text-xs font-medium">{kw}</span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
                  <Target className="w-7 h-7 text-slate-400" />
                </div>
                <p className="text-slate-500 dark:text-slate-400 font-medium">Paste a job description</p>
                <p className="text-sm text-slate-400 mt-1">Click "Analyze with AI" to extract requirements</p>
              </div>
            )}
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
