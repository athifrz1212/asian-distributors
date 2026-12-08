'use client';

import { useState } from 'react';
import {
  Search,
  Camera,
  CheckCircle2,
  AlertCircle,
  Truck,
  Building,
  Calendar,
  ShieldCheck,
  Smartphone,
  ExternalLink,
  RotateCcw,
} from 'lucide-react';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { CameraBarcodeScanner } from '@/components/scanner/CameraBarcodeScanner';
import Link from 'next/link';

export default function ImeiSearchPage() {
  const [imeiQuery, setImeiQuery] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);

  const handleSearch = async (queryToSearch?: string) => {
    const q = (queryToSearch || imeiQuery).trim();
    if (!q) return;

    setLoading(true);
    setError(null);
    setSearched(true);

    try {
      const res = await fetch(`/api/inventory/imei?imei=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        setResult(data);
      } else {
        const err = await res.json();
        setError(err.error || 'IMEI not found in system');
        setResult(null);
      }
    } catch (e: any) {
      setError(e.message || 'Lookup failed');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
          IMEI Trace & Lifecycle Verification
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Scan or enter a phone 15-digit IMEI to audit purchasing history, retailer sale, warranty, and dispatch status
        </p>
      </div>

      {/* Search Input Bar */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSearch();
          }}
          className="flex flex-col sm:flex-row items-stretch gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Enter 15-digit IMEI or Serial number..."
              value={imeiQuery}
              onChange={(e) => setImeiQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-3 py-2.5 text-sm text-white font-mono placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCamera(true)}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors"
            >
              <Camera className="w-4 h-4 text-blue-400" />
              <span>Camera Scan</span>
            </button>
            <button
              type="submit"
              disabled={loading || !imeiQuery.trim()}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold shadow-md shadow-blue-600/25 transition-all"
            >
              {loading ? 'Searching...' : 'Trace IMEI'}
            </button>
          </div>
        </form>

        <p className="text-[11px] text-slate-500">
          Tip: You can use a Bluetooth or USB barcode scanner gun directly in the search box above.
        </p>
      </div>

      {/* Result Card */}
      {loading ? (
        <div className="py-20 text-center text-xs text-slate-500">Auditing IMEI records...</div>
      ) : error ? (
        <div className="bg-rose-500/10 border border-rose-500/20 p-6 rounded-2xl text-center space-y-2">
          <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
          <h3 className="font-semibold text-rose-300 text-sm">{error}</h3>
          <p className="text-xs text-slate-400">
            Make sure the 15-digit number was scanned correctly or check if the device was inwarded under a different PO.
          </p>
        </div>
      ) : result ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl space-y-6 p-6">
          {/* Top Status & Model Badge */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center">
                <Smartphone className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs text-blue-400 font-semibold uppercase tracking-wider">
                  {result.product.brand}
                </span>
                <h2 className="text-xl font-bold text-white">
                  {result.product.name}
                </h2>
                <p className="text-xs text-slate-400">
                  {result.product.variantName} • SKU: {result.product.sku}
                </p>
              </div>
            </div>

            <div className="text-right">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${
                  result.status === 'IN_STOCK'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : result.status === 'SOLD'
                    ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                    : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Status: {result.status.replace('_', ' ')}
              </span>
              <p className="text-[11px] text-slate-500 mt-1 font-mono">
                IMEI 1: {result.imei1}
              </p>
            </div>
          </div>

          {/* Audit Timeline Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Purchase & Inward Details */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                <Building className="w-4 h-4 text-indigo-400" />
                <span>1. Inward Goods Receiving (GRN)</span>
              </div>
              {result.purchase ? (
                <div className="space-y-1.5 text-xs text-slate-400">
                  <div className="flex justify-between">
                    <span>PO Reference:</span>
                    <span className="font-semibold text-white">{result.purchase.poNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Supplier / Source:</span>
                    <span className="text-slate-200">{result.purchase.supplierName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Inward Date:</span>
                    <span>{formatDateTime(result.purchase.receivedDate)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-800 pt-1.5">
                    <span>Purchase Cost:</span>
                    <span className="font-semibold text-slate-200">{formatCurrency(result.costPrice)}</span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic">No purchase link found.</p>
              )}
            </div>

            {/* Sales & Retailer Dispatch */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                <Truck className="w-4 h-4 text-emerald-400" />
                <span>2. Retailer Dispatch & Sale</span>
              </div>
              {result.sale ? (
                <div className="space-y-1.5 text-xs text-slate-400">
                  <div className="flex justify-between">
                    <span>Invoice #:</span>
                    <span className="font-semibold text-blue-400">{result.sale.orderNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Sold To Retailer:</span>
                    <span className="font-semibold text-white">{result.sale.customerShop}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Retailer Contact:</span>
                    <span>{result.sale.customerPhone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Dispatch Date:</span>
                    <span>{formatDateTime(result.sale.saleDate)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Dispatch Method:</span>
                    <span className="font-medium text-emerald-400">
                      {result.sale.deliveryMethod === 'BIKE_DELIVERY'
                        ? `Bike Rider (${result.sale.riderName || 'Rider'})`
                        : 'Direct Warehouse Pickup'}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="py-4 text-center text-xs text-slate-500 italic">
                  Not yet sold. Item is actively in Central Warehouse stock.
                </div>
              )}
            </div>
          </div>

          {/* Warranty & Identification Footer */}
          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <ShieldCheck className="w-4 h-4 text-blue-400" />
              <span>
                Warranty: <strong>{result.product.warrantyMonths} Months</strong> Distributor Warranty
              </span>
            </div>

            {result.sale && (
              <Link
                href={`/receipts`}
                className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 font-semibold"
              >
                <span>View / Reprint Receipt</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      ) : searched ? (
        <div className="py-12 text-center text-xs text-slate-500">No results to display.</div>
      ) : null}

      {/* Camera Barcode Scanner Modal */}
      {showCamera && (
        <CameraBarcodeScanner
          title="Scan IMEI from Phone Box"
          onScan={(scanned) => {
            setImeiQuery(scanned);
            setShowCamera(false);
            handleSearch(scanned);
          }}
          onClose={() => setShowCamera(false)}
        />
      )}
    </div>
  );
}
