import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle,
  BarChart3,
  Zap,
  ArrowRight,
  Calendar,
  Timer,
  StickyNote,
  Star,
  TrendingUp,
} from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import { useEffect, useState } from 'react';

const features = [
  {
    icon: <CheckCircle size={28} />,
    title: 'Smart Tasks',
    desc: 'Priorities, categories, subtasks, tags, and inline editing for total control.',
  },
  {
    icon: <Zap size={28} />,
    title: 'Daily Focus',
    desc: 'Real-time stats, streak tracking, and motivational quotes every day.',
  },
  {
    icon: <BarChart3 size={28} />,
    title: 'Analytics',
    desc: 'Weekly charts, category breakdowns, and productivity insights.',
  },
  {
    icon: <Calendar size={28} />,
    title: 'Calendar View',
    desc: 'Visualize tasks by due date on a beautiful monthly calendar.',
  },
  {
    icon: <Timer size={28} />,
    title: 'Pomodoro Timer',
    desc: 'Stay focused with customizable work/break cycles and audio alerts.',
  },
  {
    icon: <StickyNote size={28} />,
    title: 'Quick Notes',
    desc: 'Color-coded note cards with pin, search, and full editing.',
  },
];

const testimonials = [
  { name: 'Sarah K.', role: 'Product Designer', text: 'FocusFlow transformed how I manage my daily workflow. The Pomodoro integration is a game-changer!', avatar: 'SK' },
  { name: 'James R.', role: 'Software Engineer', text: 'Finally a task app that looks beautiful AND works perfectly. The analytics keep me motivated.', avatar: 'JR' },
  { name: 'Priya M.', role: 'Freelancer', text: 'I love the habit tracker and calendar views. My productivity has skyrocketed!', avatar: 'PM' },
];

const stats = [
  { value: 10000, suffix: '+', label: 'Tasks Completed' },
  { value: 500, suffix: '+', label: 'Happy Users' },
  { value: 99, suffix: '%', label: 'Uptime' },
  { value: 4.9, suffix: '★', label: 'Rating' },
];

function AnimatedCounter({ target, suffix }: { target: number; suffix: string }) {
  const [count, setCount] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!started) return;
    let current = 0;
    const isDecimal = target % 1 !== 0;
    const steps = 60;
    const increment = target / steps;
    const timer = setInterval(() => {
      current += increment;
      if (current >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(isDecimal ? Math.round(current * 10) / 10 : Math.floor(current));
      }
    }, 20);
    return () => clearInterval(timer);
  }, [started, target]);

  return (
    <motion.span
      onViewportEnter={() => setStarted(true)}
      viewport={{ once: true }}
    >
      {count}{suffix}
    </motion.span>
  );
}

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

export default function LandingPage() {
  return (
    <div className="landing">
      {/* Floating blobs */}
      <div className="landing__blob landing__blob--1" />
      <div className="landing__blob landing__blob--2" />
      <div className="landing__blob landing__blob--3" />
      <div className="landing__blob landing__blob--4" />

      {/* Nav */}
      <motion.nav
        className="landing__nav"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="landing__logo">
          <img src="/logo.png" alt="FocusFlow" width={36} height={36} />
          <span>FocusFlow</span>
        </div>
        <div className="landing__nav-right">
          <ThemeToggle />
          <Link to="/login" className="landing__nav-btn">
            Open App <ArrowRight size={16} />
          </Link>
        </div>
      </motion.nav>

      {/* Hero */}
      <motion.section
        className="landing__hero"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.2 }}
      >
        <motion.div
          className="landing__hero-box"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <div className="landing__badge">
            <Star size={14} /> <span>Trusted by 500+ users</span>
          </div>
          <h1>
            Stay Focused.<br />
            <span className="landing__gradient-text landing__animated-gradient">Get Things Done.</span>
          </h1>
          <p>
            FocusFlow helps you manage tasks, track habits, stay focused with Pomodoro,
            and build productive routines — all in one beautifully crafted place.
          </p>
          <div className="landing__cta-group">
            <Link to="/login" className="landing__cta">
              Get Started Free <ArrowRight size={18} />
            </Link>
            <a href="#features" className="landing__cta landing__cta--secondary">
              See Features
            </a>
          </div>
        </motion.div>
      </motion.section>

      {/* Live Stats */}
      <motion.section
        className="landing__stats"
        variants={stagger}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.3 }}
      >
        {stats.map((s) => (
          <motion.div key={s.label} className="landing__stat" variants={fadeUp}>
            <span className="landing__stat-value">
              <AnimatedCounter target={s.value} suffix={s.suffix} />
            </span>
            <span className="landing__stat-label">{s.label}</span>
          </motion.div>
        ))}
      </motion.section>

      {/* Features */}
      <motion.section
        className="landing__features"
        id="features"
        variants={stagger}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.15 }}
      >
        <motion.div className="landing__section-header" variants={fadeUp}>
          <h2>Everything You Need to <span className="landing__gradient-text">Stay Productive</span></h2>
          <p>Powerful tools wrapped in a beautiful, intuitive interface</p>
        </motion.div>
        <div className="landing__features-grid">
          {features.map((f) => (
            <motion.div className="landing__feature" key={f.title} variants={fadeUp}>
              <div className="landing__feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Testimonials */}
      <motion.section
        className="landing__testimonials"
        variants={stagger}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.3 }}
      >
        <motion.div className="landing__section-header" variants={fadeUp}>
          <h2>Loved by <span className="landing__gradient-text">Productive People</span></h2>
          <p>See what our users have to say</p>
        </motion.div>
        <div className="landing__testimonials-grid">
          {testimonials.map((t) => (
            <motion.div className="landing__testimonial" key={t.name} variants={fadeUp}>
              <div className="landing__testimonial-stars">
                {Array(5).fill(0).map((_, i) => <Star key={i} size={14} fill="currentColor" />)}
              </div>
              <p className="landing__testimonial-text">"{t.text}"</p>
              <div className="landing__testimonial-author">
                <div className="landing__testimonial-avatar">{t.avatar}</div>
                <div>
                  <strong>{t.name}</strong>
                  <span>{t.role}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* CTA Banner */}
      <motion.section
        className="landing__cta-banner"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
      >
        <div className="landing__cta-banner-inner">
          <TrendingUp size={32} />
          <h2>Ready to Boost Your Productivity?</h2>
          <p>Join thousands of users who've transformed their work habits with FocusFlow.</p>
          <Link to="/login" className="landing__cta">
            Start Now — It's Free <ArrowRight size={18} />
          </Link>
        </div>
      </motion.section>

      {/* Footer */}
      <footer className="landing__footer">
        <div className="landing__footer-inner">
          <div className="landing__footer-brand">
            <img src="/logo.png" alt="FocusFlow" width={28} height={28} />
            <span>FocusFlow</span>
          </div>
          <p>© {new Date().getFullYear()} FocusFlow — Built with ❤️ and React</p>
        </div>
      </footer>
    </div>
  );
}
