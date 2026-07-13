import { motion } from 'framer-motion';
import { useApp } from '../contexts/AppContext';
import Card from '../components/ui/Card';
import {
  BarChart3, TrendingUp, Mic, Star, Clock,
  Target, Award
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts';

export default function AnalyticsPage() {
  const { analytics, interviews } = useApp();

  const scoreTrendData = analytics.scoreTrend.map((t, i) => ({
    name: `Interview ${i + 1}`,
    score: t.score,
    type: t.interviewType,
  }));

  // Derive per-dimension averages from completed interview evaluations
  const completedInterviews = interviews.filter(
    i => i.status === 'completed' || i.status === 'evaluated'
  );
  const allEvals = completedInterviews.flatMap(i =>
    i.rounds.flatMap(r => r.questions.map(q => q.evaluation).filter(Boolean))
  ) as NonNullable<(typeof completedInterviews)[0]['rounds'][0]['questions'][0]['evaluation']>[];

  function avgField(field: keyof typeof allEvals[0]): number {
    if (allEvals.length === 0) return 0;
    return (
      allEvals.reduce((sum, e) => sum + ((e[field] as number) || 0), 0) / allEvals.length
    );
  }

  const topicData = allEvals.length > 0
    ? [
        { topic: 'Technical', score: parseFloat(avgField('technicalAccuracy').toFixed(1)), fullMark: 10 },
        { topic: 'Communication', score: parseFloat(avgField('communication').toFixed(1)), fullMark: 10 },
        { topic: 'Relevance', score: parseFloat(avgField('relevance').toFixed(1)), fullMark: 10 },
        { topic: 'Clarity', score: parseFloat(avgField('clarity').toFixed(1)), fullMark: 10 },
        { topic: 'Confidence', score: parseFloat(avgField('confidence').toFixed(1)), fullMark: 10 },
        { topic: 'Grammar', score: parseFloat(avgField('grammar').toFixed(1)), fullMark: 10 },
      ]
    : [
        // Shown as placeholder baseline before any interviews are completed
        { topic: 'Technical', score: 0, fullMark: 10 },
        { topic: 'Communication', score: 0, fullMark: 10 },
        { topic: 'Relevance', score: 0, fullMark: 10 },
        { topic: 'Clarity', score: 0, fullMark: 10 },
        { topic: 'Confidence', score: 0, fullMark: 10 },
        { topic: 'Grammar', score: 0, fullMark: 10 },
      ];

  const scoreDistribution = [
    { name: '9-10', value: interviews.filter(i => (i.overallScore || 0) >= 9).length, color: '#10b981' },
    { name: '7-8', value: interviews.filter(i => (i.overallScore || 0) >= 7 && (i.overallScore || 0) < 9).length, color: '#8b5cf6' },
    { name: '5-6', value: interviews.filter(i => (i.overallScore || 0) >= 5 && (i.overallScore || 0) < 7).length, color: '#f59e0b' },
    { name: '<5', value: interviews.filter(i => (i.overallScore || 0) < 5 && (i.overallScore || 0) > 0).length, color: '#ef4444' },
  ].filter(d => d.value > 0);

  if (interviews.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <Card padding="lg" className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-violet-50 flex items-center justify-center mx-auto mb-4">
            <BarChart3 className="w-8 h-8 text-violet-400" />
          </div>
          <h2 className="text-xl font-bold text-slate-800 mb-2">No Data Yet</h2>
          <p className="text-slate-500 text-sm">Complete your first mock interview to see analytics and insights.</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Analytics Dashboard</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Track your interview performance and progress</p>
      </motion.div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {[
          { label: 'Total Interviews', value: analytics.interviewsCompleted, icon: <Mic className="w-4 h-4" />, color: 'text-violet-600', bg: 'bg-violet-50' },
          { label: 'Average Score', value: analytics.averageScore.toFixed(1) + '/10', icon: <Star className="w-4 h-4" />, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Practice Time', value: `${(analytics.totalPracticeTime / 60).toFixed(1)}h`, icon: <Clock className="w-4 h-4" />, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Best Score', value: interviews.length > 0 ? Math.max(...interviews.map(i => i.overallScore || 0)).toFixed(1) + '/10' : '-', icon: <Award className="w-4 h-4" />, color: 'text-blue-600', bg: 'bg-blue-50' },
        ].map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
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

      {/* Charts Grid */}
      <div className="grid lg:grid-cols-2 gap-6 mt-6">
        {/* Score Trend */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card padding="lg">
            <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-violet-500" />
              Score Trend
            </h3>
            {scoreTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={scoreTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" stroke="#8b5cf6" strokeWidth={2} dot={{ fill: '#8b5cf6', r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-slate-400 text-center py-12">Complete more interviews to see trends</p>
            )}
          </Card>
        </motion.div>

        {/* Radar Chart - Topic Performance */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card padding="lg">
            <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
              <Target className="w-4 h-4 text-emerald-500" />
              Skill Breakdown
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <RadarChart data={topicData}>
                <PolarGrid stroke="#f1f5f9" />
                <PolarAngleAxis dataKey="topic" tick={{ fontSize: 10, fill: '#64748b' }} />
                <PolarRadiusAxis domain={[0, 10]} tick={false} />
                <Radar dataKey="score" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.2} />
              </RadarChart>
            </ResponsiveContainer>
          </Card>
        </motion.div>

        {/* Score Distribution */}
        {scoreDistribution.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <Card padding="lg">
              <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-4">Score Distribution</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={scoreDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={4}
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {scoreDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </Card>
          </motion.div>
        )}

        {/* Recent Interviews Table */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <Card padding="lg">
            <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-4">Recent Interviews</h3>
            <div className="space-y-2 max-h-[250px] overflow-y-auto">
              {interviews.slice(-5).reverse().map((interview) => (
                <div key={interview.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-violet-100 flex items-center justify-center">
                      <Mic className="w-4 h-4 text-violet-500" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-200 capitalize">{interview.type}</p>
                      <p className="text-xs text-slate-400">{new Date(interview.startedAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {interview.overallScore && (
                      <span className="text-sm font-bold text-violet-600">{interview.overallScore.toFixed(1)}</span>
                    )}
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      interview.status === 'completed' || interview.status === 'evaluated'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {interview.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Strengths & Weaknesses */}
      <div className="grid sm:grid-cols-2 gap-6 mt-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
          <Card padding="lg">
            <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-3 flex items-center gap-2">
              <span className="text-emerald-500">💪</span> Strengths
            </h3>
            <div className="space-y-2">
              {analytics.strengthAreas.map((area, i) => (
                <div key={i} className="flex items-center gap-2 p-2.5 bg-emerald-50 rounded-xl">
                  <div className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="text-sm text-emerald-800 dark:text-emerald-300">{area}</span>
                </div>
              ))}
              {analytics.strengthAreas.length === 0 && (
                <p className="text-sm text-slate-400">Complete more interviews to identify strengths</p>
              )}
            </div>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
          <Card padding="lg">
            <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-3 flex items-center gap-2">
              <span className="text-red-500">🎯</span> Areas to Improve
            </h3>
            <div className="space-y-2">
              {analytics.weakAreas.map((area, i) => (
                <div key={i} className="flex items-center gap-2 p-2.5 bg-red-50 rounded-xl">
                  <div className="w-2 h-2 rounded-full bg-red-500" />
                  <span className="text-sm text-red-800 dark:text-red-300">{area}</span>
                </div>
              ))}
              {analytics.weakAreas.length === 0 && (
                <p className="text-sm text-slate-400">Complete more interviews to identify areas for improvement</p>
              )}
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}