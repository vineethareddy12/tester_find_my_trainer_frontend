import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, Menu, X } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { usePublicTheme } from './PublicBrandBoundary';
import '../styles/public.css';

const publicLinks = [
  { label: 'Find Trainers', to: '/trainers' },
  { label: 'Skill Demos', to: '/demos' },
  { label: 'Team Training', to: '/#team-training' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

const Brand = ({ light = false }: { light?: boolean }) => (
  <Link to="/" className={light ? 'fmt-logo fmt-logo-light' : 'fmt-logo'} aria-label="Find MY Trainer home">
    <img src="/find-my-trainer-blue.png" width="2172" height="724" alt="" />
  </Link>
);

export const PublicLayout: React.FC = () => {
  usePublicTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { pathname, hash } = useLocation();
  const user = useAuthStore(s => s.user);
  const portal = user?.roles.includes('ADMIN') ? '/admin' : user?.roles.includes('TRAINER') ? '/trainer' : '/applicant';

  useEffect(() => { setMenuOpen(false); }, [pathname, hash]);
  useEffect(() => {
    if (!menuOpen) return;
    const esc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setMenuOpen(false); buttonRef.current?.focus(); }
    };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [menuOpen]);

  const menuLinks = (mobile: boolean) => publicLinks.map(({ label, to }) => to.includes('#') ? (
    <Link key={to} to={to} onClick={() => setMenuOpen(false)}>{label}</Link>
  ) : (
    <NavLink key={to} to={to} onClick={() => setMenuOpen(false)}>{label}{mobile && <ArrowUpRight size={15} aria-hidden="true" />}</NavLink>
  ));
  const accountLinks = () => user ? <Link to={portal} className="fmt-button">Go to Portal <ArrowUpRight size={16} /></Link> : (
    <><Link to="/login" className="fmt-signin">Sign in</Link><Link to="/register" className="fmt-button">Get started <ArrowUpRight size={16} /></Link></>
  );

  return (
    <div className="public-experience flex min-h-screen flex-col">
      <a href="#main-content" className="fmt-skip">Skip to content</a>
      <header className="fmt-header">
        <div className="fmt-wrap fmt-header-inner">
          <Brand />
          <nav className="fmt-desktop-nav" aria-label="Main navigation">{menuLinks(false)}</nav>
          <div className="fmt-account">{accountLinks()}</div>
          <button type="button" ref={buttonRef} className="fmt-menu-toggle" onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen} aria-controls="fmt-mobile-menu" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}>
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        {menuOpen && (
          <div className="fmt-mobile" id="fmt-mobile-menu">
            <nav className="fmt-wrap" aria-label="Mobile navigation">
              {menuLinks(true)}
              <div className="fmt-mobile-account" onClick={() => setMenuOpen(false)}>{accountLinks()}</div>
            </nav>
          </div>
        )}
      </header>
      <main id="main-content" className="fmt-public-main flex-1 min-w-0" tabIndex={-1}><Outlet /></main>
      <footer className="fmt-footer">
        <div className="fmt-wrap">
          <div className="fmt-footer-top">
            <div><p className="fmt-kicker">Find MY Trainer</p><h2>Make the next skill count.</h2></div>
            <Link to="/trainers" className="fmt-button fmt-button-white">Explore trainers <ArrowDownRight size={17} /></Link>
          </div>
          <div className="fmt-footer-grid">
            <div><Brand light /><p>Verified trainers for individual learning and team training. Watch a demo before you request a session.</p></div>
            <div><h3>Explore</h3><Link to="/trainers">Find Trainers</Link><Link to="/demos">Skill Demos</Link><Link to="/#team-training">Team Training</Link></div>
            <div><h3>Support</h3><Link to="/about">About us</Link><Link to="/contact">Contact</Link><Link to="/faq">FAQ</Link></div>
            <div><h3>Your account</h3><Link to="/login">Sign in</Link><Link to="/register">Create an account</Link></div>
          </div>
          <div className="fmt-footer-bottom">© {new Date().getFullYear()} Find MY Trainer</div>
        </div>
      </footer>
    </div>
  );
};
