import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { installUiSounds } from './audio/uiSounds';
import './styles/global.css';
import './styles/scene.css';

// short interface sounds for every button (hover, click, decisions, objects)
installUiSounds();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
