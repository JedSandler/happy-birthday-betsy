/* Browsers only allow sound after a tap or a key, so wake the audio on the first one. */
window.Sound = (() => {
  'use strict';
  const FILES = ['around', 'howlong', 'spit'];
  const AC = window.AudioContext || window.webkitAudioContext;
  const clips = {};
  let ac = null, lock = null, awake = false;

  function wake() {
    if (!AC) return;
    if (!ac) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older iPhones follow the silent switch */ }
      ac = new AC();
      FILES.forEach(f => fetch(`assets/${f}.mp3?v=5`).then(r => r.arrayBuffer())
        .then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(b => { clips[f] = b; }).catch(() => {}));
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  }
  ['pointerup', 'touchend', 'click', 'keydown'].forEach(e => addEventListener(e, wake, { capture: true, passive: true }));

  function play(f) {
    if (!ac || !clips[f]) return;
    const go = () => { const s = ac.createBufferSource(); s.buffer = clips[f]; s.connect(ac.destination); s.start(); };
    if (ac.state === 'running') go(); else ac.resume().then(go).catch(() => {});
  }

  // The card takes longer to write than a phone waits before it dims.
  async function stayAwake() {
    awake = true;
    try { lock = await navigator.wakeLock?.request('screen'); } catch { /* low battery, old phone */ }
  }
  function rest() { awake = false; try { lock?.release(); } catch { /* already gone */ } }
  addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (ac && ac.state !== 'running') ac.resume().catch(() => {});
    if (awake) stayAwake();
  });

  return { play, stayAwake, rest };
})();
