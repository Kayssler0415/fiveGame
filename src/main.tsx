import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Register offline service worker for store tablets without Wi-Fi
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Fail gracefully in restricted preview contexts
    });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
