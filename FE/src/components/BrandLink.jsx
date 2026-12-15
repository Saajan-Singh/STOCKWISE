import { Link } from 'react-router-dom';
import logo from '../assets/logo-icon.png';

export default function BrandLink({ className, terminal = false, onClick }) {
  return (
    <Link
      className={'brand-link ' + className + (terminal ? ' brand-link--terminal' : '')}
      to="/"
      onClick={onClick}
    >
      <img src={logo} alt="StockWise Logo" />
      <span className="brand-link__wordmark">STOCKWISE</span>
    </Link>
  );
}
