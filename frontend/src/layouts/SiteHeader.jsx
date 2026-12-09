import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { notificationAPI } from '../services/endpoints';
import { ROLE_LABELS } from '../utils/constants';
import { EXPLORE_LINKS, PUBLIC_NAV, ROLE_HOME, ROLE_NAV, registerPath } from '../config/navigation';
import Brand from './Brand';

// The link whose path is the longest match for the current page, so
// /hospital/requests/new lights up "New emergency" and not "Emergencies".
function activePath(items, pathname) {
  const matches = items
    .filter((item) => item.to && (pathname === item.to.split('?')[0] || pathname.startsWith(`${item.to.split('?')[0]}/`)))
    .sort((a, b) => b.to.length - a.to.length);
  return matches[0]?.to;
}

function useUnread(user) {
  const { pathname } = useLocation();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (user?.role !== 'DONOR') return;
    notificationAPI.list({ unreadOnly: true, limit: 1 })
      .then(({ data }) => setCount(data.data?.total || 0))
      .catch(() => {});
  }, [user?.role, pathname]);

  return user?.role === 'DONOR' ? count : 0;
}

function DesktopNav({ items, pathname }) {
  const current = activePath(items.flatMap((i) => i.items || i), pathname);

  return (
    <nav className="ml-3 hidden items-center gap-0.5 lg:flex" aria-label="Main navigation">
      {items.map((item) =>
        item.items ? (
          <div key={item.label} className="nav-group">
            <button type="button" className="nav-pill" aria-haspopup="true">
              {item.label} <ChevronDown className="h-3.5 w-3.5 opacity-60" />
            </button>
            <div className="nav-drop">
              {item.items.map((sub) => (
                <Link key={sub.to} to={sub.to} className={`nav-item ${sub.highlight ? 'highlight' : ''} ${current === sub.to ? 'active' : ''}`}>
                  {sub.label}
                  {sub.note && <small>{sub.note}</small>}
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <Link key={item.to} to={item.to} className={`nav-pill ${current === item.to ? 'active' : ''}`} aria-current={current === item.to ? 'page' : undefined}>
            {item.label}
          </Link>
        ),
      )}
    </nav>
  );
}

export default function SiteHeader() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const unread = useUnread(user);
  const items = user ? ROLE_NAV[user.role] || [] : PUBLIC_NAV;
  const displayName = user?.fullName || user?.email || 'Account';

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="site-header">
      <div className="header-inner">
        <Brand to={user ? ROLE_HOME[user.role] || '/' : '/'} />
        <DesktopNav items={items} pathname={pathname} />

        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              {user.role === 'DONOR' && (
                <Link to="/donor/notifications" className="icon-btn" aria-label={`Alerts${unread ? `, ${unread} unread` : ''}`}>
                  <Bell className="h-[1.1rem] w-[1.1rem]" />
                  {unread > 0 && <span className="count-dot">{unread > 99 ? '99+' : unread}</span>}
                </Link>
              )}
              <div className="nav-group hidden lg:block">
                <button type="button" className="nav-pill border border-line bg-paper" aria-haspopup="true">
                  <span className="max-w-32 truncate">{displayName}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                </button>
                <div className="nav-drop right">
                  <div className="px-3 pb-2 pt-1">
                    <p className="truncate text-sm font-bold">{displayName}</p>
                    <p className="text-xs text-faint">{ROLE_LABELS[user.role] || user.role}</p>
                  </div>
                  {EXPLORE_LINKS.map((link) => (
                    <Link key={link.to} to={link.to} className="nav-item">{link.label}</Link>
                  ))}
                  <button type="button" className="nav-item mt-1 flex items-center gap-2 border-t border-line text-coral-deep" onClick={logout}>
                    <LogOut className="h-4 w-4" /> Log out
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="btn btn-outline btn-sm">Login</Link>
              <Link to={registerPath('DONOR')} className="btn btn-primary btn-sm">Register</Link>
            </div>
          )}
          <button
            type="button"
            className="icon-btn lg:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen(!open)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-menu" className="max-h-[75vh] overflow-y-auto border-t border-line bg-bg px-4 pb-5 pt-3 lg:hidden" aria-label="Mobile navigation">
          {items.map((item) =>
            item.items ? (
              <div key={item.label} className="mb-2">
                <p className="eyebrow px-3 pb-1 pt-2">{item.label}</p>
                {item.items.map((sub) => (
                  <Link key={sub.to} to={sub.to} className={`nav-item ${sub.highlight ? 'highlight' : ''}`}>{sub.label}</Link>
                ))}
              </div>
            ) : (
              <Link key={item.to} to={item.to} className={`nav-item ${item.highlight ? 'highlight' : ''} ${pathname === item.to ? 'active' : ''}`}>
                {item.label}
              </Link>
            ),
          )}
          {user ? (
            <div className="mt-3 border-t border-line pt-3">
              <p className="eyebrow px-3 pb-1">Explore</p>
              {EXPLORE_LINKS.map((link) => (
                <Link key={link.to} to={link.to} className="nav-item">{link.label}</Link>
              ))}
              <button type="button" className="nav-item mt-2 flex items-center gap-2 text-coral-deep" onClick={logout}>
                <LogOut className="h-4 w-4" /> Log out ({displayName})
              </button>
            </div>
          ) : (
            <div className="mt-3 flex gap-2 border-t border-line pt-3">
              <Link to="/login" className="btn btn-outline btn-sm flex-1">Login</Link>
              <Link to={registerPath('DONOR')} className="btn btn-primary btn-sm flex-1">Register</Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
