import React, { useState } from 'react';
import { supabase } from '../supabaseClient';
import { Sparkles, ArrowRight } from 'lucide-react';

export default function AuthPage({ onAuthSuccess }) {
  const [isSignUp, setIsSignUp] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      if (isSignUp) {
        // Sign up passing the user's name in data metadata
        const { error } = await supabase.auth.signUp({ 
          email, 
          password,
          options: {
            data: { name: name }
          }
        });
        if (error) throw error;
        alert("Check your email for the confirmation link!");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      onAuthSuccess();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen max-w-md mx-auto bg-cream-50 text-cream-900 p-6 flex flex-col justify-center animate-fade-in">
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-sage-100 border border-sage-500/30 text-sage-600 rounded-full text-xs font-semibold mb-3">
          <Sparkles className="w-4 h-4" /> Welcome to EduRelief
        </div>
        <h1 className="text-3xl font-serif font-medium text-cream-900">
          {isSignUp ? "Create Your Space" : "Welcome Back"}
        </h1>
        <p className="text-xs text-cream-800/80 mt-1">A safe, calm space for student wellbeing.</p>
      </div>

      <form onSubmit={handleAuth} className="space-y-4 bg-cream-100/90 p-5 rounded-3xl border border-cream-200 shadow-sm">
        {isSignUp && (
          <div>
            <label className="text-xs font-semibold text-cream-800 block mb-1">First Name</label>
            <input 
              type="text" required placeholder="Divit" 
              value={name} onChange={(e) => setName(e.target.value)}
              className="w-full bg-cream-50 text-cream-900 text-sm rounded-xl px-4 py-2.5 border border-cream-200 focus:outline-none focus:ring-2 focus:ring-sage-500/40"
            />
          </div>
        )}

        <div>
          <label className="text-xs font-semibold text-cream-800 block mb-1">Email</label>
          <input 
            type="email" required placeholder="student@university.edu" 
            value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-cream-50 text-cream-900 text-sm rounded-xl px-4 py-2.5 border border-cream-200 focus:outline-none focus:ring-2 focus:ring-sage-500/40"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-cream-800 block mb-1">Password</label>
          <input 
            type="password" required placeholder="••••••••" 
            value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-cream-50 text-cream-900 text-sm rounded-xl px-4 py-2.5 border border-cream-200 focus:outline-none focus:ring-2 focus:ring-sage-500/40"
          />
        </div>

        {errorMsg && <p className="text-xs text-terracotta-500 font-medium">{errorMsg}</p>}

        <button 
          type="submit" disabled={loading}
          className="w-full py-3 bg-sage-500 hover:bg-sage-600 text-white text-sm font-medium rounded-xl flex items-center justify-center gap-2 transition shadow-md shadow-sage-500/20 active:scale-95"
        >
          {loading ? "Processing..." : isSignUp ? "Sign Up" : "Log In"}
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      <button 
        onClick={() => setIsSignUp(!isSignUp)}
        className="mt-6 text-xs text-center text-cream-800/80 hover:text-cream-900 font-medium transition"
      >
        {isSignUp ? "Already have an account? Log In" : "Need an account? Sign Up"}
      </button>
    </div>
  );
}