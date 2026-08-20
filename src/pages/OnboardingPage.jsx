import React, { useState } from 'react';
import { supabase } from '../supabaseClient';
import { 
  Leaf, ChevronRight, CheckCircle2, Heart, Sparkles, 
  Zap, AlertCircle, Moon, Sun, Clock, Target, BookOpen
} from 'lucide-react';

export default function OnboardingPage({ userId, onComplete }) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Questionnaire State for 8 Questions
  const [formData, setFormData] = useState({
    recent_mood: '',
    primary_stressor: '',
    support_style: '',
    academic_load: '',
    sleep_quality: '',
    coping_mechanism: '',
    peak_energy_time: '',
    primary_goal: ''
  });

  const stepFields = {
    1: ['recent_mood', 'primary_stressor'],
    2: ['support_style', 'academic_load'],
    3: ['sleep_quality', 'coping_mechanism'],
    4: ['peak_energy_time', 'primary_goal']
  };

  const isStepComplete = stepFields[step].every((field) => formData[field]);

  const moodOptions = [
    { label: 'Anxious', emoji: '😟' },
    { label: 'Exhausted', emoji: '😫' },
    { label: 'Neutral / Okay', emoji: '😐' },
    { label: 'Calm & Hopeful', emoji: '🌿' }
  ];

  const stressorOptions = [
    { label: 'Exams & Backlogs', icon: Zap },
    { label: 'Deadlines & Homework', icon: AlertCircle },
    { label: 'Sleep & Burnout', icon: Moon },
    { label: 'General Anxiety', icon: Sparkles }
  ];

  const supportStyles = [
    'Gentle & Empathetic',
    'Action-Oriented & Direct',
    'Short & Minimalist'
  ];

  const academicLoadOptions = [
    'Completely Overloaded',
    'Heavy & Pressured',
    'Moderate & Manageable',
    'Light & Smooth'
  ];

  const sleepOptions = [
    'Restless / Broken',
    '4–5 Hours Average',
    '6–7 Hours Average',
    '8+ Hours Restful'
  ];

  const copingOptions = [
    'Breathing Exercises',
    'Lo-Fi Music & Ambience',
    'Journaling & Reflecting',
    'Venting to AI Companion'
  ];

  const focusTimeOptions = [
    'Morning Person',
    'Afternoon Focus',
    'Evening Peak',
    'Late Night Owl'
  ];

  const goalOptions = [
    'Reduce Exam Stress',
    'Improve Daily Study Focus',
    'Better Sleep & Calm',
    'Track Moods & Vent'
  ];

  const handleNext = () => {
    if (step < 4) {
      setStep(step + 1);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleSubmit = async () => {
    setLoading(true);

    // Guarantee local progression so user is never locked in a loading state
    localStorage.setItem('edurelief_onboarding_done', 'true');

    try {
      if (userId) {
        // Attempt database insert
        await supabase.from('onboarding_responses').insert([
          {
            user_id: userId,
            recent_mood: formData.recent_mood,
            primary_stressor: formData.primary_stressor,
            support_style: formData.support_style,
            academic_load: formData.academic_load,
            sleep_quality: formData.sleep_quality,
            coping_mechanism: formData.coping_mechanism,
            peak_energy_time: formData.peak_energy_time,
            primary_goal: formData.primary_goal
          }
        ]);

        // Upsert completion flag on profile
        await supabase
          .from('profiles')
          .upsert({ id: userId, onboarding_completed: true }, { onConflict: 'id' });
      }
    } catch (err) {
      console.warn("Onboarding submission handled gracefully:", err);
    } finally {
      setLoading(false);
      if (onComplete) onComplete();
    }
  };

  return (
    <div className="min-h-screen max-w-md mx-auto bg-[#FAF7F0] text-[#2D332D] p-5 flex flex-col justify-between animate-fade-in font-sans">
      
      {/* Header & Progress Bar */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#E8EFE5] rounded-xl flex items-center justify-center text-[#2D5240]">
              <Leaf className="w-4 h-4" />
            </div>
            <span className="font-serif font-bold text-base text-[#2D332D]">EduRelief</span>
          </div>
          <span className="text-xs font-bold text-[#2D5240]">Step {step} of 4</span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-[#EFE8DC] h-1.5 rounded-full mb-6 overflow-hidden">
          <div 
            className="bg-[#2D5240] h-full transition-all duration-300 rounded-full"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>

        {/* STEP 1 */}
        {step === 1 && (
          <div className="space-y-5 animate-fade-in">
            <div>
              <h2 className="text-xl font-serif font-bold text-[#2D332D]">1. How are you feeling recently?</h2>
              <p className="text-xs text-[#2D332D]/70 font-medium mt-1">This sets the baseline for your daily check-ins.</p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {moodOptions.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setFormData({ ...formData, recent_mood: opt.label })}
                  className={`p-3 rounded-2xl border text-left transition active:scale-95 flex flex-col justify-between ${
                    formData.recent_mood === opt.label
                      ? 'bg-[#E8EFE5] border-[#2D5240] text-[#2D5240] font-bold shadow-2xs'
                      : 'bg-[#FAF7F0] border-[#EFE8DC] text-[#2D332D]/80 hover:bg-[#EFE8DC]/50'
                  }`}
                >
                  <span className="text-2xl mb-1">{opt.emoji}</span>
                  <span className="text-xs font-semibold">{opt.label}</span>
                </button>
              ))}
            </div>

            <div className="pt-2 space-y-2">
              <h3 className="text-xs font-bold text-[#2D332D]">2. What is your primary stressor right now?</h3>
              <div className="space-y-2">
                {stressorOptions.map((item) => {
                  const IconComp = item.icon;
                  const isSelected = formData.primary_stressor === item.label;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setFormData({ ...formData, primary_stressor: item.label })}
                      className={`w-full p-3 rounded-2xl border flex items-center justify-between transition active:scale-98 ${
                        isSelected
                          ? 'bg-[#E8EFE5] border-[#2D5240] text-[#2D5240] font-bold shadow-2xs'
                          : 'bg-[#FAF7F0] border-[#EFE8DC] text-[#2D332D]/80 hover:bg-[#EFE8DC]/50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <IconComp className="w-4 h-4 text-[#2D5240]" />
                        <span className="text-xs font-semibold">{item.label}</span>
                      </div>
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-[#2D5240]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div className="space-y-5 animate-fade-in">
            <div>
              <h2 className="text-xl font-serif font-bold text-[#2D332D]">3. How should EduRelief talk to you?</h2>
              <p className="text-xs text-[#2D332D]/70 font-medium mt-1">Select your preferred communication style.</p>
            </div>

            <div className="space-y-2">
              {supportStyles.map((style) => {
                const isSelected = formData.support_style === style;
                return (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setFormData({ ...formData, support_style: style })}
                    className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between transition active:scale-98 ${
                      isSelected
                        ? 'bg-[#E8EFE5] border-[#2D5240] text-[#2D5240] font-bold shadow-2xs'
                        : 'bg-[#FAF7F0] border-[#EFE8DC] text-[#2D332D]/80 hover:bg-[#EFE8DC]/50'
                    }`}
                  >
                    <span className="text-xs font-semibold">{style}</span>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-[#2D5240]" />}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 space-y-2">
              <h3 className="text-xs font-bold text-[#2D332D]">4. How feels your current academic workload?</h3>
              <div className="grid grid-cols-2 gap-2">
                {academicLoadOptions.map((load) => {
                  const isSelected = formData.academic_load === load;
                  return (
                    <button
                      key={load}
                      type="button"
                      onClick={() => setFormData({ ...formData, academic_load: load })}
                      className={`p-3 rounded-2xl border text-left text-xs font-semibold transition active:scale-95 ${
                        isSelected
                          ? 'bg-[#E8EFE5] border-[#2D5240] text-[#2D5240] font-bold shadow-2xs'
                          : 'bg-[#FAF7F0] border-[#EFE8DC] text-[#2D332D]/80 hover:bg-[#EFE8DC]/50'
                      }`}
                    >
                      {load}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div className="space-y-5 animate-fade-in">
            <div>
              <h2 className="text-xl font-serif font-bold text-[#2D332D]">5. How has your sleep been?</h2>
              <p className="text-xs text-[#2D332D]/70 font-medium mt-1">Sleep heavily impacts stress levels and mood.</p>
            </div>

            <div className="space-y-2">
              {sleepOptions.map((opt) => {
                const isSelected = formData.sleep_quality === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setFormData({ ...formData, sleep_quality: opt })}
                    className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition active:scale-98 ${
                      isSelected
                        ? 'bg-[#E8EFE5] border-[#2D5240] text-[#2D5240] font-bold shadow-2xs'
                        : 'bg-[#FAF7F0] border-[#EFE8DC] text-[#2D332D]/80 hover:bg-[#EFE8DC]/50'
                    }`}
                  >
                    <span className="text-xs font-semibold">{opt}</span>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-[#2D5240]" />}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 space-y-2">
              <h3 className="text-xs font-bold text-[#2D332D]">6. Which coping activity works best for you?</h3>
              <div className="grid grid-cols-2 gap-2">
                {copingOptions.map((act) => {
                  const isSelected = formData.coping_mechanism === act;
                  return (
                    <button
                      key={act}
                      type="button"
                      onClick={() => setFormData({ ...formData, coping_mechanism: act })}
                      className={`p-3 rounded-2xl border text-left text-xs font-semibold transition active:scale-95 ${
                        isSelected
                          ? 'bg-[#E8EFE5] border-[#2D5240] text-[#2D5240] font-bold shadow-2xs'
                          : 'bg-[#FAF7F0] border-[#EFE8DC] text-[#2D332D]/80 hover:bg-[#EFE8DC]/50'
                      }`}
                    >
                      {act}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* STEP 4 */}
        {step === 4 && (
          <div className="space-y-5 animate-fade-in">
            <div>
              <h2 className="text-xl font-serif font-bold text-[#2D332D]">7. When is your peak focus time?</h2>
              <p className="text-xs text-[#2D332D]/70 font-medium mt-1">Helps time your daily quest reminders.</p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {focusTimeOptions.map((time) => {
                const isSelected = formData.peak_energy_time === time;
                return (
                  <button
                    key={time}
                    type="button"
                    onClick={() => setFormData({ ...formData, peak_energy_time: time })}
                    className={`p-3.5 rounded-2xl border text-left text-xs font-semibold transition active:scale-95 ${
                      isSelected
                        ? 'bg-[#E8EFE5] border-[#2D5240] text-[#2D5240] font-bold shadow-2xs'
                        : 'bg-[#FAF7F0] border-[#EFE8DC] text-[#2D332D]/80 hover:bg-[#EFE8DC]/50'
                    }`}
                  >
                    {time}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 space-y-2">
              <h3 className="text-xs font-bold text-[#2D332D]">8. What is your primary goal with EduRelief?</h3>
              <div className="space-y-2">
                {goalOptions.map((goal) => {
                  const isSelected = formData.primary_goal === goal;
                  return (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => setFormData({ ...formData, primary_goal: goal })}
                      className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition active:scale-98 ${
                        isSelected
                          ? 'bg-[#E8EFE5] border-[#2D5240] text-[#2D5240] font-bold shadow-2xs'
                          : 'bg-[#FAF7F0] border-[#EFE8DC] text-[#2D332D]/80 hover:bg-[#EFE8DC]/50'
                      }`}
                    >
                      <span className="text-xs font-semibold">{goal}</span>
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-[#2D332D]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Controls */}
      <div className="pt-6 flex items-center gap-3">
        {step > 1 && (
          <button
            type="button"
            onClick={handleBack}
            disabled={loading}
            className="px-5 py-4 bg-[#EFE8DC] hover:bg-[#E2D9CB] text-[#2D332D] text-xs font-bold rounded-full transition active:scale-95"
          >
            Back
          </button>
        )}

        <button
          type="button"
          onClick={handleNext}
          disabled={loading || !isStepComplete}
          className="flex-1 py-4 bg-[#2D5240] hover:bg-[#234233] text-white font-medium text-sm rounded-full flex items-center justify-center gap-2 transition shadow-md shadow-[#2D5240]/20 active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <span>Entering your space...</span>
          ) : step < 4 ? (
            <>
              <span>Next Step</span>
              <ChevronRight className="w-4 h-4" />
            </>
          ) : (
            <>
              <span>Complete Setup & Enter App</span>
              <CheckCircle2 className="w-4 h-4" />
            </>
          )}
        </button>
      </div>

    </div>
  );
}