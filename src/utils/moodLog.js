import { supabase } from '../supabaseClient';

export const MOOD_OPTIONS = [
  { label: 'Happy', emoji: '🤩', score: 5, color: 'bg-amber-400' },
  { label: 'Good', emoji: '😊', score: 4, color: 'bg-emerald-400' },
  { label: 'Neutral', emoji: '😐', score: 3, color: 'bg-blue-400' },
  { label: 'Sad', emoji: '😔', score: 2, color: 'bg-indigo-400' },
  { label: 'Stressed', emoji: '😫', score: 1, color: 'bg-rose-400' }
];

// context tags what triggered the check-in, e.g. 'quick_checkin', 'breathing', 'lofi'
//
// This is written to work whether or not the project has run
// add_mood_context_columns.sql yet:
//  - if the note/context columns don't exist (42703), retry without them
//  - if the old one-row-per-day constraint is still in place (23505), fall
//    back to upserting today's row instead of failing outright
export async function logMoodEntry({ moodLabel, moodScore, note, context }) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const fullPayload = { user_id: user.id, mood_label: moodLabel, mood_score: moodScore };
  if (note) fullPayload.note = note;
  if (context) fullPayload.context = context;

  const basicPayload = { user_id: user.id, mood_label: moodLabel, mood_score: moodScore };

  const attempt = async (payload, useUpsert) => {
    return useUpsert
      ? supabase.from('mood_logs').upsert([payload], { onConflict: 'user_id,logged_date' })
      : supabase.from('mood_logs').insert([payload]);
  };

  const isMissingColumn = (err) => err?.code === 'PGRST204' || err?.code === '42703';

  let { error } = await attempt(fullPayload, false);

  if (isMissingColumn(error)) {
    ({ error } = await attempt(basicPayload, false));
  }

  if (error?.code === '23505') {
    ({ error } = await attempt(fullPayload, true));
    if (isMissingColumn(error)) {
      ({ error } = await attempt(basicPayload, true));
    }
  }

  if (error) {
    console.error('Error logging mood:', error);
    return null;
  }

  return true;
}

// Finds the most recent mood_logs entry within the given window (default 3 hours)
// to use as the "before" baseline when pairing with an activity's "after" check-in.
export async function getRecentMoodBaseline(withinMs = 3 * 60 * 60 * 1000) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('mood_logs')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (error || !data) return null;

  const age = Date.now() - new Date(data.created_at).getTime();
  if (age > withinMs) return null;

  return data;
}
