import { Bullet, EnemyTank, PlayerTank, Wall } from "./entities.js";
import { DIRECTIONS, TILE_SIZE, keepInBounds, rectsIntersect } from "./utils.js";

const MAP_LAYOUT = [
  "##########################",
  "#....B......##......B....#",
  "#....B......##......B....#",
  "#........................#",
  "#..####..B......B..####..#",
  "#........................#",
  "#......######..######....#",
  "#........................#",
  "#..B.......####.......B..#",
  "#........................#",
  "#....B....######....B....#",
  "##########################",
];

const STATUS_TEXT = {
  start: "按 Enter 开始战斗",
  playing: "战斗中",
  win: "胜利！按 R 再来一局",
  lose: "失败！按 R 重新开始",
};

export class Game {
  constructor({ canvas, statusNode, livesNode, enemyCountNode }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.statusNode = statusNode;
    this.livesNode = livesNode;
    this.enemyCountNode = enemyCountNode;

    this.width = canvas.width;
    this.height = canvas.height;
    this.keys = {};
    this.animationFrameId = null;
    this.lastTimestamp = 0;

    this.state = "start";
    this.player = null;
    this.enemies = [];
    this.bullets = [];
    this.walls = [];
    this.explosions = [];

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.loop = this.loop.bind(this);
  }

  init() {
    this.bindEvents();
    this.resetLevel();
    this.render();
    this.syncHud();
  }

  bindEvents() {
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
  }

  handleKeyDown(event) {
    const key = event.key.toLowerCase();
    this.keys[key] = true;

    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
      event.preventDefault();
    }

    if (key === "enter" && this.state === "start") {
      this.start();
    }

