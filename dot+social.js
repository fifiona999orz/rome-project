let img, bgImg;
let revealLayer;

let targets = [];
let revealQueue = [];

let clickCount = 0;
let maxClicks = 4;

let stage = "reveal";
// reveal → readyToSearch → search → feed → treasure → nextScene

let imageX, imageY, imageW, imageH;
let pointsPerFrame = 1400;

let searchBar, keyword;
let isDragging = false;

let postImgs = [];
let cards = [];
let scrollY = 0;

function preload() {
  img = loadImage("colodot.png");
  bgImg = loadImage("colodot.png");

  for (let i = 1; i <= 9; i++) {
    postImgs.push(loadImage("book" + i + ".PNG"));
  }
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  noCursor();

  setupImage();

  revealLayer = createGraphics(width, height);
  revealLayer.pixelDensity(1);
  revealLayer.clear();

  createTargets();

  setupLayout();
  createCards();

  background(0);
}

function draw() {
  background(0);

  if (stage === "reveal" || stage === "readyToSearch") {
    image(revealLayer, 0, 0);
    drawRevealQueue();

    if (clickCount < maxClicks) {
      drawClickHint();
      drawCursor();
      return;
    }

    if (clickCount >= maxClicks && revealQueue.length === 0) {
      stage = "readyToSearch";
      drawEnterSearchHint();
    }

    drawCursor();
    return;
  }

  if (stage === "search" || stage === "feed") {
    drawBackground();
    drawSearchScene();
  }

  if (stage === "feed") {
    drawFeed();
  }

  if (stage === "treasure") {
    drawBackground();
    drawTreasureHint();
  }

  if (stage === "nextScene") {
    drawBackground();
    drawNextScenePlaceholder();
  }

  drawCursor();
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
  if (stage === "reveal") {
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
        speed: random(0.018, 0.045),
        r: t.r,
        alpha: random(150, 235)
      });
    }

    shuffle(batch, true);
    revealQueue = revealQueue.concat(batch);

    clickCount++;
    return;
  }

  if (stage === "readyToSearch") {
    stage = "search";
    return;
  }

  if (stage === "search") {
    if (
      mouseX > keyword.x &&
      mouseX < keyword.x + keyword.w &&
      mouseY > keyword.y &&
      mouseY < keyword.y + keyword.h
    ) {
      isDragging = true;
    }
    return;
  }

  if (stage === "treasure") {
    stage = "nextScene";
    return;
  }
}

