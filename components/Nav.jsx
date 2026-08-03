'use client';
import Link from 'next/link';
import { useCart } from './CartProvider';

export default function Nav() {
  const { count } = useCart();
  return (
    <header className="nav">
      <Link href="/" className="brand">
        ▲ Aurora Supply Co.
      </Link>
      <nav className="navlinks">
        <Link href="/">Shop</Link>
        <Link href="/admin">Admin</Link>
        <Link href="/complaints">Support</Link>
        <Link href="/chat">Feed</Link>
        <Link href="/cart" className="cartlink">
          Cart{count > 0 ? <span className="badge">{count}</span> : null}
        </Link>
      </nav>
    </header>
  );
}
