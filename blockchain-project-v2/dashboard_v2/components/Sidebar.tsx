'use strict';

import React from 'react';

interface SidebarProps {
  activeTab: 'dashboard' | 'inventory' | 'register' | 'admin';
  onTabChange: (tab: 'dashboard' | 'inventory' | 'register' | 'admin') => void;
  user?: any;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange, user }) => {
  
  const handleLogout = () => {
    window.location.reload(); 
  };

  return (
    <aside className="w-64 bg-emerald-950 text-white flex flex-col h-screen sticky top-0 border-r border-emerald-900/50">
      <div className="p-8">
        <div className="flex items-center space-x-2 mb-12">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
          <span className="text-xl font-black tracking-tighter">CHICKCHAIN</span>
        </div>
        
        <nav className="space-y-2">
          <div className="pb-2">
            <p className="px-4 text-[9px] font-black text-emerald-700 uppercase tracking-[0.2em] mb-2">Analytics</p>
            <button
              onClick={() => onTabChange('dashboard')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all ${
                activeTab === 'dashboard' 
                  ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' 
                  : 'text-emerald-500 hover:bg-emerald-900/50 hover:text-emerald-300'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
              <span>Dashboard</span>
            </button>
          </div>

          <div className="pb-2">
            <p className="px-4 text-[9px] font-black text-emerald-700 uppercase tracking-[0.2em] mb-2 mt-4">Main Menu</p>
            <button
              onClick={() => onTabChange('inventory')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all ${
                activeTab === 'inventory' 
                  ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' 
                  : 'text-emerald-500 hover:bg-emerald-900/50 hover:text-emerald-300'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg>
              <span>Asset Registry</span>
            </button>
          </div>
          
          {user?.role === 'farmer' && (
            <div>
              <p className="px-4 text-[9px] font-black text-emerald-700 uppercase tracking-[0.2em] mb-2 mt-4">Operations</p>
              <button
                onClick={() => onTabChange('register')}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all ${
                  activeTab === 'register' 
                    ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' 
                    : 'text-emerald-500 hover:bg-emerald-900/50 hover:text-emerald-300'
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                <span>Harvest New</span>
              </button>
            </div>
          )}

          {user?.role === 'admin' && (
            <div>
              <p className="px-4 text-[9px] font-black text-emerald-700 uppercase tracking-[0.2em] mb-2 mt-4">Infrastructure</p>
              <button
                onClick={() => onTabChange('admin')}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all ${
                  activeTab === 'admin' 
                    ? 'bg-white text-emerald-950 shadow-lg' 
                    : 'text-emerald-500 hover:bg-emerald-900/50 hover:text-emerald-300'
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                <span>Admin Panel</span>
              </button>
            </div>
          )}
        </nav>
      </div>

      <div className="mt-auto p-8 bg-emerald-900/20 border-t border-emerald-900/50">
        <div className="mb-4">
          <p className="text-[10px] font-black text-emerald-700 uppercase tracking-widest mb-1">Authenticated As</p>
          <p className="text-sm font-black truncate text-emerald-50">{user?.username}</p>
          <p className="text-[9px] font-mono text-emerald-500 uppercase tracking-tighter">
            {user?.role} <span className="opacity-30">|</span> {user?.org_id}
          </p>
        </div>
        
        <button 
          onClick={handleLogout}
          className="w-full py-2 bg-emerald-900/40 hover:bg-red-900/30 hover:text-red-400 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all border border-emerald-800/50 hover:border-red-800/50"
        >
          Logout Session
        </button>
      </div>
    </aside>
  );
};