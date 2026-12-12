// Mouse input: the renderer records hit regions for everything clickable, this module
// finds the region under the pointer and hands its id and data to the game. Keyboard:
// number keys play hand cards, E ends the turn, M toggles the map, C opens the codex.

export function createInput(canvas, field, onAction) {
  const input = { pointer: { x: 0, y: 0 }, hover: null, regions: [], pressed: null };

  const toField = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * field.width,
      y: ((event.clientY - rect.top) / rect.height) * field.height,
    };
  };

  const regionAt = (point) => {
    for (let i = input.regions.length - 1; i >= 0; i -= 1) {
      const r = input.regions[i];
      if (point.x >= r.x && point.x <= r.x + r.w && point.y >= r.y && point.y <= r.y + r.h) return r;
    }
    return null;
  };

  canvas.addEventListener('mousemove', (event) => {
    input.pointer = toField(event);
    input.hover = regionAt(input.pointer);
  });

  canvas.addEventListener('mousedown', (event) => {
    const point = toField(event);
    const hit = regionAt(point);
    input.pressed = hit;
    if (hit) {
      onAction({ id: hit.id, data: { ...hit } });
    }
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (/^[1-9]$/.test(key)) onAction({ id: 'key-card', data: { index: Number(key) - 1 } });
    else if (key === 'e' || key === ' ') onAction({ id: 'key-endturn', data: {} });
    else if (key === 'm') onAction({ id: 'key-map', data: {} });
    else if (key === 'c') onAction({ id: 'key-codex', data: {} });
    else if (key === 'escape') onAction({ id: 'key-escape', data: {} });
  });

  input.setRegions = (regions) => {
    input.regions = regions;
    input.hover = regionAt(input.pointer);
  };

  return input;
}
