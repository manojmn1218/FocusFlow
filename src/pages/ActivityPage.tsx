import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Plus,
  StickyNote,
  Heart,
  Clock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDataContext } from '../context/DataContext';
import Sidebar from '../components/Sidebar';
import EmptyState from '../components/EmptyState';

interface TimelineEvent {
  id: string;
  type: 'task_created' | 'task_completed' | 'note_created' | 'habit_created' | 'habit_checked';
  title: string;
  timestamp: string;
  icon: React.ReactNode;
  color: string;
}

export default function ActivityPage() {
  const { user } = useAuth();
  const { tasks, notes, habits } = useDataContext();

  const events = useMemo<TimelineEvent[]>(() => {
    const items: TimelineEvent[] = [];
    const uid = user?.id;
    if (!uid) return [];

    // Tasks
    tasks.filter((t) => t.userId === uid).forEach((t) => {
      items.push({
        id: `tc-${t.id}`,
        type: 'task_created',
        title: `Created task: "${t.text}"`,
        timestamp: t.createdAt,
        icon: <Plus size={14} />,
        color: '#3b82f6',
      });
      if (t.completed) {
        items.push({
          id: `td-${t.id}`,
          type: 'task_completed',
          title: `Completed task: "${t.text}"`,
          timestamp: t.createdAt, // approximate
          icon: <CheckCircle2 size={14} />,
          color: '#22c55e',
        });
      }
    });

    // Notes
    notes.filter((n) => n.userId === uid).forEach((n) => {
      items.push({
        id: `nc-${n.id}`,
        type: 'note_created',
        title: `Created note: "${n.title}"`,
        timestamp: n.createdAt,
        icon: <StickyNote size={14} />,
        color: '#f59e0b',
      });
    });

    // Habits
    habits.filter((h) => h.userId === uid).forEach((h) => {
      items.push({
        id: `hc-${h.id}`,
        type: 'habit_created',
        title: `Started habit: ${h.emoji} ${h.name}`,
        timestamp: h.createdAt,
        icon: <Heart size={14} />,
        color: '#ec4899',
      });
      h.completedDates.forEach((d) => {
        items.push({
          id: `hd-${h.id}-${d}`,
          type: 'habit_checked',
          title: `Checked habit: ${h.emoji} ${h.name}`,
          timestamp: new Date(d).toISOString(),
          icon: <CheckCircle2 size={14} />,
          color: '#8b5cf6',
        });
      });
    });

    // Sort newest first
    items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return items.slice(0, 50);
  }, [tasks, notes, habits, user]);

  // Group by date
  const grouped = useMemo(() => {
    const map = new Map<string, TimelineEvent[]>();
    events.forEach((e) => {
      const dateKey = new Date(e.timestamp).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
      const arr = map.get(dateKey) || [];
      arr.push(e);
      map.set(dateKey, arr);
    });
    return Array.from(map.entries());
  }, [events]);

  const formatTime = (ts: string) =>
    new Date(ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="dashboard">
        <motion.div initial={{ opacity: 0, y: -15 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="dashboard__title">Activity Timeline</h1>
          <p className="dashboard__greeting">Your productivity journey at a glance</p>
        </motion.div>

        <div className="timeline">
          {grouped.length === 0 && <EmptyState type="tasks" />}
          {grouped.map(([date, items]) => (
            <div key={date} className="timeline__group">
              <div className="timeline__date-label">{date}</div>
              <div className="timeline__events">
                {items.map((ev, i) => (
                  <motion.div
                    key={ev.id}
                    className="timeline__event"
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    <div className="timeline__event-dot" style={{ background: ev.color }}>
                      {ev.icon}
                    </div>
                    <div className="timeline__event-content">
                      <span className="timeline__event-title">{ev.title}</span>
                      <span className="timeline__event-time">
                        <Clock size={12} /> {formatTime(ev.timestamp)}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
