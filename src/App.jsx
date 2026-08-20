import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import AuthPage from './pages/AuthPage';
import OnboardingPage from './pages/OnboardingPage';
import BottomNav from './components/BottomNav';
import MoodCheckInFab from './components/MoodCheckInFab';
import HubPage from './pages/HubPage';
import GamesPage from './pages/GamesPage';
import QuestsPage from './pages/QuestsPage';
import TrendsPage from './pages/TrendsPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('hub');

  useEffect(() => {
    const safetyTimer = setTimeout(() => {
      setLoading(false);
    }, 3000);

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) {
        fetchProfile(session.user.id);
      } else {
        localStorage.removeItem('edurelief_onboarding_done');
        setLoading(false);
      }
    }).catch(() => setLoading(false));

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        fetchProfile(session.user.id);
      } else {
        localStorage.removeItem('edurelief_onboarding_done');
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      clearTimeout(safetyTimer);
      subscription.unsubscribe();
    };
  }, []);

  const fetchProfile = async (userId) => {
    try {
      const isLocalDone = localStorage.getItem('edurelief_onboarding_done') === 'true';
      const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
      
      const isCompleted = isLocalDone || data?.onboarding_completed === true;

      setProfile(data ? { ...data, onboarding_completed: isCompleted } : { onboarding_completed: isCompleted });
    } catch (err) {
      console.error("Profile fetch error:", err);
      const isLocalDone = localStorage.getItem('edurelief_onboarding_done') === 'true';
      setProfile({ onboarding_completed: isLocalDone });
    } finally {
      setLoading(false);
    }
  };

  const handleOnboardingComplete = () => {
    localStorage.setItem('edurelief_onboarding_done', 'true');
    setProfile((prev) => ({ ...prev, onboarding_completed: true }));
  };

  if (loading) {
    return (
      <div className="min-h-screen max-w-md mx-auto bg-[#FAF7F0] flex items-center justify-center text-[#2D5240] font-medium animate-pulse">
        Loading EduRelief...
      </div>
    );
  }

  if (!session) {
    return <AuthPage onAuthSuccess={() => {}} />;
  }

  if (!profile || !profile.onboarding_completed) {
    return (
      <OnboardingPage 
        userId={session.user.id} 
        onComplete={handleOnboardingComplete} 
      />
    );
  }

  const renderScreen = () => {
    switch (activeTab) {
      case 'hub': return <HubPage setActiveTab={setActiveTab} />;
      case 'games': return <GamesPage />;
      case 'quests': return <QuestsPage />;
      case 'trends': return <TrendsPage />;
      case 'settings': return <SettingsPage />;
      default: return <HubPage setActiveTab={setActiveTab} />;
    }
  };

  return (
    <div className="flex flex-col min-h-screen max-w-md mx-auto bg-[#FAF7F0] text-[#2D332D] font-sans border-x border-[#EFE8DC] shadow-xl">
      <main className="flex-1 overflow-y-auto p-5 pb-24 animate-fade-in">
        {renderScreen()}
      </main>
      <MoodCheckInFab />
      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  );
}