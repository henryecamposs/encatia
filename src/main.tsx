import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { purgeLegacyDemoStorage } from '@/data/queries';
import { registerServiceWorker } from '@/sw-register';
import { App } from './App';
import './index.css';

purgeLegacyDemoStorage();
registerServiceWorker(typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : 'dev');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