function drawRevealQueue() {
  let amount = min(pointsPerFrame, revealQueue.length);

  noStroke();

  drawingContext.shadowColor = "rgba(220,185,105,0.6)";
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

      revealLayer.drawingContext.shadowColor =
        "rgba(220,185,105,0.45)";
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

function drawClickHint() {
  fill(220, 185, 105, 145);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(16);
  text("click", width / 2, height - 70);
}

function drawEnterSearchHint() {
  fill(220, 185, 105, 165);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(16);
  text("click to search", width / 2, height - 70);
}

function setupLayout() {
  searchBar = {
    x: width / 2 - 390,
    y: 58,
    w: 780,
    h: 58
  };

  keyword = {
    x: width / 2 - 345,
    y: 145,
    w: 690,
    h: 56,
    ox: width / 2 - 345,
    oy: 145
  };
}

function drawBackground() {
  let s = min(width * 0.88 / bgImg.width, height * 0.76 / bgImg.height);
  let w = bgImg.width * s;
  let h = bgImg.height * s;
  let x = width / 2 - w / 2;
  let y = height / 2 - h / 2 + 55;

  tint(255, 235);
  image(bgImg, x, y, w, h);
  noTint();
}

function drawSearchScene() {
  fill(8, 8, 8, 210);
  stroke(220, 185, 105, 70);
  strokeWeight(1.2);
  rect(searchBar.x, searchBar.y, searchBar.w, searchBar.h, 32);

  noStroke();
  textAlign(LEFT, CENTER);
  textSize(19);

  if (stage === "search") {
    fill(220, 185, 105, 170);
    text("🔍 search", searchBar.x + 34, searchBar.y + searchBar.h / 2);

    drawKeyword();
    drawDragHint();
  }

  if (stage === "feed") {
    fill(220, 185, 105, 230);
    text("🔍", searchBar.x + 34, searchBar.y + searchBar.h / 2);

    fill(220, 185, 105, 220);
    text(
      "罗马斗兽场历史书  (Colosseum History Textbook)",
      searchBar.x + 82,
      searchBar.y + searchBar.h / 2
    );
  }
}

function drawKeyword() {
  fill(14, 14, 14, 232);
  stroke(220, 185, 105, 95);
  strokeWeight(1.1);
  rect(keyword.x, keyword.y, keyword.w, keyword.h, 30);

  noStroke();
  fill(235, 205, 140, 230);
  textAlign(CENTER, CENTER);
  textSize(18);
  text(
    "罗马斗兽场历史书  (Colosseum History Textbook)",
    keyword.x + keyword.w / 2,
    keyword.y + keyword.h / 2
  );
}

function drawDragHint() {
  let a = map(sin(frameCount * 0.045), -1, 1, 75, 160);

  fill(220, 185, 105, a);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(14);
  text("drag into search bar", width / 2, keyword.y + 90);
}

function mouseDragged() {
  if (isDragging) {
    keyword.x = mouseX - keyword.w / 2;
    keyword.y = mouseY - keyword.h / 2;
  }
}

function mouseReleased() {
  if (!isDragging) return;

  isDragging = false;

  let cx = keyword.x + keyword.w / 2;
  let cy = keyword.y + keyword.h / 2;

  if (
    cx > searchBar.x &&
    cx < searchBar.x + searchBar.w &&
    cy > searchBar.y &&
    cy < searchBar.y + searchBar.h
  ) {
    stage = "feed";
  } else {
    keyword.x = keyword.ox;
    keyword.y = keyword.oy;
  }
}

function createCards() {
  let data = [
    { img: 0, title: "我在罗马斗兽场留下了一本历史书", like: "10W+", save: "10W+", comment: "6855" },
    { img: 1, title: "书本里的世界终将会照进现实", like: "147", save: "62", comment: "5" },
    { img: 2, title: "放了一本历史书在罗马！地球 online 接力", like: "106", save: "59", comment: "33" },
    { img: 3, title: "罗马｜两千年前罗马就在眼前", like: "44", save: "5", comment: "2" },
    { img: 4, title: "罗马斗兽场历史书接力！2026.5.14 最新位置", like: "47", save: "22", comment: "18" },
    { img: 5, title: "罗马斗兽场接力成功 4.14", like: "8", save: "4", comment: "1" },
    { img: 6, title: "🇮🇹 4.18 罗马斗兽场地球 online 接力成功！", like: "79", save: "26", comment: "33" },
    { img: 7, title: "地球 Online：罗马斗兽场任务完成👍", like: "30", save: "7", comment: "8" },
    { img: 8, title: "来到意大利的第一个触动", like: "39", save: "9", comment: "4" }
  ];

  cards = [];

  let cardW = 250;
  let cardH = 455;

  let layout = [
    { x: 0.08, y: 0 },
    { x: 0.58, y: 330 },
    { x: 0.28, y: 660 },
    { x: 0.66, y: 990 },
    { x: 0.12, y: 1320 },
    { x: 0.50, y: 1650 },
    { x: 0.22, y: 1980 },
    { x: 0.62, y: 2310 },
    { x: 0.36, y: 2640 }
  ];

  for (let i = 0; i < data.length; i++) {
    cards.push({
      ...data[i],
      x: width * layout[i].x,
      y: height + layout[i].y,
      w: cardW,
      h: cardH
    });
  }
}

function drawFeed() {
  scrollY += 3.45;

  for (let c of cards) {
    let y = c.y - scrollY;

    if (y < -500 || y > height + 120) continue;

    push();
    translate(c.x, y);

    fill(8, 8, 8, 225);
    stroke(220, 185, 105, 44);
    strokeWeight(1);
    rect(0, 0, c.w, c.h, 18);

    drawPostImage(postImgs[c.img], 12, 12, c.w - 24, 330);

    noStroke();
    fill(235, 215, 170, 225);
    textAlign(LEFT, TOP);
    textSize(14);
    text(c.title, 16, 358, c.w - 32, 42);

    drawStats(16, 414, c);

    pop();
  }

  let lastCard = cards[cards.length - 1];

  if (scrollY > lastCard.y + lastCard.h + 260) {
    stage = "treasure";
  }
}

function drawPostImage(img, x, y, w, h) {
  let cropTop = 330;
  let cropBottom = 640;

  let sx = 0;
  let sy = cropTop;
  let sw = img.width;
  let sh = img.height - cropTop - cropBottom;

  sh = max(sh, img.height * 0.42);

  let sourceRatio = sw / sh;
  let targetRatio = w / h;

  if (sourceRatio > targetRatio) {
    let newW = sh * targetRatio;
    sx = (sw - newW) / 2;
    sw = newW;
  } else {
    let newH = sw / targetRatio;
    sy = cropTop + (sh - newH) / 2;
    sh = newH;
  }

  image(img, x, y, w, h, sx, sy, sw, sh);
}

function drawStats(x, y, c) {
  fill(235, 215, 170, 145);
  textSize(13);
  textAlign(LEFT, CENTER);

  text("♡ " + c.like, x, y);
  text("☆ " + c.save, x + 78, y);

  noFill();
  stroke(235, 215, 170, 135);
  strokeWeight(1.35);
  ellipse(x + 160, y, 17, 13);
  line(x + 165, y + 4, x + 170, y + 9);

  noStroke();
  fill(235, 215, 170, 145);
  text(c.comment, x + 181, y);
}

function drawTreasureHint() {
  let pulse = map(sin(frameCount * 0.06), -1, 1, 0.75, 1.15);
  let alpha = map(sin(frameCount * 0.06), -1, 1, 90, 215);

  push();
  translate(width / 2, height / 2 + 40);

  drawingContext.shadowColor = "rgba(220,185,105,0.65)";
  drawingContext.shadowBlur = 18;

  noFill();
  stroke(220, 185, 105, alpha);
  strokeWeight(1.6);
  circle(0, 0, 46 * pulse);

  fill(220, 185, 105, alpha);
  noStroke();
  circle(0, 0, 8);

  drawingContext.shadowBlur = 0;

  fill(220, 185, 105, 180);
  textAlign(CENTER, CENTER);
  textSize(15);
  text("click here to uncover the next trace", 0, 58);

  fill(220, 185, 105, 105);
  textSize(12);
  text("camera · textbook · plastic bag", 0, 82);

  pop();
}

function drawNextScenePlaceholder() {
  fill(220, 185, 105, 150);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(16);
  text("next scene starts here", width / 2, height / 2 + 150);
}

function drawCursor() {
  push();

  translate(mouseX, mouseY);
  scale(0.72);

  drawingContext.shadowColor = "rgba(220,185,105,0.45)";
  drawingContext.shadowBlur = 10;

  stroke(0, 180);
  strokeWeight(1.4);
  fill(220, 185, 105);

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

  pop();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);

  setupImage();

  revealLayer = createGraphics(width, height);
  revealLayer.pixelDensity(1);
  revealLayer.clear();

  createTargets();

  setupLayout();
  createCards();

  clickCount = 0;
  revealQueue = [];
  stage = "reveal";
  scrollY = 0;
}