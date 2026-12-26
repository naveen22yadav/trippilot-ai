import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Sparkles, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function AuthPage() {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [homeCity, setHomeCity] = useState('Bengaluru');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { login, signup, loginDemo } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        showToast('Signed in successfully!', 'success');
      } else {
        await signup({ name, email, password, homeCity });
        showToast('Account created! Welcome to TripPilot AI.', 'success');
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      await loginDemo();
      showToast('Signed in as Aarav Sharma (Demo Account).', 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Demo login unavailable.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className="bg-white rounded-3xl border border-sand-200 shadow-card p-6 sm:p-8 space-y-6 animate-fade-up">
        <div className="text-center space-y-1.5">
          <h1 className="text-2xl font-bold text-navy-900">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="text-sm text-slate-600">
            {mode === 'login'
              ? 'Sign in to access your saved itineraries, budgets, and AI assistant.'
              : 'Save trips across devices and let TripPilot AI manage your travel plans.'}
          </p>
        </div>

        {/* Toggle */}
        <div className="grid grid-cols-2 bg-sand-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); }}
            className={`py-2 text-sm font-semibold rounded-lg transition ${
              mode === 'login' ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600 hover:text-navy-900'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode('signup'); setError(''); }}
            className={`py-2 text-sm font-semibold rounded-lg transition ${
              mode === 'signup' ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600 hover:text-navy-900'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-xl"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="block text-sm font-medium text-navy-900 mb-1">
                Full name
              </label>
              <input
                id="auth-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Priya Nair"
                enterKeyHint="next"
                className="field-input w-full px-3.5 py-2.5 rounded-xl border border-sand-200 bg-white text-navy-900 text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40 focus:border-tealbrand-600"
              />
              <span className="field-error">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Please enter your full name (at least 2 characters).
              </span>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-sm font-medium text-navy-900 mb-1">
              Email address
            </label>
            <span className="block text-xs text-slate-500 mb-1">Format: you@example.com</span>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              enterKeyHint="next"
              className="field-input w-full px-3.5 py-2.5 rounded-xl border border-sand-200 bg-white text-navy-900 text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40 focus:border-tealbrand-600"
            />
            <span className="field-error">
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Enter a valid email address in the format you@example.com.
            </span>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="auth-password" className="block text-sm font-medium text-navy-900">
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="inline-flex items-center gap-1 text-xs font-medium text-tealbrand-700 hover:text-tealbrand-800"
              >
                {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {mode === 'signup' && (
              <span className="block text-xs text-slate-500 mb-1">
                At least 8 characters recommended.
              </span>
            )}
            <input
              id="auth-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={mode === 'signup' ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'login' ? 'Enter your password' : 'Create a strong password'}
              enterKeyHint={mode === 'signup' ? 'next' : 'done'}
              className="field-input w-full px-3.5 py-2.5 rounded-xl border border-sand-200 bg-white text-navy-900 text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40 focus:border-tealbrand-600"
            />
            <span className="field-error">
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {mode === 'signup'
                ? 'Password must be at least 8 characters long.'
                : 'Please enter your password.'}
            </span>
          </div>

          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-city" className="block text-sm font-medium text-navy-900 mb-1">
                Home city
              </label>
              <input
                id="auth-city"
                name="homeCity"
                type="text"
                autoComplete="address-level2"
                value={homeCity}
                onChange={(e) => setHomeCity(e.target.value)}
                placeholder="e.g. Bengaluru"
                enterKeyHint="done"
                className="field-input w-full px-3.5 py-2.5 rounded-xl border border-sand-200 bg-white text-navy-900 text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40 focus:border-tealbrand-600"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-white font-semibold py-3 rounded-xl shadow-sm transition"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'login' ? 'Sign In' : 'Create account'}
          </button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-sand-200" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-white px-3 text-slate-500">or try instantly</span>
          </div>
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handleDemoLogin}
          className="w-full inline-flex items-center justify-center gap-2 bg-tealbrand-50 hover:bg-tealbrand-100 text-tealbrand-800 border border-tealbrand-200 font-semibold py-2.5 rounded-xl transition text-sm"
        >
          <Sparkles className="h-4 w-4" />
          Try Demo Account (Aarav Sharma)
        </button>

        <p className="text-[11px] text-center text-slate-500">
          Passwords are securely hashed with bcrypt and never stored in plaintext.
        </p>
      </div>
    </div>
  );
}
