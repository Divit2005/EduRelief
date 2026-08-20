import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Sparkles, Calendar, TrendingUp, Wind, Music, Award, PlusCircle } from 'lucide-react';
import { MOOD_OPTIONS } from '../utils/moodLog';
import MoodCheckInModal from '../components/MoodCheckInModal';

const ACTIVITY_META = {
  breathing: { label: 'Breathing Exercise', icon: Wind, color: 'text-[#2D5240]', bg: 'bg-[#E8EFE5]' },
  lofi: { label: 'Lo-Fi Calm', icon: Music, color: 'text-[#D97706]', bg: 'bg-[#FFF4E0]' }
};

const PAIRING_WINDOW_MS = 3 * 60 * 60 * 1000; // 3 hours
const MIN_SESSIONS_FOR_INSIGHT = 2;

// For each activity check-in, find the nearest earlier mood log (any context) within
// the pairing window and treat it as the "before" baseline, giving a before/after delta.
function computeEffectiveness(logs) {
  const sorted = [...logs].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  const stats = {}; // context -> { deltas: [] }

  sorted.forEach((log, idx) => {
    const context = log.context;
    if (!ACTIVITY_META[context]) return;

    const prev = sorted[idx - 1];
    if (!prev) return;

    const gap = new Date(log.created_at) - new Date(prev.created_at);
    if (gap <= 0 || gap > PAIRING_WINDOW_MS) return;

    if (!stats[context]) stats[context] = { deltas: [] };
    stats[context].deltas.push(log.mood_score - prev.mood_score);
  });

  return Object.entries(stats)
    .map(([context, { deltas }]) => ({
      context,
      count: deltas.length,
      avgDelta: deltas.reduce((sum, d) => sum + d, 0) / deltas.length
    }))
    .sort((a, b) => b.avgDelta - a.avgDelta);
}

