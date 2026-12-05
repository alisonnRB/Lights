import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/forum';
import App from './App';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
