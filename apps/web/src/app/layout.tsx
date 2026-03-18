import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Warden — AI Agent Control Plane',
  description: 'The operating system for your AI workforce',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900 antialiased">{children}</body>
    </html>
  );
}
