import React, { useState } from 'react';
import { Smile } from 'lucide-react';
import MoodCheckInModal from './MoodCheckInModal';

export default function MoodCheckInFab() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        title="Quick mood check-in"
        className="fixed bottom-24 right-4 max-w-md mx-auto w-12 h-12 bg-[#2D5240] hover:bg-[#234233] text-white rounded-full shadow-lg shadow-[#2D5240]/30 flex items-center justify-center transition active:scale-90 z-30"
        style={{ right: 'max(1rem, calc((100vw - 28rem) / 2 + 1rem))' }}
      >
        <Smile className="w-5 h-5" />
      </button>

      <MoodCheckInModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        context="quick_checkin"
      />
    </>
  );
}
