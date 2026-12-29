import { type ReactNode } from 'react';
import { motion } from 'framer-motion';

interface CardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  animate?: boolean;
  delay?: number;
}

const paddings = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
};

export default function Card({
  children,
  className = '',
  hover = false,
  padding = 'md',
  animate = false,
  delay = 0,
}: CardProps) {
  const Component = animate ? motion.div : 'div';
  const motionProps = animate ? {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, delay },
  } : {};

  return (
    <Component
      className={`bg-white dark:bg-white/[0.06] dark:backdrop-blur-xl rounded-2xl border border-slate-100 dark:border-white/10 dark:shadow-[0_8px_32px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.08)] 
        ${hover ? 'hover:shadow-xl hover:border-violet-200 dark:hover:border-violet-400/50 dark:hover:bg-white/[0.09] dark:hover:shadow-[0_12px_40px_rgba(124,58,237,0.25),inset_0_1px_0_rgba(255,255,255,0.12)] transition-all duration-300 cursor-pointer' : 'shadow-sm'} 
        ${paddings[padding]} ${className}`}
      {...motionProps}
    >
      {children}
    </Component>
  );
}
