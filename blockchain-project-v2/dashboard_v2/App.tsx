'use strict';

import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChickenList } from './components/ChickenList';
import { ChickenDetail } from './components/ChickenDetail';
import { RegisterChickenForm } from './components/RegisterChickenForm';
import { Dashboard } from './components/Dashboard';
import { AdminPanel } from './components/AdminPanel';
import { Login } from './components/Login';
import { apiCall } from './services/api';
import { Chicken } from './types';

const App: React.FC = () => {
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'inventory' | 'register' | 'admin'>('dashboard');
  const [selectedChickenId, setSelectedChickenId] = useState<string | null>(null);
  const [chickens, setChickens] = useState<Chicken[]>([]);
  const [brandMap, setBrandMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      fetchRegistry();
      fetchBrandIdentities();
    }
  }, [user]);

  const fetchBrandIdentities = async () => {
    try {
      /**
       * FETCH: Identity mapping from /api/admin/participants
       * Returns: [{username: "ali", enterprise_name: "Ali's Poultry"}]
       */
      const result = await apiCall('/admin/participants', 'GET');
      if (result.success && result.data) {
        const mapping: Record<string, string> = {};
        result.data.forEach((p: any) => {
          // Normalize keys to lowercase for robust case-insensitive lookup
          const key = (p.username || "").toLowerCase().trim();
          if (key) {
            mapping[key] = p.enterprise_name || p.username;
          }
        });
        setBrandMap(mapping);
      }
    } catch (err) {
      console.error("Identity resolution sync failed", err);
    }
  };

  const fetchRegistry = async () => {
    try {
      setLoading(true);
      const result = await apiCall('/chicken/list', 'GET');
      if (result.success && result.data) {
        const normalized = result.data.map((item: any) => {
          const record = item.Record || item.Value || item.record || item;
          const id = item.Key || item.id || record.productID || record.id;
          return {
            ...record,
            id: id,
            status: record.status || 'READY',
            intendedOwnerName: record.intendedOwnerName || '',
            ownerName: record.ownerName || ''
          };
        });
        setChickens(normalized);
      }
    } catch (err) {
      console.error("Registry fetch failed", err);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (payload: any) => {
    try {
      setLoading(true);
      const result = await apiCall('/chicken/register', 'POST', payload);
      
      if (result.success) {
        alert(`Success: Asset registered on Ledger.`);
        await fetchRegistry();
        setSelectedChickenId(payload.batchId);
        setActiveTab('inventory');
      } else {
        throw new Error(result.message || 'Ledger rejected transaction');
      }
    } catch (err: any) {
      alert(`Ledger Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    setSelectedChickenId(null);
    setActiveTab('dashboard');
  };

  const handleSelectChicken = (id: string) => {
    setSelectedChickenId(id);
    setActiveTab('inventory');
  };

  const myScopeChickens = chickens.filter(c => {
    const currentUser = (user?.username || "").toLowerCase().trim();
    const owner = (c.ownerName || "").toLowerCase().trim();
    const intended = (c.intendedOwnerName || "").toLowerCase().trim();
    return owner === currentUser || intended === currentUser;
  });

  if (!user) {
    return <Login onLoginSuccess={(userData) => setUser(userData)} />;
  }

  return (
    <div className="flex min-h-screen bg-[#fcfcfd]">
      <Sidebar 
        user={user}
        activeTab={activeTab} 
        onTabChange={(tab: any) => {
          setActiveTab(tab);
          setSelectedChickenId(null);
          if (tab !== 'register' && tab !== 'admin') fetchRegistry();
        }} 
      />

      <main className="flex-1 overflow-auto h-screen p-12">
        <header className="flex justify-between items-center mb-12">
          <div>
            <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tighter">
              {activeTab === 'dashboard' ? 'Inbound Shipments' : 
               activeTab === 'inventory' ? (selectedChickenId ? 'Lineage Explorer' : 'Asset Registry') : 
               activeTab === 'admin' ? 'Network Hub' :
               'Harvest Creation'}
            </h1>
            <div className="mt-1 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                Identity: {user.enterpriseName || user.username} ({user.org_id})
              </span>
            </div>
          </div>
          <button 
            onClick={handleLogout} 
            className="text-[9px] font-black text-gray-400 hover:text-red-600 uppercase tracking-[0.2em] px-4 py-2 border border-gray-100 rounded-lg bg-white transition-all shadow-sm"
          >
            End Session
          </button>
        </header>

        <div className="max-w-6xl animate-in fade-in duration-500">
          {activeTab === 'dashboard' && (
            <Dashboard 
              chickens={chickens} 
              user={user} 
              brandMap={brandMap}
              onSelectChicken={handleSelectChicken} 
            />
          )}

          {activeTab === 'inventory' && (
            selectedChickenId ? (
              <ChickenDetail 
                chicken={{ id: selectedChickenId }} 
                user={user}
                brandMap={brandMap}
                onBack={() => {
                  setSelectedChickenId(null);
                  fetchRegistry();
                }} 
              />
            ) : (
              <div className="space-y-6">
                <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
                   <div>
                      <h2 className="text-sm font-black text-gray-900 uppercase tracking-tight">Direct Asset Query</h2>
                      <p className="text-xs text-gray-400 font-medium">Search the ledger by immutable ID.</p>
                   </div>
                   <div className="flex space-x-2">
                      <input 
                        id="searchId" 
                        placeholder="Asset ID" 
                        className="px-4 py-3 border border-gray-200 rounded-xl text-sm font-mono focus:ring-2 focus:ring-emerald-500 outline-none w-64" 
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            handleSelectChicken((e.target as HTMLInputElement).value);
                          }
                        }}
                      />
                      <button 
                        onClick={() => {
                          const val = (document.getElementById('searchId') as HTMLInputElement).value;
                          if (val) handleSelectChicken(val);
                        }} 
                        className="bg-gray-900 text-white px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 transition-all"
                      >
                        Search
                      </button>
                   </div>
                </div>
                <ChickenList chickens={myScopeChickens} brandMap={brandMap} onSelectChicken={handleSelectChicken} />
              </div>
            )
          )}

          {activeTab === 'register' && <RegisterChickenForm user={user} onSubmit={handleRegister} />}
          
          {activeTab === 'admin' && <AdminPanel />}
        </div>
      </main>
    </div>
  );
};

export default App;