// Keyboard, mouse-drag and touch input mapped to flight controls.
export function makeInput(canvas, hooks) {
  const keys = new Set();
  const state = { roll: 0, pitch: 0, throttle: 0, drop: false };
  let dragging = null;
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    keys.add(e.code);
    if (e.code === 'Space') state.drop = true;
    if (e.code === 'KeyG') hooks.gear();
    if (e.code === 'KeyF') hooks.flaps();
    if (e.code === 'KeyC') hooks.camera();
    if (e.code === 'KeyP') hooks.pause();
    if (e.code === 'KeyR') hooks.restart();
    hooks.gesture();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointerdown', (e) => { dragging = { x: e.clientX, y: e.clientY }; hooks.gesture(); });
  window.addEventListener('pointerup', () => { dragging = null; });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    state.roll = Math.max(-1, Math.min(1, (e.clientX - dragging.x) / 130));
    state.pitch = Math.max(-1, Math.min(1, (dragging.y - e.clientY) / 130));
  });
  document.querySelectorAll('#touch button').forEach((btn) => {
    const k = btn.dataset.k;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault(); hooks.gesture();
      if (k === 'drop') state.drop = true;
      else if (k === 'gear') hooks.gear();
      else keys.add({ left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' }[k]);
    });
    btn.addEventListener('pointerup', () => {
      keys.delete({ left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' }[k]);
    });
  });
  return {
    read() {
      if (!dragging) {
        state.roll = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0)
          - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
        state.pitch = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0)
          - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0);
      }
      state.throttle = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : 0)
        - (keys.has('ControlLeft') || keys.has('ControlRight') ? 1 : 0);
      const out = { ...state };
      state.drop = false;
      return out;
    },
  };
}
