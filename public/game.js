const canvas = document.getElementById("game");
const context = canvas.getContext("2d");

const sprite = new Image();
sprite.src = "100-offline-sprite.png";

const groundY = canvas.height - 23;
const groundSource = { x: 2, y: 52, width: 600, height: 12 };
const cloudSource = { x: 86, y: 2, width: 46, height: 14 };
const groundSpeed = 180;
const cloudSpeed = 24;
const highScoreKey = "dino-run-high-score";
const restartSprite = { x: 2, y: 68, width: 36, height: 32 };
const moonSprite = { x: 624, y: 2, width: 20, height: 40 };
const starSprite = { x: 645, y: 2, size: 9 };
const cactusSprites = [
  { x: 228, width: 17, height: 35 },
  { x: 332, width: 25, height: 50 },
];
const pterodactylSprite = { x: 134, width: 46, height: 40 };
const pterodactylHeights = [50, 75, 100];
const clouds = Array.from({ length: 3 }, () => ({
  x: Math.random() * canvas.width,
  y: 22 + Math.random() * 50,
}));
const stars = Array.from({ length: 8 }, () => ({
  x: Math.random() * canvas.width,
  y: 8 + Math.random() * 65,
  sourceY: starSprite.y + Math.floor(Math.random() * 2) * starSprite.size,
}));
const spriteX = 848;
const dinoX = 20;
const dinoWidth = 44;
const dinoHeight = 47;
const duckWidth = 59;
const duckHeight = 30;
const gravity = 1800;
const jumpSpeed = Math.sqrt(2 * gravity * 90);
const keys = new Set();
let jumpHeight = 0;
let verticalSpeed = 0;
let score = 0;
let highScore = Math.min(99999, Number(localStorage.getItem(highScoreKey)) || 0);
let scoreFlashTimer = 0;
let started = false;
let gameOver = false;
let restartAvailableAt = 0;
let runFrame = 0;
let runFrameTime = 0;
let previousTime = 0;
let groundOffset = 0;
let distanceUntilObstacle = canvas.width;
const obstacles = [];

function createObstacle(speed) {
  if (score >= 200 && Math.random() < 0.28) {
    return {
      kind: "pterodactyl",
      x: canvas.width,
      y: pterodactylHeights[Math.floor(Math.random() * pterodactylHeights.length)],
      width: pterodactylSprite.width,
      frame: 0,
      frameTime: 0,
    };
  }

  const count = 1 + Math.floor(Math.random() * 3);
  const cacti = Array.from({ length: count }, (_, index) => {
    const type = cactusSprites[Math.floor(Math.random() * cactusSprites.length)];
    return { ...type, sourceX: type.x, x: index * 6 };
  });
  const width = cacti[cacti.length - 1].x + cacti[cacti.length - 1].width;
  const minGap = 140 + speed * 0.35;

  return {
    kind: "cactus",
    x: canvas.width,
    cacti,
    width,
    nextGap: minGap + Math.random() * minGap * 0.6,
  };
}

function overlaps(first, second) {
  return (
    first.left < second.right &&
    first.right > second.left &&
    first.top < second.bottom &&
    first.bottom > second.top
  );
}

function hasCollision(isDucking) {
  const dinoHeightNow = isDucking ? duckHeight : dinoHeight;
  const dinoWidthNow = isDucking ? duckWidth : dinoWidth;
  const dino = {
    left: dinoX + 5,
    right: dinoX + dinoWidthNow - 5,
    top: groundY - dinoHeightNow - jumpHeight + 4,
    bottom: groundY - jumpHeight - 3,
  };

  return obstacles.some((obstacle) => {
    if (obstacle.kind === "pterodactyl") {
      return overlaps(dino, {
        left: obstacle.x + 6,
        right: obstacle.x + obstacle.width - 6,
        top: obstacle.y + 10,
        bottom: obstacle.y + pterodactylSprite.height - 8,
      });
    }

    return obstacle.cacti.some((cactus) =>
      overlaps(dino, {
        left: obstacle.x + cactus.x + 3,
        right: obstacle.x + cactus.x + cactus.width - 3,
        top: groundY - cactus.height + 4,
        bottom: groundY,
      }),
    );
  });
}

