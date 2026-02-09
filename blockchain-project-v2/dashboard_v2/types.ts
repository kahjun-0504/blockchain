/**
 * Global Types for ChickChain Supply Chain
 */

// 1. Standardized Blockchain Statuses
export enum AssetStatus {
  READY = 'READY',            // Asset is settled and ready for next action
  IN_TRANSIT = 'IN_TRANSIT',  // Transfer initiated, waiting for receiver
  RECEIVED = 'RECEIVED',      // Handover confirmed by receiver
  CONSUMED = 'CONSUMED',      // Asset used to create a new SKU
  FINAL_PRODUCT = 'FINAL_PRODUCT' // Packaging complete
}

export enum HealthStatus {
  HEALTHY = 'Healthy',
  SICK = 'Sick',
  QUARANTINED = 'Quarantined'
}

// 2. UPDATED BlockchainRecord - MATCHED TO CHAINCODE STATE
export interface BlockchainRecord {
  productID: string;
  productType: string; 
  
  currentOwnerOrg: string;
  ownerName: string; // Technical ID (username)
  
  /** * CRITICAL ALIGNMENT WITH CHAINCODE:
   * These must match the 'this.intended...' fields in your chaincode
   */
  intendedOwnerName: string; 
  intendedOwnerOrg: string;

  isFinalProduct: boolean;
  status: AssetStatus | string; 

  transformedFromID?: string;
  transformedToID?: string;
  origin?: string;
  lastTransactionType?: string;
  
  harvestDate?: string;
  growingDays?: number;
  
  slaughterDate?: string;
  slaughterDetails?: string;
  
  dateReceived?: string;
  dateDispatch?: string;
  packagingDetails?: string;
  
  productName?: string;
  productExpiryDate?: string;
  productWeight?: string;
  companyName?: string; // Often the enterprise name of the final producer
  enterpriseName?: string; // Resolved Enterprise/Company name from the database
  productDescription?: string;
  
  vaccineCertCID?: string;         
  halalSlaughterCertCID?: string;  
  halalProducerCertCID?: string;   
}

/**
 * Representation of a single entry in the Blockchain History
 */
export interface HistoryRecord {
  timestamp: string;
  record: BlockchainRecord;
  txId?: string;
}

/**
 * Frontend representation for dashboard lists
 */
export interface Chicken {
  id: string;
  currentOwner: string;
  location: string;
  status?: AssetStatus | string;
  productType?: string;
  ownerName?: string;
  intendedOwnerName?: string; 
  enterpriseName?: string; // Resolved from mapping
  breed?: string;
  hatchDate?: string;
  weight?: number;
  healthStatus?: HealthStatus;
  origin?: string;
  history: Array<{
    timestamp: string;
    txId: string;
    action: string;
    updatedBy: string;
    location: string;
    details: string;
  }>;
}

/**
 * Authenticated User Profile
 */
export interface User {
  username: string;
  role: 'farmer' | 'slaughterhouse' | 'distributor' | 'producer' | 'admin' | 'public';
  org_id: string;
  enterpriseName: string; // The professional company name
  fabricLabel?: string; 
}