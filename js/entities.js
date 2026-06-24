import {
  DIRECTIONS,
  getDirectionVector,
  randomChoice,
  randomRange,
} from "./utils.js";

class Tank {
  constructor({ x, y, width = 28, height = 28, speed, direction, color, hp = 1 }) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.speed = speed;
    this.direction = direction;
    this.color = color;
    this.hp = hp;
    this.alive = true;
  }

  getBounds() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
    };
  }

  move(direction, deltaTime) {
    this.direction = direction;
    const vector = getDirectionVector(direction);
    this.x += vector.x * this.speed * deltaTime;
    this.y += vector.y * this.speed * deltaTime;
  }

  damage() {
    this.hp -= 1;
    if (this.hp <= 0) {
      this.alive = false;
    }
  }

  render(ctx) {
    const bodyInset = 4;
    const trackSize = 6;
    const turretSize = 10;
    const barrelLength = 12;

    ctx.save();
    ctx.translate(this.x, this.y);

    ctx.fillStyle = "#1f2937";
    ctx.fillRect(0, 0, trackSize, this.height);
    ctx.fillRect(this.width - trackSize, 0, trackSize, this.height);

    ctx.fillStyle = this.color;
    ctx.fillRect(bodyInset, 2, this.width - bodyInset * 2, this.height - 4);

    ctx.fillStyle = "#e5e7eb";
    ctx.fillRect(
      this.width / 2 - turretSize / 2,
      this.height / 2 - turretSize / 2,
      turretSize,
      turretSize,
    );

    ctx.fillStyle = "#f8fafc";
    const centerX = this.width / 2;
    const centerY = this.height / 2;

    switch (this.direction) {
      case DIRECTIONS.UP:
        ctx.fillRect(centerX - 2, -barrelLength + 4, 4, barrelLength);
        break;
      case DIRECTIONS.DOWN:
        ctx.fillRect(centerX - 2, centerY, 4, barrelLength);
        break;
      case DIRECTIONS.LEFT:
        ctx.fillRect(-barrelLength + 4, centerY - 2, barrelLength, 4);
        break;
      case DIRECTIONS.RIGHT:
      default:
        ctx.fillRect(centerX, centerY - 2, barrelLength, 4);
        break;
    }

    ctx.restore();
  }
}

export class PlayerTank extends Tank {
  constructor(config) {
    super({
      ...config,
      speed: 170,
      color: "#22c55e",
      hp: 3,
    });
    this.fireCooldown = 0;
    this.maxBullets = 2;
  }

  updateCooldown(deltaTime) {
    this.fireCooldown = Math.max(0, this.fireCooldown - deltaTime);
  }

  canShoot(activeBullets) {
    return this.fireCooldown <= 0 && activeBullets < this.maxBullets;
  }

  resetFireCooldown() {
    this.fireCooldown = 0.35;
  }
}

export class EnemyTank extends Tank {
  constructor(config) {
    super({
      ...config,
      speed: 120,
      color: "#ef4444",
      hp: 1,
    });

    this.directionTimer = randomRange(0.6, 1.6);
    this.fireTimer = randomRange(0.8, 2.2);
  }

  updateAI(deltaTime, game) {
    this.directionTimer -= deltaTime;
    this.fireTimer -= deltaTime;

    if (this.directionTimer <= 0) {
      this.direction = randomChoice(Object.values(DIRECTIONS));
      this.directionTimer = randomRange(0.8, 1.8);
    }

    if (this.fireTimer <= 0) {
      const player = game.player;
      const alignedHorizontally = Math.abs(player.y - this.y) < 18;
      const alignedVertically = Math.abs(player.x - this.x) < 18;

      if (alignedHorizontally) {
        this.direction = player.x < this.x ? DIRECTIONS.LEFT : DIRECTIONS.RIGHT;
      } else if (alignedVertically) {
        this.direction = player.y < this.y ? DIRECTIONS.UP : DIRECTIONS.DOWN;
      }

      game.spawnBullet(this, "enemy");
      this.fireTimer = randomRange(1.1, 2.4);
    }
  }

  reverseDirection() {
    const fallbackMap = {
      [DIRECTIONS.UP]: [DIRECTIONS.LEFT, DIRECTIONS.RIGHT, DIRECTIONS.DOWN],
      [DIRECTIONS.DOWN]: [DIRECTIONS.RIGHT, DIRECTIONS.LEFT, DIRECTIONS.UP],
      [DIRECTIONS.LEFT]: [DIRECTIONS.UP, DIRECTIONS.DOWN, DIRECTIONS.RIGHT],
      [DIRECTIONS.RIGHT]: [DIRECTIONS.DOWN, DIRECTIONS.UP, DIRECTIONS.LEFT],
    };

    this.direction = randomChoice(fallbackMap[this.direction]);
    this.directionTimer = randomRange(0.4, 1.1);
  }
}

export class Bullet {
  constructor({ x, y, direction, owner, color }) {
    this.x = x;
    this.y = y;
    this.width = 8;
    this.height = 8;
    this.direction = direction;
    this.owner = owner;
    this.color = color;
    this.speed = 320;
    this.active = true;
  }

  getBounds() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
    };
  }

  update(deltaTime) {
    const vector = getDirectionVector(this.direction);
    this.x += vector.x * this.speed * deltaTime;
    this.y += vector.y * this.speed * deltaTime;
  }

  render(ctx) {
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x, this.y, this.width, this.height);
  }
}

export class Wall {
  constructor({ x, y, width, height, type = "steel" }) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.type = type;
    this.active = true;
  }

  getBounds() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
    };
  }

  render(ctx) {
    ctx.fillStyle = this.type === "brick" ? "#b45309" : "#64748b";
    ctx.fillRect(this.x, this.y, this.width, this.height);

    ctx.strokeStyle = this.type === "brick" ? "#f59e0b" : "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.strokeRect(this.x + 1, this.y + 1, this.width - 2, this.height - 2);
  }
}
