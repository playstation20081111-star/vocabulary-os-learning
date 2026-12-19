import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@ui/styles/tokens.css';
import '@ui/styles/global.css';
import '@ui/styles/base.css';
import '@ui/styles/cinematic-learning.css';
import { App } from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
);
