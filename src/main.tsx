import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';

async function start() {
  const { worker } = await import('./mocks/browser');
  await worker.start({
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
    onUnhandledRequest: 'bypass',
  });
  createRoot(document.getElementById('root')!).render(<App />);
}

start().catch(() => {
  const root = document.getElementById('root')!;
  root.textContent = 'RoomBook could not start its demo API. Please enable service workers and reload.';
  root.setAttribute('role', 'alert');
});
