import { Link } from 'react-router-dom';

export default function Brand({ to = '/' }) {
  return (
    <Link to={to} className="brand" aria-label="LifeLink home">
      <img src="/favicon.svg" alt="" />
      <span>LifeLink</span>
    </Link>
  );
}
