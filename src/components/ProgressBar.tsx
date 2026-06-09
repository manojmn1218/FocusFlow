import { motion } from 'framer-motion';

interface Props {
  percent: number;
}

export default function ProgressBar({ percent }: Props) {
  return (
    <div className="progress-section">
      <div className="progress-header">
        <span className="progress-label">Overall Progress</span>
        <span className="progress-percent">{Math.round(percent)}%</span>
      </div>
      <div className="progress-track">
        <motion.div
          className="progress-fill"
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}
