// sounds.js: alarm sounds made with the browser's audio engine (no sound files), and the volume.

const SOUND_OPTS = [{ v: 'beep', l: 'Classic Beep' }, { v: 'digital', l: 'Digital' }, { v: 'chime', l: 'Chime' }, { v: 'bells', l: 'Bells' }, { v: 'melody', l: 'Melody' }, { v: 'gentle', l: 'Gentle Rise' }];

// each note: [frequency in Hz, start in seconds, length in seconds, wave shape]
const SOUNDS = {
  beep:    [[880, 0, .25, 'sine']],
  digital: [[1000, 0, .12, 'square'], [1000, .2, .12, 'square'], [1000, .4, .12, 'square']],
  chime:   [[523.25, 0, .5, 'sine'], [659.25, .25, .5, 'sine'], [783.99, .5, .7, 'sine']],
  bells:   [[880, 0, .9, 'sine'], [1320, 0, .9, 'sine'], [1760, 0, .6, 'sine']],
  melody:  [[659.25, 0, .18, 'triangle'], [783.99, .2, .18, 'triangle'], [880, .4, .18, 'triangle'], [783.99, .6, .18, 'triangle'], [987.77, .8, .3, 'triangle']],
  gentle:  [[440, 0, 1.2, 'sine'], [554.37, .4, 1.0, 'sine'], [659.25, .8, .9, 'sine']]
};

/* Plays one round of the chosen sound. vol is 0 to 100. */
function playAlarmSound(name, vol) {
  if (!AC) return;
  name = name || S.alarmSound || 'beep'; vol = vol === undefined ? (S.alarmVol === undefined ? 70 : S.alarmVol) : vol;
  const peak = Math.pow(vol / 100, 1.5) * 0.45, t0 = AC.currentTime;
  (SOUNDS[name] || SOUNDS.beep).forEach(([f, at, len, type]) => {
    const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t0 + at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
    o.connect(g); g.connect(AC.destination); o.start(t0 + at); o.stop(t0 + at + len + 0.05);
  });
}
