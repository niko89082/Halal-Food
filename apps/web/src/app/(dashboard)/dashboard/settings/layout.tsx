'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';

const TABS = [
  { href: '/dashboard/settings', label: 'General' },
  { href: '/dashboard/settings/members', label: 'Members' },
  { href: '/dashboard/settings/api-keys', label: 'API Keys' },
  { href: '/dashboard/settings/integrations', label: 'Integrations' },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="space-y-6">
      <nav className="flex border-b border-gray-200">
        {TABS.map(tab => (
          <Link
            key={tab.href}
            href={tab.href}
            className={clsx(
              'px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors',
              pathname === tab.href
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      <div>{children}</div>
    </div>
  );
}
