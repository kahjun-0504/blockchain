
// @google/genai: Correctly importing AssetStatus instead of non-existent SupplyChainStage
import { Chicken, HealthStatus, AssetStatus } from './types';

export const mockChickens: Chicken[] = [
  {
    id: 'CHICK-8821',
    breed: 'Rhode Island Red',
    hatchDate: '2023-11-15T08:00:00Z',
    weight: 2.4,
    healthStatus: HealthStatus.HEALTHY,
    currentOwner: 'Farmer Joe',
    // @google/genai: Renamed stage to status and used AssetStatus.READY to match the Chicken interface
    status: AssetStatus.READY,
    location: 'Barn 4, Valley Farm',
    history: [
      {
        timestamp: '2023-11-15T08:00:00Z',
        txId: 'tx-001',
        action: 'Hatched',
        updatedBy: 'FarmSystem',
        location: 'Hatchery A',
        details: 'Batch hatching success'
      }
    ]
  },
  {
    id: 'CHICK-9042',
    breed: 'Leghorn',
    hatchDate: '2023-10-20T10:30:00Z',
    weight: 1.8,
    healthStatus: HealthStatus.SICK,
    currentOwner: 'Processor Central',
    // @google/genai: Renamed stage to status and used AssetStatus.IN_TRANSIT to match the Chicken interface
    status: AssetStatus.IN_TRANSIT,
    location: 'Facility B, Bay Area',
    history: [
      {
        timestamp: '2023-10-20T10:30:00Z',
        txId: 'tx-101',
        action: 'Hatched',
        updatedBy: 'FarmSystem',
        location: 'Hatchery B',
        details: 'Normal batch'
      },
      {
        timestamp: '2023-12-01T14:15:00Z',
        txId: 'tx-102',
        action: 'Transfer',
        updatedBy: 'Farmer Bob',
        location: 'Transit',
        details: 'Transfer to processing plant'
      },
      {
        timestamp: '2023-12-05T09:00:00Z',
        txId: 'tx-103',
        action: 'Health Check',
        updatedBy: 'Vet Maria',
        location: 'Facility B',
        details: 'Detected signs of respiratory infection'
      }
    ]
  },
  {
    id: 'CHICK-4512',
    breed: 'Sussex',
    hatchDate: '2023-09-05T07:45:00Z',
    weight: 3.1,
    healthStatus: HealthStatus.HEALTHY,
    currentOwner: 'Prime Retailers',
    // @google/genai: Renamed stage to status and used AssetStatus.FINAL_PRODUCT to match the Chicken interface
    status: AssetStatus.FINAL_PRODUCT,
    location: 'Store 442, Seattle',
    history: [
      {
        timestamp: '2023-09-05T07:45:00Z',
        txId: 'tx-501',
        action: 'Hatched',
        updatedBy: 'Hatchery System',
        location: 'Main Hatchery',
        details: 'Egg Group 5'
      },
      {
        timestamp: '2023-11-10T11:00:00Z',
        txId: 'tx-505',
        action: 'Process',
        updatedBy: 'Plant Manager',
        location: 'Processing Unit 2',
        details: 'Quality check passed'
      }
    ]
  }
];