    if (key === "r" && (this.state === "win" || this.state === "lose")) {
      this.state = "start";
      this.resetLevel();
      this.syncHud();
      this.render();
    }
  }

  handleKeyUp(event) {
    this.keys[event.key.toLowerCase()] = false;
  }

  start() {
    this.state = "playing";
    this.lastTimestamp = 0;
    if (!this.animationFrameId) {
      this.animationFrameId = requestAnimationFrame(this.loop);
    }
    this.syncHud();
  }

  resetLevel() {
    this.walls = this.createWallsFromMap(MAP_LAYOUT);
    this.player = new PlayerTank({
      x: this.width / 2 - 14,
      y: this.height - 64,
      direction: DIRECTIONS.UP,
    });
    this.enemies = this.createEnemies();
    this.bullets = [];
    this.explosions = [];
  }

  createEnemies() {
    const spawnPoints = [
      { x: 64, y: 56 },
      { x: this.width / 2 - 14, y: 56 },
      { x: this.width - 92, y: 56 },
      { x: 192, y: 160 },
      { x: this.width - 220, y: 160 },
      { x: this.width / 2 - 14, y: 224 },
    ];

    return spawnPoints.map(
      (point, index) =>
        new EnemyTank({
          x: point.x,
          y: point.y,
          direction: index % 2 === 0 ? DIRECTIONS.DOWN : DIRECTIONS.LEFT,
        }),
    );
  }

  createWallsFromMap(layout) {
    const walls = [];

    layout.forEach((row, rowIndex) => {
      row.split("").forEach((cell, columnIndex) => {
        if (cell === "#" || cell === "B") {
          walls.push(
            new Wall({
              x: columnIndex * TILE_SIZE,
              y: rowIndex * TILE_SIZE,
              width: TILE_SIZE,
              height: TILE_SIZE,
              type: cell === "B" ? "brick" : "steel",
            }),
          );
        }
      });
    });

    return walls;
  }

  spawnBullet(tank, owner) {
    if (!tank.alive) {
      return;
    }

    if (owner === "player") {
      const activePlayerBullets = this.bullets.filter(
        (bullet) => bullet.active && bullet.owner === "player",
      ).length;

      if (!tank.canShoot(activePlayerBullets)) {
        return;
      }

      tank.resetFireCooldown();
    }

    const centerX = tank.x + tank.width / 2 - 4;
    const centerY = tank.y + tank.height / 2 - 4;
    const bullet = new Bullet({
      x: centerX,
      y: centerY,
      direction: tank.direction,
      owner,
      color: owner === "player" ? "#fde047" : "#fb7185",
    });

    this.bullets.push(bullet);
  }

  loop(timestamp) {
    if (this.state !== "playing") {
      this.animationFrameId = null;
      this.render();
      return;
    }

    const deltaTime = this.lastTimestamp ? (timestamp - this.lastTimestamp) / 1000 : 0;
    this.lastTimestamp = timestamp;

    this.update(deltaTime);
    this.render();
    this.syncHud();

    this.animationFrameId = requestAnimationFrame(this.loop);
  }

  update(deltaTime) {
    this.player.updateCooldown(deltaTime);
    this.updatePlayer(deltaTime);
    this.updateEnemies(deltaTime);
    this.updateBullets(deltaTime);
    this.updateExplosions(deltaTime);
    this.cleanupEntities();
    this.evaluateGameState();
  }

  updatePlayer(deltaTime) {
    const originalX = this.player.x;
    const originalY = this.player.y;

    if (this.keys.w || this.keys.arrowup) {
      this.player.move(DIRECTIONS.UP, deltaTime);
    } else if (this.keys.s || this.keys.arrowdown) {
      this.player.move(DIRECTIONS.DOWN, deltaTime);
    } else if (this.keys.a || this.keys.arrowleft) {
      this.player.move(DIRECTIONS.LEFT, deltaTime);
    } else if (this.keys.d || this.keys.arrowright) {
      this.player.move(DIRECTIONS.RIGHT, deltaTime);
    }

    keepInBounds(this.player, this.width, this.height);

    if (this.hasBlockingCollision(this.player, this.enemies)) {
      this.player.x = originalX;
      this.player.y = originalY;
    }

    if (this.keys[" "]) {
      this.spawnBullet(this.player, "player");
    }
  }

  updateEnemies(deltaTime) {
    this.enemies.forEach((enemy) => {
      if (!enemy.alive) {
        return;
      }

      enemy.updateAI(deltaTime, this);

      const originalX = enemy.x;
      const originalY = enemy.y;
      enemy.move(enemy.direction, deltaTime);
      keepInBounds(enemy, this.width, this.height);

      const otherEnemies = this.enemies.filter((candidate) => candidate !== enemy && candidate.alive);
      if (this.hasBlockingCollision(enemy, [this.player, ...otherEnemies])) {
        enemy.x = originalX;
        enemy.y = originalY;
        enemy.reverseDirection();
      }
    });
  }

  updateBullets(deltaTime) {
    this.bullets.forEach((bullet) => {
      if (!bullet.active) {
        return;
      }

      bullet.update(deltaTime);

      if (
        bullet.x < 0 ||
        bullet.y < 0 ||
        bullet.x > this.width ||
        bullet.y > this.height
      ) {
        bullet.active = false;
        return;
      }

      const wallHit = this.walls.find(
        (wall) => wall.active && rectsIntersect(bullet.getBounds(), wall.getBounds()),
      );

      if (wallHit) {
        bullet.active = false;
        if (wallHit.type === "brick") {
          wallHit.active = false;
          this.explosions.push({ x: wallHit.x + 16, y: wallHit.y + 16, radius: 22, ttl: 0.18, color: "#f59e0b" });
        }
        return;
      }

      if (bullet.owner === "player") {
        const enemyHit = this.enemies.find(
          (enemy) => enemy.alive && rectsIntersect(bullet.getBounds(), enemy.getBounds()),
        );

        if (enemyHit) {
          bullet.active = false;
          enemyHit.damage();
          this.explosions.push({ x: enemyHit.x + 14, y: enemyHit.y + 14, radius: 24, ttl: 0.22, color: "#f87171" });
        }
      } else if (this.player.alive && rectsIntersect(bullet.getBounds(), this.player.getBounds())) {
        bullet.active = false;
        this.player.damage();
        this.explosions.push({ x: this.player.x + 14, y: this.player.y + 14, radius: 26, ttl: 0.24, color: "#4ade80" });
      }
    });
  }

  updateExplosions(deltaTime) {
    this.explosions.forEach((explosion) => {
      explosion.ttl -= deltaTime;
    });
  }

  cleanupEntities() {
    this.bullets = this.bullets.filter((bullet) => bullet.active);
    this.walls = this.walls.filter((wall) => wall.active);
    this.enemies = this.enemies.filter((enemy) => enemy.alive);
    this.explosions = this.explosions.filter((explosion) => explosion.ttl > 0);
  }

  hasBlockingCollision(entity, tanks) {
    if (
      this.walls.some((wall) => wall.active && rectsIntersect(entity.getBounds(), wall.getBounds()))
    ) {
      return true;
    }

    return tanks.some(
      (tank) => tank && tank.alive && rectsIntersect(entity.getBounds(), tank.getBounds()),
    );
  }

  evaluateGameState() {
    if (!this.player.alive || this.player.hp <= 0) {
      this.state = "lose";
      return;
    }

    if (this.enemies.length === 0) {
      this.state = "win";
    }
  }

  syncHud() {
    this.statusNode.textContent = STATUS_TEXT[this.state];
    this.livesNode.textContent = String(Math.max(0, this.player?.hp ?? 0));
    this.enemyCountNode.textContent = String(this.enemies.length);
  }

  render() {
    this.ctx.clearRect(0, 0, this.width, this.height);
    this.ctx.fillStyle = "#0b1220";
    this.ctx.fillRect(0, 0, this.width, this.height);

    this.drawGrid();
    this.walls.forEach((wall) => wall.render(this.ctx));
    this.bullets.forEach((bullet) => bullet.render(this.ctx));
    this.enemies.forEach((enemy) => enemy.render(this.ctx));

    if (this.player?.alive) {
      this.player.render(this.ctx);
    }

    this.renderExplosions();
    this.renderOverlay();
  }

  drawGrid() {
    this.ctx.save();
    this.ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
    this.ctx.lineWidth = 1;

    for (let x = 0; x <= this.width; x += TILE_SIZE) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.height);
      this.ctx.stroke();
    }

    for (let y = 0; y <= this.height; y += TILE_SIZE) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.width, y);
      this.ctx.stroke();
    }

    this.ctx.restore();
  }

  renderExplosions() {
    this.explosions.forEach((explosion) => {
      this.ctx.save();
      this.ctx.globalAlpha = Math.max(0.2, explosion.ttl * 4);
      this.ctx.fillStyle = explosion.color;
      this.ctx.beginPath();
      this.ctx.arc(explosion.x, explosion.y, explosion.radius * explosion.ttl * 4, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
    });
  }

  renderOverlay() {
    if (this.state === "playing") {
      return;
    }

    this.ctx.save();
    this.ctx.fillStyle = "rgba(2, 6, 23, 0.62)";
    this.ctx.fillRect(0, 0, this.width, this.height);

    this.ctx.textAlign = "center";
    this.ctx.fillStyle = "#f8fafc";
    this.ctx.font = "bold 42px Segoe UI";
    this.ctx.fillText("坦克大战", this.width / 2, this.height / 2 - 28);

    this.ctx.fillStyle = this.state === "win" ? "#4ade80" : this.state === "lose" ? "#f87171" : "#fbbf24";
    this.ctx.font = "bold 24px Segoe UI";
    this.ctx.fillText(STATUS_TEXT[this.state], this.width / 2, this.height / 2 + 20);

    this.ctx.fillStyle = "#cbd5e1";
    this.ctx.font = "18px Segoe UI";
    this.ctx.fillText("WASD / 方向键移动，空格射击", this.width / 2, this.height / 2 + 64);
    this.ctx.restore();
  }
}
