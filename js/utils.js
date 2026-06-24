export const DIRECTIONS = {
  UP: "up",
  DOWN: "down",
  LEFT: "left",
  RIGHT: "right",
};

export const TILE_SIZE = 32;

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function rectsIntersect(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function getDirectionVector(direction) {
  switch (direction) {
    case DIRECTIONS.UP:
      return { x: 0, y: -1 };
    case DIRECTIONS.DOWN:
      return { x: 0, y: 1 };
    case DIRECTIONS.LEFT:
      return { x: -1, y: 0 };
    case DIRECTIONS.RIGHT:
    default:
      return { x: 1, y: 0 };
  }
}

export function randomChoice(items) {
  return items[Math.floor(Math.random() * items.length)];
}

export function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

export function keepInBounds(entity, width, height) {
  entity.x = clamp(entity.x, 0, width - entity.width);
  entity.y = clamp(entity.y, 0, height - entity.height);
}

export function distanceBetweenCenters(a, b) {
  const ax = a.x + a.width / 2;
  const ay = a.y + a.height / 2;
  const bx = b.x + b.width / 2;
  const by = b.y + b.height / 2;
  return Math.hypot(ax - bx, ay - by);
}
