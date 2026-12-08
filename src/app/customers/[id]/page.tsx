'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Building,
  Phone,
  CreditCard,
  Printer,
  Receipt,
  FileText,
  AlertTriangle,
  CheckCircle,
} from 'lucide-react';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { SplitPaymentModal, type SplitPaymentResult } from '@/components/sales/SplitPaymentModal';

export default function CustomerStatementPage() {
  const params = useParams();
  const [customer, setCustomer] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const fetchCustomer = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/customers/${params.id}`);
      if (res.ok) {
        setCustomer(await res.json());
      } else {
        setError('Customer not found');
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (params.id) {
      fetchCustomer();
    }
  }, [params.id]);

  const handleRecordPayment = async (result: SplitPaymentResult) => {
    if (!customer) return;
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: customer.id,
          splits: result.splits,
          notes: `Settlement for ${customer.shopName}`,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to record payment');
      }

      alert('Payment collection recorded and customer ledger updated!');
      setShowPaymentModal(false);
      fetchCustomer();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Back button */}
      <div className="no-print flex items-center justify-between">
        <Link
          href="/customers"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Retailers</span>
        </Link>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700"
        >
          <Printer className="w-3.5 h-3.5 text-blue-400" />
          <span>Print Statement</span>
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center text-xs text-slate-500">Loading retailer statement...</div>
      ) : error || !customer ? (
        <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-2xl text-rose-400 text-sm">
          {error || 'Customer not found'}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Customer Overview Card */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center">
                  <Building className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white">{customer.shopName}</h1>
                  <p className="text-xs text-slate-400">
                    Proprietor: {customer.ownerName} • Tel: {customer.phone}
                  </p>
                  {customer.route && (
                    <span className="inline-block mt-1 text-[11px] text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
                      Route: {customer.route}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span className="text-xs text-slate-400 block">Current Balance</span>
                  <span className="text-2xl font-extrabold text-amber-400">
                    {formatCurrency(customer.currentBalance)}
                  </span>
                </div>
                {customer.currentBalance > 0 && (
                  <button
                    onClick={() => setShowPaymentModal(true)}
                    className="no-print px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md shadow-emerald-600/25"
                  >
                    Collect Payment
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 text-xs">
              <div>
                <span className="text-slate-500 block">Credit Limit:</span>
                <span className="font-semibold text-slate-200">{formatCurrency(customer.creditLimit)}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Available Credit:</span>
                <span className="font-semibold text-emerald-400">
                  {formatCurrency(Math.max(0, customer.creditLimit - customer.currentBalance))}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Credit Terms:</span>
                <span className="font-semibold text-slate-200">{customer.paymentTermsDays} Days</span>
              </div>
              <div>
                <span className="text-slate-500 block">Total Invoices:</span>
                <span className="font-semibold text-slate-200">{customer.orders.length} Orders</span>
              </div>
            </div>
          </div>

          {/* Account Ledger Statement */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl space-y-4 p-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-400" />
                <h2 className="text-sm font-semibold text-white">
                  Customer Trade Ledger & Statement of Account
                </h2>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/60 text-[11px] text-slate-400 uppercase tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Reference #</th>
                    <th className="py-2.5 px-3">Description</th>
                    <th className="py-2.5 px-3 text-right">Debit (+)</th>
                    <th className="py-2.5 px-3 text-right">Credit (-)</th>
                    <th className="py-2.5 px-3 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40">
                  {customer.ledgerEntries.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500 italic">
                        No ledger transactions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    customer.ledgerEntries.map((entry: any) => (
                      <tr key={entry.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-2.5 px-3 text-slate-400">
                          {formatDateTime(entry.date)}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                              entry.type === 'INVOICE'
                                ? 'bg-amber-500/10 text-amber-400'
                                : entry.type === 'PAYMENT'
                                ? 'bg-emerald-500/10 text-emerald-400'
                                : 'bg-purple-500/10 text-purple-400'
                            }`}
                          >
                            {entry.type}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono font-medium text-slate-200">
                          {entry.referenceId || '-'}
                        </td>
                        <td className="py-2.5 px-3 text-slate-300">{entry.description}</td>
                        <td className="py-2.5 px-3 text-right font-medium text-amber-400">
                          {entry.debit > 0 ? formatCurrency(entry.debit) : '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-medium text-emerald-400">
                          {entry.credit > 0 ? formatCurrency(entry.credit) : '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-white">
                          {formatCurrency(entry.runningBalance)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Split Payment Collection Modal */}
      {showPaymentModal && customer && (
        <SplitPaymentModal
          totalAmount={customer.currentBalance}
          customerName={customer.shopName}
          creditLimit={customer.creditLimit}
          currentBalance={customer.currentBalance}
          onConfirm={handleRecordPayment}
          onClose={() => setShowPaymentModal(false)}
        />
      )}
    </div>
  );
}
