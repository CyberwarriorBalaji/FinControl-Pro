'use client';

import { useCallback, useEffect, useState } from 'react';
import AuthForm from '@/components/AuthForm';
import Dashboard from '@/components/Dashboard';
import type { Language, UserProfile } from '@/types/finance';

export default function HomePage() {
  const [lang, setLang] = useState<Language>('en');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [checking, setChecking] = useState(true);

  const loadProfile = useCallback(async () => {
    try {
      const res = await fetch('/api/me');
      if (res.ok) {
        const json = await res.json();
        setProfile(json.data);
      } else {
        setProfile(null);
      }
    } catch {
      setProfile(null);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  if (checking) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-500">
        Loading FinControl Pro...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 pb-12">
      {profile ? (
        <Dashboard
          profile={profile}
          lang={lang}
          onLangChange={setLang}
          onSignOut={() => setProfile(null)}
        />
      ) : (
        <AuthForm
          lang={lang}
          onLangChange={setLang}
          onSuccess={() => loadProfile()}
        />
      )}
    </main>
  );
}
