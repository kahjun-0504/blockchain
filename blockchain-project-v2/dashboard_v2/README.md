# ChickChain Dashboard Setup (Ubuntu)

Follow these steps to run this dashboard alongside your Hyperledger Fabric Node-SDK.

## 1. Directory Structure
For best results, keep the frontend and backend folders separate:
```text
/my-project
  /node-sdk   (your backend services)
  /dashboard  (this frontend application)
```

## 2. Infrastructure Bootstrap (CRITICAL)
Administrative identities (Master Admins) and Observer Nodes (Viewers) must be enrolled via CLI before the web interface is used. This is a one-time setup action.

**Step A: Create Root Web Admin**
Run this in your terminal to allow the first login:
```bash
psql -U postgres -d fabric_registry -c "INSERT INTO users (username, password_hash, role, fabric_label, org_id) VALUES ('admin', 'admin123', 'admin', 'org1Admin', 'Org1');"
```

**Step B: Enroll Fabric Admins**
Run your enrollment scripts from the `node-sdk` directory:
```bash
node enrollAllAdmins.js
node enrollViewer.js
```

## 3. Web Operations
Once bootstrapped, use the **Admin Panel** in the web interface for:
- Adding new Farmers
- Adding Slaughterhouse workers
- Onboarding Distributors and Producers

## 4. Install & Run
Navigate to the `dashboard` folder:
```bash
# Install dependencies
npm install

# Run the development server
npm run dev
```

## 5. Connection Configuration
The frontend calls `/api/...`, and Vite forwards it to `http://localhost:5000`. 
- Ensure your Node-SDK backend is running on port 5000.
- If using a different port, update the proxy in `vite.config.ts`.