export default function TrendsPage() {
  const [logs, setLogs] = useState([]);
  const [weeklyData, setWeeklyData] = useState([]);
  const [effectiveness, setEffectiveness] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);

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

      const { data: allLogs, error } = await supabase
        .from('mood_logs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true });

      if (error) {
        console.warn("Mood logs table query notice:", error.message);
      }

      const safeLogs = allLogs || [];
      setLogs(safeLogs);

      // Build 7-Day Chart Data, averaging all check-ins logged on the same day
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });

        const logsForDay = safeLogs.filter(l => {
          const lDate = new Date(l.created_at).toISOString().split('T')[0];
          return lDate === dateStr;
        });

        const avgScore = logsForDay.length > 0
          ? logsForDay.reduce((sum, l) => sum + l.mood_score, 0) / logsForDay.length
          : 0;

        const closestMood = avgScore > 0
          ? MOOD_OPTIONS.reduce((closest, m) =>
              Math.abs(m.score - avgScore) < Math.abs(closest.score - avgScore) ? m : closest
            )
          : null;

        days.push({
          day: dayName,
          date: dateStr,
          score: avgScore,
          emoji: closestMood?.emoji || null,
          color: closestMood?.color || 'bg-[#EFE8DC]',
          count: logsForDay.length
        });
      }

      setWeeklyData(days);
      setEffectiveness(computeEffectiveness(safeLogs));

    } catch (err) {
      console.error("Error fetching mood logs:", err);
    } finally {
      setLoading(false);
    }
  };

  const bestActivity = effectiveness.find(e => e.count >= MIN_SESSIONS_FOR_INSIGHT && e.avgDelta > 0);

  return (
    <div className="space-y-5 animate-fade-in pb-8 text-[#2D332D]">

      {/* Page Header */}
      <div className="pt-2 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-serif font-bold text-[#2D332D]">Mood Trends</h1>
          <p className="text-xs text-[#2D332D]/70 font-medium">See how you feel over time, and what helps.</p>
        </div>
        <button
          onClick={() => setIsCheckInOpen(true)}
          className="shrink-0 flex items-center gap-1.5 px-3.5 py-2.5 bg-[#2D5240] hover:bg-[#234233] text-white text-xs font-bold rounded-full transition active:scale-95 shadow-md shadow-[#2D5240]/20"
        >
          <PlusCircle className="w-3.5 h-3.5" /> Log Mood
        </button>
      </div>

      {/* Weekly Overview Chart */}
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
            <div className="flex items-end justify-between h-36 gap-2 px-2 border-b border-[#EFE8DC] pb-2">
              {weeklyData.map((item, idx) => {
                const heightPercent = item.score > 0 ? (item.score / 5) * 100 : 8;
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end group relative">
                    {item.emoji && (
                      <span className="text-xs mb-1 animate-fade-in">{item.emoji}</span>
                    )}
                    <div
                      className={`w-full max-w-[28px] rounded-t-xl transition-all duration-500 ${item.color}`}
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>
                );
              })}
            </div>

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

      {/* What's Helping You — Exercise Effectiveness */}
      <div className="bg-[#FAF7F0] p-5 rounded-3xl border border-[#EFE8DC] shadow-2xs space-y-4">
        <h2 className="text-xs font-bold text-[#2D332D] flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-[#2D5240]" /> What's Helping You
        </h2>

        {loading ? (
          <div className="py-6 text-center text-xs text-[#2D332D]/60 font-medium animate-pulse">
            Crunching your check-ins...
          </div>
        ) : (
          <>
            {bestActivity && (
              <div className="p-3.5 bg-[#E8EFE5]/60 rounded-2xl border border-[#2D5240]/20 flex items-center gap-3">
                <div className="w-9 h-9 bg-[#2D5240] text-white rounded-xl flex items-center justify-center shrink-0">
                  <Award className="w-4 h-4" />
                </div>
                <p className="text-xs text-[#2D332D] font-semibold leading-relaxed">
                  {ACTIVITY_META[bestActivity.context].label} seems to help you the most — try it next time you're feeling low.
                </p>
              </div>
            )}

            <div className="space-y-2.5">
              {Object.keys(ACTIVITY_META).map((context) => {
                const meta = ACTIVITY_META[context];
                const IconComp = meta.icon;
                const stat = effectiveness.find(e => e.context === context);
                const hasEnoughData = stat && stat.count >= MIN_SESSIONS_FOR_INSIGHT;

                return (
                  <div key={context} className="p-3.5 bg-white/50 rounded-2xl border border-[#EFE8DC] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-9 h-9 ${meta.bg} ${meta.color} rounded-xl flex items-center justify-center shrink-0`}>
                        <IconComp className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#2D332D]">{meta.label}</p>
                        {hasEnoughData ? (
                          <p className="text-[10px] text-[#2D332D]/60 font-medium">
                            {stat.count} session{stat.count === 1 ? '' : 's'} tracked
                          </p>
                        ) : (
                          <p className="text-[10px] text-[#2D332D]/50 font-medium">
                            {stat ? `${stat.count} session tracked — try it a few more times` : 'Not tried yet'}
                          </p>
                        )}
                      </div>
                    </div>

                    {hasEnoughData && (
                      <span className={`text-xs font-bold shrink-0 ${stat.avgDelta > 0 ? 'text-[#2D5240]' : stat.avgDelta < 0 ? 'text-rose-500' : 'text-[#2D332D]/50'}`}>
                        {stat.avgDelta > 0 ? '+' : ''}{stat.avgDelta.toFixed(1)} mood
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <p className="text-[10px] text-[#2D332D]/50 font-medium leading-relaxed pt-1">
              Based on your mood right before vs. right after each activity. Finish a Breathing session or listen to Lo-Fi Calm for a minute, then log how you feel — the more check-ins, the more accurate this gets.
            </p>
          </>
        )}
      </div>

      <MoodCheckInModal
        isOpen={isCheckInOpen}
        onClose={() => { setIsCheckInOpen(false); fetchMoodLogs(); }}
        context="quick_checkin"
        onLogged={fetchMoodLogs}
      />

    </div>
  );
}
