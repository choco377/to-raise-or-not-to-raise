import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { preloadSounds } from './audio/sound';
import { installUiSounds } from './audio/uiSounds';
import './styles/global.css';
import './styles/scene.css';

// short interface sounds for every button (hover, click, decisions, objects)
installUiSounds();

// fetch the crowd recording and both fonts early, so no scene waits for them
window.addEventListener('load', () => {
  preloadSounds();
  document.fonts?.load('1em "Patrick Hand"').catch(() => {});
  document.fonts?.load('1em "Permanent Marker"').catch(() => {});
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
