import React from 'react';
import ReactDOM from 'react-dom/client';

import '@fontsource/manrope/400.css';
import '@fontsource/manrope/600.css';
import '@fontsource/manrope/700.css';
import '@fontsource/manrope/800.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/500-italic.css';

import './styles/theme.css';
import './styles/components.css';
import './styles/pages.css';
import './styles/app.css';
import './styles/panel.css';
import './styles/portfolio.css';
import './styles/info.css';

import App from './App';
import showConsoleWarning from './utils/consoleWarning';

if (process.env.NODE_ENV === 'production') {
  showConsoleWarning();
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
