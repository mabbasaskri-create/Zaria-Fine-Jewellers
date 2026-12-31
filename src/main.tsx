import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/base.css';
import './styles/components.css';
import './styles/pages.css';
import './styles/admin.css';

document.addEventListener(
  'error',
  (event) => {
    const target = event.target;
    if (!(target instanceof HTMLImageElement) || target.dataset.imageFallback) return;
    const src = target.getAttribute('src') ?? '';
    if (src.startsWith('/images/')) {
      target.dataset.imageFallback = '1';
      target.src = `public/${src.slice(1)}`;
    } else if (src.startsWith('public/images/')) {
      target.dataset.imageFallback = '1';
      target.src = `/${src.slice('public/'.length)}`;
    }
  },
  true,
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
