import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Save,
  Mail,
  User as UserIcon,
  Shield,
  Edit3,
  MapPin,
  Briefcase,
  Phone,
  Globe,
  CalendarDays,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import SurveyModal from '../components/SurveyModal';

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [showSurveyEdit, setShowSurveyEdit] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error('Name cannot be empty');
      return;
    }
    updateProfile(trimmed);
    toast.success('Profile updated! ✅');
  };

  const initials = user?.name
    ?.split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || '??';

  const survey = user?.survey;
  const hasSurvey = user?.surveyCompleted && survey;

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard">
        <motion.div
          className="profile"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <h1 className="dashboard__title">Profile</h1>

          {/* Avatar */}
          <div className="profile__avatar-area">
            <div className="profile__avatar">{initials}</div>
            <div className="profile__meta">
              <span className="profile__name-display">{user?.name}</span>
              <span className="profile__role">
                <Shield size={14} />
                {user?.role === 'admin' ? 'Administrator' : 'User'}
              </span>
              <span className="profile__joined">
                Joined {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'recently'}
              </span>
              {survey?.occupation && (
                <span className="profile__occupation">
                  <Briefcase size={13} /> {survey.occupation}
                </span>
              )}
              {survey?.location && (
                <span className="profile__location">
                  <MapPin size={13} /> {survey.location}
                </span>
              )}
            </div>
          </div>

          {/* Bio */}
          {survey?.bio && (
            <div className="profile__bio-card">
              <p>{survey.bio}</p>
            </div>
          )}

          {/* Basic Info Form */}
          <form className="profile__form" onSubmit={handleSave}>
            <div className="profile__field">
              <label htmlFor="profile-name">
                <UserIcon size={16} /> Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </div>

            <div className="profile__field">
              <label htmlFor="profile-email">
                <Mail size={16} /> Email
              </label>
              <input
                id="profile-email"
                type="email"
                value={user?.email || ''}
                disabled
                className="profile__disabled"
              />
            </div>

            <motion.button
              type="submit"
              className="profile__save"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Save size={18} /> Save Changes
            </motion.button>
          </form>

          {/* Survey Details Card */}
          <motion.div
            className="profile__survey-section"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="profile__survey-header">
              <div>
                <h3>
                  <Sparkles size={18} /> Personal Details
                </h3>
                <p>Your profile survey info — editable anytime</p>
              </div>
              <motion.button
                className="profile__edit-survey-btn"
                onClick={() => setShowSurveyEdit(true)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Edit3 size={16} /> {hasSurvey ? 'Edit Details' : 'Fill Details'}
              </motion.button>
            </div>

            {hasSurvey ? (
              <div className="profile__survey-grid">
                {[
                  { icon: <Briefcase size={16} />, label: 'Occupation', value: survey.occupation },
                  { icon: <MapPin size={16} />, label: 'Location', value: survey.location },
                  { icon: <Phone size={16} />, label: 'Phone', value: survey.phone },
                  { icon: <Globe size={16} />, label: 'Website', value: survey.website },
                  { icon: <CalendarDays size={16} />, label: 'Date of Birth', value: survey.dateOfBirth ? new Date(survey.dateOfBirth).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '' },
                ].filter(f => f.value).map((field) => (
                  <div key={field.label} className="profile__survey-field">
                    <div className="profile__survey-field-icon">{field.icon}</div>
                    <div>
                      <span className="profile__survey-field-label">{field.label}</span>
                      <span className="profile__survey-field-value">{field.value}</span>
                    </div>
                  </div>
                ))}

                {survey.interests.length > 0 && (
                  <div className="profile__survey-interests">
                    <span className="profile__survey-field-label">Interests</span>
                    <div className="profile__interest-chips">
                      {survey.interests.map((i) => (
                        <span key={i} className="profile__interest-chip">{i}</span>
                      ))}
                    </div>
                  </div>
                )}

                {!survey.occupation && !survey.location && !survey.phone && !survey.website && !survey.dateOfBirth && survey.interests.length === 0 && (
                  <p className="profile__survey-empty">No details filled yet — click "Edit Details" to add your info.</p>
                )}
              </div>
            ) : (
              <div className="profile__survey-placeholder">
                <Sparkles size={32} />
                <p>You haven't filled in your details yet.</p>
                <p>Click "Fill Details" to complete your profile survey.</p>
              </div>
            )}
          </motion.div>
        </motion.div>

        {/* Survey Edit Modal */}
        <SurveyModal
          open={showSurveyEdit}
          onClose={() => setShowSurveyEdit(false)}
          initialData={survey}
          editMode={true}
        />
      </main>
    </div>
  );
}
