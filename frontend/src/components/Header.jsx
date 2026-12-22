import { useEffect, useState } from 'react';
import { Menu, MessageCircle, Moon, Sun, X } from 'lucide-react';
import { Link } from '../lib/router';

export const PAGES = [
  ['/crop', 'Find a crop'],
  ['/soil', 'Soil test'],
  ['/yield', 'Yields'],
  ['/stress', 'Plant stress'],
  ['/weather', 'Weather'],
  ['/forum', 'Questions'],
];

export function Logo() {
  return (
    <span className="logo">
      <img src="/favicon.svg" width="32" height="32" alt="" />
      AgroAid
    </span>
  );
}

export default function Header({ path, theme, toggleTheme, openChat }) {
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    if (!menu) return undefined;
    const onKey = (e) => e.key === 'Escape' && setMenu(false);
    // The menu does not exist at desktop width: close it there so the page can scroll
    const wide = window.matchMedia('(min-width: 1080px)');
    const onWide = () => wide.matches && setMenu(false);
    document.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', onWide);
      document.body.style.overflow = '';
    };
  }, [menu]);

  const links = PAGES.map(([to, label]) => (
    <Link key={to} to={to} aria-current={path === to ? 'page' : undefined} onClick={() => setMenu(false)}>{label}</Link>
  ));

  return (
    <header className="header">
      <div className="wrap header-row">
        <Link to="/" aria-label="AgroAid home" onClick={() => setMenu(false)}><Logo /></Link>
        <nav className="nav" aria-label="Main">{links}</nav>
        <div className="header-actions">
          <button type="button" className="icon-btn" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}>
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button type="button" className="btn btn-main btn-small ask" aria-label="Ask AgroBot" onClick={() => { setMenu(false); openChat(); }}>
            <MessageCircle size={18} aria-hidden="true" /><span>Ask AgroBot</span>
          </button>
          <button type="button" className="icon-btn menu-btn" aria-expanded={menu} aria-controls="menu" aria-label={menu ? 'Close menu' : 'Open menu'} onClick={() => setMenu(!menu)}>
            {menu ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {menu && <nav id="menu" className="menu wrap" aria-label="Main">{links}</nav>}
    </header>
  );
}
