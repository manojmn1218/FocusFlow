import { motion } from 'framer-motion';
import { ClipboardList, StickyNote, Heart, Inbox, CalendarX } from 'lucide-react';
import type { ReactNode } from 'react';

type EmptyType = 'tasks' | 'notes' | 'habits' | 'search' | 'calendar';

const configs: Record<EmptyType, { icon: ReactNode; title: string; desc: string }> = {
  tasks: { icon: <ClipboardList size={40} />, title: 'No tasks yet', desc: 'Create your first task and start being productive! ✨' },
  notes: { icon: <StickyNote size={40} />, title: 'No notes yet', desc: 'Capture your thoughts — create a new note! 📝' },
  habits: { icon: <Heart size={40} />, title: 'No habits yet', desc: 'Start building routines — create your first habit! 🌱' },
  search: { icon: <Inbox size={40} />, title: 'No results found', desc: 'Try a different search term or filter' },
  calendar: { icon: <CalendarX size={40} />, title: 'No tasks this day', desc: 'Enjoy the free time, or add a task! 🎉' },
};

export default function EmptyState({ type }: { type: EmptyType }) {
  const config = configs[type];

  return (
    <motion.div
      className="empty-state"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="empty-state__icon">{config.icon}</div>
      <h4 className="empty-state__title">{config.title}</h4>
      <p className="empty-state__desc">{config.desc}</p>
    </motion.div>
  );
}
