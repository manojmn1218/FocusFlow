export interface UserSurvey {
  bio: string;
  phone: string;
  occupation: string;
  location: string;
  website: string;
  dateOfBirth: string;
  interests: string[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'user';
  createdAt: string;
  surveyCompleted?: boolean;
  survey?: UserSurvey;
}

export type Priority = 'high' | 'medium' | 'low';
export type Category = 'work' | 'personal' | 'study' | 'health';
export type TaskFilter = 'all' | 'active' | 'completed';
export type SortOption = 'priority' | 'date' | 'name' | 'dueDate';

export interface Subtask {
  id: string;
  text: string;
  completed: boolean;
}

export type Recurrence = 'none' | 'daily' | 'weekly' | 'monthly';

export interface Task {
  id: string;
  text: string;
  completed: boolean;
  priority: Priority;
  category: Category;
  dueDate: string | null;
  createdAt: string;
  userId: string;
  subtasks: Subtask[];
  notes: string;
  tags: string[];
  recurrence?: Recurrence;
  kanbanStatus?: 'todo' | 'inprogress' | 'done';
}

export interface Note {
  id: string;
  title: string;
  body: string;
  color: NoteColor;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  userId: string;
}

export type NoteColor =
  | 'default'
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'purple'
  | 'pink';

export interface PomodoroSettings {
  workDuration: number; // minutes
  shortBreak: number;
  longBreak: number;
  longBreakInterval: number; // after how many work sessions
}

export interface DailyLog {
  date: string;
  completed: number;
  total: number;
}

export interface Habit {
  id: string;
  name: string;
  emoji: string;
  color: string;
  completedDates: string[];
  createdAt: string;
  userId: string;
}

