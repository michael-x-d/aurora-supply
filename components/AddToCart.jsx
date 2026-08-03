'use client';
import { useState } from 'react';
import { useCart } from './CartProvider';

export default function AddToCart({ productId, disabled }) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);

  if (disabled) {
    return <button className="btn" disabled>Out of stock</button>;
  }

  return (
    <button
      className="btn primary"
      onClick={() => {
        add(productId, 1);
        setAdded(true);
        setTimeout(() => setAdded(false), 1200);
      }}
    >
      {added ? 'Added ✓' : 'Add to cart'}
    </button>
  );
}
