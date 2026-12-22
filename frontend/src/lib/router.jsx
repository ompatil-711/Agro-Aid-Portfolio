import { useSyncExternalStore } from 'react';

const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());
window.addEventListener('popstate', notify);

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export function navigate(to) {
  window.history.pushState(null, '', to);
  notify();
  window.scrollTo(0, 0);
}

export function usePath() {
  const path = useSyncExternalStore(subscribe, () => window.location.pathname);
  return path.replace(/\/+$/, '') || '/';
}

export function Link({ to, onClick, ...props }) {
  const handle = (e) => {
    onClick?.(e);
    // Leave new-tab and modified clicks to the browser
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  };
  return <a href={to} onClick={handle} {...props} />;
}
