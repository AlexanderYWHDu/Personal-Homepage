/** The sound of water: slow brown noise that swells and falls. Nothing is created until it is first wanted. */
export function createTide(): { set(on: boolean): void } {
  let audio: AudioContext | null = null, wanted = false;

  const start = () => {
    const ac = new AudioContext();
    const buffer = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = buffer.getChannelData(0);
    for (let i = 0, b = 0; i < d.length; i++) { b = b * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = b * 6; }
    const noise = ac.createBufferSource(), low = ac.createBiquadFilter(), volume = ac.createGain();
    const swell = ac.createOscillator(), depth = ac.createGain();
    noise.buffer = buffer; noise.loop = true;
    low.frequency.value = 520; volume.gain.value = 0.11; swell.frequency.value = 0.11; depth.gain.value = 0.07;
    swell.connect(depth).connect(volume.gain);
    noise.connect(low).connect(volume).connect(ac.destination);
    noise.start(); swell.start();
    audio = ac;
  };
  // Browsers only allow sound after a click or a key, so a remembered "on" waits for one.
  const gesture = () => {
    removeEventListener('pointerdown', gesture); removeEventListener('keydown', gesture);
    if (wanted && !audio) start();
  };

  return {
    set(on) {
      wanted = on;
      if (audio) { void (on ? audio.resume() : audio.suspend()); return; }
      if (!on) return;
      if (navigator.userActivation?.hasBeenActive ?? true) start();
      else { addEventListener('pointerdown', gesture); addEventListener('keydown', gesture); }
    },
  };
}
