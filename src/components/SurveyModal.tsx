import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Phone,
  Briefcase,
  MapPin,
  Globe,
  CalendarDays,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import type { UserSurvey } from '../types';

const INTEREST_OPTIONS = [
  '💻 Technology',
  '🎨 Design',
  '📈 Business',
  '📚 Education',
  '🏋️ Fitness',
  '🎵 Music',
  '📸 Photography',
  '✈️ Travel',
  '🍳 Cooking',
  '📖 Reading',
  '🎮 Gaming',
  '🧘 Wellness',
];

interface Props {
  open: boolean;
  onClose: () => void;
  initialData?: UserSurvey;
  editMode?: boolean;
}

const EMPTY_SURVEY: UserSurvey = {
  bio: '',
  phone: '',
  occupation: '',
  location: '',
  website: '',
  dateOfBirth: '',
  interests: [],
};

export default function SurveyModal({ open, onClose, initialData, editMode = false }: Props) {
  const { updateSurvey, user } = useAuth();
  const [step, setStep] = useState(0);
  const [survey, setSurvey] = useState<UserSurvey>(initialData || EMPTY_SURVEY);

  const update = (field: keyof UserSurvey, value: string | string[]) => {
    setSurvey((prev) => ({ ...prev, [field]: value }));
  };

  const toggleInterest = (interest: string) => {
    setSurvey((prev) => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter((i) => i !== interest)
        : [...prev.interests, interest],
    }));
  };

  const handleSubmit = () => {
    updateSurvey(survey);
    toast.success(editMode ? 'Profile updated! ✅' : 'Welcome aboard! 🎉');
    onClose();
  };

  const handleSkip = () => {
    // Still mark survey as completed but with empty data
    updateSurvey(EMPTY_SURVEY);
    toast('You can fill this in later from your Profile', { icon: '💡' });
    onClose();
  };

  const steps = [
    {
      title: 'Tell us about yourself',
      subtitle: "Let's personalize your experience",
      content: (
        <div className="survey__fields">
          <div className="survey__field">
            <label>
              <User size={16} /> Bio
            </label>
            <textarea
              placeholder="A short description about yourself..."
              value={survey.bio}
              onChange={(e) => update('bio', e.target.value)}
              rows={3}
            />
          </div>
          <div className="survey__field">
            <label>
              <Briefcase size={16} /> Occupation
            </label>
            <input
              type="text"
              placeholder="e.g., Software Engineer, Student, Designer"
              value={survey.occupation}
              onChange={(e) => update('occupation', e.target.value)}
            />
          </div>
          <div className="survey__field">
            <label>
              <MapPin size={16} /> Location
            </label>
            <input
              type="text"
              placeholder="e.g., New York, USA"
              value={survey.location}
              onChange={(e) => update('location', e.target.value)}
            />
          </div>
        </div>
      ),
    },
    {
      title: 'Contact & Details',
      subtitle: 'Optional info to complete your profile',
      content: (
        <div className="survey__fields">
          <div className="survey__field">
            <label>
              <Phone size={16} /> Phone Number
            </label>
            <input
              type="tel"
              placeholder="+1 (555) 000-0000"
              value={survey.phone}
              onChange={(e) => update('phone', e.target.value)}
            />
          </div>
          <div className="survey__field">
            <label>
              <Globe size={16} /> Website
            </label>
            <input
              type="url"
              placeholder="https://yourwebsite.com"
              value={survey.website}
              onChange={(e) => update('website', e.target.value)}
            />
          </div>
          <div className="survey__field">
            <label>
              <CalendarDays size={16} /> Date of Birth
            </label>
            <input
              type="date"
              value={survey.dateOfBirth}
              onChange={(e) => update('dateOfBirth', e.target.value)}
            />
          </div>
        </div>
      ),
    },
    {
      title: 'Your Interests',
      subtitle: 'Pick what excites you',
      content: (
        <div className="survey__interests">
          {INTEREST_OPTIONS.map((interest) => (
            <motion.button
              key={interest}
              className={`survey__interest-chip ${survey.interests.includes(interest) ? 'survey__interest-chip--active' : ''}`}
              onClick={() => toggleInterest(interest)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {interest}
            </motion.button>
          ))}
        </div>
      ),
    },
  ];

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="survey__overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="survey__modal"
          initial={{ opacity: 0, scale: 0.9, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ type: 'spring', damping: 25 }}
        >
          {/* Close / Skip */}
          {!editMode && (
            <button className="survey__skip-btn" onClick={handleSkip}>
              Skip for now <X size={14} />
            </button>
          )}
          {editMode && (
            <button className="survey__skip-btn" onClick={onClose}>
              Cancel <X size={14} />
            </button>
          )}

          {/* Progress */}
          <div className="survey__progress">
            {steps.map((_, i) => (
              <div
                key={i}
                className={`survey__progress-dot ${i === step ? 'survey__progress-dot--active' : ''} ${i < step ? 'survey__progress-dot--done' : ''}`}
              />
            ))}
          </div>

          {/* Header */}
          <div className="survey__header">
            <Sparkles size={28} className="survey__header-icon" />
            <h2>{steps[step].title}</h2>
            <p>{steps[step].subtitle}</p>
            {!editMode && user && (
              <span className="survey__welcome-name">
                Hey {user.name}! 👋
              </span>
            )}
          </div>

          {/* Step Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.25 }}
              className="survey__step-content"
            >
              {steps[step].content}
            </motion.div>
          </AnimatePresence>

          {/* Navigation */}
          <div className="survey__nav">
            {step > 0 && (
              <motion.button
                className="survey__nav-btn survey__nav-btn--back"
                onClick={() => setStep((s) => s - 1)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <ArrowLeft size={16} /> Back
              </motion.button>
            )}
            <div className="survey__nav-spacer" />
            {step < steps.length - 1 ? (
              <motion.button
                className="survey__nav-btn survey__nav-btn--next"
                onClick={() => setStep((s) => s + 1)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                Next <ArrowRight size={16} />
              </motion.button>
            ) : (
              <motion.button
                className="survey__nav-btn survey__nav-btn--submit"
                onClick={handleSubmit}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Sparkles size={16} /> {editMode ? 'Save Changes' : 'Complete Setup'}
              </motion.button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
