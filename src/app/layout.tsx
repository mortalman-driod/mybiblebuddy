import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import './globals.css';
import { AppShell } from '@/components/app-shell';

export const metadata: Metadata = {
  title: 'My Bible Buddy — Your Daily Spiritual Walk, Bible & Devotional',
  description:
    'My Bible Buddy: 365-day morning and evening devotionals with scripture, inspiration & prayer burdens, Holy Bible, 159 Christian classics, scripture companion, and voice notes.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'My Bible Buddy',
  },
  icons: {
    icon: '/icons/logo.png',
    apple: '/icons/logo.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#8c5a2b',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="sepia" suppressHydrationWarning>
      <body
        className="antialiased selection:bg-[var(--highlight-gold)]"
        suppressHydrationWarning
      >
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
        />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