function restartGame() {
  score = 0;
  scoreFlashTimer = 0;
  jumpHeight = 0;
  verticalSpeed = 0;
  groundOffset = 0;
  distanceUntilObstacle = canvas.width;
  obstacles.length = 0;
  runFrame = 0;
  runFrameTime = 0;
  keys.clear();
  previousTime = performance.now();
  started = true;
  gameOver = false;
}

function startGame() {
  started = true;
  previousTime = performance.now();
}

window.addEventListener("keydown", (event) => {
  if ([" ", "ArrowUp", "ArrowDown", "Enter"].includes(event.key)) {
    event.preventDefault();
  }

  if (gameOver) {
    if (
      [" ", "ArrowUp", "Enter"].includes(event.key) &&
      !event.repeat &&
      performance.now() >= restartAvailableAt
    ) {
      restartGame();
    }
    return;
  }

  if (!started) {
    if (event.key === " " && !event.repeat) {
      startGame();
    }
    return;
  }

  keys.add(event.key);

  if (
    (event.key === " " || event.key === "ArrowUp") &&
    jumpHeight === 0 &&
    !event.repeat
  ) {
    verticalSpeed = jumpSpeed;
  }
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key);
});

canvas.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  if (gameOver) {
    if (performance.now() >= restartAvailableAt) {
      restartGame();
    }
    return;
  }
  if (!started) {
    startGame();
  }
  if (jumpHeight === 0) {
    verticalSpeed = jumpSpeed;
  }
});

