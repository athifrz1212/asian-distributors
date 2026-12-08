'use client';

import { useState } from 'react';
import { formatCurrency } from '@/lib/utils';
import { CreditCard, Banknote, FileCheck, Building2, Plus, Trash2, X, AlertTriangle } from 'lucide-react';
import { PaymentMethod } from '@/types';

export interface SplitPaymentResult {
  splits: {
    method: 'CASH' | 'CHEQUE' | 'BANK_TRANSFER';
    amount: number;
    referenceNumber?: string;
    cheque?: {
      chequeNumber: string;
      bankName: string;
      branch?: string;
      dueDate: string;
      amount: number;
    };
  }[];
}

interface SplitPaymentModalProps {
  totalAmount: number;
  customerName: string;
  creditLimit: number;
  currentBalance: number;
  onConfirm: (result: SplitPaymentResult) => void;
  onClose: () => void;
}

export function SplitPaymentModal({
  totalAmount,
  customerName,
  creditLimit,
  currentBalance,
  onConfirm,
  onClose,
}: SplitPaymentModalProps) {
  const [cashAmount, setCashAmount] = useState<number>(0);
  const [bankAmount, setBankAmount] = useState<number>(0);
  const [bankRef, setBankRef] = useState<string>('');

  const [cheques, setCheques] = useState<
    {
      chequeNumber: string;
      bankName: string;
      branch: string;
      dueDate: string;
      amount: number;
    }[]
  >([]);

  const addCheque = () => {
    // Default due date 30 days from now
    const d = new Date();
    d.setDate(d.getDate() + 30);
    const defaultDate = d.toISOString().split('T')[0];

    setCheques([
      ...cheques,
      {
        chequeNumber: '',
        bankName: 'Commercial Bank',
        branch: 'Colombo',
        dueDate: defaultDate,
        amount: 0,
      },
    ]);
  };

  const removeCheque = (index: number) => {
    setCheques(cheques.filter((_, i) => i !== index));
  };

  const updateCheque = (index: number, field: string, value: any) => {
    const updated = [...cheques];
    updated[index] = { ...updated[index], [field]: value };
    setCheques(updated);
  };

  const totalChequeAmount = cheques.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
  const totalPaidNow = Number(cashAmount || 0) + Number(bankAmount || 0) + totalChequeAmount;
  const remainingCredit = Math.max(0, totalAmount - totalPaidNow);

  const resultingTotalDebt = currentBalance + remainingCredit;
  const isCreditExceeded = creditLimit > 0 && resultingTotalDebt > creditLimit;

  const handleApplyFullCash = () => {
    setCashAmount(totalAmount);
    setBankAmount(0);
    setCheques([]);
  };

  const handleApplyFullCredit = () => {
    setCashAmount(0);
    setBankAmount(0);
    setCheques([]);
  };

  const handleSubmit = () => {
    const splits: SplitPaymentResult['splits'] = [];

    if (Number(cashAmount) > 0) {
      splits.push({
        method: PaymentMethod.CASH,
        amount: Number(cashAmount),
      });
    }

    if (Number(bankAmount) > 0) {
      splits.push({
        method: PaymentMethod.BANK_TRANSFER,
        amount: Number(bankAmount),
        referenceNumber: bankRef || 'BANK-TRF',
      });
    }

    for (const chq of cheques) {
      if (Number(chq.amount) > 0 && chq.chequeNumber) {
        splits.push({
          method: PaymentMethod.CHEQUE,
          amount: Number(chq.amount),
          referenceNumber: chq.chequeNumber,
          cheque: {
            chequeNumber: chq.chequeNumber,
            bankName: chq.bankName,
            branch: chq.branch,
            dueDate: chq.dueDate,
            amount: Number(chq.amount),
          },
        });
      }
    }

    onConfirm({ splits });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            <CreditCard className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="font-semibold text-white text-base">Payment & Settlement</h3>
              <p className="text-xs text-slate-400">Customer: {customerName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Quick settlement presets */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleApplyFullCash}
              className="flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-600/30"
            >
              100% Full Cash
            </button>
            <button
              type="button"
              onClick={handleApplyFullCredit}
              className="flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold bg-amber-600/20 text-amber-300 border border-amber-500/30 hover:bg-amber-600/30"
            >
              100% Credit (Pay Later)
            </button>
          </div>

          {/* 1. Cash Payment */}
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Banknote className="w-4 h-4 text-emerald-400" />
                Cash Payment
              </span>
              <span className="text-xs text-slate-500">Collected in hand</span>
            </div>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-xs text-slate-400">Rs.</span>
              <input
                type="number"
                min="0"
                value={cashAmount || ''}
                onChange={(e) => setCashAmount(Number(e.target.value) || 0)}
                placeholder="0.00"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* 2. Cheque Payments (Multi-Cheque support) */}
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <FileCheck className="w-4 h-4 text-blue-400" />
                Post-Dated Cheques (PDC)
              </span>
              <button
                type="button"
                onClick={addCheque}
                className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Cheque
              </button>
            </div>

            {cheques.length === 0 ? (
              <p className="text-xs text-slate-500 italic">No cheques added yet. Click &quot;Add Cheque&quot; to record split cheque payment.</p>
            ) : (
              <div className="space-y-3">
                {cheques.map((chq, idx) => (
                  <div key={idx} className="p-3 bg-slate-900 rounded-lg border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-400">Cheque #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeCheque(idx)}
                        className="text-rose-400 hover:text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Cheque Number</label>
                        <input
                          type="text"
                          value={chq.chequeNumber}
                          onChange={(e) => updateCheque(idx, 'chequeNumber', e.target.value)}
                          placeholder="e.g. 784912"
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Bank Name</label>
                        <input
                          type="text"
                          value={chq.bankName}
                          onChange={(e) => updateCheque(idx, 'bankName', e.target.value)}
                          placeholder="Commercial / Sampath"
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Due Date</label>
                        <input
                          type="date"
                          value={chq.dueDate}
                          onChange={(e) => updateCheque(idx, 'dueDate', e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Cheque Amount (Rs.)</label>
                        <input
                          type="number"
                          min="0"
                          value={chq.amount || ''}
                          onChange={(e) => updateCheque(idx, 'amount', Number(e.target.value) || 0)}
                          placeholder="0.00"
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. Bank Transfer */}
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-purple-400" />
                Bank Transfer / Deposit
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <span className="absolute left-3 top-2 text-xs text-slate-400">Rs.</span>
                <input
                  type="number"
                  min="0"
                  value={bankAmount || ''}
                  onChange={(e) => setBankAmount(Number(e.target.value) || 0)}
                  placeholder="0.00"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none"
                />
              </div>
              <input
                type="text"
                value={bankRef}
                onChange={(e) => setBankRef(e.target.value)}
                placeholder="Transaction / Ref #"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              />
            </div>
          </div>

          {/* Calculation Summary */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Total Invoice Amount:</span>
              <span className="font-semibold text-white">{formatCurrency(totalAmount)}</span>
            </div>
            <div className="flex justify-between text-emerald-400">
              <span>Total Paid Now (Cash + Cheque + Bank):</span>
              <span className="font-semibold">{formatCurrency(totalPaidNow)}</span>
            </div>
            <div className="flex justify-between text-amber-400 border-t border-slate-800 pt-2 font-medium">
              <span>Remaining on Credit (Customer Debt):</span>
              <span className="font-bold">{formatCurrency(remainingCredit)}</span>
            </div>

            {/* Credit limit status */}
            <div className="pt-2 text-[11px] text-slate-400">
              <span>Current Outstanding: {formatCurrency(currentBalance)} | Credit Limit: {formatCurrency(creditLimit)}</span>
            </div>

            {isCreditExceeded && (
              <div className="mt-2 p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>Warning: Total balance ({formatCurrency(resultingTotalDebt)}) will exceed customer credit limit of {formatCurrency(creditLimit)}.</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/90 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            className="px-5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/25"
          >
            Confirm & Save Settlement
          </button>
        </div>
      </div>
    </div>
  );
}
