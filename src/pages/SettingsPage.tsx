import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Download,
  Upload,
  Trash2,
  Key,
  Info,
  AlertTriangle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';

import { useDataContext } from '../context/DataContext';

export default function SettingsPage() {
  const { user, changePassword, deleteAccount } = useAuth();
  const { tasks, notes, habits, bulkDelete: bulkDeleteTasks, deleteNote } = useDataContext();
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Change password
  const handleChangePw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw !== confirmPw) {
      toast.error('New passwords do not match');
      return;
    }
    const res = await changePassword(oldPw, newPw);
    if (res.success) {
      toast.success(res.message);
      setOldPw('');
      setNewPw('');
      setConfirmPw('');
    } else {
      toast.error(res.message);
    }
  };

  // Export all data
  const exportData = () => {
    const backup = { tasks, notes, habits };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `focusflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Data exported! 📦');
  };

  // Import data (Local fallback / not strictly required, but we can display a toast explaining backend storage)
  const importData = (e: React.ChangeEvent<HTMLInputElement>) => {
    toast.error('Database migration: imports must be handled server-side.');
    e.target.value = '';
  };

  // Clear all tasks
  const clearAllTasks = async () => {
    const ids = tasks.map((t) => t.id);
    if (ids.length === 0) {
      toast('No tasks to clear');
      return;
    }
    await bulkDeleteTasks(ids);
    toast.success('All tasks cleared');
  };

  // Clear all notes
  const clearAllNotes = async () => {
    if (notes.length === 0) {
      toast('No notes to clear');
      return;
    }
    await Promise.all(notes.map((n) => deleteNote(n.id)));
    toast.success('All notes cleared');
  };

  // Delete account
  const handleDeleteAccount = async () => {
    await deleteAccount();
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="dashboard">
        <motion.div initial={{ opacity: 0, y: -15 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="dashboard__title">Settings</h1>
          <p className="dashboard__greeting">Manage your account & data</p>
        </motion.div>

        <div className="settings__sections">
          {/* Change Password */}
          <motion.section
            className="settings__section"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <div className="settings__section-header">
              <Key size={20} />
              <h3>Change Password</h3>
            </div>
            <form className="settings__pw-form" onSubmit={handleChangePw}>
              <div className="profile__field">
                <label>Current Password</label>
                <input
                  type="password"
                  value={oldPw}
                  onChange={(e) => setOldPw(e.target.value)}
                  placeholder="••••••••"
                />
              </div>
              <div className="profile__field">
                <label>New Password</label>
                <input
                  type="password"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder="••••••••"
                />
              </div>
              <div className="profile__field">
                <label>Confirm New Password</label>
                <input
                  type="password"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  placeholder="••••••••"
                />
              </div>
              <motion.button
                type="submit"
                className="dashboard__submit-btn"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Key size={16} /> Update Password
              </motion.button>
            </form>
          </motion.section>

          {/* Data Management */}
          <motion.section
            className="settings__section"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="settings__section-header">
              <Download size={20} />
              <h3>Data Management</h3>
            </div>
            <div className="settings__data-grid">
              <button className="settings__data-btn" onClick={exportData}>
                <Download size={18} />
                <div>
                  <strong>Export Data</strong>
                  <span>Download all data as JSON</span>
                </div>
              </button>
              <button
                className="settings__data-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={18} />
                <div>
                  <strong>Import Data</strong>
                  <span>Restore from a JSON backup</span>
                </div>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                style={{ display: 'none' }}
                onChange={importData}
              />
              <button
                className="settings__data-btn settings__data-btn--warn"
                onClick={clearAllTasks}
              >
                <Trash2 size={18} />
                <div>
                  <strong>Clear All Tasks</strong>
                  <span>Remove all tasks permanently</span>
                </div>
              </button>
              <button
                className="settings__data-btn settings__data-btn--warn"
                onClick={clearAllNotes}
              >
                <Trash2 size={18} />
                <div>
                  <strong>Clear All Notes</strong>
                  <span>Remove all notes permanently</span>
                </div>
              </button>
            </div>
          </motion.section>

          {/* Danger Zone */}
          <motion.section
            className="settings__section settings__section--danger"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <div className="settings__section-header">
              <AlertTriangle size={20} />
              <h3>Danger Zone</h3>
            </div>
            {!showDeleteConfirm ? (
              <button
                className="settings__delete-btn"
                onClick={() => setShowDeleteConfirm(true)}
              >
                <Trash2 size={16} /> Delete My Account
              </button>
            ) : (
              <div className="settings__delete-confirm">
                <p>
                  <strong>Are you sure?</strong> This will permanently delete your account,
                  all tasks, and all notes. This cannot be undone.
                </p>
                <div className="settings__delete-actions">
                  <button className="settings__delete-btn" onClick={handleDeleteAccount}>
                    Yes, Delete Everything
                  </button>
                  <button
                    className="notes__modal-cancel"
                    onClick={() => setShowDeleteConfirm(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </motion.section>

          {/* About */}
          <motion.section
            className="settings__section"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <div className="settings__section-header">
              <Info size={20} />
              <h3>About</h3>
            </div>
            <div className="settings__about">
              <div className="settings__about-logo">
                <img src="/logo.png" alt="FocusFlow" width={48} height={48} />
                <div>
                  <strong>FocusFlow</strong>
                  <span>Version 2.0 — Built with React + TypeScript</span>
                </div>
              </div>
              <p className="settings__about-desc">
                Stay focused, manage tasks, track progress, and build productive habits.
                All data is securely stored in your PostgreSQL database.
              </p>
              <div className="settings__about-user">
                <span>Logged in as <strong>{user?.email}</strong></span>
                <span>Role: <strong>{user?.role}</strong></span>
              </div>
            </div>
          </motion.section>
        </div>
      </main>
    </div>
  );
}
