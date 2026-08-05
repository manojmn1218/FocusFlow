import { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, RotateCcw, Coffee, Brain, Settings } from 'lucide-react';
import toast from 'react-hot-toast';
import { useDataContext } from '../context/DataContext';
import Sidebar from '../components/Sidebar';

type TimerMode = 'work' | 'shortBreak' | 'longBreak';

const MODE_INFO: Record<TimerMode, { label: string; icon: React.ReactNode; color: string }> = {
  work: { label: 'Focus Time', icon: <Brain size={24} />, color: 'var(--accent)' },
  shortBreak: { label: 'Short Break', icon: <Coffee size={24} />, color: '#22c55e' },
  longBreak: { label: 'Long Break', icon: <Coffee size={24} />, color: '#3b82f6' },
};

export default function PomodoroPage() {
  const { pomodoroSettings: settings, updatePomodoroSettings } = useDataContext();
  const [mode, setMode] = useState<TimerMode>('work');
  const [timeLeft, setTimeLeft] = useState(settings.workDuration * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [sessions, setSessions] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [tempSettings, setTempSettings] = useState(settings);
  const intervalRef = useRef<number | null>(null);
  const audioRef = useRef<AudioContext | null>(null);

  const playSound = useCallback(() => {
    try {
      const ctx = audioRef.current || new AudioContext();
      audioRef.current = ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 800;
      gain.gain.value = 0.3;
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
      setTimeout(() => {
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.frequency.value = 1000;
        gain2.gain.value = 0.3;
        osc2.start();
        osc2.stop(ctx.currentTime + 0.5);
      }, 400);
    } catch {
      // Audio not available
    }
  }, []);

  const switchMode = useCallback((newMode: TimerMode) => {
    setMode(newMode);
    setIsRunning(false);
    switch (newMode) {
      case 'work': setTimeLeft(settings.workDuration * 60); break;
      case 'shortBreak': setTimeLeft(settings.shortBreak * 60); break;
      case 'longBreak': setTimeLeft(settings.longBreak * 60); break;
    }
  }, [settings]);

  const handleTimerEnd = useCallback(() => {
    if (mode === 'work') {
      const newSessions = sessions + 1;
      setSessions(newSessions);
      if (newSessions % settings.longBreakInterval === 0) {
        toast.success('Great work! Time for a long break 🎉');
        switchMode('longBreak');
      } else {
        toast.success('Focus session complete! Take a short break ☕');
        switchMode('shortBreak');
      }
    } else {
      toast('Break over! Ready to focus? 💪');
      switchMode('work');
    }
  }, [mode, sessions, settings, switchMode]);

  // Sync with context settings when loaded
  useEffect(() => {
    const t = setTimeout(() => {
      setTempSettings(settings);
      if (!isRunning) {
        switch (mode) {
          case 'work': setTimeLeft(settings.workDuration * 60); break;
          case 'shortBreak': setTimeLeft(settings.shortBreak * 60); break;
          case 'longBreak': setTimeLeft(settings.longBreak * 60); break;
        }
      }
    }, 0);
    return () => clearTimeout(t);
  }, [settings, mode, isRunning]);

  const totalTime = useCallback(() => {
    switch (mode) {
      case 'work': return settings.workDuration * 60;
      case 'shortBreak': return settings.shortBreak * 60;
      case 'longBreak': return settings.longBreak * 60;
    }
  }, [mode, settings]);

  // Timer logic
  useEffect(() => {
    if (isRunning) {
      intervalRef.current = window.setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setIsRunning(false);
            playSound();
            handleTimerEnd();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, playSound, handleTimerEnd]);

  const reset = () => {
    setIsRunning(false);
    setTimeLeft(totalTime());
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const progress = 1 - timeLeft / totalTime();

  // SVG circle
  const radius = 120;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progress);

  const saveSettings = () => {
    updatePomodoroSettings(tempSettings);
    setShowSettings(false);
    setIsRunning(false);
    toast.success('Timer settings updated');
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="dashboard">
        <motion.div initial={{ opacity: 0, y: -15 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="dashboard__title">Pomodoro Timer</h1>
          <p className="dashboard__greeting">Stay focused with timed sessions</p>
        </motion.div>

        {/* Mode Tabs */}
        <div className="pomo__tabs">
          {(['work', 'shortBreak', 'longBreak'] as TimerMode[]).map((m) => (
            <button
              key={m}
              className={`pomo__tab ${mode === m ? 'pomo__tab--active' : ''}`}
              onClick={() => switchMode(m)}
              style={mode === m ? { borderColor: MODE_INFO[m].color } : {}}
            >
              {MODE_INFO[m].icon}
              <span>{MODE_INFO[m].label}</span>
            </button>
          ))}
        </div>

        {/* Timer Circle */}
        <motion.div
          className="pomo__timer-area"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.15 }}
        >
          <div className="pomo__circle-wrap">
            <svg viewBox="0 0 260 260" className="pomo__circle-svg">
              <circle
                cx="130" cy="130" r={radius}
                fill="none"
                stroke="var(--border)"
                strokeWidth="6"
              />
              <motion.circle
                cx="130" cy="130" r={radius}
                fill="none"
                stroke={MODE_INFO[mode].color}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                transform="rotate(-90 130 130)"
                initial={false}
                animate={{ strokeDashoffset: strokeOffset }}
                transition={{ duration: 0.3 }}
              />
            </svg>
            <div className="pomo__time-display">
              <span className="pomo__time">
                {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
              </span>
              <span className="pomo__mode-label" style={{ color: MODE_INFO[mode].color }}>
                {MODE_INFO[mode].label}
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="pomo__controls">
            <motion.button
              className="pomo__btn pomo__btn--secondary"
              onClick={reset}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              title="Reset"
            >
              <RotateCcw size={22} />
            </motion.button>
            <motion.button
              className="pomo__btn pomo__btn--primary"
              onClick={() => setIsRunning((r) => !r)}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              style={{ background: MODE_INFO[mode].color }}
            >
              {isRunning ? <Pause size={28} /> : <Play size={28} />}
            </motion.button>
            <motion.button
              className="pomo__btn pomo__btn--secondary"
              onClick={() => {
                setTempSettings(settings);
                setShowSettings((s) => !s);
              }}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              title="Settings"
            >
              <Settings size={22} />
            </motion.button>
          </div>

          {/* Session Counter */}
          <div className="pomo__sessions">
            <span>Sessions completed: <strong>{sessions}</strong></span>
          </div>
        </motion.div>

        {/* Settings Panel */}
        {showSettings && (
          <motion.div
            className="pomo__settings"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h3>Timer Settings</h3>
            <div className="pomo__settings-grid">
              <div className="pomo__setting-field">
                <label>Focus (min)</label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={tempSettings.workDuration}
                  onChange={(e) =>
                    setTempSettings({ ...tempSettings, workDuration: Number(e.target.value) || 1 })
                  }
                />
              </div>
              <div className="pomo__setting-field">
                <label>Short Break (min)</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={tempSettings.shortBreak}
                  onChange={(e) =>
                    setTempSettings({ ...tempSettings, shortBreak: Number(e.target.value) || 1 })
                  }
                />
              </div>
              <div className="pomo__setting-field">
                <label>Long Break (min)</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={tempSettings.longBreak}
                  onChange={(e) =>
                    setTempSettings({ ...tempSettings, longBreak: Number(e.target.value) || 1 })
                  }
                />
              </div>
              <div className="pomo__setting-field">
                <label>Long Break After</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={tempSettings.longBreakInterval}
                  onChange={(e) =>
                    setTempSettings({ ...tempSettings, longBreakInterval: Number(e.target.value) || 1 })
                  }
                />
              </div>
            </div>
            <div className="pomo__settings-actions">
              <button className="dashboard__submit-btn" onClick={saveSettings}>Save</button>
              <button className="notes__modal-cancel" onClick={() => setShowSettings(false)}>Cancel</button>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
