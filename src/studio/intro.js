// Reuse the studio renderer and actual coin, then restore its normal viewport.
export function showIntroduction({ stage, sourceCanvas, restore, reduced }) {
  const root = document.documentElement;
  const intro = document.getElementById('app-intro');
  if (!root.classList.contains('intro-active') || new URLSearchParams(location.search).has('still')) {
    root.classList.remove('intro-active');
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const canvas = document.getElementById('intro-coin');
    const context = canvas.getContext('2d');
    const skip = document.getElementById('intro-skip');
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0, finished = false;
    const start = performance.now();
    const finish = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      skip.removeEventListener('click', finish);
      document.removeEventListener('keydown', escape);
      query.removeEventListener('change', motionChange);
      const focused = intro.contains(document.activeElement);
      root.classList.remove('intro-active');
      root.classList.add('intro-leaving');
      restore();
      if (focused) document.getElementById('play').focus({ preventScroll: true });
      setTimeout(() => { root.classList.remove('intro-leaving'); intro.remove(); }, reduced ? 0 : 450);
      resolve();
    };
    const escape = (event) => { if (event.key === 'Escape') finish(); };
    const motionChange = () => { reduced = query.matches; if (reduced) intro.classList.add('intro-calm'); };
    const timer = setTimeout(finish, reduced ? 1600 : 3200);
    skip.addEventListener('click', finish);
    document.addEventListener('keydown', escape);
    query.addEventListener('change', motionChange);
    intro.classList.toggle('intro-calm', reduced);
    if (stage && context) {
      document.getElementById('intro-flat').hidden = true;
      stage.resize(260, 260, 2);
      const draw = (now) => {
        if (finished || !root.classList.contains('intro-active')) { finish(); return; }
        const p = reduced ? 1 : Math.min(1, (now - start) / 1550);
        const ease = 1 - (1 - p) ** 3;
        stage.draw({ pos: [0, 0, 0], rot: [-.22, (1 - ease) * Math.PI * 4 + Math.PI + .3, (1 - ease) * -.2], scale: 1.52, tick: p > .58, envRot: .2 });
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(sourceCanvas, 0, 0, canvas.width, canvas.height);
        if (p < 1) raf = requestAnimationFrame(draw);
      };
      draw(start);
    } else canvas.hidden = true;
    intro.classList.add('intro-playing');
  });
}
