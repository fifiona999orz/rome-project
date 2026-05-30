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

  noCursor();
}

function draw() {

  background(0);

  image(revealLayer, 0, 0);

  drawRevealQueue();

  drawCustomCursor();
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

        let px = map(
          x,
          0,
          img.width,
          imageX,
          imageX + imageW
        );

        let py = map(
          y,
          0,
          img.height,
          imageY,
          imageY + imageH
        );

        targets.push({
          x: px,
          y: py,
          r: random(0.8, 1.8)
        });
      }
    }
  }

  // 从下往上 reveal
  targets.sort((a, b) => b.y - a.y);
}

function mousePressed() {

  if (clickCount >= maxClicks) return;

  let startIndex = floor(
    (clickCount / maxClicks) * targets.length
  );

  let endIndex = floor(
    ((clickCount + 1) / maxClicks) * targets.length
  );

  let batch = [];

  for (let i = startIndex; i < endIndex; i++) {

    let t = targets[i];

    batch.push({

      x: t.x,
      y: t.y,

      sx: t.x + random(-35, 35),

      sy: height + random(30, 180),

      progress: 0,

      // 更慢
      speed: random(0.018, 0.045),

      r: t.r,

      alpha: random(150, 235)
    });
  }

  shuffle(batch, true);

  revealQueue = revealQueue.concat(batch);

  clickCount++;
}

function drawRevealQueue() {

  let amount = min(
    pointsPerFrame,
    revealQueue.length
  );

  noStroke();

  drawingContext.shadowColor =
    "rgba(220,185,105,0.6)";

  drawingContext.shadowBlur = 3;

  for (let i = 0; i < amount; i++) {

    let p = revealQueue[i];

    p.progress += p.speed;

    let eased =
      1 -
      pow(
        1 - constrain(p.progress, 0, 1),
        3
      );

    let currentX = lerp(
      p.sx,
      p.x,
      eased
    );

    let currentY = lerp(
      p.sy,
      p.y,
      eased
    );

    fill(
      220,
      185,
      105,
      p.alpha
    );

    circle(
      currentX,
      currentY,
      p.r
    );

    if (p.progress >= 1) {

      revealLayer.noStroke();

      revealLayer.drawingContext.shadowColor =
        "rgba(220,185,105,0.45)";

      revealLayer.drawingContext.shadowBlur = 2;

      revealLayer.fill(
        220,
        185,
        105,
        p.alpha
      );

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

function drawCustomCursor() {

  push();

  translate(mouseX, mouseY);

  // cursor size
  scale(0.72);

  // softer glow
  drawingContext.shadowColor =
    "rgba(220,185,105,0.45)";

  drawingContext.shadowBlur = 10;

  // black outline
  stroke(0, 180);

  strokeWeight(1.4);

  // cursor color
  fill(220, 185, 105);

  // cursor arrow
  beginShape();

  vertex(0, 0);
  vertex(0, 34);
  vertex(10, 25);
  vertex(18, 42);
  vertex(25, 38);
  vertex(17, 21);
  vertex(32, 21);

  endShape(CLOSE);

  drawingContext.shadowBlur = 0;

  // click text
  if (clickCount < maxClicks) {

    noStroke();

    fill(
      220,
      185,
      105,
      150
    );

    textSize(16);

    textAlign(LEFT, CENTER);

    text(
      "click",
      36,
      12
    );
  }

  pop();
}

function windowResized() {

  resizeCanvas(
    windowWidth,
    windowHeight
  );

  revealLayer = createGraphics(
    width,
    height
  );

  revealLayer.pixelDensity(1);

  revealLayer.clear();

  clickCount = 0;

  revealQueue = [];

  setupImage();

  createTargets();
}