'use strict';

const { Contract } = require('fabric-contract-api');

// === ASSET STRUCTURE ===
class ChickenProduct {
    constructor(productID, productType, currentOwnerOrg, ownerName, isFinal, enterpriseName = '') {
        this.productID = productID;
        this.productType = productType;
        this.currentOwnerOrg = currentOwnerOrg;
        this.ownerName = ownerName;
        this.enterpriseName = enterpriseName; // Used for professional display in lineage
        this.isFinalProduct = isFinal;

        // --- HANDSHAKE & STATUS FIELDS ---
        this.status = 'READY'; // READY, IN_TRANSIT, CONSUMED, FINAL_PRODUCT
        this.intendedOwnerOrg = '';
        this.intendedOwnerName = '';

        // Traceability Links
        this.transformedFromID = '';
        this.transformedToID = '';

        // METADATA FIELDS
        this.harvestDate = '';
        this.growingDays = '';
        this.slaughterDate = '';      
        this.productName = '';        
        this.companyName = '';        
        this.productDescription = ''; 
        this.productWeight = '';

        // IPFS CERTIFICATE FIELDS
        this.vaccineCertCID = '';           
        this.halalSlaughterCertCID = '';   
        this.halalProducerCertCID = '';    
    }
}

class ChickenLedgerContract extends Contract {
    constructor() {
        super('ChickenLedgerContract');
    }

    // --- HELPER FUNCTIONS ---
    async getClientOrgID(ctx) {
        const clientID = ctx.clientIdentity.getMSPID();
        if (!clientID) throw new Error('Failed to retrieve client MSPID.');
        return clientID;
    }

    async readProduct(ctx, productID) {
        const productJSON = await ctx.stub.getState(productID);
        if (!productJSON || productJSON.length === 0) {
            throw new Error(`The product ${productID} does not exist`);
        }
        return JSON.parse(productJSON.toString('utf8'));
    }

    async isAdminOrg(ctx) {
        const actorOrg = await this.getClientOrgID(ctx);
        return actorOrg === 'Org1MSP';
    }

    // --- CORE TRANSACTION FUNCTIONS ---

    // STAGE 1: FARMER (Org2)
    async harvestChicken(ctx, chickenBatchNumber, farmerName, enterpriseName, origin, harvestDate, growingDays, vaccineCertCID) {
        const actorOrg = await this.getClientOrgID(ctx);
        if (actorOrg !== 'Org2MSP') throw new Error('Authorization Error: Only Org2MSP (Farmer) can harvest.');

        const exists = await ctx.stub.getState(chickenBatchNumber);
        if (exists && exists.length > 0) throw new Error(`Asset ID ${chickenBatchNumber} already exists`);

        const chicken = new ChickenProduct(chickenBatchNumber, 'Live Chicken Batch', actorOrg, farmerName, false, enterpriseName);
        chicken.origin = origin;
        chicken.harvestDate = harvestDate;
        chicken.growingDays = growingDays;
        chicken.vaccineCertCID = vaccineCertCID || '';

        await ctx.stub.putState(chickenBatchNumber, Buffer.from(JSON.stringify(chicken)));
    }

    // --- HANDOVER INITIATION (The "Push" Step) ---
    async initiateHandover(ctx, productID, newOwnerOrgMSP, newOwnerName) {
        const product = await this.readProduct(ctx, productID);
        const actorOrg = await this.getClientOrgID(ctx);

        if (actorOrg !== product.currentOwnerOrg) {
            throw new Error(`Only the current owner (${product.currentOwnerOrg}) can initiate transfer.`);
        }

        product.status = 'IN_TRANSIT';
        product.intendedOwnerOrg = newOwnerOrgMSP;
        product.intendedOwnerName = newOwnerName;

        await ctx.stub.putState(productID, Buffer.from(JSON.stringify(product)));
    }

    // --- SPECIALIZED RECEIVE FUNCTIONS (Updated to accept enterpriseName) ---
    async slaughterhouseReceiveChicken(ctx, productID, enterpriseName) {
        await this._acceptTransfer(ctx, productID, 'Org3MSP', enterpriseName);
    }

    async distributorReceiveChicken(ctx, productID, enterpriseName) {
        await this._acceptTransfer(ctx, productID, 'Org4MSP', enterpriseName);
    }

    async producerReceiveChicken(ctx, productID, enterpriseName) {
        await this._acceptTransfer(ctx, productID, 'Org5MSP', enterpriseName);
    }

    // INTERNAL HELPER: Logic for updating ownership and enterprise display
    async _acceptTransfer(ctx, productID, expectedOrg, newEnterpriseName) {
        const product = await this.readProduct(ctx, productID);
        const actorOrg = await this.getClientOrgID(ctx);

        if (product.status !== 'IN_TRANSIT') throw new Error('Asset is not currently in transit.');
        if (actorOrg !== product.intendedOwnerOrg || actorOrg !== expectedOrg) {
            throw new Error(`Authorization Error: Only ${product.intendedOwnerOrg} can accept this asset.`);
        }

        // Authorization logic remains username-based
        product.currentOwnerOrg = actorOrg;
        product.ownerName = product.intendedOwnerName;
        
        // DISPLAY LOGIC: Update enterpriseName so history captures the business identity
        product.enterpriseName = newEnterpriseName || product.enterpriseName; 

        product.status = 'READY';
        product.intendedOwnerOrg = '';
        product.intendedOwnerName = '';

        await ctx.stub.putState(productID, Buffer.from(JSON.stringify(product)));
    }

