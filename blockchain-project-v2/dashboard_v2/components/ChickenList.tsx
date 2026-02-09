
import React from 'react';
import { Chicken, AssetStatus } from '../types';

interface ChickenListProps {
  chickens: Chicken[];
  brandMap: Record<string, string>;
  onSelectChicken: (id: string) => void;
}

export const ChickenList: React.FC<ChickenListProps> = ({ chickens, brandMap, onSelectChicken }) => {
  if (chickens.length === 0) return (
    <div className="p-12 text-center bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
      <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">No assets found in this registry</p>
    </div>
  );

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Asset ID</th>
              <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Type</th>
              <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</th>
              <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Custodian / Entity</th>
              <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {chickens.map((chicken) => {
              const isInTransit = chicken.status === AssetStatus.IN_TRANSIT;
              const enterpriseName = brandMap[chicken.ownerName || ""] || chicken.ownerName || 'Unknown';

              return (
                <tr key={chicken.id} className="hover:bg-emerald-50/30 transition-colors group">
                  <td className="px-6 py-4">
                    <span className="text-xs font-mono font-bold text-gray-900">{chicken.id}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-bold text-emerald-600">{chicken.productType || 'Live Batch'}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-tighter ${
                      isInTransit 
                        ? 'bg-orange-100 text-orange-700 animate-pulse' 
                        : 'bg-emerald-100 text-emerald-700'
                    }`}>
                      {chicken.status || 'Active'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-xs font-black text-emerald-800 uppercase tracking-tight">{enterpriseName}</span>
                      <span className="text-[8px] font-mono text-gray-400 uppercase tracking-widest">ID: {chicken.ownerName}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => onSelectChicken(chicken.id)}
                      className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                        isInTransit 
                        ? 'bg-orange-600 text-white hover:bg-orange-700 shadow-md shadow-orange-100' 
                        : 'bg-gray-900 text-white hover:bg-emerald-600'
                      }`}
                    >
                      {isInTransit ? 'Review & Accept' : 'View Trace'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
