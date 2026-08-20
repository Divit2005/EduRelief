import React, { useState } from 'react';
import { X, Send } from 'lucide-react';
import { MOOD_OPTIONS, logMoodEntry } from '../utils/moodLog';

export default function MoodCheckInModal({ isOpen, onClose, context = 'quick_checkin', title, subtitle, onLogged }) {
  const [selectedMood, setSelectedMood] = useState(null);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (!selectedMood || submitting) return;
    setSubmitting(true);

    await logMoodEntry({
      moodLabel: selectedMood.label,
      moodScore: selectedMood.score,
      note: note.trim() || null,
      context
    });

    setSubmitting(false);
    setSubmitted(true);
    if (onLogged) onLogged({ mood: selectedMood, note: note.trim() });

    setTimeout(() => {
      setSelectedMood(null);
      setNote('');
      setSubmitted(false);
      onClose();
    }, 900);
  };

  return (
    <div className="fixed inset-0 bg-[#2D332D]/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-[#FAF7F0] w-full max-w-sm p-6 rounded-3xl border border-[#EFE8DC] shadow-2xl animate-fade-in flex flex-col relative text-left space-y-4">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-[#EFE8DC] hover:bg-rose-500 hover:text-white text-[#2D332D] transition active:scale-95"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1 pr-8">
          <h3 className="text-lg font-serif font-bold text-[#2D332D]">{title || 'Quick Mood Check-in'}</h3>
          <p className="text-xs text-[#2D332D]/70 font-medium leading-relaxed">
            {subtitle || "How are you feeling right now?"}
          </p>
        </div>

        {submitted ? (
          <p className="text-sm text-[#2D5240] font-semibold text-center py-6">
            🌿 Logged. Thanks for checking in with yourself.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-5 gap-2">
              {MOOD_OPTIONS.map((item) => {
                const isSelected = selectedMood?.label === item.label;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setSelectedMood(item)}
                    className={`p-2.5 rounded-2xl border flex flex-col items-center justify-center transition active:scale-95 ${
                      isSelected
                        ? 'bg-[#E8EFE5] border-[#2D5240] text-[#2D5240] font-bold shadow-2xs scale-105'
                        : 'bg-[#FAF7F0] border-[#EFE8DC] hover:bg-[#EFE8DC]/50'
                    }`}
                  >
                    <span className="text-2xl mb-1">{item.emoji}</span>
                    <span className="text-[9px] font-semibold text-[#2D332D]">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Anything you want to add? (optional)"
              rows={3}
              className="w-full bg-white/60 text-[#2D332D] text-xs rounded-2xl px-3.5 py-3 border border-[#EFE8DC] focus:outline-none focus:ring-2 focus:ring-[#2D5240]/40 transition resize-none"
            />

            <button
              onClick={handleSubmit}
              disabled={!selectedMood || submitting}
              className="w-full py-3.5 bg-[#2D5240] hover:bg-[#234233] text-white font-bold text-xs rounded-full flex items-center justify-center gap-2 transition active:scale-95 shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? 'Logging...' : 'Log Check-in'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
