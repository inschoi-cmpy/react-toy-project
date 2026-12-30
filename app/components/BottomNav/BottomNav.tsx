import Link from 'next/link';
import { usePathname } from 'next/navigation';

import styles from './BottomNav.module.css';
import { ReactNode } from 'react';

type NavItem = {
  name: string;
  href: string;
  icon: ReactNode;
};

const navItems: NavItem[] = [
  {name : '홈', href:'/', icon:<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 11l9-8 9 8M5 10v10h14V10"/></svg>},
  {name : '캘린더', href:'/calendar', icon:<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1zM4 10h16M8 3v4M16 3v4"/></svg>},
  {name : '일정', href:'/items', icon:<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>},
  {name : '자금', href:'/loan', icon:<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 100 18 9 9 0 000-18zM8 9l2 6 2-5 2 5 2-6M8 12h8"/></svg>},
  {name : '설정', href:'/setting', icon:<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4"/></svg>},
]

function isActivePath(path: string, href: string) {
  if (href === '/'){
    return path === '/';
  }
  return path === href || path.startsWith(`${href}/`);
}

export default function BottomNav() {
  const path = usePathname();

  return (
    <nav className={styles.bottomNav} aria-label="주 메뉴">
      {
        navItems.map((item) => (
          <Link
          key={item.href}
          className={styles.bottomNavItem}
          type="button"
          href={item.href}
          aria-current={isActivePath(path, item.href) ? 'page' : undefined}>
            {item.icon}
            {item.name}
          </Link>
        ))
      }
    </nav>
  );
}