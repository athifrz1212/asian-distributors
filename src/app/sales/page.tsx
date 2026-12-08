'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShoppingCart,
  PlusCircle,
  Search,
  Bike,
  Building,
  Printer,
  Share2,
  Receipt,
  CheckCircle2,
  Clock,
  AlertCircle,
  Eye,
} from 'lucide-react';
import { formatCurrency, formatDateTime } from '@/lib/utils';

export default function SalesOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/sales');
      if (res.ok) {
        const json = await res.json();
        setOrders(json);
      }
    } catch (e) {
      console.error('Failed to load sales orders:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const filteredOrders = orders.filter((order) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      order.orderNumber.toLowerCase().includes(q) ||
      order.customer.shopName.toLowerCase().includes(q) ||
      order.customer.ownerName.toLowerCase().includes(q) ||
      (order.riderName && order.riderName.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Sales Orders & Dispatches
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Wholesale invoices, bike deliveries, direct pickups, and split settlements
          </p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Link
            href="/sales/new"
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-600/25 active:scale-95 transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>New Sales Order</span>
          </Link>
        </div>
      </div>

      {/* Filter / Search */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search invoice #, customer shop, rider..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Orders Table */}
      {loading ? (
        <div className="py-20 text-center text-xs text-slate-500">Loading orders...</div>
      ) : filteredOrders.length === 0 ? (
        <div className="py-16 text-center bg-slate-900/40 rounded-2xl border border-slate-800 p-8 space-y-3">
          <ShoppingCart className="w-10 h-10 text-slate-600 mx-auto" />
          <p className="text-slate-300 font-semibold text-sm">No sales orders found</p>
          <Link
            href="/sales/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Create First Sales Order</span>
          </Link>
        </div>
      ) : (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/60 text-[11px] text-slate-400 uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Retailer Customer</th>
                  <th className="py-3 px-4">Dispatch Mode</th>
                  <th className="py-3 px-4 text-right">Total Amount</th>
                  <th className="py-3 px-4 text-right">Paid</th>
                  <th className="py-3 px-4 text-right">Balance Due</th>
                  <th className="py-3 px-4 text-center">Payment Status</th>
                  <th className="py-3 px-4 text-center">Receipt & Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-mono font-semibold text-blue-400">
                      {order.orderNumber}
                    </td>
                    <td className="py-3 px-4 text-slate-400">
                      {formatDateTime(order.orderDate)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white">{order.customer.shopName}</div>
                      <div className="text-[11px] text-slate-400">
                        {order.customer.ownerName} ({order.customer.phone})
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {order.deliveryMethod === 'BIKE_DELIVERY' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                          <Bike className="w-3 h-3" />
                          <span>Bike: {order.riderName || 'Rider'}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
                          <Building className="w-3 h-3" />
                          <span>Warehouse Pickup</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-white">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="py-3 px-4 text-right text-emerald-400">
                      {formatCurrency(order.paidAmount)}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-amber-400">
                      {formatCurrency(order.balanceDue)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          order.paymentStatus === 'PAID'
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : order.paymentStatus === 'PARTIAL'
                            ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                            : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                        }`}
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <Link
                        href={`/receipts/${order.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors"
                        title="Print / View Receipt"
                      >
                        <Printer className="w-3.5 h-3.5 text-blue-400" />
                        <span>Print</span>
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
