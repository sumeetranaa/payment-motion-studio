// Copy the studio's own Dash frames, including its lighting, shadows and ripple.
export function showIntroduction({ stage, sourceCanvas, trailCanvas, renderFrame, duration, restore, reduced }) {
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
    const timer = setTimeout(finish, reduced ? 1600 : duration * 1000 + 700);
    skip.addEventListener('click', finish);
    document.addEventListener('keydown', escape);
    query.addEventListener('change', motionChange);
    intro.classList.toggle('intro-calm', reduced);
    if (stage && context) {
      document.getElementById('intro-flat').hidden = true;
      const draw = (now) => {
        if (finished || !root.classList.contains('intro-active')) { finish(); return; }
        const t = reduced ? duration : Math.min(duration, (now - start) / 1000);
        renderFrame(t);
        context.clearRect(0, 0, canvas.width, canvas.height);
        // A central square crop changes only the presentation size. The studio
        // keeps its real phone viewport, camera, coin pose and shadow settings.
        for (const layer of [trailCanvas, sourceCanvas]) {
          const side = Math.min(layer.width, layer.height);
          context.drawImage(layer, (layer.width - side) / 2, (layer.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
        }
        if (t < duration) raf = requestAnimationFrame(draw);
      };
      draw(start);
    } else canvas.hidden = true;
    intro.classList.add('intro-playing');
  });
}
