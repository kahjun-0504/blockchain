
import React from 'react';
import { Chicken } from '../types';

interface DashboardProps {
  chickens: Chicken[];
  user: any;
  brandMap: Record<string, string>;
  onSelectChicken: (id: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ chickens, user, brandMap, onSelectChicken }) => {
  const currentUser = (user?.username || "").toLowerCase().trim();

  // 1. INCOMING: Assets where status is 'IN_TRANSIT' and intended for current user
  const pendingIncoming = chickens.filter(c => {
    const status = (c.status || "").toString().toUpperCase();
    const intendedName = (c.intendedOwnerName || "").toLowerCase().trim();
    return status === 'IN_TRANSIT' && intendedName === currentUser;
  });

  // 2. MY INVENTORY: Assets where status is NOT 'IN_TRANSIT'/'CONSUMED' and owned by current user
  const myInventory = chickens.filter(c => {
    const status = (c.status || "").toString().toUpperCase();
    const ownerName = (c.ownerName || "").toLowerCase().trim();
    return status !== 'IN_TRANSIT' && status !== 'CONSUMED' && ownerName === currentUser;
  });

  return (
    <div className="space-y-10">
      {/* ACTION REQUIRED: INCOMING TRANSFERS */}
      <section>
        <div className="flex items-center gap-2 mb-6">
          <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center text-orange-600">
             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          </div>
          <div>
            <h3 className="text-xs font-black uppercase tracking-widest text-orange-600">Action Required: Pending Receipt</h3>
            <p className="text-[10px] text-gray-400 font-bold uppercase">Blockchain items currently in transit to your account</p>
          </div>
        </div>

        {pendingIncoming.length === 0 ? (
          <div className="p-10 border-2 border-dashed border-orange-50 rounded-3xl text-center bg-orange-50/10">
             <p className="text-[10px] font-black text-orange-300 uppercase tracking-[0.3em]">No incoming shipments detected</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pendingIncoming.map(batch => (
              <div 
                key={batch.id} 
                onClick={() => onSelectChicken(batch.id)} 
                className="group cursor-pointer bg-white border-2 border-orange-100 rounded-2xl p-6 hover:border-orange-500 hover:shadow-xl hover:shadow-orange-100 transition-all transform hover:-translate-y-1"
              >
                <div className="flex justify-between items-start mb-4">
                  <span className="px-2 py-1 bg-orange-50 text-orange-700 text-[9px] font-black rounded uppercase">In Transit</span>
                  <div className="w-2 h-2 rounded-full bg-orange-500 animate-ping"></div>
                </div>
                <h4 className="text-sm font-black text-gray-900 mb-1">{batch.id}</h4>
                <p className="text-[10px] text-gray-500 font-medium mb-4">Origin: {batch.origin || 'DistFarm'}</p>
                
                <div className="pt-4 border-t border-orange-50">
                  <p className="text-[9px] font-black text-gray-400 uppercase mb-1">Last Handled By</p>
                  <p className="text-[11px] font-bold text-gray-700 uppercase">
                    {brandMap[batch.ownerName] || batch.ownerName}
                  </p>
                </div>

                <div className="mt-4 flex justify-center">
                  <span className="text-[10px] font-black text-orange-600 uppercase tracking-widest group-hover:underline">Review & Accept Asset</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* MY INVENTORY */}
      <section>
        <div className="flex items-center gap-2 mb-6">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600">
             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /></svg>
          </div>
          <div>
            <h3 className="text-xs font-black uppercase tracking-widest text-emerald-800">My Inventory</h3>
            <p className="text-[10px] text-gray-400 font-bold uppercase">Assets accepted and ready for organizational processing</p>
          </div>
        </div>

        {myInventory.length === 0 ? (
          <div className="p-10 border-2 border-dashed border-gray-100 rounded-3xl text-center">
             <p className="text-[10px] font-black text-gray-300 uppercase tracking-[0.3em]">Your inventory is currently empty</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {myInventory.map(batch => (
              <div 
                key={batch.id} 
                onClick={() => onSelectChicken(batch.id)} 
                className="group cursor-pointer bg-white border border-gray-100 rounded-2xl p-6 hover:border-emerald-500 hover:shadow-lg transition-all"
              >
                <div className="flex justify-between items-start mb-4">
                  <span className="px-2 py-1 bg-emerald-50 text-emerald-700 text-[9px] font-black rounded uppercase">{batch.status || 'READY'}</span>
                </div>
                <h4 className="text-sm font-black text-gray-900 mb-1">{batch.id}</h4>
                <p className="text-xs font-bold text-emerald-600 mb-4">{batch.productType || 'Live Batch'}</p>
                
                <div className="pt-4 border-t border-gray-50">
                   <button className="w-full py-2 bg-gray-50 group-hover:bg-emerald-600 group-hover:text-white rounded-lg text-[10px] font-black uppercase tracking-widest transition-all">
                      Open Trace
                   </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
