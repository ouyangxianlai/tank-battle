import { Game } from "./game.js";

const canvas = document.querySelector("#game-canvas");
const statusNode = document.querySelector("#game-status");
const livesNode = document.querySelector("#player-lives");
const enemyCountNode = document.querySelector("#enemy-count");

const game = new Game({
  canvas,
  statusNode,
  livesNode,
  enemyCountNode,
});

game.init();
