import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useApp } from '../contexts/AppContext';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { 
  Target, CheckCircle, Clock, 
  ArrowRight, FileText, Mic, Brain, BarChart3,
  Star
} from 'lucide-react';

export default function Dashboard() {
  const { user, analytics, interviews, resumes } = useApp();
  const [greeting, setGreeting] = useState('');

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good Morning');
    else if (hour < 17) setGreeting('Good Afternoon');
    else setGreeting('Good Evening');
  }, []);

  const recentInterviews = interviews.slice(-5).reverse();

  const features = [
    {
      title: 'Upload Resume',
      description: 'Parse and analyze your resume with AI',
      icon: <FileText className="w-5 h-5" />,
      path: '/resume',
      color: 'from-blue-500 to-cyan-500',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Analyze Job Description',
      description: 'Extract key skills and requirements',
      icon: <Target className="w-5 h-5" />,
      path: '/job-description',
      color: 'from-emerald-500 to-teal-500',
      bgColor: 'bg-emerald-50',
    },
    {
      title: 'ATS Score Check',
      description: 'Check resume compatibility with JD',
      icon: <CheckCircle className="w-5 h-5" />,
      path: '/ats-score',
      color: 'from-orange-500 to-amber-500',
      bgColor: 'bg-orange-50',
    },
    {
      title: 'Mock Interview',
      description: 'Practice with AI-powered interviews',
      icon: <Mic className="w-5 h-5" />,
      path: '/interview',
      color: 'from-violet-500 to-purple-500',
      bgColor: 'bg-violet-50',
    },
    {
      title: 'Career Coach',
      description: 'Get personalized career guidance',
      icon: <Brain className="w-5 h-5" />,
      path: '/career-coach',
      color: 'from-pink-500 to-rose-500',
      bgColor: 'bg-pink-50',
    },
    {
      title: 'Analytics',
      description: 'Track your interview performance',
      icon: <BarChart3 className="w-5 h-5" />,
      path: '/analytics',
      color: 'from-indigo-500 to-blue-500',
      bgColor: 'bg-indigo-50',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">
          {greeting}, {user?.name || 'User'} 👋
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Ready to ace your next interview?</p>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Interviews', value: analytics.interviewsCompleted, icon: <Mic className="w-4 h-4" />, color: 'text-violet-600', bg: 'bg-violet-50' },
          { label: 'Avg Score', value: analytics.averageScore.toFixed(1), icon: <Star className="w-4 h-4" />, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Resumes', value: resumes.length, icon: <FileText className="w-4 h-4" />, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Practice Hrs', value: `${(analytics.totalPracticeTime / 60).toFixed(1)}h`, icon: <Clock className="w-4 h-4" />, color: 'text-emerald-600', bg: 'bg-emerald-50' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card padding="md" className="text-center">
              <div className={`inline-flex items-center justify-center w-10 h-10 rounded-xl ${stat.bg} ${stat.color} mb-3`}>
                {stat.icon}
              </div>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{stat.value}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{stat.label}</p>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">Quick Actions</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {features.map((feature, i) => (
          <motion.div
            key={feature.title}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + i * 0.05 }}
          >
            <Link to={feature.path}>
              <Card hover padding="md">
                <div className="flex items-start gap-4">
                  <div className={`flex-shrink-0 w-10 h-10 rounded-xl ${feature.bgColor} flex items-center justify-center bg-gradient-to-br ${feature.color} text-white`}>
                    {feature.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-800 dark:text-slate-100 text-sm">{feature.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{feature.description}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-300 dark:text-slate-500 flex-shrink-0 mt-1" />
                </div>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* Recent Interviews */}
      {recentInterviews.length > 0 && (
        <>
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">Recent Interviews</h2>
          <div className="space-y-3 mb-8">
            {recentInterviews.map((interview) => (
              <Card key={interview.id} padding="md" className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    interview.status === 'completed' ? 'bg-emerald-50 text-emerald-600' :
                    interview.status === 'in-progress' ? 'bg-amber-50 text-amber-600' :
                    'bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                  }`}>
                    <Mic className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-800 dark:text-slate-100 text-sm capitalize">{interview.type} Interview</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {new Date(interview.startedAt).toLocaleDateString()} • {interview.rounds.length} rounds
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {interview.overallScore && (
                    <span className="text-sm font-bold text-violet-600">{interview.overallScore.toFixed(1)}/10</span>
                  )}
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                    interview.status === 'completed' ? 'bg-emerald-50 text-emerald-700 dark:text-emerald-300' :
                    interview.status === 'in-progress' ? 'bg-amber-50 text-amber-700 dark:text-amber-300' :
                    'bg-slate-100 text-slate-600 dark:text-slate-400'
                  }`}>
                    {interview.status}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* Empty State */}
      {interviews.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <Card padding="lg" className="text-center">
            <div className="w-16 h-16 rounded-2xl bg-violet-50 flex items-center justify-center mx-auto mb-4">
              <Mic className="w-8 h-8 text-violet-500" />
            </div>
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-2">Start Your First Interview</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-6 max-w-md mx-auto">
              Upload your resume, analyze a job description, and start practicing with AI-powered mock interviews.
            </p>
            <Link to="/resume">
              <Button icon={<ArrowRight className="w-4 h-4" />}>Upload Resume</Button>
            </Link>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
