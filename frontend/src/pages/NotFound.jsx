import { Link } from '../lib/router';
import { PageHead } from '../components/ui';

export default function NotFound() {
  return (
    <div className="wrap page">
      <PageHead title="This page does not exist">The link may be old or mistyped.</PageHead>
      <Link className="btn btn-main" to="/">Go to the home page</Link>
    </div>
  );
}
