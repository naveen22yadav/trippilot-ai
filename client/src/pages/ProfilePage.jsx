import { useState } from 'react';
import { Loader2, Save, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { INTEREST_OPTIONS, TRAVEL_STYLES } from '../utils/format';

export function ProfilePage() {
  const { user, updateProfile, capabilities } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState(user?.name || '');
  const [homeCity, setHomeCity] = useState(user?.homeCity || 'Bengaluru');
  const [travelStyle, setTravelStyle] = useState(user?.travelStyle || 'Moderate');
  const [interests, setInterests] = useState(user?.interests || []);
  const [bio, setBio] = useState(user?.bio || '');
  const [saving, setSaving] = useState(false);

  const toggleInterest = (tag) => {
    setInterests((prev) =>
      prev.includes(tag) ? prev.filter((i) => i !== tag) : [...prev, tag]
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ name, homeCity, travelStyle, interests, bio });
      showToast('Profile preferences updated!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex items-center gap-4">
        <div className="h-14 w-14 rounded-2xl bg-navy-900 text-tealbrand-200 flex items-center justify-center font-display text-xl font-bold">
          {user?.name?.[0]?.toUpperCase() || <User className="h-6 w-6" />}
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900">Your Profile</h1>
          <p className="text-sm text-slate-600">{user?.email}</p>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white rounded-3xl border border-sand-200 shadow-card p-6 sm:p-8 space-y-5"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-sm font-medium text-navy-900 mb-1.5">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-sand-200 text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40"
            />
          </div>
          <div>
            <label htmlFor="prof-city" className="block text-sm font-medium text-navy-900 mb-1.5">
              Default Starting City
            </label>
            <input
              id="prof-city"
              type="text"
              value={homeCity}
              onChange={(e) => setHomeCity(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-sand-200 text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40"
            />
          </div>
        </div>

        <div>
          <span className="block text-sm font-medium text-navy-900 mb-2">Preferred Travel Style</span>
          <div className="grid grid-cols-3 gap-3">
            {TRAVEL_STYLES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setTravelStyle(s)}
                className={`py-2 rounded-xl text-sm font-semibold border transition ${
                  travelStyle === s
                    ? 'bg-navy-900 text-white border-navy-900'
                    : 'bg-sand-50 text-slate-700 border-sand-200'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="block text-sm font-medium text-navy-900 mb-2">Favourite Interests</span>
          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((tag) => {
              const active = interests.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleInterest(tag)}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition ${
                    active
                      ? 'bg-tealbrand-600 text-white border-tealbrand-600'
                      : 'bg-white text-slate-700 border-sand-200'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="prof-bio" className="block text-sm font-medium text-navy-900 mb-1.5">
            Travel Bio / Preferences
          </label>
          <textarea
            id="prof-bio"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="e.g. Prefer window seats, vegetarian street food, and early sunrise spots."
            className="w-full px-3.5 py-2.5 rounded-xl border border-sand-200 text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 bg-tealbrand-600 hover:bg-tealbrand-700 disabled:opacity-60 text-white font-semibold px-6 py-2.5 rounded-xl transition"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Profile
          </button>
        </div>
      </form>

      <div className="bg-sand-100 rounded-2xl p-5 border border-sand-200 text-xs text-slate-600 grid sm:grid-cols-3 gap-3">
        <div>
          <span className="font-semibold text-navy-900 block">Database</span>
          {capabilities.database}
        </div>
        <div>
          <span className="font-semibold text-navy-900 block">AI Provider</span>
          {capabilities.ai}
        </div>
        <div>
          <span className="font-semibold text-navy-900 block">Weather Source</span>
          {capabilities.weather}
        </div>
      </div>
    </div>
  );
}
