import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabaseClient';
import plantImg from '../assets/plant.png';
import MoodCheckInModal from '../components/MoodCheckInModal';
import { 
  MessageSquare, Wind, Music, Sparkles, X, Send, Mic, MicOff, 
  Volume2, VolumeX, Leaf, Bell, Heart, RefreshCw, BookOpen, 
  Sun, ChevronRight, Play, Pause, RotateCcw, Volume1, CloudRain, Waves, Trash2
} from 'lucide-react';

const STRESSOR_PHRASES = {
  'Exams & Backlogs': 'exams and backlogs',
  'Deadlines & Homework': 'deadlines and homework',
  'Sleep & Burnout': 'sleep and burnout',
  'General Anxiety': 'that general anxious feeling'
};

const COPING_SUGGESTIONS = {
  'Breathing Exercises': "if it helps, we could start with a quick 2-minute breathing session",
  'Lo-Fi Music & Ambience': "if it helps, we could put on some Lo-Fi Calm music while we talk",
  'Journaling & Reflecting': "if it helps, we could jot a few thoughts down together",
  'Venting to AI Companion': "I'm all ears if you just want to vent for a bit"
};

function buildOnboardingGreeting(firstName, onb) {
  if (!onb) {
    return `Hi ${firstName} 👋 I'm here to listen and support you. How are you feeling today?`;
  }

  const mood = onb.recent_mood;
  const stressorPhrase = STRESSOR_PHRASES[onb.primary_stressor] || 'everything on your plate';
  const copingSuggestion = COPING_SUGGESTIONS[onb.coping_mechanism];

  if (mood === 'Anxious' || mood === 'Exhausted') {
    const feeling = mood === 'Anxious' ? 'a bit anxious' : 'pretty exhausted';
    const helpLine = copingSuggestion ? ` And ${copingSuggestion}, whenever you're ready.` : '';
    return `Hey ${firstName} 💚 I got to know you've been feeling ${feeling} lately, especially with ${stressorPhrase} weighing on you. Want to talk about your day, or just how you're really feeling right now?${helpLine}`;
  }

  if (mood === 'Neutral / Okay') {
    return `Hey ${firstName} 👋 I saw you've been feeling okay lately, working through ${stressorPhrase}. How's today treating you so far?`;
  }

  if (mood === 'Calm & Hopeful') {
    return `Hey ${firstName} 🌿 Good to hear you've been feeling calm and hopeful lately — that's great. What's on your mind today?`;
  }

  return `Hi ${firstName} 👋 I'm here to listen and support you. How are you feeling today?`;
}

