import { Link } from '../lib/router';
import { Logo, PAGES } from './Header';

const OUTSIDE = [
  ['https://icar.org.in/', 'ICAR'],
  ['https://soilhealth.dac.gov.in/', 'Soil Health Card'],
  ['https://pmkisan.gov.in/', 'PM-KISAN'],
];

export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div>
          <Logo />
          <p>A student group project. Treat its answers as a starting point, and confirm doses with your local Krishi Vigyan Kendra.</p>
        </div>
        <nav aria-label="Tools">
          <h2>Tools</h2>
          {PAGES.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}
        </nav>
        <nav aria-label="Government services">
          <h2>Government services</h2>
          {OUTSIDE.map(([href, label]) => <a key={href} href={href} target="_blank" rel="noreferrer">{label}</a>)}
        </nav>
        <div>
          <h2>Talk to a person</h2>
          <p>Kisan Call Centre, free of charge</p>
          <a className="footer-phone" href="tel:18001801551">1800-180-1551</a>
        </div>
      </div>
      <p className="wrap footer-credit">
        Weather by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> (CC BY 4.0). Built with React and scikit-learn.
      </p>
    </footer>
  );
}
