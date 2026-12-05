import { useCallback, useEffect, useState } from 'react';
import Game from './components/Game';
import Intro from './components/Intro';
import { playSwitch, setMuted, unlockAudio } from './audio/switchAudio';
import { words } from './i18n';
import { load, save } from './storage';

export default function App() {
  const [screen, setScreen] = useState('intro');
  const [language, setLanguage] = useState(() => load('language', 'pt'));
  const [muted, setMute] = useState(() => load('muted', false));
  const t = words[language];

  useEffect(() => {
    save('language', language);
    document.documentElement.lang = language === 'pt' ? 'pt-BR' : 'en';
  }, [language]);

  useEffect(() => {
    save('muted', muted);
    setMuted(muted);
  }, [muted]);

  const start = useCallback(() => setScreen('game'), []);

  const click = (change) => () => {
    unlockAudio();
    playSwitch({ volume: 0.7, pan: 0.6 });
    change();
  };

  return (
    <>
      {screen === 'intro' ? <Intro language={language} onDone={start} /> : <Game language={language} />}
      <nav className={`toolbar on-${screen}`}>
        <button type="button" aria-label={t.language} onClick={click(() => setLanguage(language === 'pt' ? 'en' : 'pt'))}>
          {language === 'pt' ? 'PT-BR' : 'EN-US'}
        </button>
        <button type="button" aria-label={muted ? t.unmute : t.mute} aria-pressed={muted} onClick={click(() => setMute(!muted))}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />
            <path d={muted ? 'M16 9l5 6M21 9l-5 6' : 'M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12'} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </nav>
    </>
  );
}
