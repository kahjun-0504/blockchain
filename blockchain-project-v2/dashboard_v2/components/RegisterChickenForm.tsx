
'use strict';

import React, { useState } from 'react';
import { apiCall } from '../services/api'; 
import { AssetStatus } from '../types';

interface RegisterChickenFormProps {
  user: any;
  onSubmit: (payload: any) => void;
}

export const RegisterChickenForm: React.FC<RegisterChickenFormProps> = ({ user, onSubmit }) => {
  const [formData, setFormData] = useState({
    batchId: `BATCH-${Math.floor(Math.random() * 9000) + 1000}`,
    farmerName: user.username, 
    origin: 'Selangor',
    harvestDate: new Date().toISOString().split('T')[0],
    growingDays: 45
  });

  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUploading(true);

    let vaccineCertCID = '';

    try {
      if (file) {
        const fileData = new FormData();
        fileData.append('file', file);
        fileData.append('batchId', formData.batchId);
        fileData.append('certType', 'vaccine');

        const uploadRes = await apiCall('/chicken/ipfs/upload', 'POST', fileData, true); 
        
        if (uploadRes.success && uploadRes.cid) {
          vaccineCertCID = uploadRes.cid;
        } else {
          throw new Error("IPFS Upload failed");
        }
      }

      // Controller: [batchId, farmerName, enterpriseName, origin, harvestDate, growingDays, vaccineCertCID]
      const finalPayload = {
        ...formData,
        enterpriseName: user.enterpriseName || user.username,
        vaccineCertCID: vaccineCertCID
      };

      onSubmit(finalPayload);
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="max-w-2xl bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-8">
        <header className="mb-10">
          <h2 className="text-xl font-black text-gray-900 uppercase tracking-tighter">Harvest Authorization</h2>
          <p className="text-xs text-gray-400 mt-1 uppercase font-bold">Acting as: {user.enterpriseName || user.username}</p>
        </header>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">Asset Identifier</label>
              <input 
                type="text" 
                required
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-mono text-sm"
                value={formData.batchId}
                onChange={(e) => setFormData({...formData, batchId: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">Origin Region</label>
              <input 
                type="text" 
                required
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                value={formData.origin}
                onChange={(e) => setFormData({...formData, origin: e.target.value})}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">Date of Harvest</label>
              <input 
                type="date" 
                required
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                value={formData.harvestDate}
                onChange={(e) => setFormData({...formData, harvestDate: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">Growing Cycle (Days)</label>
              <input 
                type="number" 
                required
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                value={formData.growingDays}
                onChange={(e) => setFormData({...formData, growingDays: parseInt(e.target.value)})}
              />
            </div>
          </div>

          <div className="p-4 border-2 border-dashed border-gray-100 rounded-xl bg-gray-50/30">
            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Vaccine Health Record (PDF)</label>
            <input 
              type="file" 
              accept=".pdf,image/*"
              onChange={handleFileChange}
              className="text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-[10px] file:font-black file:uppercase file:bg-emerald-600 file:text-white cursor-pointer w-full"
            />
          </div>

          <button 
            type="submit" 
            disabled={isUploading}
            className="w-full py-4 bg-emerald-600 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-emerald-700 shadow-xl transition-all active:scale-[0.98] disabled:opacity-50"
          >
            {isUploading ? 'Securing Document...' : 'Authorize Harvest & Commit'}
          </button>
        </form>
      </div>
    </div>
  );
};
