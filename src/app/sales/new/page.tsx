'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShoppingCart,
  Users,
  Package,
  Smartphone,
  Trash2,
  Plus,
  CreditCard,
  Camera,
  Bike,
  Building,
  CheckCircle,
  AlertTriangle,
  FileText,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { CameraBarcodeScanner } from '@/components/scanner/CameraBarcodeScanner';
import { SplitPaymentModal, type SplitPaymentResult } from '@/components/sales/SplitPaymentModal';
import { offlineDb } from '@/lib/offline/dexie';

interface OrderLineItem {
  variantId: string;
  productName: string;
  variantName: string;
  sku: string;
  categoryType: 'MOBILE_PHONE' | 'ACCESSORY';
  quantity: number;
  unitPrice: number;
  availableStock: number;
  discount: number;
  totalPrice: number;
  availableImeis: { id: string; imei1: string; imei2?: string }[];
  selectedImeis: string[];
}

export default function NewSalesOrderPage() {
  const router = useRouter();

  const [customers, setCustomers] = useState<any[]>([]);
  const [catalog, setCatalog] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<'WAREHOUSE_PICKUP' | 'BIKE_DELIVERY'>('WAREHOUSE_PICKUP');
  const [riderName, setRiderName] = useState('Kamal Perera (Bike 01)');
  const [riderPhone, setRiderPhone] = useState('0771234567');
  const [notes, setNotes] = useState('');

  // Cart / Line items
  const [lineItems, setLineItems] = useState<OrderLineItem[]>([]);

  // Modals
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showCameraScanner, setShowCameraScanner] = useState(false);
  const [paymentSplits, setPaymentSplits] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // Load customers and inventory
        const [custRes, invRes] = await Promise.all([
          fetch('/api/customers'),
          fetch('/api/inventory'),
        ]);

        if (custRes.ok) {
          const custs = await custRes.json();
          setCustomers(custs);
          if (custs.length > 0) setSelectedCustomerId(custs[0].id);
        }

        if (invRes.ok) {
          const cat = await invRes.json();
          setCatalog(cat);
        }
      } catch (err) {
        console.error('Failed to load customers or catalog:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);

  // Flatten variants for quick selection
  const flatVariants = catalog.flatMap((p) =>
    p.variants.map((v: any) => ({
      ...v,
      productName: p.name,
      categoryType: p.categoryType,
    }))
  );

  const addItemToCart = async (variantId: string) => {
    const variant = flatVariants.find((v) => v.id === variantId);
    if (!variant) return;

    // Check if item already in cart
    const existingIndex = lineItems.findIndex((item) => item.variantId === variantId);

    let availableImeis: any[] = [];
    if (variant.categoryType === 'MOBILE_PHONE') {
      try {
        const res = await fetch(`/api/inventory/imei?variantId=${variantId}`);
        if (res.ok) availableImeis = await res.json();
      } catch {}
    }

    if (existingIndex >= 0) {
      if (variant.categoryType === 'ACCESSORY') {
        const updated = [...lineItems];
        updated[existingIndex].quantity += 1;
        updated[existingIndex].totalPrice =
          updated[existingIndex].quantity * updated[existingIndex].unitPrice -
          updated[existingIndex].discount;
        setLineItems(updated);
      } else {
        alert('For mobile phones, please allocate IMEIs individually.');
      }
      return;
    }

    const defaultSelectedImei = availableImeis.length > 0 ? [availableImeis[0].imei1] : [];

    const newItem: OrderLineItem = {
      variantId: variant.id,
      productName: variant.productName,
      variantName: variant.variantName,
      sku: variant.sku,
      categoryType: variant.categoryType,
      quantity: 1,
      unitPrice: variant.wholesalePrice,
      availableStock: variant.inStock,
      discount: 0,
      totalPrice: variant.wholesalePrice,
      availableImeis,
      selectedImeis: defaultSelectedImei,
    };

    setLineItems([...lineItems, newItem]);
  };

  const updateItemQty = (index: number, newQty: number) => {
    const updated = [...lineItems];
    const item = updated[index];
    const qty = Math.max(1, newQty);
    item.quantity = qty;
    item.totalPrice = qty * item.unitPrice - item.discount;
    setLineItems(updated);
  };

  const updateItemPrice = (index: number, newPrice: number) => {
    const updated = [...lineItems];
    const item = updated[index];
    item.unitPrice = newPrice;
    item.totalPrice = item.quantity * newPrice - item.discount;
    setLineItems(updated);
  };

  const updateItemImeis = (index: number, imeis: string[]) => {
    const updated = [...lineItems];
    const item = updated[index];
    item.selectedImeis = imeis;
    item.quantity = imeis.length;
    item.totalPrice = imeis.length * item.unitPrice - item.discount;
    setLineItems(updated);
  };

  const removeItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  const subtotal = lineItems.reduce((sum, item) => sum + item.totalPrice, 0);

  const handleBarcodeOrImeiScanned = async (code: string) => {
    setShowCameraScanner(false);
    // 1. Try finding if it matches an IMEI
    try {
      const imeiRes = await fetch(`/api/inventory/imei?imei=${encodeURIComponent(code)}`);
      if (imeiRes.ok) {
        const trace = await imeiRes.json();
        if (trace.status !== 'IN_STOCK') {
          alert(`IMEI ${code} is currently ${trace.status}. Cannot sell.`);
          return;
        }
        await addItemToCart(trace.product.sku);
        return;
      }
    } catch {}

    // 2. Try finding if it matches a variant barcode / SKU
    const matched = flatVariants.find(
      (v) => v.barcode === code || v.sku.toLowerCase() === code.toLowerCase()
    );
    if (matched) {
      await addItemToCart(matched.id);
    } else {
      alert(`Barcode or IMEI ${code} not recognized in active catalog.`);
    }
  };

  const handleOrderCheckout = async () => {
    if (!selectedCustomerId) {
      alert('Please select a retailer customer.');
      return;
    }
    if (lineItems.length === 0) {
      alert('Please add at least one item to the sales order.');
      return;
    }

    // Verify all mobile phones have selected IMEIs
    for (const item of lineItems) {
      if (item.categoryType === 'MOBILE_PHONE') {
        if (item.selectedImeis.length !== item.quantity) {
          alert(
            `Mobile phone "${item.productName}" requires ${item.quantity} IMEIs (currently selected: ${item.selectedImeis.length})`
          );
          return;
        }
      }
    }

    // Open Payment Modal to select cash/cheque/credit split
    setShowPaymentModal(true);
  };

  const finalizeOrderWithSplits = async (result: SplitPaymentResult) => {
    setShowPaymentModal(false);
    setSubmitting(true);

    const payload = {
      customerId: selectedCustomerId,
      deliveryMethod,
      riderName: deliveryMethod === 'BIKE_DELIVERY' ? riderName : null,
      riderPhone: deliveryMethod === 'BIKE_DELIVERY' ? riderPhone : null,
      notes,
      items: lineItems.map((item) => ({
        variantId: item.variantId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        discount: item.discount,
        selectedImeis: item.categoryType === 'MOBILE_PHONE' ? item.selectedImeis : undefined,
      })),
      paymentSplits: result.splits,
    };

    try {
      // Check if online
      if (typeof window !== 'undefined' && !navigator.onLine) {
        // Save in IndexedDB offline store
        await offlineDb.offlineOrders.add({
          offlineId: `OFF-${Date.now()}`,
          customerId: selectedCustomerId,
          customerName: selectedCustomer?.shopName || 'Retailer',
          orderDate: new Date().toISOString(),
          deliveryMethod,
          riderName: deliveryMethod === 'BIKE_DELIVERY' ? riderName : undefined,
          notes,
          items: lineItems.map((item) => ({
            variantId: item.variantId,
            variantName: `${item.productName} - ${item.variantName}`,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discount: item.discount,
            totalPrice: item.totalPrice,
            selectedImeis: item.selectedImeis,
          })),
          subtotal,
          discount: 0,
          totalAmount: subtotal,
          paymentSplits: result.splits as any,
          syncStatus: 'PENDING',
          createdAt: Date.now(),
        });

        alert('You are currently offline. Order was securely saved locally on your device and will sync automatically when back online!');
        router.push('/sales');
        return;
      }

      // Online: submit to API
      const res = await fetch('/api/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to create sales order');
      }

      const created = await res.json();
      // Redirect to receipt print & view
      router.push(`/receipts/${created.id}`);
    } catch (e: any) {
      alert(`Order Creation Failed: ${e.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            New Sales Order & Dispatch
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Allocate exact phone IMEIs, choose Bike Rider vs Warehouse Pickup, and settle split payments
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Customer & Line Items */}
        <div className="lg:col-span-2 space-y-5">
          {/* Customer & Delivery Mode Selection */}
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Customer */}
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-blue-400" />
                  Select Retailer Customer
                </label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.shopName} - {c.city || c.route || 'Local'} ({c.ownerName})
                    </option>
                  ))}
                </select>

                {selectedCustomer && (
                  <div className="mt-2 text-[11px] text-slate-400 flex items-center gap-2">
                    <span>
                      Debt: <strong className="text-amber-400">{formatCurrency(selectedCustomer.currentBalance)}</strong>
                    </span>
                    <span>•</span>
                    <span>
                      Limit: <strong className="text-slate-200">{formatCurrency(selectedCustomer.creditLimit)}</strong>
                    </span>
                  </div>
                )}
              </div>

              {/* Delivery Method */}
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5 flex items-center gap-1.5">
                  {deliveryMethod === 'BIKE_DELIVERY' ? (
                    <Bike className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Building className="w-3.5 h-3.5 text-blue-400" />
                  )}
                  Fulfillment & Dispatch Mode
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('WAREHOUSE_PICKUP')}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-all ${
                      deliveryMethod === 'WAREHOUSE_PICKUP'
                        ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Building className="w-3.5 h-3.5" />
                    <span>Warehouse Pickup</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('BIKE_DELIVERY')}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-all ${
                      deliveryMethod === 'BIKE_DELIVERY'
                        ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Bike className="w-3.5 h-3.5" />
                    <span>Bike Delivery</span>
                  </button>
                </div>

                {deliveryMethod === 'BIKE_DELIVERY' && (
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <input
                      type="text"
                      placeholder="Rider Name / Bike"
                      value={riderName}
                      onChange={(e) => setRiderName(e.target.value)}
                      className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                    <input
                      type="text"
                      placeholder="Rider Phone"
                      value={riderPhone}
                      onChange={(e) => setRiderPhone(e.target.value)}
                      className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-blue-400" />
                <h2 className="text-sm font-semibold text-white">Order Line Items ({lineItems.length})</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCameraScanner(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600/20 text-blue-300 border border-blue-500/30 text-xs font-semibold hover:bg-blue-600/30"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Scan Barcode / IMEI</span>
              </button>
            </div>

            {lineItems.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500 italic border border-dashed border-slate-800 rounded-xl">
                No items added yet. Choose from the catalog on the right or scan a barcode/IMEI with camera.
              </div>
            ) : (
              <div className="space-y-3">
                {lineItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white text-sm">
                            {item.productName}
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                              item.categoryType === 'MOBILE_PHONE'
                                ? 'bg-blue-500/20 text-blue-300'
                                : 'bg-emerald-500/20 text-emerald-300'
                            }`}
                          >
                            {item.categoryType === 'MOBILE_PHONE' ? 'Phone' : 'Accessory'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {item.variantName} • SKU: {item.sku}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        className="text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Quantity & Unit Price Controls */}
                    <div className="grid grid-cols-3 gap-3 items-center text-xs">
                      <div>
                        <label className="text-[10px] text-slate-500 block mb-1">
                          Quantity ({item.categoryType === 'MOBILE_PHONE' ? 'IMEIs' : 'Units'})
                        </label>
                        {item.categoryType === 'MOBILE_PHONE' ? (
                          <div className="font-semibold text-white px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg">
                            {item.selectedImeis.length} Units
                          </div>
                        ) : (
                          <input
                            type="number"
                            min="1"
                            max={item.availableStock}
                            value={item.quantity}
                            onChange={(e) => updateItemQty(idx, parseInt(e.target.value, 10) || 1)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white"
                          />
                        )}
                      </div>

                      <div>
                        <label className="text-[10px] text-slate-500 block mb-1">Wholesale Price (Rs.)</label>
                        <input
                          type="number"
                          min="0"
                          value={item.unitPrice}
                          onChange={(e) => updateItemPrice(idx, parseFloat(e.target.value) || 0)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white"
                        />
                      </div>

                      <div className="text-right">
                        <label className="text-[10px] text-slate-500 block mb-1">Total</label>
                        <span className="font-bold text-white text-sm">
                          {formatCurrency(item.totalPrice)}
                        </span>
                      </div>
                    </div>

                    {/* IMEI Allocator for Mobile Phones */}
                    {item.categoryType === 'MOBILE_PHONE' && (
                      <div className="p-3 bg-slate-900/90 rounded-lg border border-slate-800 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-blue-400">
                            Scanned Dispatched IMEIs ({item.selectedImeis.length} selected):
                          </span>
                        </div>

                        {item.availableImeis.length === 0 ? (
                          <p className="text-xs text-rose-400 italic">No in-stock IMEIs found for this variant!</p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {item.availableImeis.map((serial) => {
                              const isSelected = item.selectedImeis.includes(serial.imei1);
                              return (
                                <button
                                  key={serial.id}
                                  type="button"
                                  onClick={() => {
                                    if (isSelected) {
                                      updateItemImeis(
                                        idx,
                                        item.selectedImeis.filter((im) => im !== serial.imei1)
                                      );
                                    } else {
                                      updateItemImeis(idx, [...item.selectedImeis, serial.imei1]);
                                    }
                                  }}
                                  className={`px-2.5 py-1 rounded text-[11px] font-mono border transition-all ${
                                    isSelected
                                      ? 'bg-blue-600 text-white border-blue-500 font-bold shadow'
                                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                                  }`}
                                >
                                  {serial.imei1} {isSelected && '✓'}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 1 Col: Quick Catalog Picker & Order Summary */}
        <div className="space-y-5">
          {/* Order Summary & Split Checkout */}
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
            <h3 className="font-semibold text-white text-sm border-b border-slate-800 pb-2">
              Order Settlement Summary
            </h3>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Total Items:</span>
                <span>{lineItems.reduce((sum, item) => sum + item.quantity, 0)} units</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Subtotal:</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-white font-extrabold text-base border-t border-slate-800 pt-2">
                <span>Net Total:</span>
                <span className="text-blue-400">{formatCurrency(subtotal)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOrderCheckout}
              disabled={lineItems.length === 0 || submitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 transition-all"
            >
              <CreditCard className="w-4 h-4" />
              <span>Settle Payment & Issue Receipt</span>
            </button>
          </div>

          {/* Quick Item Picker from Inventory */}
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-semibold text-white text-xs uppercase tracking-wider">
                Quick Add From Catalog
              </h3>
              <span className="text-[10px] text-slate-500">{flatVariants.length} items</span>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {flatVariants.map((v) => (
                <div
                  key={v.id}
                  className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-between gap-2 text-xs hover:border-slate-700 transition-colors"
                >
                  <div className="space-y-0.5 overflow-hidden">
                    <p className="font-medium text-slate-200 truncate">{v.productName}</p>
                    <p className="text-[10px] text-slate-500 truncate">{v.variantName}</p>
                    <p className="text-[10px] text-emerald-400 font-semibold">
                      {formatCurrency(v.wholesalePrice)} • In Stock: {v.inStock}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => addItemToCart(v.id)}
                    className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow"
                    title="Add to order"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Camera Barcode Scanner */}
      {showCameraScanner && (
        <CameraBarcodeScanner
          title="Scan Product Barcode or IMEI"
          onScan={handleBarcodeOrImeiScanned}
          onClose={() => setShowCameraScanner(false)}
        />
      )}

      {/* Split Payment Modal */}
      {showPaymentModal && selectedCustomer && (
        <SplitPaymentModal
          totalAmount={subtotal}
          customerName={selectedCustomer.shopName}
          creditLimit={selectedCustomer.creditLimit}
          currentBalance={selectedCustomer.currentBalance}
          onConfirm={finalizeOrderWithSplits}
          onClose={() => setShowPaymentModal(false)}
        />
      )}
    </div>
  );
}
