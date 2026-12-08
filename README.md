# Asian Distributors - Mobile Phones & Accessories Inventory & Sales PWA

An enterprise-grade Progressive Web Application (PWA) tailored specifically for wholesale distributors of mobile phones and mobile phone accessories. Built with a **Domain-Driven Modular Service Architecture**, Next.js 14 App Router, TypeScript, Tailwind CSS, SQLite (via Prisma ORM), and IndexedDB for offline field sales operations.

---

## Key Features

### 1. Dual Tracking Model
- **Mobile Phones (Serialized)**: Strict unit-level 15-digit IMEI lifecycle tracking (`IN_STOCK` ➔ `SOLD` ➔ `DEFECTIVE_RETURN`). Validates check digits with the Luhn algorithm.
- **Accessories (Quantity / Batch)**: Chargers, cables, power banks, tempered glasses, and cases tracked by stock balances, SKU/barcodes, and low-stock reorder thresholds.

### 2. Wholesale Sales & Dispatch Workflows
- **Bike Delivery**: Packed at central warehouse and assigned to a delivery rider/bike with a dedicated dispatch note.
- **Direct Warehouse Pickup**: Immediate counter dispatch directly from the warehouse for visiting dealers/vendors.
- **IMEI Allocation**: Scan or select exact IMEIs being dispatched on each line item.

### 3. Mixed / Split Payment Settlement
- Invoices and collections can be settled using multiple payment methods simultaneously:
  - **Cash** collected in hand
  - **Post-Dated Cheques (PDC)** with Cheque Number, Bank, Branch, Due Date, and Clearance Status tracking (`PENDING`, `CLEARED`, `BOUNCED`)
  - **Bank Transfer** with reference number
  - **Customer Credit Account** (automatic balance update against credit limit and ledger audit)

### 4. Handheld Thermal Printer & Permanent Receipt Archive
- **58mm POS Format**: Tailored for portable handheld Bluetooth/WiFi mobile printers (Goojprt, Sunmi, Zjiang, Xprinter).
- **80mm POS Format**: Standard desktop POS continuous thermal paper.
- **Standard A4 Invoice**: Formal tax invoice format with company header.
- **Permanent Lossless Archive**: Every generated receipt snapshot is maintained in the system and can be re-printed anytime with one click.
- **WhatsApp Direct Receipt Share**: Generates a pre-formatted message with order details and dispatched IMEIs.

### 5. Progressive Web App (PWA) & Offline Mode
- Installable on desktop (Chrome/Edge/Safari) and mobile (iOS & Android home screen).
- **IndexedDB (Dexie.js) Local Database**: Reps visiting shops in low-connectivity zones can browse cached inventory, take orders, and record payments offline.
- **Automatic Background Sync**: Syncs pending offline orders and payments to the server as soon as internet connectivity returns.

### 6. Built-in Barcode & IMEI Scanner
- Real-time device camera video viewfinder powered by `html5-qrcode` with continuous multi-scan support and audio beep feedback.
- Bulk barcode gun scanner & paste helper with instant Luhn validity check.

---

## Architecture Overview

```
src/
├── app/                      # Next.js 14 App Router & API Controllers
│   ├── api/
│   │   ├── inventory/        # Catalog, stock receiving & IMEI trace API
│   │   ├── sales/            # Sales orders & dispatch API
│   │   ├── payments/         # Split payments & cheque clearance API
│   │   ├── customers/        # Retailer directory & ledger API
│   │   ├── receipts/         # Thermal receipt archive API
│   │   └── dashboard/        # Live distribution KPIs
│   ├── inventory/            # Inventory & Stock Inward page
│   │   └── imei/             # IMEI Trace & Lifecycle Audit page
│   ├── sales/                # Sales Orders list
│   │   └── new/              # Order Booking & POS
│   ├── receipts/             # Receipt Archive & Reprint Center
│   │   └── [id]/             # Thermal Receipt Preview & Print
│   ├── customers/            # Customer Credit & Aging page
│   │   └── [id]/             # Customer Statement & Trade Ledger
│   ├── layout.tsx            # PWA shell, viewport & theme
│   └── page.tsx              # Executive Dashboard
├── services/                 # Domain-Driven Isolated Services
│   ├── inventory.service.ts  # Catalog, IMEI state machine, GRN receiving
│   ├── sales.service.ts      # Orders, bike dispatch, IMEI reservation
│   ├── billing.service.ts    # Split payments, cheques, customer ledgers
│   ├── receipt-printer.service.ts # 58mm/80mm receipt generator & archive
│   └── dashboard.service.ts  # Distribution metrics & analytics
├── lib/
│   ├── db.ts                 # Prisma Client singleton for SQLite
│   ├── utils.ts              # Luhn algorithm, currency & date formatters
│   └── offline/              # Dexie.js IndexedDB & SyncClient
├── components/
│   ├── scanner/              # CameraBarcodeScanner & BulkImeiInput
│   ├── printer/              # ThermalReceiptPreview (58mm/80mm/A4)
│   └── sales/                # SplitPaymentModal
└── types/                    # Shared enum constants and types
```

---

## Getting Started

### Prerequisites
- Node.js 18+ (tested on Node v22.9.0)
- npm 10+

### Installation & Run

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Initialize SQLite Database & Run Migrations**:
   ```bash
   npx prisma db push
   ```

3. **Seed Demo Data** (Includes iPhone 15 Pro, Samsung S24 Ultra, Redmi Note 13 with valid IMEIs, Anker/Baseus accessories, and retailers):
   ```bash
   npm run prisma:seed
   ```

4. **Start Development Server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

5. **Build for Production**:
   ```bash
   npm run build
   npm start
   ```

---

## Hardware Integration Notes

### Handheld Thermal Printers (58mm / 80mm)
- Connect your thermal printer via Bluetooth, USB, or WiFi.
- When printing an order receipt, select **58mm Handheld POS** or **80mm Thermal POS**.
- The CSS media queries automatically format the receipt with continuous paper margins and zero clipping.

### Barcode & IMEI Scanner
- To scan using phone/tablet camera: click **Camera Scan** on the order screen or IMEI lookup.
- To scan using handheld USB/Bluetooth barcode gun: click **Paste / Gun** or scan directly into any search/IMEI input field.
