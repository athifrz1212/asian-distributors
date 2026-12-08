'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Package,
  Smartphone,
  PlusCircle,
  Search,
  AlertTriangle,
  Camera,
  ClipboardList,
  Layers,
  ArrowUpDown,
  CheckCircle2,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { CameraBarcodeScanner } from '@/components/scanner/CameraBarcodeScanner';
import { BulkImeiInput } from '@/components/scanner/BulkImeiInput';

export default function InventoryPage() {
  const [catalog, setCatalog] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'ALL' | 'MOBILE_PHONE' | 'ACCESSORY'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Stock Inward (GRN) Modal State
  const [showInwardModal, setShowInwardModal] = useState(false);
  const [inwardType, setInwardType] = useState<'MOBILE_PHONE' | 'ACCESSORY'>('MOBILE_PHONE');
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [unitCost, setUnitCost] = useState<number>(0);
  const [poNumber, setPoNumber] = useState(`PO-${Date.now().toString().slice(-5)}`);
  const [accessoryQty, setAccessoryQty] = useState<number>(10);
  const [phoneImeis, setPhoneImeis] = useState<string[]>([]);

  // Scanner sub-modals
  const [showCameraScanner, setShowCameraScanner] = useState(false);
  const [showBulkInput, setShowBulkInput] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchCatalog = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/inventory');
      if (res.ok) {
        const json = await res.json();
        setCatalog(json);
      }
    } catch (e) {
      console.error('Failed to load inventory:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
  }, []);

  const filteredCatalog = catalog.filter((product) => {
    if (activeTab !== 'ALL' && product.categoryType !== activeTab) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      product.name.toLowerCase().includes(q) ||
      product.brand.toLowerCase().includes(q) ||
      product.variants.some((v: any) => v.sku.toLowerCase().includes(q) || v.variantName.toLowerCase().includes(q))
    );
  });

  const allVariants = catalog.flatMap((p) =>
    p.variants.map((v: any) => ({
      ...v,
      productName: p.name,
      brand: p.brand,
      categoryType: p.categoryType,
    }))
  );

  const eligibleVariants = allVariants.filter(
    (v) => v.categoryType === inwardType
  );

  const handleInwardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVariantId) {
      alert('Please select a product variant');
      return;
    }

    setSubmitting(true);
    try {
      const payload: any = {
        supplierId: 'cm11111111111111111111111', // default supplier from seed or first supplier
        poNumber,
        notes: `Inward stock received via Web App`,
        phoneItems: [],
        accessoryItems: [],
      };

      // Find or set fallback supplier if needed
      if (inwardType === 'MOBILE_PHONE') {
        if (phoneImeis.length === 0) {
          alert('Please scan or enter at least one IMEI for this mobile phone batch');
          setSubmitting(false);
          return;
        }
        payload.phoneItems.push({
          variantId: selectedVariantId,
          unitCost: Number(unitCost) || 0,
          imeis: phoneImeis.map((imei) => ({ imei1: imei })),
        });
      } else {
        payload.accessoryItems.push({
          variantId: selectedVariantId,
          unitCost: Number(unitCost) || 0,
          quantity: Number(accessoryQty) || 1,
        });
      }

      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to inward stock');
      }

      alert('Stock successfully received into warehouse!');
      setShowInwardModal(false);
      setPhoneImeis([]);
      fetchCatalog();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Inventory & Stock Catalog
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Serialized IMEI tracking for mobile phones and quantity management for accessories
          </p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Link
            href="/inventory/imei"
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700"
          >
            <Search className="w-4 h-4 text-blue-400" />
            <span>Search IMEI</span>
          </Link>
          <button
            onClick={() => setShowInwardModal(true)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-600/25 active:scale-95 transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Receive Stock (GRN)</span>
          </button>
        </div>
      </div>

      {/* Tabs & Search Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Tabs */}
        <div className="flex rounded-xl bg-slate-900 p-1 border border-slate-800 text-xs">
          <button
            onClick={() => setActiveTab('ALL')}
            className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
              activeTab === 'ALL' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            All Items
          </button>
          <button
            onClick={() => setActiveTab('MOBILE_PHONE')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg font-semibold transition-colors ${
              activeTab === 'MOBILE_PHONE'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            Mobile Phones (IMEI)
          </button>
          <button
            onClick={() => setActiveTab('ACCESSORY')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg font-semibold transition-colors ${
              activeTab === 'ACCESSORY'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            Accessories (Quantity)
          </button>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Filter by brand, model, SKU..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Products & Variants List */}
      {loading ? (
        <div className="py-20 text-center text-xs text-slate-500">Loading catalog items...</div>
      ) : filteredCatalog.length === 0 ? (
        <div className="py-16 text-center bg-slate-900/40 rounded-2xl border border-slate-800 p-8">
          <Package className="w-10 h-10 text-slate-600 mx-auto mb-2" />
          <p className="text-slate-300 font-semibold text-sm">No items found matching criteria</p>
          <p className="text-xs text-slate-500 mt-1">Try adjusting your search query or tab filters</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredCatalog.map((product) => (
            <div
              key={product.id}
              className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3"
            >
              {/* Product Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-white ${
                      product.categoryType === 'MOBILE_PHONE'
                        ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                        : 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                    }`}
                  >
                    {product.categoryType === 'MOBILE_PHONE' ? (
                      <Smartphone className="w-4 h-4" />
                    ) : (
                      <Package className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-semibold text-white text-base">{product.name}</h2>
                      <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-medium">
                        {product.brand}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {product.category} • Warranty: {product.warrantyMonths} Months
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs text-slate-400">Total Variants: {product.variants.length}</span>
                </div>
              </div>

              {/* Variants Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] text-slate-400 border-b border-slate-800/60 uppercase">
                    <tr>
                      <th className="py-2 px-3">Variant / Specs</th>
                      <th className="py-2 px-3">SKU</th>
                      <th className="py-2 px-3 text-right">Cost Price</th>
                      <th className="py-2 px-3 text-right">Wholesale Price</th>
                      <th className="py-2 px-3 text-right">Retail / MSRP</th>
                      <th className="py-2 px-3 text-center">Available Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/40">
                    {product.variants.map((v: any) => (
                      <tr key={v.id} className="hover:bg-slate-800/20 transition-colors">
                        <td className="py-2.5 px-3 font-medium text-slate-200">
                          {v.variantName}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-400">{v.sku}</td>
                        <td className="py-2.5 px-3 text-right text-slate-400">
                          {formatCurrency(v.costPrice)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-emerald-400">
                          {formatCurrency(v.wholesalePrice)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-400">
                          {formatCurrency(v.retailPrice)}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                              v.isLowStock
                                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                                : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            }`}
                          >
                            {v.inStock}{' '}
                            <span className="font-normal text-[10px]">
                              {product.categoryType === 'MOBILE_PHONE' ? 'IMEIs' : 'Units'}
                            </span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Stock Inward (GRN) Modal */}
      {showInwardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-xl bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-blue-400" />
                <h3 className="font-semibold text-white text-base">Receive Goods / Stock Inward</h3>
              </div>
              <button
                onClick={() => setShowInwardModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleInwardSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">PO / GRN Number</label>
                  <input
                    type="text"
                    required
                    value={poNumber}
                    onChange={(e) => setPoNumber(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Item Category Type</label>
                  <select
                    value={inwardType}
                    onChange={(e) => {
                      setInwardType(e.target.value as any);
                      setSelectedVariantId('');
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="MOBILE_PHONE">Mobile Phone (Strict IMEI)</option>
                    <option value="ACCESSORY">Accessory (Quantity)</option>
                  </select>
                </div>
              </div>

              {/* Variant Picker */}
              <div className="text-xs">
                <label className="text-slate-400 block mb-1">Select Product Model & Variant</label>
                <select
                  required
                  value={selectedVariantId}
                  onChange={(e) => {
                    setSelectedVariantId(e.target.value);
                    const found = eligibleVariants.find((v) => v.id === e.target.value);
                    if (found) setUnitCost(found.costPrice);
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs"
                >
                  <option value="">-- Choose Item --</option>
                  {eligibleVariants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.brand} {v.productName} - {v.variantName} ({v.sku})
                    </option>
                  ))}
                </select>
              </div>

              {/* Unit Cost */}
              <div className="text-xs">
                <label className="text-slate-400 block mb-1">Purchase Unit Cost (Rs.)</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={unitCost || ''}
                  onChange={(e) => setUnitCost(Number(e.target.value) || 0)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>

              {/* Phone IMEI Input vs Accessory Quantity */}
              {inwardType === 'MOBILE_PHONE' ? (
                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-semibold text-slate-300">Scanned IMEIs for Inward Batch</span>
                      <p className="text-[11px] text-slate-500">Each phone requires a 15-digit IMEI</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setShowCameraScanner(true)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600/20 text-blue-300 border border-blue-500/30 text-xs font-semibold hover:bg-blue-600/30"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Camera</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowBulkInput(true)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 text-xs font-semibold hover:bg-indigo-600/30"
                      >
                        <ClipboardList className="w-3.5 h-3.5" />
                        <span>Paste / Gun</span>
                      </button>
                    </div>
                  </div>

                  {phoneImeis.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-500 italic border border-dashed border-slate-800 rounded-lg">
                      No IMEIs scanned yet. Use Camera or Bulk Gun to scan box labels.
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      <div className="flex justify-between text-xs text-emerald-400 font-semibold mb-1">
                        <span>{phoneImeis.length} Phones ready to inward</span>
                        <button
                          type="button"
                          onClick={() => setPhoneImeis([])}
                          className="text-rose-400 hover:text-rose-300"
                        >
                          Clear
                        </button>
                      </div>
                      {phoneImeis.map((imei, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between text-xs bg-slate-900 px-3 py-1.5 rounded font-mono text-slate-300 border border-slate-800"
                        >
                          <span>{idx + 1}. {imei}</span>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-xs">
                  <label className="text-slate-400 block mb-1">Received Quantity (Units)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={accessoryQty || ''}
                    onChange={(e) => setAccessoryQty(Number(e.target.value) || 1)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
              )}

              <div className="p-4 border-t border-slate-800 bg-slate-900 flex items-center justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowInwardModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white shadow-md shadow-blue-600/25"
                >
                  {submitting ? 'Processing...' : 'Confirm Stock Receiving'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Camera Barcode Scanner Modal */}
      {showCameraScanner && (
        <CameraBarcodeScanner
          continuous={true}
          title="Scan Phone Box IMEI"
          onScan={(scanned) => {
            if (!phoneImeis.includes(scanned)) {
              setPhoneImeis((prev) => [...prev, scanned]);
            }
          }}
          onClose={() => setShowCameraScanner(false)}
        />
      )}

      {/* Bulk IMEI Paste Modal */}
      {showBulkInput && (
        <BulkImeiInput
          onAddImeis={(newImeis) => {
            const combined = Array.from(new Set([...phoneImeis, ...newImeis]));
            setPhoneImeis(combined);
          }}
          onClose={() => setShowBulkInput(false)}
        />
      )}
    </div>
  );
}
