import Link from 'next/link';
import './globals.css';

export const metadata = {
  title: 'Mushtemil Admin Panel',
  description: 'CMS for Islamic Lessons, Categories, News, Fatwas and Notifications',
};

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard' },
  { href: '/categories', label: 'Categories' },
  { href: '/lessons', label: 'Series & Lessons' },
  { href: '/news', label: 'News & Schedule' },
  { href: '/fatwas', label: 'Fatwas' },
  { href: '/notifications', label: 'Push Notifications' },
];

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <div className="shell">
          <aside className="sidebar">
            <div className="brand">Mushtemil CMS</div>
            <nav className="nav">
              {NAV_ITEMS.map((item) => (
                <Link key={item.href} href={item.href} className="nav-link">
                  {item.label}
                </Link>
              ))}
            </nav>
          </aside>
          <main className="main">{children}</main>
        </div>
      </body>
    </html>
  );
}
