'use strict';

import React, { useState, useEffect, useCallback } from 'react';
import { apiCall } from '../services/api';

interface Participant {
  username: string;
  enterprise_name: string;
  role?: string;
  org_id?: string;
}

export const AdminPanel: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [status, setStatus] = useState<{ type: 'success' | 'error' | null, message: string }>({ type: null, message: '' });
  
  const [regData, setRegData] = useState({
    username: '',
    password: '',
    role: 'farmer',
    enterpriseName: '', 
    orgId: 'Org2',
    adminLabel: 'org2Admin'
  });

  const fetchParticipants = useCallback(async () => {
    try {
      // The endpoint returns { success: true, data: [{username, enterprise_name}, ...] }
      const res = await apiCall('/admin/participants', 'GET');
      if (res.success && res.data) {
        setParticipants(res.data);
      }
    } catch (err) {
      console.error("Failed to refresh participant registry", err);
    }
  }, []);

  useEffect(() => {
    fetchParticipants();
  }, [fetchParticipants]);

  const handleOrgChange = (org: string) => {
    const orgNum = org.replace('Org', '');
    const roleMap: Record<string, string> = {
      'Org2': 'farmer',
      'Org3': 'slaughterhouse',
      'Org4': 'distributor',
      'Org5': 'producer'
    };

    setRegData({
      ...regData,
      orgId: org,
      role: (roleMap[org] || regData.role) as any,
      adminLabel: `org${orgNum}Admin`
    });
  };

  const runTask = async (endpoint: string, payload: any = {}) => {
    setLoading(true);
    setStatus({ type: null, message: '' });
    try {
      const res = await apiCall(`/admin${endpoint}`, 'POST', payload);
      if (res.success) {
        setStatus({ type: 'success', message: res.message || 'Operation successful.' });
        // Clear form on success
        setRegData(prev => ({ ...prev, username: '', password: '', enterpriseName: '' }));
        // Refresh the list immediately
        fetchParticipants();
      } else {
        throw new Error(res.message || 'Task failed');
      }
    } catch (err: any) {
      setStatus({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      {/* 1. ONBOARDING FORM */}
      <section className="space-y-6">
        <header className="mb-2">
          <h2 className="text-xl font-black text-gray-900 uppercase tracking-tighter">Network Onboarding</h2>
          <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Initialize Node Certificates</p>
        </header>

        <div className="bg-white border border-gray-100 rounded-2xl p-8 shadow-sm">
          <div className="mb-8 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>
            </div>
            <div>
              <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">Register Participant</h3>
              <p className="text-[10px] text-gray-400 uppercase font-bold">Commit identity to Fabric CA & Registry</p>
            </div>
          </div>

          {status.type && (
            <div className={`mb-6 p-4 rounded-xl border text-[10px] font-black uppercase tracking-widest flex items-center gap-3 ${status.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-red-50 border-red-100 text-red-600'}`}>
              <span className={`w-2 h-2 rounded-full ${status.type === 'success' ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`}></span>
              {status.message}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="space-y-2">
                <label className="block text-[9px] font-black text-gray-400 uppercase tracking-[0.2em] px-1">Professional Enterprise Name</label>
                <input 
                  type="text" 
                  className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none text-sm font-bold transition-all shadow-inner"
                  placeholder="Enterprise Name"
                  value={regData.enterpriseName}
                  onChange={(e) => setRegData({...regData, enterpriseName: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-[9px] font-black text-gray-400 uppercase tracking-[0.2em] px-1">Network Username</label>
                  <input 
                    type="text" 
                    className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none text-sm font-bold transition-all shadow-inner"
                    placeholder="Technical Username"
                    value={regData.username}
                    onChange={(e) => setRegData({...regData, username: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-[9px] font-black text-gray-400 uppercase tracking-[0.2em] px-1">Secure Password</label>
                  <input 
                    type="password" 
                    className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none text-sm transition-all shadow-inner"
                    placeholder="Network Password"
                    value={regData.password}
                    onChange={(e) => setRegData({...regData, password: e.target.value})}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-[9px] font-black text-gray-400 uppercase tracking-[0.2em] px-1">Organization Node (MSP)</label>
                  <select 
                    className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 text-xs font-bold transition-all shadow-inner"
                    value={regData.orgId}
                    onChange={(e) => handleOrgChange(e.target.value)}
                  >
                    <option value="Org2">Org 2 (Farmer)</option>
                    <option value="Org3">Org 3 (Slaughterhouse)</option>
                    <option value="Org4">Org 4 (Distributor)</option>
                    <option value="Org5">Org 5 (Producer)</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="block text-[9px] font-black text-gray-400 uppercase tracking-[0.2em] px-1">Supply Chain Role</label>
                  <select 
                    className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 text-xs font-bold transition-all shadow-inner"
                    value={regData.role}
                    onChange={(e) => setRegData({...regData, role: e.target.value as any})}
                  >
                    <option value="farmer">farmer</option>
                    <option value="slaughterhouse">slaughterhouse</option>
                    <option value="distributor">distributor</option>
                    <option value="producer">producer</option>
                    <option value="admin">admin</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="bg-emerald-950 rounded-[2rem] p-8 text-white flex flex-col justify-center items-center shadow-2xl border border-emerald-900/50 text-center">
              <button 
                disabled={loading || !regData.username || !regData.password || !regData.enterpriseName}
                onClick={() => runTask('/onboard-user', regData)}
                className="w-full py-5 bg-emerald-500 text-white rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] hover:bg-emerald-400 transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed shadow-lg"
              >
                {loading ? 'Committing...' : 'Commit Participant'}
              </button>
              <p className="mt-6 text-[10px] text-emerald-500/60 uppercase font-black leading-relaxed">Generates X.509 Certificates and syncs the identity registry.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PARTICIPANT REGISTRY */}
      <section className="space-y-6">
        <header className="flex justify-between items-end">
          <div>
            <h2 className="text-xl font-black text-gray-900 uppercase tracking-tighter">Stakeholder Registry</h2>
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Authorized Network Participants</p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 rounded-lg">
             <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
             <span className="text-[9px] font-black text-emerald-700 uppercase tracking-widest">Live Network</span>
          </div>
        </header>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Enterprise Identity</th>
                  <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Technical ID</th>
                  <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {participants.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-8 py-12 text-center text-[10px] font-black text-gray-300 uppercase tracking-widest">
                      No participants found in registry
                    </td>
                  </tr>
                ) : (
                  participants.map((p, idx) => (
                    <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-8 py-5">
                        <div className="flex flex-col">
                          <span className="text-sm font-black text-gray-900 uppercase tracking-tight">{p.enterprise_name}</span>
                          <span className="text-[9px] font-bold text-emerald-600 uppercase tracking-widest">Verified Partner</span>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <span className="text-xs font-mono font-bold text-gray-500 bg-gray-100 px-2 py-1 rounded">{p.username}</span>
                      </td>
                      <td className="px-8 py-5">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-black bg-emerald-100 text-emerald-800 uppercase tracking-tighter">
                          Authorized
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};