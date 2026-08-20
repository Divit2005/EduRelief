import React from 'react';
import { Home, Gamepad2, CheckSquare, TrendingUp, User } from 'lucide-react';

export default function BottomNav({ activeTab, setActiveTab }) {
  const tabs = [
    { id: 'hub', label: 'Hub', icon: Home },
    { id: 'games', label: 'Play', icon: Gamepad2 },
    { id: 'quests', label: 'Quests', icon: CheckSquare },
    { id: 'trends', label: 'Trends', icon: TrendingUp },
    { id: 'settings', label: 'Settings', icon: User }
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-[#FAF7F0]/95 backdrop-blur-md border-t border-[#EFE8DC] px-3 py-2 z-40">
      <div className="flex justify-around items-center">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center gap-1 p-2 rounded-2xl transition active:scale-90 ${
                isActive ? 'text-[#2D5240] font-bold' : 'text-[#2D332D]/50 hover:text-[#2D332D]'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
              <span className="text-[10px] tracking-tight">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}