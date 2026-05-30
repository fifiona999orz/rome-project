let img;
let revealLayer;

let targets = [];
let revealQueue = [];

let clickCount = 0;
let maxClicks = 4;

let imageX, imageY, imageW, imageH;

let pointsPerFrame = 1200;

function preload() {
  img = loadImage("colodot.png");
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);

  setupImage();

  revealLayer = createGraphics(width, height);
  revealLayer.pixelDensity(1);
  revealLayer.clear();

  createTargets();

  background(0);
}

function draw() {
  background(0);

  image(revealLayer, 0, 0);

  drawRevealQueue();
}

function setupImage() {
  let scaleFactor = min(
    width * 0.82 / img.width,
    height * 0.68 / img.height
  );

  imageW = img.width * scaleFactor;
  imageH = img.height * scaleFactor;

  imageX = width / 2 - imageW / 2;
  imageY = height / 2 - imageH / 2;
}

function createTargets() {
  targets = [];

  let step = 3;

  for (let y = 0; y < img.height; y += step) {
    for (let x = 0; x < img.width; x += step) {
      let c = img.get(floor(x), floor(y));

      if (brightness(c) > 25) {
        let px = map(x, 0, img.width, imageX, imageX + imageW);
        let py = map(y, 0, img.height, imageY, imageY + imageH);

        targets.push({
          x: px,
          y: py,
          r: random(0.8, 1.8)
        });
      }
    }
  }

  targets.sort((a, b) => b.y - a.y);
}

function mousePressed() {
  if (clickCount >= maxClicks) return;

  let startIndex = floor((clickCount / maxClicks) * targets.length);
  let endIndex = floor(((clickCount + 1) / maxClicks) * targets.length);

  let batch = [];

  for (let i = startIndex; i < endIndex; i++) {
    let t = targets[i];

    batch.push({
      x: t.x,
      y: t.y,

      sx: t.x + random(-35, 35),
      sy: height + random(30, 180),

      progress: 0,
      speed: random(0.035, 0.085),

      r: t.r,
      alpha: random(150, 235)
    });
  }

  shuffle(batch, true);
  revealQueue = revealQueue.concat(batch);

  clickCount++;
}

function drawRevealQueue() {
  let amount = min(pointsPerFrame, revealQueue.length);

  noStroke();

  drawingContext.shadowColor = color(220, 185, 105, 120);
  drawingContext.shadowBlur = 3;

  for (let i = 0; i < amount; i++) {
    let p = revealQueue[i];

    p.progress += p.speed;

    let eased = 1 - pow(1 - constrain(p.progress, 0, 1), 3);

    let currentX = lerp(p.sx, p.x, eased);
    let currentY = lerp(p.sy, p.y, eased);

    fill(220, 185, 105, p.alpha);
    circle(currentX, currentY, p.r);

    if (p.progress >= 1) {
      revealLayer.noStroke();
      revealLayer.drawingContext.shadowColor = "rgba(220,185,105,0.45)";
      revealLayer.drawingContext.shadowBlur = 2;

      revealLayer.fill(220, 185, 105, p.alpha);
      revealLayer.circle(
        p.x + random(-0.45, 0.45),
        p.y + random(-0.45, 0.45),
        p.r
      );

      revealQueue.splice(i, 1);
      i--;
      amount--;
    }
  }

  drawingContext.shadowBlur = 0;
  revealLayer.drawingContext.shadowBlur = 0;
}


function windowResized() {
  resizeCanvas(windowWidth, windowHeight);

  revealLayer = createGraphics(width, height);
  revealLayer.pixelDensity(1);
  revealLayer.clear();

  clickCount = 0;
  revealQueue = [];

  setupImage();
  createTargets();
}