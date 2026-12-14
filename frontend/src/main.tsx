import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
// Estilos globales (incluyen los tokens). Se importan una sola vez, aquí.
import './shared/styles/global.css';
import { preferencesStore } from './shared/preferences/preferencesStore';

// The chosen text size goes on <html> before React renders anything, so the
// first screen already has it (no jump after loading).
preferencesStore.start();

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('No se encontró el elemento #root en index.html');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
