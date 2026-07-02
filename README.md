# 🤝 FundSure: Transparent NGO Funding & Donor Engagement

[![Node.js Version](https://img.shields.io/badge/Node.js-v18.0.0+-339933.svg?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Next.js Version](https://img.shields.io/badge/Next.js-14.0.4-000000.svg?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![Express.js Version](https://img.shields.io/badge/Express.js-4.18.2-000000.svg?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![Firebase Integration](https://img.shields.io/badge/Firebase-Firestore-FFCA28.svg?style=flat-square&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

FundSure is an enterprise-grade, transparent digital funding and verification platform for Non-Governmental Organizations (NGOs). Developed to bridge the trust gap in charitable giving, the platform provides donors, NGO operators, and platform administrators with a unified, secure web ecosystem to track donations, verify compliance documents, manage campaigns, and review transactions in real-time.

---

## 🗺️ System Architecture

```
[Donors / NGOs / Administrators]
               │
               ▼ (React / Next.js SPA)
 [Next.js Client Dashboard] ◄───────► [Express.js API Server] (Node.js)
               │                                   │
               ▼ (Real-time Auth & Sync)           ▼ (Data Persistence & Fallback)
 [Firebase Auth & Google Provider]     [Cloud Firestore / Local JSON File DB]
               │                                   │
               ▼ (Secure Payment APIs)             ▼ (Audits & Statistics)
 [PhonePe PG UAT & Stripe APIs]        [CSV Analytical Reports / Action Logs]
```

---

## ✨ Key Features

### 🔐 Authentication & User Roles
* **Secure Sessions:** Dual authentication methods supporting local email/password (JWT & bcryptjs password hashing) and third-party Google Login integrated via Firebase Auth.
* **Role-Based Access Control (RBAC):** Tailored interfaces and routing guards for Administrators, NGO Representatives, and Donors.

### 🏢 NGO Directory & Profiles
* **Dynamic Profiles:** Complete profiles detailing registration number, mission statements, description, address, and online references.
* **Compliance Handlers:** Upload capability supporting PDF, JPG, PNG, and DOC documents up to 5MB, shifting NGO status from `Pending` to `Pending Verification`.

### 📋 Active Fund Requests
* **Campaign Allocation:** NGOs create itemized fund requests detailing funding targets, descriptions, and deadlines.
* **Review Queue:** Admin-supervised campaign staging ensures only verified campaigns are visible to public donors.

### 💳 Secure Donation Gateway
* **Dual Providers:** Integrations with Stripe Checkout and PhonePe Payment Gateway Sandbox (UPI, cards, net banking).
* **Mock Fail-safe:** Auto-switches to a simulated sandbox (Demo Mode) when environment credentials are unset, ensuring sandbox testing.

### 📊 Real-Time Analytics Dashboard
* **Dynamic Dashboards:** Counters and cards displaying verified NGOs, active donors, raised donations, and pending review workloads.
* **Auto-Polling:** Background client-side polling every 30 seconds combined with server-side Firestore syncing ensures up-to-date dashboard telemetry.

### 📜 Transaction Audit Trails
* **Immutable Logs:** Transaction registries recording every fund request, verified transfer, user role alteration, and NGO status change for absolute platform transparency.

### 📄 Analytical Reports
* **Spreadsheet Exports:** Compile platform metrics and donation distributions into downloadable, structured CSV reports for admins.

---

## 🛠️ Technology Stack

| Component | Technology | Description |
| :--- | :--- | :--- |
| **Frontend Framework** | Next.js 14 (React 18) | Client-side layouts, component framework, and file routing |
| **Styling & Animations** | Tailwind CSS & Framer Motion | Fluid component layout with glassmorphic aesthetics and micro-animations |
| **Backend REST API** | Express.js (Node.js) | Server endpoint controller layer, request validations, and rate-limiting |
| **Database Syncing** | Cloud Firestore / Local JSON | Real-time cloud document sync with automatic local file DB fallback |
| **Payment Processors** | PhonePe API & Stripe SDK | Secure online transaction handling and sandbox modes |
| **Authentication** | Firebase Auth & JWT | Safe Google Sign-In, token verification, and password hashing |

---

## 🚀 Quick Start Guide

### Prerequisites
* Node.js (v18.0.0 or higher)
* npm (v9.0.0 or higher)

### Installation

1. **Clone the Repository**
   ```bash
   git clone https://github.com/your-username/fundsure.git
   cd fundsure
   ```

2. **Install Dependencies**
   Install client and server packages concurrently from the root directory:
   ```bash
   npm run install:all
   ```

3. **Configure Environment Variables**
   * Create a `.env` file in the `server/` directory:
     ```env
     PORT=5000
     JWT_SECRET=your_jwt_secret_here
     JWT_EXPIRES_IN=7d
     CLIENT_URL=http://localhost:3000
     NODE_ENV=development
     # (Optional) Firebase Credentials
     FIREBASE_PROJECT_ID=your-project-id
     FIREBASE_CLIENT_EMAIL=your-client-email
     FIREBASE_PRIVATE_KEY="your-private-key"
     ```
   * Create a `.env.local` file in the `client/` directory:
     ```env
     NEXT_PUBLIC_API_URL=http://localhost:5000/api
     ```

4. **Seed the Local Database**
   Populate the store with default users, NGOs, and transactions:
   ```bash
   npm run seed
   ```

5. **Start Development Servers**
   Launch backend Express API and frontend Next.js dev server concurrently:
   ```bash
   npm run dev
   ```
   Open your browser and navigate to **`http://localhost:3000`**.

### 🔑 Default Credentials (Seeded)
Use these pre-configured user credentials to test the dashboard workflows immediately:

* **Administrator (System Overlord):**
  * Email: `admin@fundsure.com`
  * Password: `admin123`
* **NGO Representative (Applicant):**
  * Email: `ngo1@example.com`
  * Password: `password123`
* **Donor (Benefactor):**
  * Email: `donor@example.com`
  * Password: `password123`

---

## 👥 User Roles & Access Matrix

### 🛡️ Administrator (System Overlord)
* Manage all system users, account activation statuses, and update security role privileges.
* Full auditing rights over global transaction records and platform histories.
* Review, verify, and approve/reject NGO profiles, documents, and fund request campaigns.
* Generate and download analytical CSV summaries of platform metrics.

### 🩺 NGO Representative (Funding Applicant)
* Create and update the NGO verification profile (registration, description, mission, etc.).
* Upload legal certificates and documents for administrative approval.
* Submit and track itemized campaign fund requests.
* Monitor incoming donor transfers, campaign progress, and dashboard metrics.

### 🌾 Donor (Benefactor)
* Secure login via credential inputs or quick Google Authentication popup.
* Search and browse verified NGOs and approved, active fundraising requests.
* Donate securely via Stripe Checkout or PhonePe Sandbox (UPI/netbanking).
* Access a personal dashboard tracking contribution history and view donation receipts.

---

## 🤝 Contributing
Contributions are welcome! Please follow these steps to contribute:
1. Fork the repository.
2. Create a Feature Branch: `git checkout -b feature/your-feature-name`.
3. Commit your changes: `git commit -m 'Add: feature description'`.
4. Push to the branch: `git push origin feature/your-feature-name`.
5. Open a Pull Request.

---

## 📄 License
This project is licensed under the MIT License—see the LICENSE file for details.
