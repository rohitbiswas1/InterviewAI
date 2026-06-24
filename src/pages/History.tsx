import { motion } from 'framer-motion';
import { useApp } from '../contexts/AppContext';
import Card from '../components/ui/Card';
import { Mic, Calendar, Clock, Target, ChevronRight } from 'lucide-react';

export default function History() {
  const { interviews } = useApp();

  const sortedInterviews = [...interviews].sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Interview History</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Review all your past interview sessions</p>
      </motion.div>

      {sortedInterviews.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mt-8">
          <Card padding="lg" className="text-center py-16">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
              <Mic className="w-8 h-8 text-slate-400" />
            </div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-2">No Interviews Yet</h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Start your first mock interview to build your history.</p>
          </Card>
        </motion.div>
      ) : (
        <div className="mt-6 space-y-4">
          {sortedInterviews.map((interview, i) => (
            <motion.div
              key={interview.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card hover padding="md">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      interview.status === 'completed' || interview.status === 'evaluated'
                        ? 'bg-emerald-50'
                        : interview.status === 'in-progress'
                        ? 'bg-amber-50'
                        : 'bg-slate-50'
                    }`}>
                      <Mic className={`w-6 h-6 ${
                        interview.status === 'completed' || interview.status === 'evaluated'
                          ? 'text-emerald-500'
                          : interview.status === 'in-progress'
                          ? 'text-amber-500'
                          : 'text-slate-400'
                      }`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-slate-800 dark:text-slate-100 capitalize">{interview.type}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          interview.status === 'completed' || interview.status === 'evaluated'
                            ? 'bg-emerald-50 text-emerald-700'
                            : interview.status === 'in-progress'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}>
                          {interview.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(interview.startedAt).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(interview.startedAt).toLocaleTimeString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <Target className="w-3 h-3" />
                          {interview.rounds.length} round{interview.rounds.length > 1 ? 's' : ''}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    {interview.overallScore && (
                      <div className="text-center">
                        <p className="text-lg font-bold text-violet-600">{interview.overallScore.toFixed(1)}</p>
                        <p className="text-[10px] text-slate-400">Score</p>
                      </div>
                    )}
                    <ChevronRight className="w-5 h-5 text-slate-300" />
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
