import { Link } from 'react-router-dom';
import { usePageTitle } from '../hooks/usePageTitle';

export function NotFoundPage() {
  usePageTitle('Page not found · My Voice, My Commands');
  return (
    <div className="page page-notfound">
      <p className="kicker">Error 404</p>
      <h1>That page isn’t here.</h1>
      <p className="lead">
        The address may be misspelled, or the page may have moved. These four pages hold the demo
        and the evidence.
      </p>
      <ul className="notfound-links">
        <li>
          <Link to="/">Try it — the three-step demo</Link>
        </li>
        <li>
          <Link to="/speakers">Every Speaker — the evidence</Link>
        </li>
        <li>
          <Link to="/how-it-works">How It Works — mechanism and ablations</Link>
        </li>
        <li>
          <Link to="/limits">Limits &amp; Use — boundaries and privacy</Link>
        </li>
      </ul>
    </div>
  );
}
