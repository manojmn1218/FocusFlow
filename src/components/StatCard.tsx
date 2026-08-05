import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

interface Props {
  label: string;
  value: number;
  icon: ReactNode;
  color: string;
}

export default function StatCard({ label, value, icon, color }: Props) {
  const [displayed, setDisplayed] = useState(0);

  useEffect(() => {
    if (value === 0) {
      const t = setTimeout(() => setDisplayed(0), 0);
      return () => clearTimeout(t);
    }
    let start = 0;
    const duration = 600;
    const step = Math.ceil(value / (duration / 16));
    const timer = setInterval(() => {
      start += step;
      if (start >= value) {
        setDisplayed(value);
        clearInterval(timer);
      } else {
        setDisplayed(start);
      }
    }, 16);
    return () => clearInterval(timer);
  }, [value]);

  return (
    <motion.div
      className="stat-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4, scale: 1.02 }}
      transition={{ duration: 0.3 }}
    >
      <div className="stat-card__icon" style={{ background: color }}>
        {icon}
      </div>
      <div className="stat-card__info">
        <span className="stat-card__value">{displayed}</span>
        <span className="stat-card__label">{label}</span>
      </div>
    </motion.div>
  );
}
