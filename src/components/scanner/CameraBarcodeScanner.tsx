'use client';

import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { Camera, X, CheckCircle, RefreshCw, Volume2, VolumeX } from 'lucide-react';

interface CameraBarcodeScannerProps {
  onScan: (decodedText: string) => void;
  onClose: () => void;
  title?: string;
  continuous?: boolean;
}

export function CameraBarcodeScanner({
  onScan,
  onClose,
  title = 'Scan Barcode or IMEI',
  continuous = false,
}: CameraBarcodeScannerProps) {
  const [error, setError] = useState<string | null>(null);
  const [scannedItems, setScannedItems] = useState<string[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const readerElementId = 'html5qr-code-full-region';

  // Play a synthesized high-pitch beep for scan confirmation
  const playBeep = () => {
    if (!soundEnabled || typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, ctx.currentTime);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        osc.start();
        osc.stop(ctx.currentTime + 0.12);
      }
    } catch {}
  };

  useEffect(() => {
    let isMounted = true;

    const startScanner = async () => {
      try {
        const formatsToSupport = [
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.QR_CODE,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.UPC_E,
        ];

        const html5QrCode = new Html5Qrcode(readerElementId, {
          formatsToSupport,
          verbose: false,
        });
        scannerRef.current = html5QrCode;

        await html5QrCode.start(
          { facingMode: 'environment' },
          {
            fps: 15,
            qrbox: { width: 280, height: 160 },
            aspectRatio: 1.0,
          },
          (decodedText) => {
            if (!isMounted) return;
            const cleaned = decodedText.trim();
            playBeep();

            if (continuous) {
              setScannedItems((prev) => {
                if (prev.includes(cleaned)) return prev;
                return [cleaned, ...prev];
              });
              onScan(cleaned);
            } else {
              onScan(cleaned);
              onClose();
            }
          },
          () => {
            // Frame scan callback (ignore empty frame misses)
          }
        );
      } catch (err: any) {
        if (isMounted) {
          setError(
            err?.message ||
              'Could not access device camera. Please check browser permissions.'
          );
        }
      }
    };

    startScanner();

    return () => {
      isMounted = false;
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current
          .stop()
          .then(() => scannerRef.current?.clear())
          .catch(() => {});
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-blue-400" />
            <h3 className="font-semibold text-white text-base">{title}</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              title={soundEnabled ? 'Mute beep' : 'Enable beep'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Viewfinder area */}
        <div className="relative bg-black flex-1 flex flex-col items-center justify-center min-h-[300px]">
          {error ? (
            <div className="p-6 text-center text-rose-400 text-sm">
              <p className="font-semibold mb-1">Camera Access Failed</p>
              <p className="text-xs text-slate-400">{error}</p>
            </div>
          ) : (
            <div id={readerElementId} className="w-full h-full min-h-[280px]" />
          )}
        </div>

        {/* Scanned Items list in continuous mode */}
        {continuous && (
          <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/70 max-h-40 overflow-y-auto">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span>Scanned ({scannedItems.length})</span>
              <span className="text-[11px] text-emerald-400 font-medium">Ready to add</span>
            </div>
            {scannedItems.length === 0 ? (
              <p className="text-xs text-slate-500 italic">Point camera at phone box barcode or IMEI...</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {scannedItems.map((item, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 text-xs bg-slate-800 text-emerald-300 px-2 py-1 rounded font-mono border border-slate-700"
                  >
                    <CheckCircle className="w-3 h-3 text-emerald-400" />
                    {item}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Footer controls */}
        <div className="p-4 border-t border-slate-800 bg-slate-900 flex items-center justify-between">
          <p className="text-xs text-slate-400">
            {continuous ? 'Continuous scanning active' : 'Center barcode in the box'}
          </p>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
