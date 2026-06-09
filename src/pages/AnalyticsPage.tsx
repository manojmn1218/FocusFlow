import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  Target,
  Calendar,
  Award,
} from 'lucide-react';
import { useDataContext } from '../context/DataContext';
import type { Category } from '../types';
import Sidebar from '../components/Sidebar';

const CATEGORY_COLORS: Record<Category, string> = {
  work: '#3b82f6',
  personal: '#8b5cf6',
  study: '#f59e0b',
  health: '#22c55e',
};

const CATEGORY_LABELS: Record<Category, string> = {
  work: '💼 Work',
  personal: '🏠 Personal',
  study: '📚 Study',
  health: '💪 Health',
};

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getLast7Days(): string[] {
  const days: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

export default function AnalyticsPage() {
  const { tasks: userTasks } = useDataContext();

  // Weekly data
  const last7 = useMemo(() => getLast7Days(), []);
  const weeklyData = useMemo(() => {
    return last7.map((dateStr) => {
      const dayTasks = userTasks.filter(
        (t) => t.createdAt.slice(0, 10) === dateStr
      );
      return {
        date: dateStr,
        dayName: DAY_NAMES[new Date(dateStr).getDay()],
        total: dayTasks.length,
        completed: dayTasks.filter((t) => t.completed).length,
      };
    });
  }, [last7, userTasks]);

  const maxDayTotal = Math.max(...weeklyData.map((d) => d.total), 1);

  // Category breakdown
  const categoryData = useMemo(() => {
    const cats: Category[] = ['work', 'personal', 'study', 'health'];
    return cats.map((cat) => ({
      category: cat,
      count: userTasks.filter((t) => t.category === cat).length,
    }));
  }, [userTasks]);

  const totalCatTasks = categoryData.reduce((s, c) => s + c.count, 0) || 1;

  // Stats
  const stats = useMemo(() => {
    const total = userTasks.length;
    const completed = userTasks.filter((t) => t.completed).length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    // Most productive day
    const dayCounts: Record<string, number> = {};
    userTasks.filter((t) => t.completed).forEach((t) => {
      const day = DAY_NAMES[new Date(t.createdAt).getDay()];
      dayCounts[day] = (dayCounts[day] || 0) + 1;
    });
    const bestDay =
      Object.entries(dayCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';

    // Avg per day
    const daysWithTasks = new Set(userTasks.map((t) => t.createdAt.slice(0, 10))).size || 1;
    const avgPerDay = (total / daysWithTasks).toFixed(1);

    // Overdue
    const now = new Date().toISOString().slice(0, 10);
    const overdue = userTasks.filter(
      (t) => t.dueDate && !t.completed && t.dueDate < now
    ).length;

    return { total, completed, rate, bestDay, avgPerDay, overdue };
  }, [userTasks]);

  // SVG donut
  const donutSegments = useMemo(() => {
    let offset = 0;
    const circumference = 2 * Math.PI * 60; // r=60
    return categoryData.map((cd) => {
      const pct = cd.count / totalCatTasks;
      const length = pct * circumference;
      const segment = { ...cd, offset, length, pct };
      offset += length;
      return segment;
    });
  }, [categoryData, totalCatTasks]);

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="dashboard">
        <motion.div
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="dashboard__title">Analytics</h1>
          <p className="dashboard__greeting">Your productivity at a glance</p>
        </motion.div>

        {/* Quick Stats */}
        <div className="analytics__quick-stats">
          {[
            { icon: <Target size={20} />, label: 'Completion Rate', value: `${stats.rate}%`, color: '#22c55e' },
            { icon: <TrendingUp size={20} />, label: 'Avg Tasks/Day', value: stats.avgPerDay, color: '#3b82f6' },
            { icon: <Calendar size={20} />, label: 'Best Day', value: stats.bestDay, color: '#f59e0b' },
            { icon: <Award size={20} />, label: 'Overdue', value: String(stats.overdue), color: '#ef4444' },
          ].map((s, i) => (
            <motion.div
              key={s.label}
              className="analytics__mini-stat"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <div className="analytics__mini-icon" style={{ background: s.color }}>
                {s.icon}
              </div>
              <div>
                <div className="analytics__mini-value">{s.value}</div>
                <div className="analytics__mini-label">{s.label}</div>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="analytics__charts">
          {/* Weekly Bar Chart */}
          <motion.div
            className="analytics__chart-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <h3>Weekly Activity</h3>
            <div className="analytics__bar-chart">
              {weeklyData.map((d, i) => (
                <div className="analytics__bar-col" key={d.date}>
                  <div className="analytics__bar-container">
                    <motion.div
                      className="analytics__bar analytics__bar--total"
                      initial={{ height: 0 }}
                      animate={{
                        height: `${(d.total / maxDayTotal) * 100}%`,
                      }}
                      transition={{ delay: 0.3 + i * 0.05, duration: 0.4 }}
                    />
                    <motion.div
                      className="analytics__bar analytics__bar--done"
                      initial={{ height: 0 }}
                      animate={{
                        height: `${(d.completed / maxDayTotal) * 100}%`,
                      }}
                      transition={{ delay: 0.4 + i * 0.05, duration: 0.4 }}
                    />
                  </div>
                  <span className="analytics__bar-label">{d.dayName}</span>
                  <span className="analytics__bar-count">
                    {d.completed}/{d.total}
                  </span>
                </div>
              ))}
            </div>
            <div className="analytics__legend">
              <span><span className="analytics__legend-dot analytics__legend-dot--total" /> Total</span>
              <span><span className="analytics__legend-dot analytics__legend-dot--done" /> Completed</span>
            </div>
          </motion.div>

          {/* Category Donut */}
          <motion.div
            className="analytics__chart-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
          >
            <h3>By Category</h3>
            <div className="analytics__donut-area">
              <svg viewBox="0 0 140 140" className="analytics__donut-svg">
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.category}
                    cx="70"
                    cy="70"
                    r="60"
                    fill="none"
                    stroke={CATEGORY_COLORS[seg.category]}
                    strokeWidth="16"
                    strokeDasharray={`${seg.length} ${2 * Math.PI * 60 - seg.length}`}
                    strokeDashoffset={-seg.offset}
                    strokeLinecap="round"
                    transform="rotate(-90 70 70)"
                  />
                ))}
                <text
                  x="70"
                  y="66"
                  textAnchor="middle"
                  className="analytics__donut-center-number"
                >
                  {stats.total}
                </text>
                <text
                  x="70"
                  y="82"
                  textAnchor="middle"
                  className="analytics__donut-center-label"
                >
                  total
                </text>
              </svg>
              <div className="analytics__cat-list">
                {categoryData.map((cd) => (
                  <div className="analytics__cat-row" key={cd.category}>
                    <span
                      className="analytics__cat-dot"
                      style={{ background: CATEGORY_COLORS[cd.category] }}
                    />
                    <span className="analytics__cat-name">
                      {CATEGORY_LABELS[cd.category]}
                    </span>
                    <span className="analytics__cat-count">{cd.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
