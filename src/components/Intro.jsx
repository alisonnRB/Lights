import { useEffect, useState } from 'react';
import Braille from './Braille';
import { playSwitch, unlockAudio } from '../audio/switchAudio';
import { words } from '../i18n';

export default function Intro({ language, onDone }) {
  const [off, setOff] = useState(false);
  const t = words[language];

  useEffect(() => {
    if (!off) return undefined;
    const id = setTimeout(onDone, 3600);
    return () => clearTimeout(id);
  }, [off, onDone]);

  const flip = () => {
    unlockAudio();
    playSwitch({ on: false, pitch: 0.8, volume: 2 });
    setOff(true);
  };

  return (
    <main className={`intro${off ? ' off' : ''}`}>
      <div className="entrance">
        <button type="button" className="orb" onClick={flip} disabled={off}>
          <span className="orb-title">{t.play}</span>
        </button>
        <Braille text="hello world" />
        <p className="intro-hint">{t.click}</p>
      </div>

      {off && (
        <button type="button" className="blackout" onClick={onDone}>
          <span className="neon">LIGHTS PLAY</span>
        </button>
      )}
    </main>
  );
}
