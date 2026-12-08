'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Printer, AlertCircle } from 'lucide-react';
import { ThermalReceiptPreview } from '@/components/printer/ThermalReceiptPreview';

export default function ReceiptDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReceipt = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/receipts/${params.id}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      } else {
        setError('Receipt not found');
      }
    } catch (e: any) {
      setError(e.message || 'Failed to load receipt');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (params.id) {
      fetchReceipt();
    }
  }, [params.id]);

  return (
    <div className="space-y-6">
      {/* Back button */}
      <div className="no-print flex items-center justify-between">
        <Link
          href="/receipts"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Receipt Archive</span>
        </Link>
      </div>

      {loading ? (
        <div className="py-20 text-center text-xs text-slate-500">Loading receipt details...</div>
      ) : error || !data ? (
        <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-2xl text-rose-400 text-sm space-y-2">
          <AlertCircle className="w-8 h-8 mx-auto" />
          <p>{error || 'Receipt could not be loaded.'}</p>
        </div>
      ) : (
        <ThermalReceiptPreview
          receipt={data.snapshot}
          printCount={data.printCount}
          onReprint={fetchReceipt}
        />
      )}
    </div>
  );
}
