import { useState, useSyncExternalStore } from 'react';
import { accountStore } from './api/account.ts';
import type { BasketItem } from './demo/basket.ts';
import type { City } from './demo/cities.ts';
import { useStore } from './store.ts';
import { ConfirmPage, ForgotPage, ResetPage } from './views/account/LinkPages.tsx';
import { LoginPage } from './views/account/LoginPage.tsx';
import { SignUpPage } from './views/account/SignUpPage.tsx';
import { Desk } from './views/desks/Desk.tsx';
import { Landing } from './views/Landing.tsx';
import { LiveOrder } from './views/LiveOrder.tsx';

function subscribeToAddress(listener: () => void): () => void {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

const openDesk = () => { window.location.hash = '#/desk'; };

// The part after # works on every web host, and the browser's back button works too. The backend writes the
// addresses #/confirm/<token> and #/reset/<token> into its emails.
export function App() {
  const address = useSyncExternalStore(subscribeToAddress, () => window.location.hash);
  const { account } = useStore(accountStore);
  const [, page, token = ''] = address.split('/');
  switch (page) {
    case 'signup':
      return <SignUpPage onLoggedIn={openDesk} />;
    case 'login':
      return <LoginPage onLoggedIn={openDesk} />;
    case 'forgot':
      return <ForgotPage />;
    case 'confirm':
      return <ConfirmPage key={token} token={token} />;
    case 'reset':
      return <ResetPage key={token} token={token} />;
    case 'desk':
      return account ? <Desk account={account} /> : <LoginPage onLoggedIn={openDesk} />;
    default:
      return <Demo />;
  }
}

// One order with everyone in it, without an account.
function Demo() {
  const [order, setOrder] = useState<{ city: City; items: BasketItem[] } | null>(null);
  if (!order) return <Landing onOrder={(city, items) => setOrder({ city, items })} />;
  return <LiveOrder city={order.city} items={order.items} onLeave={() => setOrder(null)} />;
}
