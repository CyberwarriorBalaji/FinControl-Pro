'use client';

import { useState, type FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Language } from '@/types/finance';
import { t } from '@/lib/i18n';

type AuthMode = 'login' | 'signup' | 'forgot' | 'reset';

interface AuthFormProps {
  lang: Language;
  onLangChange: (lang: Language) => void;
  onSuccess: () => void;
}

export default function AuthForm({ lang, onLangChange, onSuccess }: AuthFormProps) {
  const supabase = createClient();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function switchMode(next: AuthMode) {
    setMode(next);
    setError(null);
    setMessage(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (mode === 'login') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) {
          setError(signInError.message);
        } else {
          await fetch('/api/auth/log-login', { method: 'POST' });
          onSuccess();
        }
      } else if (mode === 'signup') {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
        });
        if (signUpError) setError(signUpError.message);
        else setMessage('Account created! Check your email to confirm, then sign in.');
      } else if (mode === 'forgot') {
        const res = await fetch('/api/auth/send-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const json = await res.json();
        if (!res.ok) setError(json.error || 'Could not send OTP.');
        else {
          setMessage(json.message || 'OTP sent.');
          setMode('reset');
        }
      } else if (mode === 'reset') {
        const res = await fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, otp, newPassword }),
        });
        const json = await res.json();
        if (!res.ok) setError(json.error || 'Could not reset password.');
        else {
          setMessage(json.message || 'Password updated!');
          setOtp('');
          setNewPassword('');
          setPassword('');
          setMode('login');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto mt-14 p-8 bg-white rounded-2xl shadow-sm border border-gray-200">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-gray-900">{t(lang, 'appName')}</h1>
        <button
          type="button"
          onClick={() => onLangChange(lang === 'en' ? 'ta' : 'en')}
          className="px-3 py-1 text-xs font-medium bg-gray-100 hover:bg-gray-200 rounded-full"
        >
          {lang === 'en' ? 'தமிழ்' : 'English'}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t(lang, 'email')}
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={mode === 'reset'}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg disabled:bg-gray-100"
            placeholder="you@example.com"
          />
        </div>

        {(mode === 'login' || mode === 'signup') && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t(lang, 'password')}
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              placeholder="••••••••"
            />
          </div>
        )}

        {mode === 'reset' && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t(lang, 'otp')}
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg tracking-widest text-center text-lg"
                placeholder="123456"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t(lang, 'newPassword')}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
          </>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}
        {message && <p className="text-sm text-green-600">{message}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg disabled:opacity-50"
        >
          {loading
            ? t(lang, 'loading')
            : mode === 'login'
              ? t(lang, 'signIn')
              : mode === 'signup'
                ? t(lang, 'signUp')
                : mode === 'forgot'
                  ? t(lang, 'sendOtp')
                  : t(lang, 'resetPassword')}
        </button>
      </form>

      <div className="mt-4 flex flex-col gap-2 text-center text-sm">
        {mode === 'login' ? (
          <>
            <button
              type="button"
              onClick={() => switchMode('forgot')}
              className="text-gray-600 hover:text-blue-600 hover:underline"
            >
              {t(lang, 'forgotPassword')}
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className="text-blue-600 hover:underline"
            >
              {t(lang, 'noAccount')}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => switchMode('login')}
            className="text-blue-600 hover:underline"
          >
            {t(lang, 'backToLogin')}
          </button>
        )}
      </div>
    </div>
  );
}
