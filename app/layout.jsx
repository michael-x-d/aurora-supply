import './globals.css';
import { CartProvider } from '@/components/CartProvider';
import Nav from '@/components/Nav';

export const metadata = {
  title: 'Aurora Supply Co.',
  description: 'Small, well-made goods for the trail and the desk.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <CartProvider>
          <Nav />
          <main className="wrap">{children}</main>
          <footer className="foot">
            © {new Date().getFullYear()} Aurora Supply Co. · All rights reserved
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
