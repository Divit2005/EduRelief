import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { 
  User, Shield, Trash2, LogOut, Bell, Heart, Moon, 
  ChevronRight, AlertTriangle, Check, X 
} from 'lucide-react';

export default function SettingsPage() {
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  useEffect(() => {
    fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        // Fetch profile record from database
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        // Dynamically extract name and email from profile or metadata
        const userName = profile?.name || user.user_metadata?.name || 'Student';
        const userEmail = profile?.email || user.email || 'student@example.com';

        setUserProfile({ name: userName, email: userEmail });
      }
    } catch (err) {
      console.error("Error fetching settings profile:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    localStorage.removeItem('edurelief_onboarding_done');
    await supabase.auth.signOut();
  };

  // 🗑️ Delete Account Functionality
  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        await supabase.from('user_memories').delete().eq('user_id', user.id);
        await supabase.from('user_notifications').delete().eq('user_id', user.id);
        await supabase.from('onboarding_responses').delete().eq('user_id', user.id);
        await supabase.from('profiles').delete().eq('id', user.id);
      }

      localStorage.clear();
      await supabase.auth.signOut();
      
    } catch (err) {
      console.error("Delete account error:", err);
      alert("⚠️ Error deleting user account data: " + err.message);
      setIsDeleting(false);
      setShowConfirmModal(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in pb-8 text-[#2D332D]">
      
      {/* Header */}
      <div className="pt-2">
        <h1 className="text-xl font-serif font-bold text-[#2D332D]">Account Settings</h1>
        <p className="text-xs text-[#2D332D]/70 font-medium">Manage your profile and account settings</p>
      </div>

      {/* Dynamic User Profile Card */}
      <div className="bg-[#FAF7F0] p-4 rounded-3xl border border-[#EFE8DC] flex items-center gap-3.5 shadow-2xs">
        <div className="w-12 h-12 bg-[#2D5240] text-white rounded-2xl flex items-center justify-center font-bold text-lg font-serif shrink-0">
          {userProfile?.name ? userProfile.name.charAt(0).toUpperCase() : 'S'}
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-bold text-[#2D332D] truncate">
            {loading ? 'Loading...' : userProfile?.name}
          </h2>
          <p className="text-xs text-[#2D332D]/60 truncate font-medium">
            {loading ? '...' : userProfile?.email}
          </p>
        </div>
      </div>

      {/* Actions Section */}
      <div className="space-y-2 pt-2">
        <h3 className="text-xs font-bold text-[#2D332D]/70 uppercase tracking-wider px-1">
          Account Actions
        </h3>

        <div className="bg-[#FAF7F0] rounded-3xl border border-[#EFE8DC] overflow-hidden divide-y divide-[#EFE8DC]">
          <button 
            onClick={handleSignOut}
            className="w-full p-3.5 flex items-center justify-between hover:bg-[#EFE8DC]/40 transition text-left active:scale-98"
          >
            <div className="flex items-center gap-3 text-[#2D332D]">
              <div className="w-8 h-8 bg-[#EFE8DC] text-[#2D332D] rounded-xl flex items-center justify-center">
                <LogOut className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold">Sign Out</span>
            </div>
            <ChevronRight className="w-4 h-4 text-[#2D332D]/40" />
          </button>

          <button 
            onClick={() => setShowConfirmModal(true)}
            className="w-full p-3.5 flex items-center justify-between hover:bg-rose-50 transition text-left active:scale-98"
          >
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-8 h-8 bg-rose-100 text-rose-600 rounded-xl flex items-center justify-center">
                <Trash2 className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold">Delete Account</span>
            </div>
            <ChevronRight className="w-4 h-4 text-rose-400" />
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-[#2D332D]/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-[#FAF7F0] w-full max-w-xs p-5 rounded-3xl border border-[#EFE8DC] shadow-2xl animate-fade-in flex flex-col text-center relative">
            
            <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-base font-serif font-bold text-[#2D332D]">
              Delete Account?
            </h3>
            <p className="text-xs text-[#2D332D]/70 mt-1.5 leading-relaxed font-medium">
              This will permanently remove all your onboarding data, memories, and notifications. This action cannot be undone.
            </p>

            <div className="flex items-center gap-2.5 mt-5">
              <button
                onClick={() => setShowConfirmModal(false)}
                disabled={isDeleting}
                className="flex-1 py-2.5 bg-[#EFE8DC] hover:bg-[#E2D9CB] text-[#2D332D] text-xs font-semibold rounded-xl transition active:scale-95 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                onClick={handleDeleteAccount}
                disabled={isDeleting}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl transition active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {isDeleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}