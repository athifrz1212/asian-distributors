'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  DollarSign,
  Smartphone,
  AlertTriangle,
  FileCheck,
  PlusCircle,
  Search,
  Receipt,
  Bike,
  Building,
  ArrowUpRight,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { formatCurrency, formatDateTime } from '@/lib/utils';

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/dashboard');
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error('Failed to load dashboard:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-gradient-to-r from-blue-900/40 via-indigo-900/30 to-slate-900 border border-blue-500/20 p-5 rounded-2xl">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Distribution Operations Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Real-time stock valuation, bike dispatches, IMEI tracking, and trade receivables
          </p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Link
            href="/sales/new"
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-lg shadow-blue-600/30 transition-all active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create Sales Order</span>
          </Link>
          <Link
            href="/inventory/imei"
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-all"
          >
            <Search className="w-4 h-4 text-blue-400" />
            <span>Lookup IMEI</span>
          </Link>
          <button
            onClick={fetchDashboard}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Today's Sales */}
        <div className="bg-slate-900/80 border border-slate-800 p-4 sm:p-5 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Today&apos;s Sales</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-white">
            {formatCurrency(data?.todaySales || 0)}
          </div>
          <div className="text-[11px] text-emerald-400 flex items-center gap-1">
            <span>Collected: {formatCurrency(data?.todayCollected || 0)}</span>
          </div>
        </div>

        {/* Trade Receivables */}
        <div className="bg-slate-900/80 border border-slate-800 p-4 sm:p-5 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Trade Receivables</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-amber-300">
            {formatCurrency(data?.totalReceivables || 0)}
          </div>
          <div className="text-[11px] text-slate-400">
            <Link href="/customers" className="hover:text-amber-300 underline">
              View customer aging →
            </Link>
          </div>
        </div>

        {/* In-Stock Phones (IMEIs) */}
        <div className="bg-slate-900/80 border border-slate-800 p-4 sm:p-5 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">In-Stock Phones</span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <Smartphone className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-white">
            {data?.inStockPhonesCount ?? 0}{' '}
            <span className="text-xs font-normal text-slate-400">Units</span>
          </div>
          <div className="text-[11px] text-blue-400">
            <Link href="/inventory" className="hover:text-blue-300 underline">
              Browse phone stock →
            </Link>
          </div>
        </div>

        {/* Pending Cheques (PDC) */}
        <div className="bg-slate-900/80 border border-slate-800 p-4 sm:p-5 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Post-Dated Cheques</span>
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center">
              <FileCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-purple-300">
            {formatCurrency(data?.pendingChequesTotal || 0)}
          </div>
          <div className="text-[11px] text-purple-400">
            {data?.pendingChequesCount ?? 0} cheques awaiting maturity
          </div>
        </div>
      </div>

      {/* Main Grid: Recent Sales & Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Orders List (2 Cols) */}
        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-blue-400" />
              <h2 className="text-sm font-semibold text-white">Recent Sales & Dispatches</h2>
            </div>
            <Link
              href="/sales"
              className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 font-medium"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-500">Loading sales activity...</div>
          ) : !data?.recentOrders?.length ? (
            <div className="py-12 text-center text-xs text-slate-500">No sales orders found.</div>
          ) : (
            <div className="divide-y divide-slate-800/60">
              {data.recentOrders.map((order: any) => (
                <div
                  key={order.id}
                  className="py-3 flex items-center justify-between gap-3 text-xs hover:bg-slate-800/30 px-2 rounded-lg transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white">{order.orderNumber}</span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-medium ${
                          order.paymentStatus === 'PAID'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : order.paymentStatus === 'PARTIAL'
                            ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}
                      >
                        {order.paymentStatus}
                      </span>
                    </div>
                    <div className="text-slate-400 flex items-center gap-2">
                      <span>{order.customerShop}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-[11px] text-slate-400">
                        {order.deliveryMethod === 'BIKE_DELIVERY' ? (
                          <>
                            <Bike className="w-3 h-3 text-emerald-400" />
                            Bike Delivery
                          </>
                        ) : (
                          <>
                            <Building className="w-3 h-3 text-blue-400" />
                            Warehouse Pickup
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-semibold text-white text-sm">
                      {formatCurrency(order.totalAmount)}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {formatDateTime(order.orderDate)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Low Stock & Fast Shortcuts (1 Col) */}
        <div className="space-y-6">
          {/* Low Stock Warning Card */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2 text-rose-400">
                <AlertTriangle className="w-4 h-4" />
                <h2 className="text-sm font-semibold text-white">Low Stock Accessories</h2>
              </div>
              <span className="text-[10px] bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded-full font-semibold">
                {data?.lowStockCount ?? 0} Items
              </span>
            </div>

            {!data?.lowStockList?.length ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                All accessories are currently above reorder levels.
              </p>
            ) : (
              <div className="space-y-2">
                {data.lowStockList.map((item: any, i: number) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-medium text-slate-200">{item.name}</p>
                      <p className="text-[10px] text-slate-500">Alert threshold: {item.lowStockAlert} units</p>
                    </div>
                    <div className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-400 font-bold text-xs">
                      {item.quantity} left
                    </div>
                  </div>
                ))}
              </div>
            )}

            <Link
              href="/inventory"
              className="block text-center text-xs text-blue-400 hover:text-blue-300 font-semibold pt-2"
            >
              Reorder or Add Stock →
            </Link>
          </div>

          {/* Quick Hardware & Operations Links */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Hardware & Printing
            </h3>
            <div className="space-y-2 text-xs">
              <Link
                href="/receipts"
                className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-blue-500/40 hover:bg-slate-800/40 transition-all text-slate-200"
              >
                <div className="flex items-center gap-2.5">
                  <Receipt className="w-4 h-4 text-blue-400" />
                  <div>
                    <span className="font-medium block">Thermal Receipt Archive</span>
                    <span className="text-[10px] text-slate-500">Reprint 58mm / 80mm receipts</span>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-500" />
              </Link>

              <Link
                href="/inventory/imei"
                className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-blue-500/40 hover:bg-slate-800/40 transition-all text-slate-200"
              >
                <div className="flex items-center gap-2.5">
                  <Search className="w-4 h-4 text-emerald-400" />
                  <div>
                    <span className="font-medium block">Camera IMEI Scanner</span>
                    <span className="text-[10px] text-slate-500">Scan box to verify warranty & history</span>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-500" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
