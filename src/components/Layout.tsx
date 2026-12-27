import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { BrandMark } from './Icons';

const NAV_ITEMS = [
  { to: '/', label: 'Try it', end: true },
  { to: '/speakers', label: 'Every Speaker', end: false },
  { to: '/how-it-works', label: 'How It Works', end: false },
  { to: '/limits', label: 'Limits & Use', end: false },
];

export function Layout() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <header className="site-header">
        <div className="header-inner">
          <Link to="/" className="brand">
            <BrandMark className="brand-mark" />
            <span className="brand-name">My Voice, My Commands</span>
          </Link>
          <nav aria-label="Main">
            <ul className="nav-list">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-col">
            <p className="footer-brand">My Voice, My Commands</p>
            <p>
              An educational prototype about personalized voice commands for people with dysarthria.
              Not a medical device. Not validated for home, clinical, or safety-critical use.
            </p>
          </div>
          <div className="footer-col">
            <p className="footer-label">Credit and terms</p>
            <p>
              TORGO is an academic research dataset, used here for academic, non-profit research. We
              credit the TORGO team and do not imply commercial rights. No TORGO audio is included.
            </p>
          </div>
          <div className="footer-col">
            <p className="footer-label">On this site</p>
            <ul className="footer-links">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to}>{item.label}</Link>
                </li>
              ))}
            </ul>
            <p className="fine">No accounts, no analytics, no microphone.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
