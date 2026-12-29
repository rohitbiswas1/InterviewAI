import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Button from '../components/ui/Button';
import TiltCard from '../components/ui/TiltCard';
import Hero3D from '../components/ui/Hero3D';
import { 
  Sparkles, Mic, Target, BarChart3, Brain, 
  FileText, ArrowRight, Shield
} from 'lucide-react';

const features = [
  {
    icon: <FileText className="w-5 h-5" />,
    title: 'Resume Parser',
    description: 'AI extracts skills, experience, and education from your resume automatically.',
    color: 'from-blue-500 to-cyan-500',
  },
  {
    icon: <Target className="w-5 h-5" />,
    title: 'ATS Score Checker',
    description: 'See how well your resume matches job descriptions with detailed scoring.',
    color: 'from-emerald-500 to-teal-500',
  },
  {
    icon: <Mic className="w-5 h-5" />,
    title: 'Mock Interviews',
    description: 'Practice with AI that asks personalized questions based on your profile.',
    color: 'from-violet-500 to-purple-500',
  },
  {
    icon: <Brain className="w-5 h-5" />,
    title: 'AI Career Coach',
    description: 'Get personalized learning roadmaps and career guidance.',
    color: 'from-pink-500 to-rose-500',
  },
  {
    icon: <BarChart3 className="w-5 h-5" />,
    title: 'Analytics Dashboard',
    description: 'Track progress, identify strengths, and improve weak areas.',
    color: 'from-orange-500 to-amber-500',
  },
  {
    icon: <Shield className="w-5 h-5" />,
    title: 'Real-time Feedback',
    description: 'Get instant evaluation on technical accuracy, communication, and confidence.',
    color: 'from-indigo-500 to-blue-500',
  },
];



const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 28, rotateX: 10 },
  visible: {
    opacity: 1,
    y: 0,
    rotateX: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const },
  },
};

export default function Landing() {
  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-100 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-200">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-slate-800 dark:text-slate-100 text-lg">InterviewAI</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/auth">
              <Button variant="ghost" size="sm">Sign In</Button>
            </Link>
            <Link to="/auth">
              <Button size="sm" icon={<ArrowRight className="w-4 h-4" />}>Get Started</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-gradient-to-br from-violet-100/40 via-transparent to-indigo-100/40 rounded-full blur-3xl" />
        {/* Parallax glow orbs (drift gently; static for reduced motion) */}
        <div aria-hidden="true" className="orb w-72 h-72 sm:w-96 sm:h-96 -left-24 top-24 bg-violet-500/25 dark:bg-violet-500/20" />
        <div aria-hidden="true" className="orb orb-slow w-64 h-64 sm:w-80 sm:h-80 -right-20 top-64 bg-fuchsia-500/20 dark:bg-fuchsia-500/15" />
        <div aria-hidden="true" className="orb w-56 h-56 left-1/3 -bottom-16 bg-indigo-500/20 dark:bg-indigo-500/15" />
        <a
          href="https://github.com/rohitbiswas1"
          target="_blank"
          rel="noreferrer"
          className="fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-3 py-2 text-sm font-semibold text-slate-700 shadow-xl shadow-slate-900/5 backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-200"
        >
          <img
            src="https://github.com/rohitbiswas1.png"
            alt="Rohit Biswas GitHub avatar"
            className="w-8 h-8 rounded-full ring-1 ring-slate-200 dark:ring-slate-700"
          />
          Built by @rohitbiswas1
        </a>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-3xl mx-auto"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-violet-50 dark:bg-violet-900/30 border border-violet-200 dark:border-violet-800 text-sm text-violet-700 dark:text-violet-300 font-medium mb-8">
              <Sparkles className="w-4 h-4" />
              Powered by Google Gemini AI
            </div>
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
              Ace Your Next
              <span className="text-gradient block">Interview with AI</span>
            </h1>
            <p className="text-lg sm:text-xl text-slate-500 dark:text-slate-400 mt-6 max-w-2xl mx-auto leading-relaxed">
              Upload your resume, analyze job descriptions, and practice with our AI-powered mock interview engine. 
              Get instant feedback and improve your chances of landing your dream job.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10">
              <Link to="/auth">
                <Button size="lg" icon={<ArrowRight className="w-5 h-5" />}>
                  Start Practicing Free
                </Button>
              </Link>
              <Link to="/auth">
                <Button variant="outline" size="lg">
                  See How It Works
                </Button>
              </Link>
            </div>
          </motion.div>

          {/* Floating 3D glass visual (auto-float on mobile, pointer parallax on PC) */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            <Hero3D />
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-800 dark:text-slate-100">
              Everything You Need to <span className="text-gradient">Succeed</span>
            </h2>
            <p className="text-slate-500 dark:text-slate-400 mt-4 max-w-2xl mx-auto">
              Comprehensive tools to prepare you for any interview at any company
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {features.map((feature) => (
              <motion.div key={feature.title} variants={itemVariants} style={{ transformPerspective: 900 }}>
                <TiltCard className="rounded-2xl">
                  <div className="group h-full p-6 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-violet-200 dark:hover:border-violet-700 hover:shadow-xl hover:shadow-violet-50 dark:hover:shadow-violet-900/20 transition-shadow duration-300 bg-white dark:bg-slate-800">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center text-white mb-4 group-hover:scale-110 group-hover:-translate-y-0.5 transition-transform duration-300`}>
                      {feature.icon}
                    </div>
                    <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-2">{feature.title}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{feature.description}</p>
                  </div>
                </TiltCard>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-slate-50 dark:bg-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-800 dark:text-slate-100">
              How It <span className="text-gradient">Works</span>
            </h2>
          </div>
          <div className="grid sm:grid-cols-3 gap-8 max-w-3xl mx-auto">
            {[
              { step: '01', title: 'Upload Resume', desc: 'Upload your PDF/DOCX resume. AI extracts your skills and experience automatically.' },
              { step: '02', title: 'Add Job Description', desc: 'Paste any job description. AI analyzes required skills and keywords.' },
              { step: '03', title: 'Practice & Improve', desc: 'Take AI mock interviews, get scored, and track your improvement over time.' },
            ].map((item, i) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="text-center"
              >
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white flex items-center justify-center text-2xl font-bold mx-auto mb-4 shadow-lg shadow-indigo-200">
                  {item.step}
                </div>
                <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-2">{item.title}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-gradient-to-br from-violet-600 to-indigo-700 rounded-3xl p-12 sm:p-16 shadow-2xl shadow-indigo-200/50"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Ready to Land Your Dream Job?
            </h2>
            <p className="text-violet-200 text-lg mb-8 max-w-lg mx-auto">
              Upload your resume, match it against a job description, and practice with AI mock interviews before the real thing.
            </p>
            <Link to="/auth">
              <Button size="lg" className="bg-white text-violet-700 hover:bg-slate-100 shadow-xl">
                Get Started Free
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 dark:border-slate-800 py-8 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Sparkles className="w-4 h-4 text-violet-500" />
            InterviewAI © {new Date().getFullYear()}
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-6 text-sm text-slate-400">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-300">
              <img
                src="https://github.com/rohitbiswas1.png"
                alt="Rohit Biswas GitHub avatar"
                className="w-8 h-8 rounded-full ring-1 ring-slate-200 dark:ring-slate-700"
              />
              <a
                href="https://github.com/rohitbiswas1"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-slate-700 dark:text-slate-100"
              >
                Made by Rohit Biswas
              </a>
            </div>
            <div className="flex items-center gap-6 text-sm text-slate-400">
              <span>Privacy Policy</span>
              <span>Terms of Service</span>
              <span>Contact</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
