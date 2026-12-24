// Keyboard and mouse, gathered in one place. Held keys live in a set;
// one-shot presses queue up so a tap between frames is never lost.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    presses: [],
    mouse: { x: 0, y: 0, down: false, clicked: null },
    wheel: 0,
    anyGesture: false,
  };

  window.addEventListener('keydown', (e) => {
    input.anyGesture = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
    if (!e.repeat) input.presses.push(e.code);
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    input.mouse.x = e.clientX; input.mouse.y = e.clientY;
  });
  canvas.addEventListener('mousedown', (e) => {
    input.anyGesture = true;
    input.mouse.down = true;
    input.mouse.clicked = { x: e.clientX, y: e.clientY, button: e.button };
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    input.wheel += Math.sign(e.deltaY);
  }, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  input.pressed = (code) => {
    const i = input.presses.indexOf(code);
    if (i === -1) return false;
    input.presses.splice(i, 1);
    return true;
  };
  input.held = (...codes) => codes.some((c) => input.keys.has(c));
  input.takeClick = () => {
    const c = input.mouse.clicked;
    input.mouse.clicked = null;
    return c;
  };
  input.endFrame = () => { input.presses.length = 0; input.wheel = 0; };
  return input;
}
