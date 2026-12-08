'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  Search,
  PlusCircle,
  CreditCard,
  Building,
  Phone,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  FileCheck,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { SplitPaymentModal, type SplitPaymentResult } from '@/components/sales/SplitPaymentModal';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [agingReport, setAgingReport] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'LIST' | 'AGING'>('LIST');

  // New Customer Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    shopName: '',
    ownerName: '',
    phone: '',
    whatsapp: '',
    address: '',
    city: '',
    route: 'Colombo Route 1',
    creditLimit: 500000,
    paymentTermsDays: 15,
  });

  // Record Standalone Payment Modal
  const [payingCustomer, setPayingCustomer] = useState<any | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [custRes, agingRes] = await Promise.all([
        fetch('/api/customers'),
        fetch('/api/payments?view=aging'),
      ]);

      if (custRes.ok) setCustomers(await custRes.json());
      if (agingRes.ok) setAgingReport(await agingRes.json());
    } catch (e) {
      console.error('Failed to load customer data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredCustomers = customers.filter((c) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.shopName.toLowerCase().includes(q) ||
      c.ownerName.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      (c.city && c.city.toLowerCase().includes(q)) ||
      (c.route && c.route.toLowerCase().includes(q))
    );
  });

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to create customer');
      }

      alert('Retailer successfully added!');
      setShowAddModal(false);
      setFormData({
        shopName: '',
        ownerName: '',
        phone: '',
        whatsapp: '',
        address: '',
        city: '',
        route: 'Colombo Route 1',
        creditLimit: 500000,
        paymentTermsDays: 15,
      });
      fetchData();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  const handleRecordPayment = async (result: SplitPaymentResult) => {
    if (!payingCustomer) return;
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: payingCustomer.id,
          splits: result.splits,
          notes: 'Direct collection settlement',
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to record payment');
      }

      alert('Payment collection successfully recorded and ledger updated!');
      setPayingCustomer(null);
      fetchData();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Retailers, Credit & Accounts Receivable
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Manage dealer credit limits, trade debt aging, and collect split payments
          </p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setShowAddModal(true)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-600/25 active:scale-95 transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add New Retailer</span>
          </button>
        </div>
      </div>

      {/* View Switcher & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex rounded-xl bg-slate-900 p-1 border border-slate-800 text-xs">
          <button
            onClick={() => setViewMode('LIST')}
            className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
              viewMode === 'LIST' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            All Retailers ({customers.length})
          </button>
          <button
            onClick={() => setViewMode('AGING')}
            className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
              viewMode === 'AGING' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Debt Aging Analysis
          </button>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by shop name, owner, city, route..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Main View */}
      {loading ? (
        <div className="py-20 text-center text-xs text-slate-500">Loading retailer data...</div>
      ) : viewMode === 'LIST' ? (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/60 text-[11px] text-slate-400 uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Shop / Dealer Name</th>
                  <th className="py-3 px-4">Contact Info</th>
                  <th className="py-3 px-4">Route / City</th>
                  <th className="py-3 px-4 text-right">Credit Limit</th>
                  <th className="py-3 px-4 text-right">Outstanding Debt</th>
                  <th className="py-3 px-4 text-right">Available Credit</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {filteredCustomers.map((c) => {
                  const availableCredit = Math.max(0, c.creditLimit - c.currentBalance);
                  const isOverLimit = c.currentBalance > c.creditLimit;

                  return (
                    <tr key={c.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <Link
                          href={`/customers/${c.id}`}
                          className="font-bold text-white hover:text-blue-400 block transition-colors"
                        >
                          {c.shopName}
                        </Link>
                        <span className="text-[11px] text-slate-400">{c.ownerName}</span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">
                        <div className="flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-500" />
                          <span>{c.phone}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-[11px]">
                          {c.route || c.city || 'Standard'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-300 font-medium">
                        {formatCurrency(c.creditLimit)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold">
                        <span className={c.currentBalance > 0 ? 'text-amber-400' : 'text-emerald-400'}>
                          {formatCurrency(c.currentBalance)}
                        </span>
                        {isOverLimit && (
                          <span className="block text-[9px] text-rose-400 font-semibold uppercase">
                            Over Limit!
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-400">
                        {formatCurrency(availableCredit)}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => setPayingCustomer(c)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600 hover:text-white border border-emerald-500/30 text-xs font-semibold transition-all"
                            title="Collect Payment"
                          >
                            Collect
                          </button>
                          <Link
                            href={`/customers/${c.id}`}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition-colors"
                          >
                            Ledger →
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Aging View */
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/60 text-[11px] text-slate-400 uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Retailer Shop</th>
                  <th className="py-3 px-4">Route</th>
                  <th className="py-3 px-4 text-right text-emerald-400">Current (0-15d)</th>
                  <th className="py-3 px-4 text-right text-blue-400">16-30 Days</th>
                  <th className="py-3 px-4 text-right text-amber-400">31-60 Days</th>
                  <th className="py-3 px-4 text-right text-rose-400">60+ Days Overdue</th>
                  <th className="py-3 px-4 text-right">Total Debt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {agingReport.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-semibold text-white">
                      <Link href={`/customers/${c.id}`} className="hover:text-blue-400">
                        {c.shopName}
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-slate-400">{c.route || '-'}</td>
                    <td className="py-3 px-4 text-right text-emerald-300">
                      {formatCurrency(c.aging.current)}
                    </td>
                    <td className="py-3 px-4 text-right text-blue-300">
                      {formatCurrency(c.aging.days16to30)}
                    </td>
                    <td className="py-3 px-4 text-right text-amber-300 font-medium">
                      {formatCurrency(c.aging.days31to60)}
                    </td>
                    <td className="py-3 px-4 text-right text-rose-400 font-bold">
                      {formatCurrency(c.aging.over60)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-white">
                      {formatCurrency(c.currentBalance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* New Customer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-400" />
                <h3 className="font-semibold text-white text-base">Add New Retailer Shop</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateCustomer} className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Shop / Business Name</label>
                  <input
                    type="text"
                    required
                    value={formData.shopName}
                    onChange={(e) => setFormData({ ...formData, shopName: e.target.value })}
                    placeholder="e.g. City Mobile Hub"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Owner / Contact Person</label>
                  <input
                    type="text"
                    required
                    value={formData.ownerName}
                    onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                    placeholder="e.g. Nimal Perera"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="0771234567"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">WhatsApp Number</label>
                  <input
                    type="tel"
                    value={formData.whatsapp}
                    onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                    placeholder="94771234567"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Town / City</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="Colombo 04"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Delivery Route / Territory</label>
                  <input
                    type="text"
                    value={formData.route}
                    onChange={(e) => setFormData({ ...formData, route: e.target.value })}
                    placeholder="Colombo Route 1"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Credit Limit (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.creditLimit}
                    onChange={(e) =>
                      setFormData({ ...formData, creditLimit: Number(e.target.value) || 0 })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Payment Terms (Days)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.paymentTermsDays}
                    onChange={(e) =>
                      setFormData({ ...formData, paymentTermsDays: Number(e.target.value) || 15 })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Physical Address</label>
                <textarea
                  rows={2}
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Shop number, street address..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                />
              </div>

              <div className="p-4 border-t border-slate-800 bg-slate-900 flex items-center justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/25"
                >
                  Save Retailer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Standalone Split Payment Collection Modal */}
      {payingCustomer && (
        <SplitPaymentModal
          totalAmount={payingCustomer.currentBalance}
          customerName={payingCustomer.shopName}
          creditLimit={payingCustomer.creditLimit}
          currentBalance={payingCustomer.currentBalance}
          onConfirm={handleRecordPayment}
          onClose={() => setPayingCustomer(null)}
        />
      )}
    </div>
  );
}
