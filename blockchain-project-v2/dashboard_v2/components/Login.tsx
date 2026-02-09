import React, { useState } from 'react';
import { apiCall } from '../services/api';

interface LoginProps {
  onLoginSuccess: (user: any) => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showHelp, setShowHelp] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const data = await apiCall('/login', 'POST', { username, password });
      
      /**
       * Capturing enterprise_name from database layer for professional display
       */
      onLoginSuccess({
        username: data.user,
        role: data.role,
        org_id: data.org_id,
        enterpriseName: data.enterprise_name // Professional name from backend
      });

    } catch (err: any) {
      setError(err.message || 'Connection to ChickChain failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#022c22] p-4 font-inter">
      <div className="max-w-md w-full bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-emerald-900/20">
        
        <div className="bg-emerald-600 p-10 text-center text-white relative">
          <div className="absolute top-6 right-6">
            <button 
              onClick={() => setShowHelp(!showHelp)}
              className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/40 flex items-center justify-center transition-all"
              title="Identity Guide"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.444 1.103a.5.5 0 00.108.454" />
              </svg>
            </button>
          </div>
          
          <div className="inline-block bg-white/10 p-4 rounded-3xl mb-6 backdrop-blur-md">
            <svg className="w-12 h-12 text-emerald-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h1 className="text-3xl font-black tracking-tighter uppercase">ChickChain</h1>
          <p className="text-emerald-100/70 mt-1 text-[10px] font-black uppercase tracking-[0.3em]">Supply Chain Gateway</p>
        </div>
        
        <div className="p-10 space-y-8">
          {showHelp && (
            <div className="p-5 bg-emerald-50 rounded-2xl border border-emerald-100 animate-in slide-in-from-top-2">
              <h4 className="text-[9px] font-black text-emerald-800 uppercase tracking-widest mb-3">Stakeholder Directory</h4>
              <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-bold">
                  <span className="text-emerald-600">Org1 (Admin)</span>
                  <span className="text-emerald-900 font-mono">admin / admin123</span>
                </div>
                <div className="flex justify-between text-[10px] font-bold border-t border-emerald-100 pt-2">
                  <span className="text-emerald-600">Org2 (Farmer)</span>
                  <span className="text-emerald-900 font-mono">ali / pass123</span>
                </div>
              </div>
              <p className="mt-4 text-[8px] text-emerald-400 font-bold leading-tight">
                Backend maps these identities to Hyperledger Fabric X.509 Certificates via PostgresWalletStore.
              </p>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">
            {error && (
              <div className="p-4 bg-red-50 text-red-600 text-[10px] font-black uppercase tracking-widest rounded-xl border border-red-100 flex items-center gap-3">
                <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
                {error}
              </div>
            )}
            
            <div className="space-y-4">
              <div>
                <label className="block text-[9px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 px-1">Network Identity</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                  </span>
                  <input 
                    type="text" 
                    required
                    className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all text-sm font-bold"
                    placeholder="Username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[9px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 px-1">Security Token</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                  </span>
                  <input 
                    type="password" 
                    required
                    className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all text-sm"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-5 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-200 active:scale-95 disabled:opacity-70 flex items-center justify-center gap-3"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Initialize Secure Session</span>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                </>
              )}
            </button>
          </form>

          <p className="text-center text-[9px] font-black text-gray-300 uppercase tracking-widest">
            Protected by Hyperledger Fabric 2.5
          </p>
        </div>
      </div>
    </div>
  );
};