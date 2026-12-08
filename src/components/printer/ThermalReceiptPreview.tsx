'use client';

import { useState } from 'react';
import { type ReceiptSnapshot } from '@/services/receipt-printer.service';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { Printer, Share2, Copy, Check, RotateCcw } from 'lucide-react';

interface ThermalReceiptPreviewProps {
  receipt: ReceiptSnapshot;
  printCount?: number;
  onReprint?: () => void;
}

export function ThermalReceiptPreview({
  receipt,
  printCount = 1,
  onReprint,
}: ThermalReceiptPreviewProps) {
  const [paperFormat, setPaperFormat] = useState<'58mm' | '80mm' | 'A4'>('80mm');
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);

  const distributor = receipt?.distributorInfo || {
    name: 'Asian Distributors (Pvt) Ltd',
    tagline: 'Leading Mobile Phones & Accessories Distributor',
    phone: '+94 11 234 5678 / +94 77 123 4567',
    email: 'sales@asiandistributors.com',
    address: 'No. 120, Main Street, Colombo 11, Sri Lanka',
  };

  const customer = receipt?.customer || {
    shopName: 'Valued Retailer',
    ownerName: 'Customer',
    phone: '',
    address: '',
    city: '',
    route: '',
  };

  const items = receipt?.items || [];
  const payments = receipt?.payments || [];

  const handlePrint = () => {
    if (onReprint) onReprint();
    window.print();
  };

  const generateWhatsAppText = () => {
    let text = `*ASIAN DISTRIBUTORS - INVOICE*\n`;
    text += `Receipt: ${receipt?.receiptNumber || 'N/A'}\n`;
    text += `Invoice: ${receipt?.orderNumber || 'N/A'}\n`;
    text += `Date: ${formatDateTime(receipt?.orderDate)}\n`;
    text += `Customer: ${customer.shopName} (${customer.ownerName})\n`;
    text += `Delivery: ${receipt?.deliveryMethod === 'BIKE_DELIVERY' ? `Bike Rider (${receipt?.riderName || 'Rider'})` : 'Direct Warehouse Pickup'}\n\n`;
    text += `*ITEMS:*\n`;

    items.forEach((item, i) => {
      text += `${i + 1}. ${item.productName} - ${item.variantName} x${item.quantity} = ${formatCurrency(item.totalPrice)}\n`;
      if (item.serials && item.serials.length > 0) {
        text += `   IMEIs: ${item.serials.map((s) => s.imei1).join(', ')}\n`;
      }
    });

    text += `\n*TOTAL: ${formatCurrency(receipt?.totalAmount || 0)}*\n`;
    text += `Paid: ${formatCurrency(receipt?.paidAmount || 0)}\n`;
    text += `Balance Due: ${formatCurrency(receipt?.balanceDue || 0)}\n\n`;
    text += `Thank you for your business!`;

    return encodeURIComponent(text);
  };

  const handleWhatsAppShare = () => {
    const text = generateWhatsAppText();
    const rawPhone = customer.phone ? customer.phone.replace(/[^0-9]/g, '') : '';
    const cleanPhone = rawPhone.startsWith('0') ? '94' + rawPhone.substring(1) : rawPhone;
    if (cleanPhone) {
      window.open(`https://wa.me/${cleanPhone}?text=${text}`, '_blank');
    } else {
      window.open(`https://wa.me/?text=${text}`, '_blank');
    }
  };

  return (
    <div className="space-y-4">
      {/* Controls Bar (Hidden during print) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-900 border border-slate-800 rounded-xl">
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-medium">Printer Paper:</span>
          <div className="flex rounded-lg bg-slate-950 p-1 border border-slate-800">
            <button
              onClick={() => setPaperFormat('58mm')}
              className={`px-3 py-1 text-xs rounded-md font-semibold transition-colors ${
                paperFormat === '58mm'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              58mm Handheld POS
            </button>
            <button
              onClick={() => setPaperFormat('80mm')}
              className={`px-3 py-1 text-xs rounded-md font-semibold transition-colors ${
                paperFormat === '80mm'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              80mm Thermal POS
            </button>
            <button
              onClick={() => setPaperFormat('A4')}
              className={`px-3 py-1 text-xs rounded-md font-semibold transition-colors ${
                paperFormat === 'A4'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Standard A4
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleWhatsAppShare}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>WhatsApp Receipt</span>
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/25"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Receipt</span>
          </button>
        </div>
      </div>

      {/* Printable Receipt Paper Container */}
      <div className="flex justify-center bg-slate-950/40 p-4 sm:p-8 rounded-2xl border border-slate-800 overflow-x-auto">
        <div
          className={`bg-white text-black shadow-2xl transition-all ${
            paperFormat === '58mm'
              ? 'w-[58mm] min-w-[58mm] text-[10px] p-2 leading-tight'
              : paperFormat === '80mm'
              ? 'w-[80mm] min-w-[80mm] text-xs p-3.5 leading-normal'
              : 'w-full max-w-2xl text-sm p-8 leading-relaxed'
          }`}
          style={{ fontFamily: 'monospace, Courier, sans-serif' }}
        >
          {/* Header */}
          <div className="text-center border-b border-dashed border-gray-400 pb-3 mb-3">
            <h2 className="font-extrabold text-base uppercase tracking-tight">
              {distributor.name}
            </h2>
            <p className="text-[10px] text-gray-700">{distributor.tagline}</p>
            <p className="text-[10px] text-gray-600">{distributor.address}</p>
            <p className="text-[10px] text-gray-600">Tel: {distributor.phone}</p>

            <div className="mt-2 inline-block px-2 py-0.5 border border-black text-[9px] font-bold uppercase">
              {printCount > 1 ? `DUPLICATE REPRINT (#${printCount})` : 'ORIGINAL RECEIPT'}
            </div>
          </div>

          {/* Meta Information */}
          <div className="border-b border-dashed border-gray-400 pb-2 mb-2 text-[11px] space-y-0.5">
            <div className="flex justify-between">
              <span className="font-bold">Receipt #:</span>
              <span>{receipt?.receiptNumber || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-bold">Invoice #:</span>
              <span>{receipt?.orderNumber || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-bold">Date:</span>
              <span>{formatDateTime(receipt?.orderDate)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-bold">Customer:</span>
              <span className="font-semibold">{customer.shopName}</span>
            </div>
            <div className="flex justify-between">
              <span>Contact:</span>
              <span>{customer.ownerName} {customer.phone ? `(${customer.phone})` : ''}</span>
            </div>
            {customer.route && (
              <div className="flex justify-between">
                <span>Route:</span>
                <span>{customer.route}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="font-bold">Dispatch Mode:</span>
              <span className="font-semibold uppercase">
                {receipt?.deliveryMethod === 'BIKE_DELIVERY'
                  ? `Bike: ${receipt?.riderName || 'Rider'}`
                  : 'Direct Warehouse Pickup'}
              </span>
            </div>
          </div>

          {/* Items Table */}
          <div className="border-b border-dashed border-gray-400 pb-2 mb-2">
            <div className="flex justify-between font-bold border-b border-gray-300 pb-1 mb-1 text-[11px]">
              <span className="w-1/2">Item Description</span>
              <span className="w-1/6 text-center">Qty</span>
              <span className="w-1/3 text-right">Total</span>
            </div>

            {items.map((item, idx) => (
              <div key={idx} className="py-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="w-1/2 font-semibold">
                    {item.productName}
                    <span className="block text-[9px] text-gray-600 font-normal">
                      {item.variantName}
                    </span>
                  </span>
                  <span className="w-1/6 text-center">{item.quantity}</span>
                  <span className="w-1/3 text-right font-semibold">
                    {formatCurrency(item.totalPrice, 'Rs.')}
                  </span>
                </div>

                {/* Scanned Serial IMEIs for phones */}
                {item.serials && item.serials.length > 0 && (
                  <div className="mt-1 pl-1 bg-gray-100 p-1 rounded text-[9px] font-mono leading-tight">
                    <span className="font-bold block">Dispatched IMEIs:</span>
                    {item.serials.map((s, sIdx) => (
                      <div key={sIdx} className="text-gray-800">
                        • {s.imei1} {s.imei2 ? ` / ${s.imei2}` : ''}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="border-b border-dashed border-gray-400 pb-2 mb-2 text-[11px] space-y-1">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>{formatCurrency(receipt?.subtotal || 0, 'Rs.')}</span>
            </div>
            {(receipt?.discount || 0) > 0 && (
              <div className="flex justify-between">
                <span>Discount:</span>
                <span>-{formatCurrency(receipt?.discount || 0, 'Rs.')}</span>
              </div>
            )}
            <div className="flex justify-between font-extrabold text-sm border-t border-gray-300 pt-1">
              <span>NET TOTAL:</span>
              <span>{formatCurrency(receipt?.totalAmount || 0, 'Rs.')}</span>
            </div>
          </div>

          {/* Split Payment Breakdown */}
          <div className="border-b border-dashed border-gray-400 pb-2 mb-2 text-[10px] space-y-1">
            <span className="font-bold block uppercase">Payment Settlement:</span>
            {payments.length === 0 ? (
              <div className="flex justify-between italic text-gray-600">
                <span>Payment Terms:</span>
                <span>Full Credit (Unpaid)</span>
              </div>
            ) : (
              payments.map((p, pIdx) => (
                <div key={pIdx} className="space-y-0.5">
                  {p.splits.map((s, sIdx) => (
                    <div key={sIdx} className="flex justify-between">
                      <span>
                        • {s.method}
                        {s.cheque && ` (Chq #${s.cheque.chequeNumber} - Due: ${s.cheque.dueDate.split('T')[0]})`}
                        {s.referenceNumber && !s.cheque && ` (Ref: ${s.referenceNumber})`}
                      </span>
                      <span className="font-semibold">{formatCurrency(s.amount, 'Rs.')}</span>
                    </div>
                  ))}
                </div>
              ))
            )}

            <div className="flex justify-between font-bold border-t border-gray-200 pt-1 text-[11px]">
              <span>Total Paid:</span>
              <span>{formatCurrency(receipt?.paidAmount || 0, 'Rs.')}</span>
            </div>
            <div className="flex justify-between font-bold text-[11px] text-gray-900">
              <span>Balance Due (Credit):</span>
              <span>{formatCurrency(receipt?.balanceDue || 0, 'Rs.')}</span>
            </div>
          </div>

          {/* Footer note */}
          <div className="text-center text-[9px] text-gray-600 pt-2 space-y-1">
            <p>Goods received in good order & condition.</p>
            <p className="font-bold">Thank you for your business!</p>
            <p className="text-[8px] text-gray-500">
              Printed on {new Date().toLocaleString()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
