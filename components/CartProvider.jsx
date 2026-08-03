'use client';
import { createContext, useContext, useEffect, useState } from 'react';

const CartContext = createContext(null);
const KEY = 'aurora.cart';

export function CartProvider({ children }) {
  const [quantities, setQuantities] = useState({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setQuantities(JSON.parse(raw));
    } catch {
      // ignore corrupt storage
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(quantities));
  }, [quantities, ready]);

  function add(productId, n = 1) {
    setQuantities((q) => ({ ...q, [productId]: (q[productId] || 0) + n }));
  }
  function setQty(productId, n) {
    setQuantities((q) => {
      const next = { ...q };
      if (n <= 0) delete next[productId];
      else next[productId] = n;
      return next;
    });
  }
  function clear() {
    setQuantities({});
  }

  const count = Object.values(quantities).reduce((a, b) => a + b, 0);

  return (
    <CartContext.Provider value={{ quantities, add, setQty, clear, count, ready }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
