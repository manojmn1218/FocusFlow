import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

type Mode = 'login' | 'signup';

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { login, signup } = useAuth();
  const navigate = useNavigate();

  const validate = () => {
    const errs: Record<string, string> = {};
    if (mode === 'signup' && !name.trim()) errs.name = 'Name is required';
    if (!email.trim()) errs.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(email)) errs.email = 'Invalid email format';
    if (!password) errs.password = 'Password is required';
    else if (password.length < 4) errs.password = 'Password must be at least 4 characters';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    if (mode === 'login') {
      const res = await login(email.trim(), password);
      if (res.success) {
        toast.success('Welcome back! 👋');
        navigate('/dashboard');
      } else {
        toast.error(res.message);
      }
    } else {
      const res = await signup(name.trim(), email.trim(), password);
      if (res.success) {
        toast.success('Account created! Let\'s set up your profile 🎉');
        navigate('/dashboard');
      } else {
        toast.error(res.message);
      }
    }
  };

  const switchMode = () => {
    setMode((m) => (m === 'login' ? 'signup' : 'login'));
    setErrors({});
  };

  return (
    <div className="auth-page">
      {/* Decorative blobs */}
      <div className="auth-page__blob auth-page__blob--1" />
      <div className="auth-page__blob auth-page__blob--2" />

      <Link to="/" className="auth-page__back">
        <ArrowLeft size={18} /> Back
      </Link>

      <motion.div
        className="auth-card"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="auth-card__header">
          <img src="/logo.png" alt="FocusFlow" width={44} height={44} />
          <AnimatePresence mode="wait">
            <motion.h2
              key={mode}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
            >
              {mode === 'login' ? 'Welcome Back' : 'Create Account'}
            </motion.h2>
          </AnimatePresence>
          <p className="auth-card__subtitle">
            {mode === 'login'
              ? 'Sign in to continue your flow'
              : 'Join FocusFlow and boost your productivity'}
          </p>
        </div>

        <form className="auth-card__form" onSubmit={handleSubmit} noValidate>
          <AnimatePresence>
            {mode === 'signup' && (
              <motion.div
                className="auth-card__field"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                <label htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  type="text"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                {errors.name && <span className="auth-card__error">{errors.name}</span>}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="auth-card__field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {errors.email && <span className="auth-card__error">{errors.email}</span>}
          </div>

          <div className="auth-card__field">
            <label htmlFor="auth-pw">Password</label>
            <div className="auth-card__pw-wrap">
              <input
                id="auth-pw"
                type={showPw ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="auth-card__pw-toggle"
                onClick={() => setShowPw((s) => !s)}
                tabIndex={-1}
              >
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && <span className="auth-card__error">{errors.password}</span>}
          </div>

          <motion.button
            className="auth-card__submit"
            type="submit"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </motion.button>
        </form>

        <p className="auth-card__switch">
          {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
          <button onClick={switchMode}>
            {mode === 'login' ? 'Sign Up' : 'Sign In'}
          </button>
        </p>
      </motion.div>
    </div>
  );
}