import { createRoot } from 'react-dom/client';
import '@scss/global.scss';
import { App } from '@app/App';
import { subscribeToBookings } from '@mocks/storage';

const root = document.getElementById('root');
if (!root) throw new Error('Root element not found.');

const start = async () => {
  const { worker } = await import('./mocks/browser');
  await worker.start({
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
    onUnhandledRequest: 'bypass',
  });
  createRoot(root).render(<App subscribe={subscribeToBookings} />);
};

start().catch(() => {
  root.textContent =
    'RoomBook could not start its demo API. Please enable service workers and reload.';
  root.setAttribute('role', 'alert');
});
