import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Navbar } from '@/components/ui/Navbar';

export const metadata: Metadata = {
  title: 'Asian Distributors - Mobile & Accessories Inventory & Sales',
  description: 'Enterprise PWA for Mobile Phone & Accessories Wholesale Distribution Management',
  manifest: '/manifest.json',
  icons: {
    icon: '/manifest.json',
  },
};

export const viewport: Viewport = {
  themeColor: '#0f172a',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-slate-950 text-slate-100 min-h-screen flex flex-col antialiased selection:bg-blue-600 selection:text-white">
        <Navbar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
        <footer className="no-print border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Asian Distributors (Pvt) Ltd. All rights reserved.</p>
          <p className="mt-1">Handheld thermal printing (58mm/80mm) & Offline PWA enabled</p>
        </footer>
      </body>
    </html>
  );
}
