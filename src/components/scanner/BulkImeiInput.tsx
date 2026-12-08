'use client';

import { useState } from 'react';
import { parseBulkIMEIs, validateIMEI } from '@/lib/utils';
import { CheckCircle2, AlertCircle, X, ClipboardList } from 'lucide-react';

interface BulkImeiInputProps {
  onAddImeis: (imeis: string[]) => void;
  onClose: () => void;
  expectedCount?: number;
}

export function BulkImeiInput({
  onAddImeis,
  onClose,
  expectedCount,
}: BulkImeiInputProps) {
  const [inputText, setInputText] = useState('');

  const parsedList = parseBulkIMEIs(inputText);

  const validationResults = parsedList.map((imei) => ({
    imei,
    ...validateIMEI(imei),
  }));

  const validImeis = validationResults.filter((r) => r.valid).map((r) => r.imei);
  const invalidCount = validationResults.filter((r) => !r.valid).length;

  const handleApply = () => {
    if (validImeis.length > 0) {
      onAddImeis(validImeis);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-indigo-400" />
            <h3 className="font-semibold text-white text-base">Bulk IMEI Input / Barcode Gun</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <p className="text-xs text-slate-400">
            Scan with a handheld barcode gun or paste list of 15-digit IMEIs (separated by newlines, commas, or spaces):
          </p>

          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            rows={6}
            placeholder={`865432067891234\n865432067891242\n865432067891259...`}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />

          {/* Validation Summary */}
          <div className="flex items-center justify-between text-xs bg-slate-950 p-3 rounded-xl border border-slate-800">
            <div className="flex items-center gap-4">
              <span className="text-emerald-400 font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                {validImeis.length} Valid IMEIs
              </span>
              {invalidCount > 0 && (
                <span className="text-rose-400 font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" />
                  {invalidCount} Invalid
                </span>
              )}
            </div>
            {expectedCount !== undefined && (
              <span className="text-slate-400">
                Required: <strong className="text-white">{expectedCount}</strong>
              </span>
            )}
          </div>

          {/* Validation details */}
          {validationResults.length > 0 && (
            <div className="max-h-40 overflow-y-auto space-y-1.5 text-xs font-mono">
              {validationResults.map((item, idx) => (
                <div
                  key={idx}
                  className={`flex items-center justify-between p-2 rounded-lg ${
                    item.valid
                      ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                      : 'bg-rose-500/10 text-rose-300 border border-rose-500/20'
                  }`}
                >
                  <span>{item.imei}</span>
                  <span>{item.valid ? 'Luhn OK' : item.reason}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/90 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            disabled={validImeis.length === 0}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white shadow-md shadow-blue-600/25"
          >
            Add {validImeis.length} IMEIs
          </button>
        </div>
      </div>
    </div>
  );
}
