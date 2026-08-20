import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Sparkles, Calendar, CheckCircle2, TrendingUp } from 'lucide-react';

export default function TrendsPage() {
  const [selectedMoodToday, setSelectedMoodToday] = useState(null);
  const [hasLoggedToday, setHasLoggedToday] = useState(false);
  const [weeklyData, setWeeklyData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // 5 Custom Mood Options & Scores
  const moodOptions = [
    { label: 'Happy', emoji: '🤩', score: 5, color: 'bg-amber-400' },
    { label: 'Good', emoji: '😊', score: 4, color: 'bg-emerald-400' },
    { label: 'Neutral', emoji: '😐', score: 3, color: 'bg-blue-400' },
    { label: 'Sad', emoji: '😔', score: 2, color: 'bg-indigo-400' },
    { label: 'Stressed', emoji: '😫', score: 1, color: 'bg-rose-400' }
  ];

  useEffect(() => {
    fetchMoodLogs();
  }, []);

  const fetchMoodLogs = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      // Fetch logs for the past 7 days
      const { data: logs, error } = await supabase
        .from('mood_logs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true });

      if (error) {
        console.warn("Mood logs table query notice:", error.message);
      }

      const todayStr = new Date().toISOString().split('T')[0];
      const todayLog = (logs || []).find(l => {
        const logDate = new Date(l.created_at).toISOString().split('T')[0];
        return logDate === todayStr;
      });

      if (todayLog) {
        setSelectedMoodToday(todayLog.mood_label);
        setHasLoggedToday(true);
      }

      // Build 7-Day Chart Data (Last 7 Days)
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });

        const logForDay = (logs || []).find(l => {
          const lDate = new Date(l.created_at).toISOString().split('T')[0];
          return lDate === dateStr;
        });

        const moodObj = logForDay ? moodOptions.find(m => m.label === logForDay.mood_label) : null;

        days.push({
          day: dayName,
          date: dateStr,
          score: moodObj ? moodObj.score : 0,
          emoji: moodObj ? moodObj.emoji : null,
          color: moodObj ? moodObj.color : 'bg-[#EFE8DC]'
        });
      }

      setWeeklyData(days);

    } catch (err) {
      console.error("Error fetching mood logs:", err);
    } finally {
      // 🛡️ Always resolve loading state
      setLoading(false);
    }
  };

  const handleLogMood = async (moodItem) => {
    if (hasLoggedToday || submitting) return;

    setSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const todayStr = new Date().toISOString().split('T')[0];

      // Upsert daily mood entry to Supabase
      await supabase.from('mood_logs').upsert([
        {
          user_id: user.id,
          mood_label: moodItem.label,
          mood_score: moodItem.score,
          created_at: new Date().toISOString()
        }
      ]);

      setSelectedMoodToday(moodItem.label);
      setHasLoggedToday(true);

      // Refresh Chart View
      await fetchMoodLogs();

    } catch (err) {
      console.error("Error saving mood log:", err);
      setSelectedMoodToday(moodItem.label);
      setHasLoggedToday(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in pb-8 text-[#2D332D]">
      
      {/* Page Header */}
      <div className="pt-2">
        <h1 className="text-xl font-serif font-bold text-[#2D332D]">Mood Trends</h1>
        <p className="text-xs text-[#2D332D]/70 font-medium">Track how you feel throughout the week</p>
      </div>

      {/* 1-Check-in Per Day Selector Card */}
      <div className="bg-[#FAF7F0] p-4 rounded-3xl border border-[#EFE8DC] shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-[#2D332D]">How are you feeling today?</h2>
          {hasLoggedToday && (
            <span className="text-[10px] font-bold text-[#2D5240] bg-[#E8EFE5] px-2 py-0.5 rounded-full flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Logged
            </span>
          )}
        </div>

        <div className="grid grid-cols-5 gap-2">
          {moodOptions.map((item) => {
            const isSelected = selectedMoodToday === item.label;
            return (
              <button
                key={item.label}
                onClick={() => handleLogMood(item)}
                disabled={hasLoggedToday || submitting}
                className={`p-2.5 rounded-2xl border flex flex-col items-center justify-center transition active:scale-95 ${
                  isSelected
                    ? 'bg-[#E8EFE5] border-[#2D5240] text-[#2D5240] font-bold shadow-2xs scale-105'
                    : hasLoggedToday
                    ? 'bg-[#FAF7F0] border-[#EFE8DC] opacity-50 cursor-not-allowed'
                    : 'bg-[#FAF7F0] border-[#EFE8DC] hover:bg-[#EFE8DC]/50'
                }`}
              >
                <span className="text-2xl mb-1">{item.emoji}</span>
                <span className="text-[10px] font-semibold text-[#2D332D]">{item.label}</span>
              </button>
            );
          })}
        </div>

        {hasLoggedToday && (
          <p className="text-[11px] text-[#2D5240] font-medium text-center pt-1">
            🌿 Mood logged for today! Check back tomorrow to log again.
          </p>
        )}
      </div>

      {/* Weekly Overview Real-Time Chart */}
      <div className="bg-[#FAF7F0] p-5 rounded-3xl border border-[#EFE8DC] shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-[#2D332D] flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-[#2D5240]" /> Weekly Overview
          </h2>
          <span className="text-[10px] font-medium text-[#2D332D]/60 flex items-center gap-1">
            <Calendar className="w-3 h-3" /> Past 7 Days
          </span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-[#2D332D]/60 font-medium animate-pulse">
            Loading mood trends...
          </div>
        ) : (
          <div className="pt-4">
            {/* Visual Bar Graph */}
            <div className="flex items-end justify-between h-36 gap-2 px-2 border-b border-[#EFE8DC] pb-2">
              {weeklyData.map((item, idx) => {
                const heightPercent = item.score > 0 ? (item.score / 5) * 100 : 8;
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end group relative">
                    {/* Tooltip on Hover / Touch */}
                    {item.emoji && (
                      <span className="text-xs mb-1 animate-fade-in">{item.emoji}</span>
                    )}

                    {/* Bar */}
                    <div 
                      className={`w-full max-w-[28px] rounded-t-xl transition-all duration-500 ${item.color}`}
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>
                );
              })}
            </div>

            {/* Day Labels */}
            <div className="flex justify-between text-[10px] font-bold text-[#2D332D]/70 px-2 pt-2">
              {weeklyData.map((item, idx) => (
                <span key={idx} className="flex-1 text-center truncate">
                  {item.day}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

    </div>
  );
}