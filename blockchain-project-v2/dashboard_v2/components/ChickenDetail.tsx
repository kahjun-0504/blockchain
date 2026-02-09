'use strict';

import React, { useState, useEffect } from 'react';
import { Chicken, HistoryRecord, BlockchainRecord } from '../types';
import { apiCall } from '../services/api';
import { QRCodeCanvas } from 'qrcode.react';

interface ChickenDetailProps {
  chicken: Partial<Chicken> & { id: string };
  user: any;
  brandMap: Record<string, string>;
  onBack: () => void;
}

export const ChickenDetail: React.FC<ChickenDetailProps> = ({ chicken, user, brandMap, onBack }) => {
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [activeAction, setActiveAction] = useState<string | null>(null);

  const PUBLIC_VERCEL_URL = "https://chickchain-peach.vercel.app";
  const IPFS_GATEWAY = "https://gateway.pinata.cloud/ipfs";

  useEffect(() => {
    if (chicken.id) fetchTrace();
  }, [chicken.id]);

  const fetchTrace = async () => {
    setLoading(true);
    try {
      const result = await apiCall('/chicken/trace', 'POST', { batchId: chicken.id });
      if (result.success && result.data) {
        const formattedData = result.data.map((item: any) => {
          let recordData = item.Value || item.value || item.record || item;
          if (typeof recordData === 'string') {
            try { recordData = JSON.parse(recordData); } catch (e) { console.error("History parse error", e); }
          }
          const timestamp = item.Timestamp || item.timestamp || new Date().toISOString();
          const txId = item.TxId || item.txId || 'N/A';
          return { timestamp, record: recordData as BlockchainRecord, txId };
        }).sort((a: any, b: any) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
        setHistory(formattedData);
      } else {
        setHistory([]);
      }
    } catch (err) {
      console.error("Trace failed", err);
      setHistory([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (endpoint: string, payload: any) => {
    try {
      const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
      const res = await apiCall(`/chicken${cleanEndpoint}`, 'POST', { 
        batchId: chicken.id, 
        enterpriseName: user.enterpriseName || user.username,
        ...payload 
      });
      alert(res.message || "Ledger Updated Successfully");
      setActiveAction(null);
      fetchTrace(); 
    } catch (err: any) {
      alert(`Ledger Error: ${err.message}`);
    }
  };

  const handleFileUploadAndAction = async (endpoint: string, file: File | null, certType: string, otherData: any) => {
    setUploading(true);
    try {
      let cid = "";
      if (file) {
        const fileData = new FormData();
        fileData.append('file', file);
        fileData.append('batchId', chicken.id);
        fileData.append('certType', certType);
        const ipfsRes = await apiCall('/chicken/ipfs/upload', 'POST', fileData, true);
        if (!ipfsRes.success) throw new Error("IPFS Upload Failed");
        cid = ipfsRes.cid;
      }
      const payload = { ...otherData };
      if (certType === 'halal-slaughter') payload.halalSlaughterCertCID = cid;
      if (certType === 'halal-producer') payload.halalProducerCertCID = cid;
      await handleAction(endpoint, payload);
    } catch (err: any) {
      alert(`Process Error: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  const latestRecord: BlockchainRecord | undefined = history.length > 0 
    ? history[history.length - 1].record 
    : undefined;

  const currentUser = (user?.username || "").toLowerCase().trim();
  const currentOwner = (latestRecord?.ownerName || "").toLowerCase().trim();
  const targetRecipient = (latestRecord?.intendedOwnerName || "").toLowerCase().trim();
  const currentStatus = (latestRecord?.status || "").toString().toUpperCase();

  const isIntendedRecipient = currentStatus === 'IN_TRANSIT' && currentUser === targetRecipient && currentUser !== "";
  const isCurrentActualOwner = currentStatus !== 'IN_TRANSIT' && currentUser === currentOwner && currentUser !== "";
  const isAdmin = user?.role === 'admin';
  const isTransformed = !!latestRecord?.productName;

  const renderCertLink = (cid: string | undefined, label: string, color: string) => {
    if (!cid || cid === "" || cid === "undefined") return null;
    return (
      <a href={`${IPFS_GATEWAY}/${cid}`} target="_blank" rel="noopener noreferrer"
        className={`inline-flex items-center px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-tighter border transition-colors ${color}`}>
        <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
        {label}
      </a>
    );
  };

  /**
   * RESOLUTION UTILITY (PRIORITIZED): 
   * 1. Check brandMap (Database Truth) first.
   * 2. Fallback to record.enterpriseName (Ledger backup).
   * 3. Fallback to technicalId.
   */
  const resolveEnterprise = (record: BlockchainRecord | undefined, technicalId: string) => {
    if (!technicalId) return '---';
    const normalizedId = technicalId.toLowerCase().trim();
    const recordOwnerId = (record?.ownerName || "").toLowerCase().trim();

    // PRIORITIZE: Database registry lookup over ledger strings
    if (brandMap[normalizedId]) {
      return brandMap[normalizedId];
    }

    // FALLBACK: Use ledger-stamped name if DB record is missing
    if (normalizedId === recordOwnerId && record?.enterpriseName) {
      return record.enterpriseName;
    }

    return technicalId;
  };

  const getActionContext = (current: BlockchainRecord, prev: BlockchainRecord | null, timestamp: string) => {
    const timeStr = new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const professionalIntended = resolveEnterprise(current, current.intendedOwnerName);
    const professionalOwner = resolveEnterprise(current, current.ownerName);

    if (!prev) return { label: `Harvested by ${professionalOwner} at ${timeStr}`, color: 'bg-emerald-100 text-emerald-800' };
    if (current.status === 'IN_TRANSIT') return { label: `Shipped to ${professionalIntended} at ${timeStr}`, color: 'bg-orange-100 text-orange-800' };
    if (current.ownerName !== prev.ownerName) return { label: `Ownership Accepted by ${professionalOwner} at ${timeStr}`, color: 'bg-blue-100 text-blue-800' };
    if (current.slaughterDate && !prev.slaughterDate) return { label: `Log: Processing at ${timeStr}`, color: 'bg-amber-100 text-amber-800' };
    if (current.productName && !prev.productName) return { label: `Log: SKU Created at ${timeStr}`, color: 'bg-purple-100 text-purple-800' };
    return { label: `Update at ${timeStr}`, color: 'bg-gray-100 text-gray-800' };
  };

  const renderActionForm = () => {
    if (!activeAction) return null;
    const forms: Record<string, React.ReactNode> = {
      initiateTransfer: (
        <div className="p-8 bg-blue-50/30 border border-blue-100 rounded-3xl space-y-6">
          <header>
            <p className="text-[10px] font-black text-blue-800 uppercase tracking-widest">Digital Handover</p>
            <h4 className="text-sm font-black text-blue-900">Transfer Ownership to Partner Node</h4>
          </header>
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Destination MSP</label>
              <select id="targetMSP" className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-white outline-none focus:ring-2 focus:ring-blue-500 text-sm font-bold shadow-sm">
                <option value="Org3MSP">Org3 (Slaughterhouse)</option>
                <option value="Org4MSP">Org4 (Distributor)</option>
                <option value="Org5MSP">Org5 (Producer)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Recipient Username (Network ID)</label>
              <input id="targetUser" placeholder="Recipient Technical ID" className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-sm shadow-sm" />
            </div>
          </div>
          <button onClick={() => handleAction('/transfer/initiate', { 
            targetOrgMSP: (document.getElementById('targetMSP') as HTMLSelectElement).value,
            targetOwnerName: (document.getElementById('targetUser') as HTMLInputElement).value 
          })} className="w-full bg-blue-600 text-white py-5 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-blue-700 shadow-xl shadow-blue-200 transition-all active:scale-95">
            Initiate Secure Handover
          </button>
        </div>
      ),
      recordSlaughter: (
        <div className="p-8 bg-amber-50/30 border border-amber-100 rounded-3xl space-y-6">
          <header>
            <p className="text-[10px] font-black text-amber-800 uppercase tracking-widest">Processing Log</p>
            <h4 className="text-sm font-black text-amber-900">Record Slaughter Event</h4>
          </header>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Date</label>
              <input id="slDate" type="date" defaultValue={new Date().toISOString().split('T')[0]} className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-amber-500 shadow-sm" />
            </div>
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Remarks</label>
              <input id="slDetails" placeholder="Processing remarks..." className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-amber-500 shadow-sm" />
            </div>
          </div>
          <div className="p-6 border-2 border-dashed border-amber-200 rounded-2xl bg-white/50">
            <label className="block text-[10px] font-black text-amber-800 uppercase tracking-widest mb-3">Halal Slaughter Cert (PDF)</label>
            <input type="file" id="slFile" accept="image/*,.pdf" className="text-xs text-gray-500 file:mr-4 file:py-2.5 file:px-6 file:rounded-full file:border-0 file:text-[10px] file:font-black file:uppercase file:bg-amber-600 file:text-white" />
          </div>
          <button disabled={uploading} onClick={() => {
              const fileInput = document.getElementById('slFile') as HTMLInputElement;
              handleFileUploadAndAction('/record/slaughter', fileInput.files?.[0] || null, 'halal-slaughter', {
                manualSlaughterDate: (document.getElementById('slDate') as HTMLInputElement).value,
                slaughterDetails: (document.getElementById('slDetails') as HTMLInputElement).value
              });
            }} className="w-full bg-amber-600 text-white py-5 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-amber-700 shadow-xl shadow-amber-200 transition-all active:scale-95 disabled:opacity-50">
            {uploading ? 'Processing...' : 'Sign & Record Event'}
          </button>
        </div>
      ),
      transform: (
        <div className="p-8 bg-purple-50/30 border border-purple-100 rounded-3xl space-y-6">
          <header>
            <p className="text-[10px] font-black text-purple-800 uppercase tracking-widest">SKU Transformation</p>
            <h4 className="text-sm font-black text-purple-900">Create Final Product SKU</h4>
          </header>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Product Name</label>
              <input id="pName" placeholder="Product Name" className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-purple-500 shadow-sm" />
            </div>
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">New Batch/SKU ID</label>
              <input id="newId" placeholder="New SKU ID" className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm font-mono focus:ring-2 focus:ring-purple-500 outline-none shadow-sm" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Product Type</label>
              <input id="pType" defaultValue="Processed Poultry" className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-500 shadow-sm" />
            </div>
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Weight (kg)</label>
              <input id="pWeight" type="number" step="0.01" placeholder="Weight" className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-500 shadow-sm" />
            </div>
          </div>
          <div className="space-y-1">
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Description</label>
            <textarea id="pDesc" placeholder="Product details..." className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-500 h-20 shadow-sm" />
          </div>
          <div className="p-6 border-2 border-dashed border-purple-200 rounded-2xl bg-white/50">
            <label className="block text-[10px] font-black text-purple-800 uppercase tracking-widest mb-3">Halal Producer Cert (PDF)</label>
            <input type="file" id="prodFile" accept="image/*,.pdf" className="text-xs text-gray-500 file:mr-4 file:py-2.5 file:px-6 file:rounded-full file:border-0 file:text-[10px] file:font-black file:uppercase file:bg-purple-600 file:text-white" />
          </div>
          <button disabled={uploading} onClick={() => {
              const fileInput = document.getElementById('prodFile') as HTMLInputElement;
              handleFileUploadAndAction('/transform', fileInput.files?.[0] || null, 'halal-producer', {
                oldBatchId: chicken.id,
                newBatchId: (document.getElementById('newId') as HTMLInputElement).value,
                newProductType: (document.getElementById('pType') as HTMLInputElement).value,
                productName: (document.getElementById('pName') as HTMLInputElement).value,
                enterpriseName: user.enterpriseName || user.username,
                productDescription: (document.getElementById('pDesc') as HTMLTextAreaElement).value,
                productWeight: (document.getElementById('pWeight') as HTMLInputElement).value,
              });
            }} className="w-full bg-purple-600 text-white py-5 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-purple-700 shadow-xl shadow-purple-200 transition-all active:scale-95 disabled:opacity-50">
            {uploading ? 'Finalizing SKU...' : 'Authorize Transformation'}
          </button>
        </div>
      )
    };
    return (
      <div className="mt-8 pt-8 border-t">
        <div className="flex justify-between items-center mb-6 px-1">
          <h4 className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Signer Identity: {user.enterpriseName}</h4>
          <button onClick={() => setActiveAction(null)} className="text-[10px] font-black text-red-500 uppercase hover:underline">Abort</button>
        </div>
        {forms[activeAction]}
      </div>
    );
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm print:shadow-none print:border-none">
        <div className="flex justify-between items-start mb-8 print:hidden">
          <button onClick={onBack} className="flex items-center text-xs font-black text-gray-400 hover:text-emerald-600 uppercase tracking-tighter transition-colors">
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" /></svg>
            Registry
          </button>
          
          <div className="flex flex-wrap gap-2 justify-end">
            {isIntendedRecipient && (
              <button 
                onClick={() => {
                  const endpoint = user.role === 'slaughterhouse' ? '/receive/slaughterhouse' : 
                                   user.role === 'distributor' ? '/receive/distributor' : '/receive/producer';
                  handleAction(endpoint, {});
                }}
                className="px-6 py-3 bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest animate-pulse shadow-lg shadow-emerald-200"
              >
                Accept Receipt & Ownership
              </button>
            )}

            {isCurrentActualOwner && (
              <>
                {user.role !== 'producer' && (
                  <button onClick={() => setActiveAction('initiateTransfer')} className="px-4 py-2 bg-blue-50 text-blue-700 rounded-xl text-[10px] font-black uppercase tracking-widest border border-blue-100 transition-colors hover:bg-blue-100">Ship Asset</button>
                )}
                {user.role === 'slaughterhouse' && <button onClick={() => setActiveAction('recordSlaughter')} className="px-4 py-2 bg-amber-50 text-amber-700 rounded-xl text-[10px] font-black uppercase tracking-widest border border-amber-100 transition-colors hover:bg-amber-100">Log Processing</button>}
                {user.role === 'producer' && <button onClick={() => setActiveAction('transform')} className="px-4 py-2 bg-purple-50 text-purple-700 rounded-xl text-[10px] font-black uppercase tracking-widest border border-purple-100 transition-colors hover:bg-purple-100">Authorize SKU</button>}
              </>
            )}

            {isAdmin && (
              <button onClick={() => handleAction('/correct', { field: 'status', newValue: 'RECEIVED', reason: 'Admin correction' })} className="px-4 py-2 bg-red-50 text-red-700 rounded-xl text-[10px] font-black uppercase tracking-widest border border-red-100">Override State</button>
            )}
          </div>
        </div>

        {renderActionForm()}

        {isTransformed && (latestRecord?.productName || latestRecord?.productID) && (
          <div className="mt-8 mb-8 p-6 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col md:flex-row items-center gap-8 print:border-2 print:border-black">
            <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-100">
              <QRCodeCanvas value={`${PUBLIC_VERCEL_URL}/?id=${latestRecord?.productID}`} size={140} level={"H"} />
            </div>
            <div className="flex-1 text-center md:text-left space-y-1">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Verified Blockchain SKU</p>
              <h2 className="text-xl font-black text-slate-900 leading-tight">{latestRecord?.productName || latestRecord?.productID}</h2>
              <p className="text-sm font-bold text-emerald-600">{resolveEnterprise(latestRecord, latestRecord?.ownerName || "")}</p>
              <div className="flex flex-wrap gap-2 pt-2">
                {renderCertLink(latestRecord?.vaccineCertCID, "Farm_VC", "bg-emerald-50 text-emerald-700 border-emerald-100")}
                {renderCertLink(latestRecord?.halalSlaughterCertCID, "Process_VC", "bg-amber-50 text-amber-700 border-amber-100")}
                {renderCertLink(latestRecord?.halalProducerCertCID, "SKU_VC", "bg-purple-50 text-purple-700 border-purple-100")}
              </div>
              <button onClick={() => window.print()} className="mt-4 px-6 py-2 bg-slate-900 text-white rounded-lg text-[9px] font-black uppercase tracking-widest hover:bg-black transition-all print:hidden">Print QR Label</button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 pt-6 border-t border-gray-50 mt-6 print:hidden">
          <div>
            <p className="text-[10px] text-gray-400 font-black uppercase mb-1">Asset ID</p>
            <p className="text-sm font-mono font-bold truncate">{latestRecord?.productID || chicken.id}</p>
          </div>
          <div>
            <p className="text-[10px] text-gray-400 font-black uppercase mb-1">Status</p>
            <p className={`text-xs font-black px-2 py-0.5 rounded-lg inline-block uppercase ${currentStatus === 'IN_TRANSIT' ? 'bg-orange-100 text-orange-600' : 'bg-emerald-100 text-emerald-700'}`}>
              {latestRecord?.status || 'Active'}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-gray-400 font-black uppercase mb-1">Custodian Entity</p>
            <p className="text-sm font-black text-emerald-800 uppercase tracking-tight truncate">
              {resolveEnterprise(latestRecord, latestRecord?.ownerName || "")}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-gray-400 font-black uppercase mb-1">Intended For</p>
            <p className="text-sm font-bold truncate text-orange-600 uppercase">
              {currentStatus === 'IN_TRANSIT' 
                ? resolveEnterprise(latestRecord, latestRecord?.intendedOwnerName || "") 
                : 'None (Settled)'}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm print:hidden">
        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-8 border-b pb-4">Provenance Lineage</h3>
        {loading ? (
          <div className="py-12 flex justify-center"><div className="w-5 h-5 border-2 border-emerald-50 border-t-emerald-600 rounded-full animate-spin"></div></div>
        ) : (
          <div className="space-y-6">
            {history.map((item, i) => {
              const rec = item.record;
              const prevRec = i > 0 ? history[i - 1].record : null;
              const action = getActionContext(rec, prevRec, item.timestamp);
              
              const isVaccineUpload = rec.vaccineCertCID && (!prevRec || prevRec.vaccineCertCID !== rec.vaccineCertCID);
              const isSlaughterUpload = rec.halalSlaughterCertCID && (!prevRec || prevRec.halalSlaughterCertCID !== rec.halalSlaughterCertCID);
              const isProducerUpload = rec.halalProducerCertCID && (!prevRec || prevRec.halalProducerCertCID !== rec.halalProducerCertCID);

              return (
                <div key={i} className="flex gap-6 group">
                  <div className="flex flex-col items-center">
                    <div className={`w-3 h-3 rounded-full mt-1 border-2 border-white shadow-sm transition-transform ${i === history.length - 1 ? 'bg-emerald-500 scale-125' : 'bg-gray-200'}`}></div>
                    {i !== history.length - 1 && <div className="w-px flex-1 bg-gray-100 my-1"></div>}
                  </div>
                  <div className="flex-1 pb-6">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                       <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${action.color}`}>{action.label}</span>
                       <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{new Date(item.timestamp).toLocaleString()}</span>
                    </div>
                    <div className="bg-gray-50/50 p-5 rounded-2xl border border-gray-100 group-hover:bg-white transition-all">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <p className="text-[9px] text-gray-400 font-bold uppercase mb-1">Acting Enterprise</p>
                          <p className="text-sm font-black text-emerald-800 uppercase">
                            {resolveEnterprise(rec, rec.ownerName)}
                          </p>
                          <p className="text-[8px] font-mono text-gray-400 uppercase tracking-tighter">Identity ID: {rec.ownerName}</p>
                        </div>
                        <div>
                          <p className="text-[9px] text-gray-400 font-bold uppercase mb-1">State Reflection</p>
                          <p className="text-xs font-bold text-gray-600 uppercase">{rec.status}</p>
                        </div>
                        <div className="md:text-right">
                          <p className="text-[9px] text-gray-400 font-bold uppercase mb-1">Immutable TX ID</p>
                          <p className="text-[9px] font-mono text-gray-300 truncate max-w-[120px] ml-auto">{item.txId}</p>
                        </div>
                      </div>

                      {(isVaccineUpload || isSlaughterUpload || isProducerUpload) && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {isVaccineUpload && renderCertLink(rec.vaccineCertCID, "Cert_Farm", "bg-emerald-50 text-emerald-700 border-emerald-200")}
                          {isSlaughterUpload && renderCertLink(rec.halalSlaughterCertCID, "Cert_Process", "bg-amber-50 text-amber-700 border-amber-100")}
                          {isProducerUpload && renderCertLink(rec.halalProducerCertCID, "Cert_SKU", "bg-purple-50 text-purple-700 border-purple-100")}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};