export default function HubPage({ setActiveTab }) {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMsg, setInputMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [onboardingData, setOnboardingData] = useState(null);
  const [userMemories, setUserMemories] = useState([]);

  // Voice States
  const [isListening, setIsListening] = useState(false);
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Breathing Exercise States
  const [isBreathingOpen, setIsBreathingOpen] = useState(false);
  const [breathingPhase, setBreathingPhase] = useState('Inhale'); 
  const [breathingTimer, setBreathingPhaseTimer] = useState(4);
  const [isBreathingActive, setIsBreathingActive] = useState(false);

  // Lo-Fi Audio Player States
  const [isLofiOpen, setIsLofiOpen] = useState(false);
  const [isPlayingLofi, setIsLofiPlaying] = useState(false);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [lofiVolume, setLofiVolume] = useState(0.6);

  const lofiTracks = [
    {
      title: "Lo-Fi Study Chill",
      subtitle: "Soft beats for focus",
      icon: Music,
      color: "text-[#D97706]",
      bg: "bg-[#FFF4E0]",
      url: "https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3"
    },
    {
      title: "Gentle Rain & Thunder",
      subtitle: "Calming rain noise",
      icon: CloudRain,
      color: "text-sky-600",
      bg: "bg-sky-50",
      url: "https://actions.google.com/sounds/v1/weather/rain_heavy_loud.ogg"
    },
    {
      title: "Soft Piano Serenade",
      subtitle: "Calm piano for study",
      icon: Sparkles,
      color: "text-purple-600",
      bg: "bg-purple-50",
      url: "https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3?filename=relaxing-piano-11022.mp3"
    }
  ];

  const lofiAudioRef = useRef(null);

  // Notification States
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [hasUnreadNotifs, setHasUnreadNotifs] = useState(false);

  // Interactive Quotes System
  const quotesList = [
    { main: "You are ", highlighted: "enough", sub: "just as you are." },
    { main: "Small steps ", highlighted: "every day", sub: "lead to big changes." },
    { main: "Breathe in ", highlighted: "peace,", sub: "breathe out stress." },
    { main: "Your progress ", highlighted: "matters,", sub: "no matter how small." },
    { main: "Be gentle with ", highlighted: "yourself,", sub: "you are growing." }
  ];
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [isQuoteFading, setIsQuoteFading] = useState(false);

  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);
  const breathingIntervalRef = useRef(null);
  const didInitRef = useRef(false);

  // Activity-linked mood check-in tracking
  const breathingStartedRef = useRef(false);
  const lofiPlayStartRef = useRef(null);
  const [postActivityCheckIn, setPostActivityCheckIn] = useState(null);

  const formatTimeAgo = (dateString) => {
    if (!dateString) return 'Just now';
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);

    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;
    fetchUserData();
    setupSpeechRecognition();
  }, []);

  const handleNextQuote = () => {
    setIsQuoteFading(true);
    setTimeout(() => {
      setQuoteIndex((prev) => (prev + 1) % quotesList.length);
      setIsLiked(false);
      setIsQuoteFading(false);
    }, 200);
  };

  // Box Breathing Timer Loop
  useEffect(() => {
    if (!isBreathingActive) {
      clearInterval(breathingIntervalRef.current);
      return;
    }

    breathingIntervalRef.current = setInterval(() => {
      setBreathingPhaseTimer((prevTimer) => {
        if (prevTimer > 1) {
          return prevTimer - 1;
        } else {
          setBreathingPhase((prevPhase) => {
            if (prevPhase === 'Inhale') return 'Hold (In)';
            if (prevPhase === 'Hold (In)') return 'Exhale';
            if (prevPhase === 'Exhale') return 'Hold (Out)';
            return 'Inhale';
          });
          return 4;
        }
      });
    }, 1000);

    return () => clearInterval(breathingIntervalRef.current);
  }, [isBreathingActive]);

  useEffect(() => {
    if (lofiAudioRef.current) {
      lofiAudioRef.current.volume = lofiVolume;
    }
  }, [lofiVolume]);

  const LOFI_MIN_SESSION_MS = 60 * 1000;

  const maybeTriggerLofiCheckIn = () => {
    if (!lofiPlayStartRef.current) return;
    const elapsed = Date.now() - lofiPlayStartRef.current;
    lofiPlayStartRef.current = null;
    if (elapsed >= LOFI_MIN_SESSION_MS) {
      setPostActivityCheckIn({
        context: 'lofi',
        title: 'How do you feel now?',
        subtitle: "Right after your Lo-Fi Calm session — how's your mood?"
      });
    }
  };

  const toggleLofiPlay = () => {
    if (!lofiAudioRef.current) return;

    if (isPlayingLofi) {
      lofiAudioRef.current.pause();
      setIsLofiPlaying(false);
      maybeTriggerLofiCheckIn();
    } else {
      lofiAudioRef.current.play().catch(err => console.log("Audio play error:", err));
      setIsLofiPlaying(true);
      lofiPlayStartRef.current = Date.now();
    }
  };

  const selectLofiTrack = (index) => {
    setCurrentTrackIndex(index);
    setIsLofiPlaying(false);
    lofiPlayStartRef.current = null;
    setTimeout(() => {
      if (lofiAudioRef.current) {
        lofiAudioRef.current.load();
        lofiAudioRef.current.play().catch(err => console.log("Audio play error:", err));
        setIsLofiPlaying(true);
        lofiPlayStartRef.current = Date.now();
      }
    }, 150);
  };

  // 15-Day Wellbeing Progress Survey States
  const [isSurveyOpen, setIsSurveyOpen] = useState(false);
  const [surveyStress, setSurveyStress] = useState(3);
  const [surveySleep, setSurveySleep] = useState(3);
  const [surveyProgress, setSurveyProgress] = useState('A bit better');
  const [latestSurveyData, setLatestSurveyData] = useState(null);

  const fetchUserData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: prof } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      setUserProfile(prof);

      const { data: onb } = await supabase.from('onboarding_responses')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      setOnboardingData(onb);

      const { data: mems } = await supabase.from('user_memories')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      setUserMemories(mems || []);

      // Fetch Latest 15-Day Wellbeing Survey & Check 15-day eligibility
      const { data: surveyList } = await supabase
        .from('wellbeing_surveys')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1);

      const latestSurv = surveyList?.[0] || null;
      setLatestSurveyData(latestSurv);

      const lastSurveyDate = latestSurv?.created_at || prof?.created_at || user?.created_at;
      if (lastSurveyDate) {
        const daysPassed = Math.floor((new Date() - new Date(lastSurveyDate)) / (1000 * 60 * 60 * 24));
        if (daysPassed >= 15) {
          setIsSurveyOpen(true);
        }
      } else {
        setIsSurveyOpen(true);
      }

      const firstName = prof?.name || user?.user_metadata?.name || 'Student';

      const { data: savedHistory } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true });

      if (savedHistory && savedHistory.length > 0) {
        setMessages(savedHistory.map(m => ({ sender: m.sender, text: m.text })));
      } else {
        const hasRecentCrisisMemory = (mems || []).some(m =>
          m.memory_text.toLowerCase().includes('distress') ||
          m.memory_text.toLowerCase().includes('suicide') ||
          m.memory_text.toLowerCase().includes('self-harm')
        );

        let initialGreeting = buildOnboardingGreeting(firstName, onb);
        if (hasRecentCrisisMemory) {
          initialGreeting = `Hi ${firstName} 💚 I was thinking about you today. How are you feeling right now? Are you feeling a bit better?`;
        }

        const defaultMsg = { sender: 'bot', text: initialGreeting };
        setMessages([defaultMsg]);

        await supabase.from('chat_messages').insert([
          { user_id: user.id, sender: 'bot', text: initialGreeting }
        ]);
      }

      await fetchOrGenerateNotifications(user.id, firstName, mems || []);

    } catch (err) {
      console.error("Error loading user context:", err);
    }
  };

  const submitWellbeingSurvey = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const payload = {
        user_id: user.id,
        stress_level: surveyStress,
        sleep_quality: surveySleep,
        overall_progress: surveyProgress
      };

      const { data, error } = await supabase
        .from('wellbeing_surveys')
        .insert([payload])
        .select()
        .single();

      if (!error && data) {
        setLatestSurveyData(data);
      } else {
        setLatestSurveyData(payload);
      }
      setIsSurveyOpen(false);
    } catch (err) {
      console.error("Error submitting wellbeing survey:", err);
      setIsSurveyOpen(false);
    }
  };

  const clearChatHistory = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      await supabase.from('chat_messages').delete().eq('user_id', user.id);
      
      const firstName = userProfile?.name || 'Student';
      const resetMsg = { sender: 'bot', text: `Chat history cleared. How can I support you today, ${firstName}?` };
      setMessages([resetMsg]);

      await supabase.from('chat_messages').insert([
        { user_id: user.id, sender: 'bot', text: resetMsg.text }
      ]);
    } catch (err) {
      console.error("Error clearing chat history:", err);
    }
  };

  const saveMessageToDB = async (sender, text) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      await supabase.from('chat_messages').insert([
        { user_id: user.id, sender, text }
      ]);
    } catch (err) {
      console.error("Error saving chat message:", err);
    }
  };

  const fetchOrGenerateNotifications = async (userId, name, mems) => {
    try {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      // Query today's logged mood from mood_logs
      const { data: todayMoodLog } = await supabase
        .from('mood_logs')
        .select('*')
        .eq('user_id', userId)
        .gte('created_at', todayStart.toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      const { data: existingNotifs } = await supabase
        .from('user_notifications')
        .select('*')
        .eq('user_id', userId)
        .gte('created_at', todayStart.toISOString());

      const existingTypes = new Set((existingNotifs || []).map(n => n.type));
      const candidates = [];

      const todayMood = todayMoodLog?.mood_label;

      if (todayMood === 'Stressed' || todayMood === 'Sad') {
        if (!existingTypes.has('mood_comfort')) {
          candidates.push({
            user_id: userId,
            title: "Gentle EduRelief Check-in 💚",
            message: `Take it easy today, ${name}. Have you tried a 2-minute box breathing break?`,
            type: "mood_comfort"
          });
        }
      } else if (todayMood === 'Happy' || todayMood === 'Good') {
        if (!existingTypes.has('mood_motivation')) {
          candidates.push({
            user_id: userId,
            title: "Radiant Energy 🌟",
            message: `You're glowing today, ${name}! Keep this positive momentum going on today's quests.`,
            type: "mood_motivation"
          });
        }
      } else {
        if (!existingTypes.has('daily_motivation')) {
          candidates.push({
            user_id: userId,
            title: "Daily Motivation 🌿",
            message: `Small steps every day lead to big changes over time. Remember to take a gentle pause today!`,
            type: "daily_motivation"
          });
        }
      }

      if (candidates.length > 0) {
        await supabase.from('user_notifications').insert(candidates);
      }

      const { data: freshNotifs } = await supabase
        .from('user_notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      setNotifications(freshNotifs || []);
      setHasUnreadNotifs((freshNotifs || []).some(n => !n.is_read));

    } catch (err) {
      console.error("Notification Generation Error:", err);
    }
  };

  const markNotificationsAsRead = async () => {
    setHasUnreadNotifs(false);
    setNotifications(notifications.map(n => ({ ...n, is_read: true })));

    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase
        .from('user_notifications')
        .update({ is_read: true })
        .eq('user_id', user.id);
    }
  };

  const setupSpeechRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInputMsg(transcript);
        setIsListening(false);
      };

      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);

      recognitionRef.current = recognition;
    }
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert("Voice input is not supported in this browser. Try Chrome or Edge!");
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const speakText = async (text) => {
    if (!isVoiceEnabled) return;

    const cleanText = text.replace(/[*•#_]/g, '');
    const elevenKey = import.meta.env.VITE_ELEVENLABS_API_KEY;

    if (elevenKey) {
      try {
        const voiceId = "21m00Tcm4TlvDq8ikWAM";
        const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'xi-api-key': elevenKey,
          },
          body: JSON.stringify({
            text: cleanText,
            model_id: "eleven_monolingual_v1",
            voice_settings: { stability: 0.75, similarity_boost: 0.85 }
          })
        });

        if (response.ok) {
          const blob = await response.blob();
          const audioUrl = URL.createObjectURL(blob);
          const audio = new Audio(audioUrl);
          
          setIsSpeaking(true);
          audio.play();
          audio.onended = () => setIsSpeaking(false);
          return;
        }
      } catch (e) {
        console.warn("ElevenLabs Audio fallback:", e);
      }
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = 0.95;
      utterance.pitch = 1.0;

      const setVoiceAndSpeak = () => {
        const voices = window.speechSynthesis.getVoices();
        const preferredVoice = voices.find(
          v => (
            v.name.includes('Samantha') || 
            v.name.includes('Zira') || 
            v.name.includes('Google US English') || 
            v.name.includes('Natural') || 
            v.name.includes('Female')
          ) && v.lang.startsWith('en')
        ) || voices.find(v => v.lang.startsWith('en'));

        if (preferredVoice) utterance.voice = preferredVoice;

        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);

        window.speechSynthesis.speak(utterance);
      };

      if (window.speechSynthesis.getVoices().length > 0) {
        setVoiceAndSpeak();
      } else {
        window.speechSynthesis.onvoiceschanged = setVoiceAndSpeak;
      }
    }
  };

  const saveMemoryToDatabase = async (factText) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase.from('user_memories').insert([
        { user_id: user.id, memory_text: factText }
      ]);

      if (!error) {
        const { data: updatedMems } = await supabase.from('user_memories')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
        setUserMemories(updatedMems || []);
      }
    } catch (e) {
      console.error("Error saving memory:", e);
    }
  };

  const saveQuestToDatabase = async (taskText) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      await supabase.from('user_quests').insert([
        { user_id: user.id, text: taskText, is_completed: false, category: 'Chatbot' }
      ]);
    } catch (e) {
      console.error("Error saving chatbot quest:", e);
    }
  };

  const sendMessage = async () => {
    if (!inputMsg.trim() || loading) return;

    const userText = inputMsg.trim();
    const lowerUserText = userText.toLowerCase();
    const updatedMessages = [...messages, { sender: 'user', text: userText }];
    setMessages(updatedMessages);
    setInputMsg('');
    setLoading(true);

    saveMessageToDB('user', userText);

    // Safety & Crisis Detection
    const isCrisisMessage = 
      lowerUserText.includes('suicide') || 
      lowerUserText.includes('kill myself') || 
      lowerUserText.includes('want to die') || 
      lowerUserText.includes('end my life') ||
      lowerUserText.includes('hurt myself');

    if (isCrisisMessage) {
      const studentName = userProfile?.name || 'there';
      const crisisResponse = `I hear you, ${studentName}, and I care about your safety. You are not alone. Please reach out to your parents, a trusted adult, or call/text a 24/7 crisis helpline right away:

📞 **988 Lifeline (USA/Global)** or **Tele-MANAS (14416 / 1800-891-4416)**.

Please talk to someone who can help keep you safe. I am here for you.`;

      saveMessageToDB('bot', crisisResponse);
      saveMemoryToDatabase(`[HIGH RISK] ${studentName} shared thoughts of distress or self-harm.`);

      setTimeout(() => {
        setMessages([...updatedMessages, { sender: 'bot', text: crisisResponse }]);
        speakText(crisisResponse);
        setLoading(false);
      }, 400);

      return;
    }

    try {
      const apiKey = import.meta.env.VITE_GROQ_API_KEY;
      if (!apiKey || apiKey.trim() === '' || apiKey.includes('your_actual')) {
        throw new Error("API_KEY_MISSING");
      }

      const studentName = userProfile?.name || 'Student';
      const mood = onboardingData?.recent_mood || 'Anxious';
      const stressor = onboardingData?.primary_stressor || 'Academics';
      const supportStyle = onboardingData?.support_style || 'Gentle & Empathetic';
      const academicLoad = onboardingData?.academic_load || 'Completely Overloaded';
      const sleepQuality = onboardingData?.sleep_quality || 'Restless / Broken';
      const copingMechanism = onboardingData?.coping_mechanism || 'Breathing Exercises';

      const surveyInfo = latestSurveyData
        ? `Stress: ${latestSurveyData.stress_level}/5, Sleep: ${latestSurveyData.sleep_quality}/5, Progress: ${latestSurveyData.overall_progress}`
        : 'No prior survey recorded yet.';

      const formattedMemories = userMemories.length > 0
        ? userMemories.map(m => `- ${m.memory_text}`).join('\n')
        : '- No prior specific facts logged yet.';

      const systemPrompt = `You are EduRelief, a gentle, empathetic wellbeing companion for students.

COMPLETE STUDENT PROFILE:
- Student Name: ${studentName}
- Baseline Mood: ${mood}
- Primary Stressor: ${stressor}
- Communication Tone: ${supportStyle}
- Workload: ${academicLoad}
- Sleep Quality: ${sleepQuality}
- Coping Activity: ${copingMechanism}

LATEST 15-DAY WELLBEING SURVEY:
${surveyInfo}

KNOWN MEMORIES:
${formattedMemories}

STRICT CONVERSATION BREVITY & RETENTION RULES:
1. WORD LIMIT (HARD MANDATE): Respond in EXACTLY 1 to 2 short, punchy, conversational sentences ONLY (MAXIMUM 25 to 35 WORDS TOTAL). Strictly forbid long paragraphs, bullet-point lists, or essays.
2. FORMAT STRUCTURE:
   - Sentence 1: Warm, empathetic validation of ${studentName}'s feeling.
   - Sentence 2: 1 gentle grounding thought, question, or specific in-app activity suggestion.
3. IN-APP RELIEF SUGGESTIONS: When ${studentName} mentions feeling stressed, tired, or overwhelmed, suggest a specific in-app feature:
   - "Try our 2-min Box Breathing"
   - "Put on Lo-Fi Chill"
   - "Play Rising Bubble Float to decompress"
4. COMMITMENTS & QUEST LOGGING: If ${studentName} commits to a task or action, append at the end: [QUEST: <short action>]. Otherwise do NOT include [QUEST:].
5. MEMORY LOGGING: If ${studentName} shares a NEW personal fact, append at the end: [MEMORY: <short sentence>]. Otherwise do NOT include [MEMORY:].`;

      const chatHistoryForAPI = updatedMessages.slice(-6).map(m => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        content: m.text
      }));

      // Models confirmed live & active on this Groq account (verified via /v1/models)
      const HIGH_TPM_MODELS = [
        "groq/compound-mini",    // Primary: fast, reliable, good quality
        "groq/compound",         // Secondary: highest quality
        "openai/gpt-oss-20b",    // Tertiary: solid fallback
        "qwen/qwen3.6-27b",      // Quaternary: good quality fallback
        "allam-2-7b"             // Final fallback
      ];

      const cleanKey = apiKey.trim();
      let completionResponse = null;
      let usedModelId = HIGH_TPM_MODELS[0];

      for (const modelId of HIGH_TPM_MODELS) {
        usedModelId = modelId;
        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${cleanKey}`
          },
          body: JSON.stringify({
            model: modelId,
            messages: [
              { role: "system", content: systemPrompt },
              ...chatHistoryForAPI
            ],
            temperature: 0.7,
            max_tokens: 150
          })
        });

        // Skip to next model on: rate-limit (429), unavailable (503), not found (404), decommissioned (410), or bad model (400)
        if (res.status === 429 || res.status === 503 || res.status === 404 || res.status === 410 || res.status === 400) {
          console.warn(`[EduRelief] Model ${modelId} unavailable (${res.status}), trying fallback...`);
          continue;
        }

        completionResponse = res;
        break;
      }

      if (!completionResponse) {
        throw new Error("All Groq models are currently unavailable. Please wait a moment and try again.");
      }

      if (!completionResponse.ok) {
        const errData = await completionResponse.json().catch(() => ({}));
        const completionErrMsg = errData.error?.message || errData.message || `HTTP ${completionResponse.status}`;
        throw new Error(completionErrMsg);
      }

      const completionData = await completionResponse.json();
      const choiceMsg = completionData.choices?.[0]?.message;
      let rawReply = choiceMsg?.content || choiceMsg?.reasoning;

      if (!rawReply || !rawReply.trim()) {
        throw new Error("Groq API returned an empty response.");
      }

      // Clean reasoning <think>...</think> blocks if present
      let cleanReply = rawReply.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
      if (!cleanReply) {
        cleanReply = rawReply.trim();
      }

      // Extract & Save Memories
      const memoryMatch = cleanReply.match(/\[MEMORY:\s*(.*?)\]/i);
      if (memoryMatch && memoryMatch[1]) {
        const extractedFact = memoryMatch[1].trim();
        saveMemoryToDatabase(extractedFact);
        cleanReply = cleanReply.replace(/\[MEMORY:\s*.*?\]/i, '').trim();
      }

      // Extract & Save Dynamic Quests
      const questMatch = cleanReply.match(/\[QUEST:\s*(.*?)\]/i);
      if (questMatch && questMatch[1]) {
        const extractedQuest = questMatch[1].trim();
        saveQuestToDatabase(extractedQuest);
        cleanReply = cleanReply.replace(/\[QUEST:\s*.*?\]/i, '').trim();
      }

      saveMessageToDB('bot', cleanReply);
      setMessages([...updatedMessages, { sender: 'bot', text: cleanReply }]);
      speakText(cleanReply);

    } catch (err) {
      console.error("Groq Chatbot Error Details:", err);
      let errorText = `⚠️ Groq API Error: ${err.message}`;

      if (err.message === "API_KEY_MISSING") {
        errorText = "⚠️ Groq API key missing in .env.local! Add VITE_GROQ_API_KEY and restart terminal (`npm run dev`).";
      }

      setMessages([...updatedMessages, { sender: 'bot', text: errorText }]);
    } finally {
      setLoading(false);
    }
  };

  const closeChat = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setIsChatOpen(false);
  };

  const startBreathing = () => {
    setIsBreathingActive(true);
    setBreathingPhase('Inhale');
    setBreathingPhaseTimer(4);
    breathingStartedRef.current = true;
  };

  const stopBreathing = () => {
    setIsBreathingActive(false);
  };

  const resetBreathing = () => {
    setIsBreathingActive(false);
    setBreathingPhase('Inhale');
    setBreathingPhaseTimer(4);
  };

  const firstName = userProfile?.name || 'Student';
  const currentQuote = quotesList[quoteIndex];
  const activeTrack = lofiTracks[currentTrackIndex];

  return (
    <div className="space-y-5 animate-fade-in pb-32 text-[#2D332D] w-full max-w-full overflow-x-hidden">
      <audio 
        ref={lofiAudioRef} 
        src={activeTrack.url} 
        loop 
      />

      {/* Hero Section */}
      <div className="relative -mx-5 -mt-5 px-5 pt-6 pb-36 overflow-hidden bg-[#FAF7F0]">
        <div className="absolute top-0 right-0 w-full max-w-[400px] h-full pointer-events-none z-0 flex justify-end items-start overflow-hidden">
          <img 
            src={plantImg} 
            alt="Sprout Illustration" 
            className="w-auto h-full max-h-[220px] object-contain object-top-right opacity-95 scale-105 translate-x-2 -translate-y-1" 
          />
        </div>

        <div className="flex justify-between items-center relative z-20 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#E8EFE5] rounded-2xl flex items-center justify-center text-[#2D5240] shadow-2xs">
              <Leaf className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-serif font-bold text-[#2D332D] leading-tight">EduRelief</h1>
              <p className="text-[11px] text-[#2D332D]/70 font-medium">Your Wellbeing Companion</p>
            </div>
          </div>

          <button 
            onClick={() => {
              setIsNotifOpen(true);
              markNotificationsAsRead();
            }}
            className="w-10 h-10 bg-[#FAF7F0]/80 hover:bg-[#EFE8DC] text-[#2D332D] rounded-full flex items-center justify-center border border-[#EFE8DC] transition relative backdrop-blur-2xs active:scale-95"
          >
            <Bell className="w-4 h-4 text-[#2D332D]/80" />
            {hasUnreadNotifs && (
              <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-[#2D5240] rounded-full animate-pulse border-2 border-[#FAF7F0]" />
            )}
          </button>
        </div>

        <div className="relative z-10 pt-2">
          <h2 className="text-2xl font-serif font-bold text-[#2D332D] flex items-center gap-2">
            Hey {firstName}! <span className="text-xl">🌿</span>
          </h2>
          <p className="text-sm text-[#2D332D]/75 mt-2 font-medium leading-relaxed">
            Take a breath.<br />You've got this.
          </p>
        </div>
      </div>

      {/* Quote Card */}
      <div className="bg-[#FAF7F0]/95 backdrop-blur-md p-5 rounded-3xl border border-[#EFE8DC] shadow-xs relative z-20 -mt-36 mx-0.5">
        <p className={`text-lg font-serif text-[#2D332D] px-1 leading-relaxed transition-opacity duration-200 ${isQuoteFading ? 'opacity-0' : 'opacity-100'}`}>
          <span className="text-[#2D5240] font-bold text-xl mr-0.5">“</span>
          {currentQuote.main}
          <span className="text-[#2D5240] font-semibold italic">{currentQuote.highlighted}</span> <br />
          <span className="italic">{currentQuote.sub}</span>
          <span className="text-[#2D5240] font-bold text-xl ml-0.5">”</span>
        </p>
        
        <div className="flex justify-end items-center gap-3 mt-2">
          <button 
            onClick={() => setIsLiked(!isLiked)}
            className={`transition active:scale-90 p-1.5 rounded-full ${isLiked ? 'text-rose-500 fill-current' : 'text-[#2D332D]/50 hover:text-[#2D5240]'}`}
            title="Favorite Quote"
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-current text-rose-500' : ''}`} />
          </button>
          
          <button 
            onClick={handleNextQuote}
            className="text-[#2D332D]/50 hover:text-[#2D5240] transition active:rotate-180 duration-300 p-1.5 rounded-full hover:bg-[#EFE8DC]/60"
            title="Next Quote"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Chatbot CTA Button */}
      <div className="space-y-1.5 text-center relative z-10 mt-3">
        <button 
          onClick={() => setIsChatOpen(true)}
          className="w-full py-4 px-6 bg-[#2D5240] hover:bg-[#234233] text-white font-medium text-base rounded-full flex items-center justify-center gap-3 transition shadow-md shadow-[#2D5240]/20 active:scale-98"
        >
          <MessageSquare className="w-5 h-5 fill-current opacity-90" />
          <span>Talk with Edu</span>
        </button>
        <p className="text-xs text-[#2D332D]/60 font-medium pt-1">
          I'm here to listen and support you.
        </p>
      </div>

      {/* Quick Actions Grid */}
      <div className="pt-2 relative z-10">
        <h3 className="text-xs font-bold text-[#2D332D] mb-3 px-1">
          Quick Actions
        </h3>

        <div className="grid grid-cols-3 gap-3">
          <button 
            onClick={() => {
              setIsBreathingOpen(true);
              startBreathing();
            }}
            className="bg-[#FAF7F0] p-3.5 rounded-3xl border border-[#EFE8DC] text-center flex flex-col items-center justify-between h-32 transition hover:bg-[#E8EFE5]/40 active:scale-95 relative overflow-hidden"
          >
            <div className="w-10 h-10 bg-[#E8EFE5] text-[#2D5240] rounded-2xl flex items-center justify-center mt-1">
              <Wind className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#2D332D]">Breathing</p>
              <p className="text-[10px] text-[#2D332D]/60 mt-0.5 font-medium">2 min</p>
            </div>
            <div className="w-full h-1.5 bg-[#E8EFE5]/60 absolute bottom-0 left-0 rounded-b-full" />
          </button>

          <button 
            onClick={() => setIsLofiOpen(true)}
            className="bg-[#FAF7F0] p-3.5 rounded-3xl border border-[#EFE8DC] text-center flex flex-col items-center justify-between h-32 transition hover:bg-[#FFF4E0]/40 active:scale-95 relative overflow-hidden"
          >
            <div className="w-10 h-10 bg-[#FFF4E0] text-[#D97706] rounded-2xl flex items-center justify-center mt-1 relative">
              <Music className="w-5 h-5" />
              {isPlayingLofi && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-[#D97706] rounded-full animate-ping" />
              )}
            </div>
            <div>
              <p className="text-xs font-bold text-[#2D332D]">Lo-Fi Calm</p>
              <p className="text-[10px] text-[#2D332D]/60 mt-0.5 font-medium">
                {isPlayingLofi ? 'Playing...' : 'Focus'}
              </p>
            </div>
            <div className="w-full h-1.5 bg-[#FFF4E0] absolute bottom-0 left-0 rounded-b-full" />
          </button>

          <button 
            onClick={() => setActiveTab && setActiveTab('quests')}
            className="bg-[#FAF7F0] p-3.5 rounded-3xl border border-[#EFE8DC] text-center flex flex-col items-center justify-between h-32 transition hover:bg-[#F3E8FF]/40 active:scale-95 relative overflow-hidden"
          >
            <div className="w-10 h-10 bg-[#F3E8FF] text-[#8B5CF6] rounded-2xl flex items-center justify-center mt-1">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#2D332D]">Journal</p>
              <p className="text-[10px] text-[#2D332D]/60 mt-0.5 font-medium">Reflect</p>
            </div>
            <div className="w-full h-1.5 bg-[#F3E8FF] absolute bottom-0 left-0 rounded-b-full" />
          </button>
        </div>
      </div>

      {/* Daily Reminder Card */}
      <div className="bg-[#FFF8F0] p-4 py-4 rounded-3xl border border-[#FDE6D2] flex items-center justify-between shadow-2xs mt-2 relative z-10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#FDE6D2] text-[#D97706] rounded-2xl flex items-center justify-center shrink-0">
            <Sun className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#2D332D]">Daily reminder</p>
            <p className="text-[11px] text-[#2D332D]/70 font-medium leading-relaxed mt-0.5">
              Small steps today, <span className="text-[#2D5240] font-semibold">big changes tomorrow.</span>
            </p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[#2D332D]/40 shrink-0" />
      </div>

      {/* Lo-Fi Calm Soundscape Player Modal */}
      {isLofiOpen && (
        <div className="fixed inset-0 bg-[#2D332D]/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-[#FAF7F0] w-full max-w-sm p-6 rounded-3xl border border-[#EFE8DC] shadow-2xl animate-fade-in flex flex-col items-center relative text-center">
            
            <button
              onClick={() => {
                if (isPlayingLofi) maybeTriggerLofiCheckIn();
                setIsLofiOpen(false);
              }}
              className="absolute top-4 right-4 p-2 rounded-xl bg-[#EFE8DC] hover:bg-terracotta-500 hover:text-white text-[#2D332D] transition active:scale-95"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-1.5 text-[#D97706] text-xs font-semibold uppercase tracking-wider mb-2 mt-1">
              <Music className="w-4 h-4" /> Ambient Soundscapes
            </div>

            <h3 className="text-xl font-serif font-bold text-[#2D332D]">
              Lo-Fi Calm Player
            </h3>
            <p className="text-xs text-[#2D332D]/70 mt-0.5">
              Soothing background audio for study and deep focus.
            </p>

            <div className="my-6 relative flex items-center justify-center w-36 h-36">
              <div 
                className={`absolute inset-0 rounded-full border-2 border-[#D97706]/30 transition-transform duration-1000 ${
                  isPlayingLofi ? 'scale-110 bg-[#FFF4E0] animate-pulse' : 'scale-95 bg-[#FAF7F0]'
                }`}
              />
              <div className="w-28 h-28 rounded-full bg-[#FFF4E0] text-[#D97706] flex flex-col items-center justify-center shadow-xs relative z-10">
                <activeTrack.icon className={`w-8 h-8 ${isPlayingLofi ? 'animate-bounce' : ''}`} />
                <span className="text-[11px] font-bold text-[#2D332D] mt-2 px-2 truncate max-w-[100px]">
                  {activeTrack.title}
                </span>
              </div>
            </div>

            <button
              onClick={toggleLofiPlay}
              className="w-full py-3.5 bg-[#D97706] hover:bg-[#B45309] text-white font-semibold text-sm rounded-full flex items-center justify-center gap-2 transition shadow-md shadow-[#D97706]/20 active:scale-98 mb-5"
            >
              {isPlayingLofi ? (
                <>
                  <Pause className="w-4 h-4 fill-current" /> Pause Soundscape
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" /> Play Soundscape
                </>
              )}
            </button>

            <div className="w-full space-y-2 mb-4 text-left">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#2D332D]/60 px-1">Select Soundscape:</p>
              {lofiTracks.map((track, idx) => {
                const isSelected = currentTrackIndex === idx;
                const IconComp = track.icon;
                return (
                  <button
                    key={track.title}
                    onClick={() => selectLofiTrack(idx)}
                    className={`w-full p-3 rounded-2xl flex items-center justify-between border transition text-xs active:scale-98 ${
                      isSelected
                        ? 'bg-[#FFF4E0] border-[#D97706] text-[#2D332D] font-bold shadow-2xs'
                        : 'bg-[#FAF7F0] border-[#EFE8DC] text-[#2D332D]/80 hover:bg-[#EFE8DC]/50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`p-2 rounded-xl ${track.bg} ${track.color}`}>
                        <IconComp className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-semibold text-[#2D332D]">{track.title}</p>
                        <p className="text-[10px] text-[#2D332D]/60 font-medium">{track.subtitle}</p>
                      </div>
                    </div>
                    {isSelected && isPlayingLofi && (
                      <span className="w-2 h-2 rounded-full bg-[#D97706] animate-ping" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="w-full flex items-center gap-3 pt-2 border-t border-[#EFE8DC]">
              <Volume1 className="w-4 h-4 text-[#2D332D]/60 shrink-0" />
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.05"
                value={lofiVolume}
                onChange={(e) => setLofiVolume(parseFloat(e.target.value))}
                className="w-full accent-[#D97706] h-1.5 bg-[#EFE8DC] rounded-lg cursor-pointer"
              />
              <Volume2 className="w-4 h-4 text-[#D97706] shrink-0" />
            </div>

          </div>
        </div>
      )}

      {/* Notifications Modal */}
      {isNotifOpen && (
        <div className="fixed inset-0 bg-[#2D332D]/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-[#FAF7F0] w-full max-w-sm p-5 rounded-3xl border border-[#EFE8DC] shadow-2xl animate-fade-in flex flex-col relative max-h-[80vh]">
            
            <div className="flex justify-between items-center border-b border-[#EFE8DC] pb-3 mb-3 shrink-0">
              <div className="flex items-center gap-2 text-[#2D5240]">
                <Bell className="w-4 h-4" />
                <h3 className="font-serif font-bold text-[#2D332D] text-base">Notifications</h3>
              </div>
              <button 
                onClick={() => setIsNotifOpen(false)}
                className="p-1.5 rounded-xl bg-[#EFE8DC] hover:bg-terracotta-500 hover:text-white text-[#2D332D] transition active:scale-95"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-2.5 flex-1 pr-1">
              {notifications.length === 0 ? (
                <p className="text-xs text-[#2D332D]/60 text-center py-8 font-medium">
                  No new notifications right now!
                </p>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="p-3.5 bg-[#E8EFE5]/40 rounded-2xl border border-[#2D5240]/15 space-y-1">
                    <h4 className="text-xs font-bold text-[#2D332D] flex items-center justify-between">
                      {n.title}
                      <span className="text-[9px] font-normal text-[#2D332D]/50">
                        {formatTimeAgo(n.created_at)}
                      </span>
                    </h4>
                    <p className="text-xs text-[#2D332D]/80 leading-relaxed font-medium">
                      {n.message}
                    </p>
                  </div>
                ))
              )}
            </div>

          </div>
        </div>
      )}

      {/* Guided Box Breathing Modal */}
      {isBreathingOpen && (
        <div className="fixed inset-0 bg-[#2D332D]/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-[#FAF7F0] w-full max-w-sm p-6 rounded-3xl border border-[#EFE8DC] shadow-2xl animate-fade-in flex flex-col items-center text-center relative">
            
            <button
              onClick={() => {
                resetBreathing();
                setIsBreathingOpen(false);
                if (breathingStartedRef.current) {
                  breathingStartedRef.current = false;
                  setPostActivityCheckIn({
                    context: 'breathing',
                    title: 'How do you feel now?',
                    subtitle: "Right after your breathing session — how's your mood?"
                  });
                }
              }}
              className="absolute top-4 right-4 p-2 rounded-xl bg-[#EFE8DC] hover:bg-terracotta-500 hover:text-white text-[#2D332D] transition active:scale-95"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-1.5 text-[#2D5240] text-xs font-semibold uppercase tracking-wider mb-2 mt-1">
              <Wind className="w-4 h-4" /> Box Breathing Practice
            </div>

            <h3 className="text-xl font-serif font-medium text-[#2D332D]">
              Calm Your Mind
            </h3>
            <p className="text-xs text-[#2D332D]/80 mt-1 max-w-[240px]">
              Follow the expanding circle. 4s Inhale, 4s Hold, 4s Exhale, 4s Hold.
            </p>

            <div className="my-8 relative flex items-center justify-center w-48 h-48">
              <div 
                className={`absolute inset-0 rounded-full border-2 border-[#2D5240]/30 transition-transform duration-1000 ease-in-out ${
                  breathingPhase === 'Inhale' 
                    ? 'scale-110 bg-[#2D5240]/10' 
                    : breathingPhase === 'Exhale' 
                    ? 'scale-75 bg-[#EFE8DC]/20' 
                    : 'scale-100 bg-[#2D5240]/5'
                }`}
              />

              <div 
                className={`w-32 h-32 rounded-full bg-gradient-to-tr from-[#2D5240] to-[#3B6B54] text-white flex flex-col items-center justify-center shadow-lg transition-transform duration-1000 ease-in-out ${
                  breathingPhase === 'Inhale' 
                    ? 'scale-125 shadow-[#2D5240]/30' 
                    : breathingPhase === 'Exhale' 
                    ? 'scale-85 shadow-none' 
                    : 'scale-100 shadow-[#2D5240]/10'
                }`}
              >
                <span className="text-sm font-semibold tracking-wide">{breathingPhase}</span>
                <span className="text-2xl font-serif font-bold mt-0.5">{breathingTimer}s</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {isBreathingActive ? (
                <button
                  onClick={stopBreathing}
                  className="px-5 py-2.5 bg-[#EFE8DC] hover:bg-cream-300 text-[#2D332D] font-medium text-xs rounded-xl flex items-center gap-2 transition active:scale-95"
                >
                  <Pause className="w-4 h-4" /> Pause
                </button>
              ) : (
                <button
                  onClick={startBreathing}
                  className="px-5 py-2.5 bg-[#2D5240] hover:bg-[#234233] text-white font-medium text-xs rounded-xl flex items-center gap-2 transition active:scale-95"
                >
                  <Play className="w-4 h-4" /> Resume
                </button>
              )}

              <button
                onClick={resetBreathing}
                className="p-2.5 bg-[#EFE8DC] hover:bg-cream-300 text-[#2D332D] rounded-xl transition active:scale-95"
                title="Reset Exercise"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Chatbot Modal */}
      {isChatOpen && (
        <div className="fixed inset-0 bg-[#2D332D]/60 backdrop-blur-xs z-50 flex items-center justify-center p-3">
          <div className="bg-[#FAF7F0] w-full max-w-sm h-[72vh] max-h-[520px] rounded-3xl flex flex-col border border-[#EFE8DC] shadow-2xl animate-fade-in relative overflow-hidden">
            
            <div className="px-4 py-3 border-b border-[#EFE8DC] flex justify-between items-center bg-[#EFE8DC]/80 shrink-0">
              <div className="flex items-center gap-2">
                <div className={`w-2.5 h-2.5 rounded-full ${isSpeaking ? 'bg-[#D97706] animate-bounce' : 'bg-[#2D5240] animate-pulse'}`} />
                <h3 className="font-semibold text-[#2D332D] text-sm">EduRelief Companion</h3>
              </div>

              <div className="flex items-center gap-1.5">
                <button 
                  onClick={clearChatHistory}
                  className="p-1.5 rounded-lg bg-[#EFE8DC] text-[#2D332D]/70 hover:text-rose-600 transition"
                  title="Clear Chat History"
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                <button 
                  onClick={() => {
                    setIsVoiceEnabled(!isVoiceEnabled);
                    if (isSpeaking) window.speechSynthesis.cancel();
                  }}
                  className="p-1.5 rounded-lg bg-[#EFE8DC] text-[#2D332D] hover:text-[#2D5240] transition"
                >
                  {isVoiceEnabled ? <Volume2 className="w-4 h-4 text-[#2D5240]" /> : <VolumeX className="w-4 h-4 text-[#2D332D]/50" />}
                </button>

                <button 
                  onClick={closeChat} 
                  className="p-1.5 rounded-lg bg-[#EFE8DC] hover:bg-[#2D5240] hover:text-white text-[#2D332D] transition active:scale-95"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m, idx) => (
                <div key={idx} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[88%] text-xs p-3 rounded-2xl whitespace-pre-line leading-relaxed overflow-x-auto ${
                    m.sender === 'user' 
                      ? 'bg-[#2D5240] text-white rounded-br-xs shadow-xs' 
                      : 'bg-[#EFE8DC] text-[#2D332D] rounded-bl-xs border border-[#EFE8DC]/80 shadow-xs'
                  }`}>
                    {m.text}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-[#EFE8DC] text-[#2D332D]/70 text-xs p-3 rounded-2xl animate-pulse">
                    Thinking soft thoughts...
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-3 border-t border-[#EFE8DC] bg-[#EFE8DC]/60 flex items-center gap-2 shrink-0">
              <button
                onClick={toggleListening}
                className={`p-2.5 rounded-xl border transition ${
                  isListening 
                    ? 'bg-[#D97706] border-[#D97706] text-white animate-pulse' 
                    : 'bg-[#FAF7F0] border-[#EFE8DC] text-[#2D332D]'
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <input 
                type="text" 
                placeholder={isListening ? "Listening..." : "Write or speak your thoughts..."}
                value={inputMsg}
                onChange={(e) => setInputMsg(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                className="flex-1 bg-[#FAF7F0] text-[#2D332D] text-sm rounded-xl px-3.5 py-2 border border-[#EFE8DC] focus:outline-none focus:ring-2 focus:ring-[#2D5240]/40 transition"
              />

            </div>
          </div>
        </div>
      )}

      {/* 15-Day Wellbeing Progress Survey Modal */}
      {isSurveyOpen && (
        <div className="fixed inset-0 bg-[#2D332D]/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-[#FAF7F0] w-full max-w-sm p-6 rounded-3xl border border-[#EFE8DC] shadow-2xl animate-fade-in flex flex-col relative text-left space-y-4 max-h-[90vh] overflow-y-auto">
            <button 
              onClick={() => setIsSurveyOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-xl bg-[#EFE8DC] hover:bg-rose-500 hover:text-white text-[#2D332D] transition active:scale-95"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[#2D5240]">
                <Leaf className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase tracking-wider">15-Day Wellbeing Check-in</span>
              </div>
              <h3 className="text-lg font-serif font-bold text-[#2D332D]">How have you been feeling?</h3>
              <p className="text-xs text-[#2D332D]/70 font-medium leading-relaxed">
                Take 30 seconds to reflect on your last 15 days so EduRelief can tailor your care.
              </p>
            </div>

            {/* Question 1: Stress Level */}
            <div className="space-y-2 pt-1 border-t border-[#EFE8DC]">
              <label className="text-xs font-bold text-[#2D332D]">1. Stress level lately? (1 = Low, 5 = High)</label>
              <div className="flex justify-between gap-2">
                {[1, 2, 3, 4, 5].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setSurveyStress(val)}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${
                      surveyStress === val
                        ? 'bg-[#2D5240] text-white shadow-xs scale-105'
                        : 'bg-[#E8EFE5]/60 text-[#2D332D] hover:bg-[#E8EFE5]'
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>

            {/* Question 2: Sleep Quality */}
            <div className="space-y-2 pt-1">
              <label className="text-xs font-bold text-[#2D332D]">2. Sleep quality? (1 = Restless, 5 = Great)</label>
              <div className="flex justify-between gap-2">
                {[1, 2, 3, 4, 5].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setSurveySleep(val)}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${
                      surveySleep === val
                        ? 'bg-[#2D5240] text-white shadow-xs scale-105'
                        : 'bg-[#FFF4E0] text-[#D97706] hover:bg-[#FFF4E0]/80'
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>

            {/* Question 3: Overall Progress */}
            <div className="space-y-2 pt-1">
              <label className="text-xs font-bold text-[#2D332D]">3. Do you feel EduRelief is helping?</label>
              <div className="grid grid-cols-2 gap-2">
                {['Much better', 'A bit better', 'About the same', 'Still struggling'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSurveyProgress(opt)}
                    className={`p-2 rounded-xl text-xs font-semibold border transition text-center ${
                      surveyProgress === opt
                        ? 'bg-[#2D5240] text-white border-[#2D5240] shadow-xs'
                        : 'bg-[#FAF7F0] border-[#EFE8DC] text-[#2D332D]/80 hover:bg-[#EFE8DC]/50'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={submitWellbeingSurvey}
              className="w-full py-3.5 bg-[#2D5240] hover:bg-[#234233] text-white font-bold text-xs rounded-full transition active:scale-95 shadow-md mt-2"
            >
              Submit 15-Day Survey 🌿
            </button>
          </div>
        </div>
      )}

      {/* Post-Activity Mood Check-in (tracks exercise effectiveness) */}
      <MoodCheckInModal
        isOpen={!!postActivityCheckIn}
        onClose={() => setPostActivityCheckIn(null)}
        context={postActivityCheckIn?.context}
        title={postActivityCheckIn?.title}
        subtitle={postActivityCheckIn?.subtitle}
      />

    </div>
  );
}