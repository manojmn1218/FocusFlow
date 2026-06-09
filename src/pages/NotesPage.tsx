import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Pin,
  PinOff,
  Trash2,
  Search,
  X,
  Palette,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useDataContext } from '../context/DataContext';
import type { Note, NoteColor } from '../types';
import Sidebar from '../components/Sidebar';


const NOTE_COLORS: { value: NoteColor; hex: string }[] = [
  { value: 'default', hex: 'var(--surface)' },
  { value: 'red', hex: '#fecaca' },
  { value: 'orange', hex: '#fed7aa' },
  { value: 'yellow', hex: '#fef08a' },
  { value: 'green', hex: '#bbf7d0' },
  { value: 'blue', hex: '#bfdbfe' },
  { value: 'purple', hex: '#ddd6fe' },
  { value: 'pink', hex: '#fbcfe8' },
];

const NOTE_COLORS_DARK: Record<NoteColor, string> = {
  default: 'var(--surface)',
  red: '#4c1d1d',
  orange: '#4c2e10',
  yellow: '#4c3f10',
  green: '#1a3d2a',
  blue: '#1e2d4c',
  purple: '#2d1e4c',
  pink: '#4c1d35',
};

function getNoteBackground(color: NoteColor): string {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  if (isDark) return NOTE_COLORS_DARK[color];
  return NOTE_COLORS.find((c) => c.value === color)?.hex || 'var(--surface)';
}

export default function NotesPage() {
  const { notes: userNotes, addNote, updateNote, deleteNote } = useDataContext();
  const [search, setSearch] = useState('');
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newColor, setNewColor] = useState<NoteColor>('default');
  const [showPalette, setShowPalette] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let list = [...userNotes];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.body.toLowerCase().includes(q)
      );
    }
    // Pinned first, then by updatedAt
    list.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
    return list;
  }, [userNotes, search]);

  const handleAddNote = () => {
    if (!newTitle.trim()) {
      toast.error('Title is required');
      return;
    }
    addNote(newTitle.trim(), newBody, newColor);
    setNewTitle('');
    setNewBody('');
    setNewColor('default');
    setShowNew(false);
    toast.success('Note created! 📝');
  };

  const handleDeleteNote = (id: string) => {
    deleteNote(id);
    toast('Note deleted', { icon: '🗑️' });
  };

  const togglePin = (id: string) => {
    const note = userNotes.find((n) => n.id === id);
    if (!note) return;
    updateNote(id, { pinned: !note.pinned });
  };

  const changeColor = (id: string, color: NoteColor) => {
    updateNote(id, { color });
    setShowPalette(null);
  };

  const startEdit = (note: Note) => {
    setEditingNote({ ...note });
  };

  const saveEdit = () => {
    if (!editingNote) return;
    updateNote(editingNote.id, { title: editingNote.title, body: editingNote.body });
    setEditingNote(null);
    toast.success('Note updated');
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="dashboard">
        <motion.div initial={{ opacity: 0, y: -15 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="dashboard__title">Notes</h1>
          <p className="dashboard__greeting">Quick notes & journal</p>
        </motion.div>

        {/* Toolbar */}
        <div className="notes__toolbar">
          <div className="dashboard__search-wrap">
            <Search size={16} />
            <input
              placeholder="Search notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <motion.button
            className="dashboard__add-btn"
            onClick={() => setShowNew((s) => !s)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            {showNew ? <X size={18} /> : <Plus size={18} />}
            {showNew ? 'Cancel' : 'New Note'}
          </motion.button>
        </div>

        {/* New Note Form */}
        <AnimatePresence>
          {showNew && (
            <motion.div
              className="notes__new-form"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
            >
              <div className="notes__new-inner">
                <input
                  className="notes__new-title"
                  placeholder="Note title..."
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  autoFocus
                />
                <textarea
                  className="notes__new-body"
                  placeholder="Write your note..."
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  rows={4}
                />
                <div className="notes__new-footer">
                  <div className="notes__color-picker">
                    {NOTE_COLORS.map((c) => (
                      <button
                        key={c.value}
                        className={`notes__color-swatch ${newColor === c.value ? 'notes__color-swatch--active' : ''}`}
                        style={{ background: c.hex }}
                        onClick={() => setNewColor(c.value)}
                      />
                    ))}
                  </div>
                  <motion.button
                    className="dashboard__submit-btn"
                    onClick={handleAddNote}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Plus size={16} /> Create
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Edit Modal */}
        <AnimatePresence>
          {editingNote && (
            <motion.div
              className="notes__modal-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingNote(null)}
            >
              <motion.div
                className="notes__modal"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
              >
                <h3>Edit Note</h3>
                <input
                  className="notes__new-title"
                  value={editingNote.title}
                  onChange={(e) => setEditingNote({ ...editingNote, title: e.target.value })}
                />
                <textarea
                  className="notes__new-body"
                  value={editingNote.body}
                  onChange={(e) => setEditingNote({ ...editingNote, body: e.target.value })}
                  rows={6}
                />
                <div className="notes__modal-actions">
                  <button className="dashboard__submit-btn" onClick={saveEdit}>Save</button>
                  <button className="notes__modal-cancel" onClick={() => setEditingNote(null)}>Cancel</button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Notes Grid */}
        <div className="notes__grid">
          <AnimatePresence>
            {filtered.length === 0 && (
              <motion.div className="dashboard__empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                {search ? 'No notes match your search' : 'No notes yet — create one! ✨'}
              </motion.div>
            )}
            {filtered.map((note) => (
              <motion.div
                key={note.id}
                className="notes__card"
                style={{ background: getNoteBackground(note.color) }}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                whileHover={{ y: -4 }}
                onClick={() => startEdit(note)}
              >
                {note.pinned && <span className="notes__pin-badge">📌</span>}
                <h4 className="notes__card-title">{note.title}</h4>
                <p className="notes__card-body">{note.body || 'No content'}</p>
                <div className="notes__card-footer">
                  <span className="notes__card-date">
                    {new Date(note.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                  <div className="notes__card-actions" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => togglePin(note.id)} title={note.pinned ? 'Unpin' : 'Pin'}>
                      {note.pinned ? <PinOff size={14} /> : <Pin size={14} />}
                    </button>
                    <button
                      onClick={() => setShowPalette(showPalette === note.id ? null : note.id)}
                      title="Change color"
                    >
                      <Palette size={14} />
                    </button>
                     <button onClick={() => handleDeleteNote(note.id)} title="Delete" className="notes__card-delete">
                       <Trash2 size={14} />
                     </button>
                  </div>
                </div>
                {/* Inline palette */}
                <AnimatePresence>
                  {showPalette === note.id && (
                    <motion.div
                      className="notes__inline-palette"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {NOTE_COLORS.map((c) => (
                        <button
                          key={c.value}
                          className={`notes__color-swatch ${note.color === c.value ? 'notes__color-swatch--active' : ''}`}
                          style={{ background: c.hex }}
                          onClick={() => changeColor(note.id, c.value)}
                        />
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