function gameLoop(currentTime) {
  const deltaTime = Math.min((currentTime - previousTime) / 1000, 0.05);
  previousTime = currentTime;
  if (started && !gameOver) {
    const speed = Math.min(groundSpeed + score * 0.3, 300);
    const distanceTravelled = speed * deltaTime;
    const previousHundred = Math.floor(score / 100);
    score = Math.min(99999, score + distanceTravelled / 18);
    if (Math.floor(score / 100) > previousHundred) {
      scoreFlashTimer = 0.6;
    }
    scoreFlashTimer = Math.max(0, scoreFlashTimer - deltaTime);
    groundOffset = (groundOffset + distanceTravelled) % groundSource.width;

    const currentScore = Math.floor(score);
    if (currentScore > highScore) {
      highScore = currentScore;
      localStorage.setItem(highScoreKey, String(highScore));
    }

    for (const cloud of clouds) {
      cloud.x -= cloudSpeed * deltaTime;
      if (cloud.x < -cloudSource.width) {
        cloud.x = canvas.width + Math.random() * 160;
        cloud.y = 22 + Math.random() * 50;
      }
    }

    distanceUntilObstacle -= distanceTravelled;
    if (distanceUntilObstacle <= 0) {
      const obstacle = createObstacle(speed);
      obstacles.push(obstacle);
      distanceUntilObstacle = obstacle.width + (obstacle.nextGap ?? 140 + speed * 0.35);
    }

    for (let index = obstacles.length - 1; index >= 0; index--) {
      const obstacle = obstacles[index];
      obstacle.x -= distanceTravelled;
      if (obstacle.kind === "pterodactyl") {
        obstacle.frameTime += deltaTime;
        if (obstacle.frameTime >= 0.12) {
          obstacle.frame = 1 - obstacle.frame;
          obstacle.frameTime %= 0.12;
        }
      }
      if (obstacle.x + obstacle.width < 0) {
        obstacles.splice(index, 1);
      }
    }

    if (verticalSpeed > 0 || jumpHeight > 0) {
      verticalSpeed -= gravity * (keys.has("ArrowDown") ? 3 : 1) * deltaTime;
      jumpHeight += verticalSpeed * deltaTime;
      if (jumpHeight <= 0) {
        jumpHeight = 0;
        verticalSpeed = 0;
      }
    }

    if (jumpHeight === 0) {
      runFrameTime += deltaTime;
      if (runFrameTime >= 0.1) {
        runFrame = 1 - runFrame;
        runFrameTime %= 0.1;
      }
    }

    const isDucking = keys.has("ArrowDown") && jumpHeight === 0;
    if (hasCollision(isDucking)) {
      gameOver = true;
      restartAvailableAt = currentTime + 800;
    }
  }

  const isDucking = !gameOver && keys.has("ArrowDown") && jumpHeight === 0;
  const isNight = Math.floor(score / 700) % 2 === 1;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = isNight ? "#000000" : "#f7f7f7";
  context.fillRect(0, 0, canvas.width, canvas.height);

  if (sprite.complete && sprite.naturalWidth > 0) {
    context.filter = isNight ? "brightness(0) invert(1)" : "none";
    if (isNight) {
      for (const star of stars) {
        context.drawImage(
          sprite,
          starSprite.x,
          star.sourceY,
          starSprite.size,
          starSprite.size,
          star.x,
          star.y,
          starSprite.size,
          starSprite.size,
        );
      }
      context.drawImage(
        sprite,
        moonSprite.x,
        moonSprite.y,
        moonSprite.width,
        moonSprite.height,
        canvas.width - 58,
        22,
        moonSprite.width,
        moonSprite.height,
      );
    }

    for (const cloud of clouds) {
      context.drawImage(
        sprite,
        cloudSource.x,
        cloudSource.y,
        cloudSource.width,
        cloudSource.height,
        cloud.x,
        cloud.y,
        cloudSource.width,
        cloudSource.height,
      );
    }

    for (const x of [-groundOffset, groundSource.width - groundOffset]) {
      context.drawImage(
        sprite,
        groundSource.x,
        groundSource.y,
        groundSource.width,
        groundSource.height,
        x,
        groundY - 6,
        groundSource.width,
        groundSource.height,
      );
    }

    for (const obstacle of obstacles) {
      if (obstacle.kind === "pterodactyl") {
        context.drawImage(
          sprite,
          pterodactylSprite.x + obstacle.frame * pterodactylSprite.width,
          2,
          pterodactylSprite.width,
          pterodactylSprite.height,
          obstacle.x,
          obstacle.y,
          pterodactylSprite.width,
          pterodactylSprite.height,
        );
      } else {
        for (const cactus of obstacle.cacti) {
          context.drawImage(
            sprite,
            cactus.sourceX,
            2,
            cactus.width,
            cactus.height,
            obstacle.x + cactus.x,
            groundY - cactus.height,
            cactus.width,
            cactus.height,
          );
        }
      }
    }

    const sourceX = gameOver
      ? spriteX + 220
      : !started
        ? spriteX + 44
        : isDucking
          ? spriteX + (runFrame ? 323 : 264)
          : spriteX + (jumpHeight > 0 ? 0 : runFrame ? 132 : 88);
    const width = isDucking ? duckWidth : dinoWidth;
    const height = dinoHeight;
    context.drawImage(
      sprite,
      sourceX,
      2,
      width,
      dinoHeight,
      dinoX,
      groundY - dinoHeight - jumpHeight,
      width,
      height,
    );

    if (gameOver) {
      context.fillStyle = isNight ? "#f7f7f7" : "#535353";
      context.font = "14px monospace";
      context.textAlign = "center";
      context.fillText("GAME OVER", canvas.width / 2, 60);
      context.globalAlpha = currentTime >= restartAvailableAt ? 1 : 0.5;
      context.drawImage(
        sprite,
        restartSprite.x,
        restartSprite.y,
        restartSprite.width,
        restartSprite.height,
        (canvas.width - restartSprite.width) / 2,
        72,
        restartSprite.width,
        restartSprite.height,
      );
      context.globalAlpha = 1;
    }
    context.filter = "none";
  }

  context.fillStyle = isNight ? "#f7f7f7" : "#535353";
  context.font = "10px monospace";
  context.textAlign = "right";
  context.fillText(`HI ${String(highScore).padStart(5, "0")}`, canvas.width - 88, 15);
  if (scoreFlashTimer === 0 || Math.floor(currentTime / 100) % 2 === 0) {
    context.fillText(String(Math.floor(score)).padStart(5, "0"), canvas.width - 8, 15);
  }
  if (!started && !gameOver) {
    context.textAlign = "center";
    context.font = "12px monospace";
    context.fillText("PRESS SPACE", canvas.width / 2, 60);
  }

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
