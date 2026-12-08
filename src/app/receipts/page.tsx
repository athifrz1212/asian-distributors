'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Receipt, Search, Printer, Share2, Bike, Building, ExternalLink } from 'lucide-react';
import { formatCurrency, formatDateTime } from '@/lib/utils';

export default function ReceiptArchivePage() {
  const [receipts, setReceipts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchReceipts = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/receipts');
      if (res.ok) {
        const json = await res.json();
        setReceipts(json);
      }
    } catch (e) {
      console.error('Failed to load receipts:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReceipts();
  }, []);

  const filtered = receipts.filter((r) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      r.receiptNumber.toLowerCase().includes(q) ||
      r.orderNumber.toLowerCase().includes(q) ||
      r.customerShop.toLowerCase().includes(q) ||
      r.customerOwner.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Receipt Archive & Reprint Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Permanent archive of all sales invoices for instant reprint on 58mm / 80mm handheld thermal printers
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search receipt #, invoice #, shop..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Receipts Table */}
      {loading ? (
        <div className="py-20 text-center text-xs text-slate-500">Loading receipt archive...</div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center bg-slate-900/40 rounded-2xl border border-slate-800 p-8 space-y-3">
          <Receipt className="w-10 h-10 text-slate-600 mx-auto" />
          <p className="text-slate-300 font-semibold text-sm">No archived receipts found</p>
          <p className="text-xs text-slate-500">
            Receipts are automatically generated and preserved whenever a sales order is completed.
          </p>
        </div>
      ) : (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/60 text-[11px] text-slate-400 uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Receipt #</th>
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Retailer Customer</th>
                  <th className="py-3 px-4">Dispatch Mode</th>
                  <th className="py-3 px-4 text-right">Total Amount</th>
                  <th className="py-3 px-4 text-right">Balance Due</th>
                  <th className="py-3 px-4 text-center">Print Count</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-white">
                      {r.receiptNumber}
                    </td>
                    <td className="py-3 px-4 font-mono text-blue-400">{r.orderNumber}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white">{r.customerShop}</div>
                      <div className="text-[11px] text-slate-400">{r.customerOwner}</div>
                    </td>
                    <td className="py-3 px-4">
                      {r.deliveryMethod === 'BIKE_DELIVERY' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                          <Bike className="w-3 h-3" />
                          <span>Bike Delivery</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
                          <Building className="w-3 h-3" />
                          <span>Warehouse Pickup</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-white">
                      {formatCurrency(r.totalAmount)}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-amber-400">
                      {formatCurrency(r.balanceDue)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono text-[11px]">
                        Printed {r.printCount}x
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <Link
                        href={`/receipts/${r.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600/20 text-blue-300 hover:bg-blue-600 hover:text-white border border-blue-500/30 text-xs font-semibold transition-all"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print / Reprint</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