    // STAGE 2: SLAUGHTERHOUSE (Org3)
    async recordSlaughterEvent(ctx, productID, slaughterDetails, manualSlaughterDate, halalSlaughterCertCID) {
        const product = await this.readProduct(ctx, productID);
        const actorOrg = await this.getClientOrgID(ctx);

        if (actorOrg !== 'Org3MSP' || product.currentOwnerOrg !== 'Org3MSP') {
            throw new Error('Only Org3MSP (current owner) can record slaughter.');
        }

        product.slaughterDate = manualSlaughterDate; 
        product.slaughterDetails = slaughterDetails;
        product.halalSlaughterCertCID = halalSlaughterCertCID || '';
        product.productType = 'Slaughtered Carcass';

        await ctx.stub.putState(productID, Buffer.from(JSON.stringify(product)));
    }

    // STAGE 4: PRODUCER (Org5)
    async TransformToProduct(ctx, oldProductID, newProductID, newProductType, productName, enterpriseName, productDescription, productWeight, halalProducerCertCID) {
        const actorOrg = await this.getClientOrgID(ctx);
        if (actorOrg !== 'Org5MSP') throw new Error('Only Org5MSP can transform products.');

        const oldProduct = await this.readProduct(ctx, oldProductID);
        if (oldProduct.currentOwnerOrg !== 'Org5MSP') throw new Error('Product must be owned by Org5MSP.');

        const exists = await ctx.stub.getState(newProductID);
        if (exists && exists.length > 0) throw new Error(`New ID ${newProductID} already exists`);

        oldProduct.status = 'CONSUMED';
        oldProduct.transformedToID = newProductID;
        await ctx.stub.putState(oldProductID, Buffer.from(JSON.stringify(oldProduct)));

        // New product captures the Producer's enterpriseName
        const newProduct = new ChickenProduct(newProductID, newProductType, actorOrg, oldProduct.ownerName, false, enterpriseName);
        newProduct.transformedFromID = oldProductID;
        newProduct.productName = productName;
        newProduct.companyName = enterpriseName; 
        newProduct.productDescription = productDescription;
        newProduct.productWeight = productWeight;
        newProduct.halalProducerCertCID = halalProducerCertCID || '';

        await ctx.stub.putState(newProductID, Buffer.from(JSON.stringify(newProduct)));
    }

    async producerPackagingAndDispatch(ctx, productID, packagingDetails) {
        const product = await this.readProduct(ctx, productID);
        const actorOrg = await this.getClientOrgID(ctx);

        if (actorOrg !== 'Org5MSP' || product.currentOwnerOrg !== 'Org5MSP') {
            throw new Error('Only Org5MSP can package and dispatch.');
        }

        product.isFinalProduct = true;
        product.packagingDetails = packagingDetails;
        product.status = 'FINAL_PRODUCT';

        await ctx.stub.putState(productID, Buffer.from(JSON.stringify(product)));
    }

    async correctAssetError(ctx, productID, field, newValue, reason) {
        const isAdmin = await this.isAdminOrg(ctx);
        if (!isAdmin) {
            throw new Error('Authorization Error: Only Org1MSP (Admin) can correct ledger errors.');
        }

        const product = await this.readProduct(ctx, productID);
        if (!product.hasOwnProperty(field)) {
            throw new Error(`Field ${field} does not exist on the product asset.`);
        }

        product[field] = newValue;
        product.correctionReason = reason; 

        await ctx.stub.putState(productID, Buffer.from(JSON.stringify(product)));
    }

    // --- QUERY FUNCTIONS ---

    async queryAllAssets(ctx) {
        const allResults = [];
        const iterator = await ctx.stub.getStateByRange('', '');
        let result = await iterator.next();
        while (!result.done) {
            const strValue = Buffer.from(result.value.value.toString()).toString('utf8');
            let record;
            try {
                record = JSON.parse(strValue);
            } catch (err) {
                record = strValue;
            }
            allResults.push({ Key: result.value.key, Record: record });
            result = await iterator.next();
        }
        await iterator.close();
        return JSON.stringify(allResults);
    }

    async queryHistoryByKey(ctx, key) {
        let iterator = await ctx.stub.getHistoryForKey(key);
        let results = [];
        let res = await iterator.next();
        while (!res.done) {
            if (res.value) {
                const ts = res.value.timestamp;
                const timestamp = new Date((ts.seconds * 1000) + (ts.nanos / 1000000)).toISOString();
                const record = res.value.is_delete ? null : JSON.parse(res.value.value.toString('utf8'));
                results.push({ txId: res.value.tx_id, timestamp, record });
            }
            res = await iterator.next();
        }
        await iterator.close();
        return JSON.stringify(results.reverse());
    }
}

module.exports = ChickenLedgerContract;