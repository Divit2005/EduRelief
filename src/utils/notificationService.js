import { supabase } from '../supabaseClient';

/**
 * Updates the user's last active timestamp in Supabase
 */
export const updateLastActive = async (userId) => {
  if (!userId) return;
  try {
    await supabase
      .from('profiles')
      .update({ last_active_at: new Date().toISOString() })
      .eq('id', userId);
  } catch (err) {
    console.error('Error updating active state:', err);
  }
};

/**
 * Checks and creates daily nudges/notifications safely (No Duplicates)
 */
export const checkAndGenerateDailyNudges = async (userId, userName = 'Student') => {
  if (!userId) return;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  // 1. Fetch today's notifications to prevent duplicates
  const { data: existingNotifs, error } = await supabase
    .from('notifications')
    .select('type, created_at')
    .eq('user_id', userId)
    .gte('created_at', todayStart.toISOString());

  if (error) {
    console.error('Error checking notifications:', error);
    return;
  }

  const existingTypes = new Set(existingNotifs?.map((n) => n.type) || []);
  const newNotifs = [];

  // 2. Add Daily Motivation if not generated today
  if (!existingTypes.has('motivation')) {
    newNotifs.push({
      user_id: userId,
      title: 'Daily Motivation 🌿',
      message: 'Small steps every day lead to big changes over time. Take it easy today!',
      type: 'motivation',
    });
  }

  // 3. Add Daily Task Nudge if not generated today
  if (!existingTypes.has('task_nudge')) {
    newNotifs.push({
      user_id: userId,
      title: 'Daily Task Nudge 🎯',
      message: `Hey ${userName}, take a moment to check off today's wellness quests.`,
      type: 'task_nudge',
    });
  }

  // 4. Batch insert only new unique notifications
  if (newNotifs.length > 0) {
    await supabase.from('notifications').insert(newNotifs);
  }
};

/**
 * Checks inactivity duration and sends a gentle reminder if needed
 */
export const checkInactivityAndNudge = async (userId, userName = 'Student', inactiveHours = 4) => {
  if (!userId) return;

  const { data: profile } = await supabase
    .from('profiles')
    .select('last_active_at')
    .eq('id', userId)
    .single();

  if (!profile?.last_active_at) return;

  const lastActive = new Date(profile.last_active_at);
  const now = new Date();
  const diffInHours = (now - lastActive) / (1000 * 60 * 60);

  // If inactive for more than specified hours
  if (diffInHours >= inactiveHours) {
    // Check if an inactivity nudge was already sent in the last 12 hours
    const twelveHoursAgo = new Date(now.getTime() - 12 * 60 * 60 * 1000);
    
    const { data: recentInactivityNotif } = await supabase
      .from('notifications')
      .select('id')
      .eq('user_id', userId)
      .eq('type', 'inactivity_reminder')
      .gte('created_at', twelveHoursAgo.toISOString());

    if (!recentInactivityNotif || recentInactivityNotif.length === 0) {
      await supabase.from('notifications').insert({
        user_id: userId,
        title: 'We miss you! 🌸',
        message: `Hey ${userName}, taking a quick 2-minute breath or logging your mood can make a world of difference today.`,
        type: 'inactivity_reminder',
      });
    }
  }
};