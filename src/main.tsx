import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AppProvider } from './lib/app-context';
import './styles/fonts.css';
import { registerOffline } from './lib/offline';
import './styles/tokens.css';
import './styles/base.css';

/** Le site peut être servi depuis un sous-dossier (GitHub Pages) : BASE_URL vaut
 *  alors '/sous-dossier/'. Sans ce basename, toutes les routes seraient
 *  résolues depuis la racine du domaine et le routeur perdrait le fil. */
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter basename={basename}>
      <AppProvider>
        <App />
      </AppProvider>
    </BrowserRouter>
  </React.StrictMode>,
);

registerOffline();
