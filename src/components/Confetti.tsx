import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Particle {
  id: number;
  x: number;
  y: number;
  color: string;
  size: number;
  rotation: number;
  borderRadius: string;
  targetX: number;
  duration: number;
}

const COLORS = ['#e6401a', '#ff6b35', '#f59e0b', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899'];

export default function Confetti({ active }: { active: boolean }) {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    if (!active) {
      const t = setTimeout(() => setParticles([]), 0);
      return () => clearTimeout(t);
    }
    const newParticles: Particle[] = [];
    for (let i = 0; i < 50; i++) {
      newParticles.push({
        id: i,
        x: Math.random() * 100,
        y: -10 - Math.random() * 20,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        size: 6 + Math.random() * 8,
        rotation: Math.random() * 360,
        borderRadius: Math.random() > 0.5 ? '50%' : '2px',
        targetX: (Math.random() - 0.5) * 200,
        duration: 2.5 + Math.random(),
      });
    }
    const tInit = setTimeout(() => setParticles(newParticles), 0);
    const timer = setTimeout(() => setParticles([]), 3000);
    return () => {
      clearTimeout(tInit);
      clearTimeout(timer);
    };
  }, [active]);

  return (
    <div className="confetti-container">
      <AnimatePresence>
        {particles.map((p) => (
          <motion.div
            key={p.id}
            className="confetti-particle"
            style={{
              left: `${p.x}%`,
              width: p.size,
              height: p.size * 0.6,
              background: p.color,
              borderRadius: p.borderRadius,
            }}
            initial={{ y: `${p.y}vh`, opacity: 1, rotate: 0 }}
            animate={{
              y: '110vh',
              opacity: [1, 1, 0],
              rotate: p.rotation + 720,
              x: p.targetX,
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: p.duration, ease: 'easeIn' }}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
