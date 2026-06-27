import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Signal',
  description: 'Signal Clone - Secure Messaging',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-signal-bg dark:bg-signal-bg-dark">
        {children}
      </body>
    </html>
  );
}