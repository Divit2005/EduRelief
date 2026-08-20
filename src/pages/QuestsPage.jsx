import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { Flower2, Plus, Trash2, CheckCircle2, Circle, Sparkles } from 'lucide-react';

export default function QuestsPage() {
  const [quests, setQuests] = useState([]);
  const [newTaskText, setNewTaskText] = useState('');
  const [loading, setLoading] = useState(true);
  const didFetchRef = useRef(false);

  useEffect(() => {
    if (didFetchRef.current) return;
    didFetchRef.current = true;
    fetchQuests();
  }, []);

  const fetchQuests = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // 1. Fetch user's existing quests
      const { data, error } = await supabase
        .from('user_quests')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error && error.code !== 'PGRST116') {
        console.error("Quests fetch error:", error);
      }

      // 2. Fetch primary stressor from onboarding if available
      const { data: onb } = await supabase
        .from('onboarding_responses')
        .select('primary_stressor')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      const stressor = onb?.primary_stressor || 'Academics';

      // 3. Ensure user has at least 3 achievable daily quests
      const activeQuests = (data || []).filter(q => !q.is_completed);

      if (!data || data.length === 0 || activeQuests.length < 3) {
        const defaultQuests = [
          'Take a 2-minute box breathing session',
          'Log your mood check-in on the Trends page',
          `5-minute deep focus or mindful stretch for ${stressor}`
        ];

        const existingTexts = new Set((data || []).map(q => q.text));
        const needed = defaultQuests.filter(t => !existingTexts.has(t));

        if (needed.length > 0) {
          const initialPayload = needed.map((taskText) => ({
            user_id: user.id,
            text: taskText,
            is_completed: false,
            category: 'Daily'
          }));

          await supabase.from('user_quests').insert(initialPayload);

          const { data: updatedQuests } = await supabase
            .from('user_quests')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

          setQuests(updatedQuests || []);
        } else {
          setQuests(data || []);
        }
      } else {
        setQuests(data);
      }
    } catch (err) {
      console.error("Error loading quests:", err);
    } finally {
      setLoading(false);
    }
  };

  const toggleQuest = async (questId, currentStatus) => {
    const updated = quests.map(q => q.id === questId ? { ...q, is_completed: !currentStatus } : q);
    setQuests(updated);

    await supabase
      .from('user_quests')
      .update({ is_completed: !currentStatus })
      .eq('id', questId);
  };

  const addCustomTask = async () => {
    if (!newTaskText.trim()) return;
    const task = newTaskText.trim();
    setNewTaskText('');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from('user_quests')
      .insert([{ user_id: user.id, text: task, is_completed: false, category: 'Personal' }])
      .select()
      .single();

    if (!error && data) {
      setQuests([data, ...quests]);
    }
  };

  const deleteQuest = async (questId) => {
    setQuests(quests.filter(q => q.id !== questId));
    await supabase.from('user_quests').delete().eq('id', questId);
  };

  return (
    <div className="space-y-5 animate-fade-in pb-8 text-[#2D332D]">
      
      {/* Header */}
      <div className="pt-2 px-1">
        <h1 className="text-2xl font-serif font-bold text-[#2D332D] flex items-center gap-2">
          Daily Quests <Flower2 className="w-5 h-5 text-amber-600" />
        </h1>
        <p className="text-xs text-[#2D332D]/70 font-medium mt-1">
          Small daily actions to help you feel grounded and accomplished.
        </p>
      </div>

      {/* Add Custom Task Input */}
      <div className="bg-[#FAF7F0] p-3 rounded-2xl border border-[#EFE8DC] flex items-center gap-2 shadow-2xs">
        <input 
          type="text" 
          placeholder="Add a new personal wellness task..." 
          value={newTaskText}
          onChange={(e) => setNewTaskText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addCustomTask()}
          className="flex-1 bg-transparent px-2 text-xs text-[#2D332D] focus:outline-none font-medium"
        />
        <button 
          onClick={addCustomTask}
          className="p-2 bg-[#2D5240] text-white rounded-xl hover:bg-[#234233] transition active:scale-95"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Quests List */}
      <div className="space-y-2.5 pt-1">
        {loading ? (
          <p className="text-xs text-[#2D332D]/60 text-center py-6 animate-pulse">
            Gathering your daily quests...
          </p>
        ) : quests.length === 0 ? (
          <div className="text-center py-8 bg-[#FAF7F0] rounded-3xl border border-[#EFE8DC]">
            <p className="text-xs text-[#2D332D]/70 font-medium">No active tasks right now!</p>
          </div>
        ) : (
          quests.map((q) => (
            <div 
              key={q.id} 
              className={`p-4 rounded-2xl border transition flex items-center justify-between gap-3 ${
                q.is_completed 
                  ? 'bg-[#E8EFE5]/50 border-[#2D5240]/20 opacity-75' 
                  : 'bg-[#FAF7F0] border-[#EFE8DC] shadow-2xs'
              }`}
            >
              <div 
                onClick={() => toggleQuest(q.id, q.is_completed)}
                className="flex items-center gap-3 flex-1 cursor-pointer"
              >
                {q.is_completed ? (
                  <CheckCircle2 className="w-5 h-5 text-[#2D5240] shrink-0" />
                ) : (
                  <Circle className="w-5 h-5 text-[#2D332D]/40 shrink-0" />
                )}
                <span className={`text-xs font-medium ${q.is_completed ? 'line-through text-[#2D332D]/60' : 'text-[#2D332D]'}`}>
                  {q.text}
                </span>
              </div>

              <button 
                onClick={() => deleteQuest(q.id)}
                className="p-1.5 text-[#2D332D]/40 hover:text-rose-500 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Gentle Mindfulness Prompt */}
      <div className="bg-[#FFF8F0] p-4 rounded-3xl border border-[#FDE6D2] flex items-center gap-3 mt-4">
        <Sparkles className="w-5 h-5 text-amber-600 shrink-0" />
        <p className="text-xs text-[#2D332D] font-medium leading-relaxed">
          You don't have to finish everything at once. Pick one task and go gently.
        </p>
      </div>

    </div>
  );
}