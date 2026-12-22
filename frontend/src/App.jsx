import { useEffect, useRef, useState } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import Assistant from './components/Assistant';
import Home from './pages/Home';
import CropRecommendation from './pages/CropRecommendation';
import YieldPrediction from './pages/YieldPrediction';
import SoilFertility from './pages/SoilFertility';
import CropStress from './pages/CropStress';
import WeatherDashboard from './pages/WeatherDashboard';
import Forum from './pages/Forum';
import NotFound from './pages/NotFound';
import { usePath } from './lib/router';

const ROUTES = {
  '/': [Home, 'Crop, soil and yield tools for Indian farms'],
  '/crop': [CropRecommendation, 'Find a crop'],
  '/soil': [SoilFertility, 'Read a soil test'],
  '/yield': [YieldPrediction, 'Look up yields'],
  '/stress': [CropStress, 'Check plant stress'],
  '/weather': [WeatherDashboard, 'Field weather'],
  '/forum': [Forum, 'Questions'],
};

export default function App() {
  const path = usePath();
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  const [chatOpen, setChatOpen] = useState(false);
  const main = useRef(null);
  const firstPage = useRef(true);
  const [Page, title] = ROUTES[path] ?? [NotFound, 'Page not found'];

  useEffect(() => {
    document.title = `AgroAid: ${title}`;
    // After moving to another page, start keyboard and screen reader users at its top
    if (firstPage.current) firstPage.current = false;
    else main.current?.focus({ preventScroll: true });
  }, [title]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('agro_theme', next); } catch { /* storage blocked: theme lasts for this visit */ }
    setTheme(next);
  };

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Header path={path} theme={theme} toggleTheme={toggleTheme} openChat={() => setChatOpen(true)} />
      <main id="main" ref={main} tabIndex={-1}>
        <Page key={path} openChat={() => setChatOpen(true)} />
      </main>
      <Footer />
      <Assistant open={chatOpen} onClose={() => setChatOpen(false)} />
    </>
  );
}
