let img, bgImg;
let revealLayer;

let visitedObjects = {
  camera: false,
  book: false,
  bag: false
};

let notePage = 0;

let targets = [];
let revealQueue = [];

let clickCount = 0;
let maxClicks = 4;


let stage = "reveal";
// reveal → readyToSearch → search → feed → treasure → objectsOverview → objectsZoomed → archive

let imageX, imageY, imageW, imageH;
let pointsPerFrame = 1400;

let searchBar, keyword;
let isDragging = false;

let postImgs = [];
let cards = [];
let scrollY = 0;

// third scene
let cameraImg, cameraClean, cameraPhoto, bagImg, bookImg;
let bookVideo;
let isBookVideoPlaying = false;

let bagBaseImg;
let bagDetailImgs = [];
let bagHotspots = [];
let bagLayerCounter = 0;

let photos = [];
let currentPhotoIndex = 0;

let handsfree;
let isGestureOn = false;
let lastSwitchTime = 0;
let switchInterval = 2500;

let activeObject = null;
let zoomProgress = 0;
let objects = {};

let scene1Sound;
let scene2Sound;
let scene3Sound;

let currentMusicState = "";
let audioStarted = false;

let currentSection = 1;
let navigationUnlocked = false;


function preload() {
  img = loadImage("colodot.png");
  bgImg = loadImage("colodot.png");

  for (let i = 1; i <= 9; i++) {
    postImgs.push(loadImage("book" + i + ".PNG"));
  }

  cameraImg = loadImage("camera.png");
  cameraPhoto = loadImage("camera1.PNG");
  bagImg = loadImage("plasticbag.png");
  bookImg = loadImage("historytextbook.png");

  photos[0] = loadImage("photo1.PNG");
  photos[1] = loadImage("photo2.PNG");
  photos[2] = loadImage("photo3.PNG");
  photos[3] = loadImage("photo4.PNG");
  photos[4] = loadImage("photo5.PNG");
  photos[5] = loadImage("photo6.JPG");

  bagBaseImg = loadImage("bag1.jpg");
  bagDetailImgs[0] = loadImage("bag2.jpg");
  bagDetailImgs[1] = loadImage("bag3.jpg");
  bagDetailImgs[2] = loadImage("bag4.jpg");
  bagDetailImgs[3] = loadImage("bag5.jpg");
  bagDetailImgs[4] = loadImage("bag6.jpg");
  bagDetailImgs[5] = loadImage("bag7.jpg");
  bagDetailImgs[6] = loadImage("bag8.JPG");
  bagDetailImgs[7] = loadImage("bag9.PNG");
  bagDetailImgs[8] = loadImage("bag10.jpg");

  scene1Sound = loadSound("scene1.mp3");
  scene2Sound = loadSound("scene2.mp3");
  scene3Sound = loadSound("scene3.mp3");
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

  cameraClean = removeWhiteBackground(cameraImg);
  setupObjects();
  setupBagHotspots();

  if (typeof Handsfree !== "undefined") {
    handsfree = new Handsfree({
      showDebug: false,
      hands: true,
      maxNumHands: 2
    });
    handsfree.start();
  }

  bookVideo = createVideo("bookvideo.mp4");
  bookVideo.hide();
  bookVideo.volume(1);
  bookVideo.pause();

  background(0);

  createRomanNavHTML();
}

function draw() {
  background(0);
  updateBackgroundMusic();

  if (stage === "reveal" || stage === "readyToSearch") {
    currentSection = 1;
    image(revealLayer, 0, 0);
    drawRevealQueue();

    if (clickCount < maxClicks) {
      drawClickHint();
      drawRomanNavigation();
      drawCursor();
      return;
    }

    if (clickCount >= maxClicks && revealQueue.length === 0) {
      stage = "readyToSearch";
      drawEnterSearchHint();
    }

    drawRomanNavigation();
    drawCursor();
    return;
  }

  if (stage === "search" || stage === "feed") {
    currentSection = 2;
    drawSearchBackground();
    drawSearchScene();

    if (stage === "feed") {
      drawFeed();
    }

    drawRomanNavigation();
    drawCursor();
    return;
  }

  if (stage === "treasure") {
    currentSection = 3;
    drawColosseumBackground(false);
    drawTreasureHint();

    drawRomanNavigation();
    drawCursor();
    return;
  }

  if (stage === "curatorialNote") {
    currentSection = 4;
    navigationUnlocked = true;

    drawColosseumBackground(false);
    drawCuratorialCard();

    drawRomanNavigation();
    drawCursor();
    return;
  }

  if (stage === "objectsOverview" || stage === "objectsZoomed" || activeObject) {
    currentSection = 3;
    drawColosseumBackground(true);

    if (stage === "objectsOverview") {
      drawIntroHint();
    }

    if (stage === "objectsZoomed") {
      drawObjectsLayer();

      if (allObjectsVisited()) {
        drawCuratorialButton();
      }
    }

    if (activeObject) {
      drawArchiveOverlay(activeObject);
    }

    drawRomanNavigation();
    drawCursor();
    return;
  }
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
  if (!audioStarted) {
    userStartAudio();

    if (getAudioContext().state !== "running") {
      getAudioContext().resume();
    }

    audioStarted = true;
  }

   if (handleRomanNavigationClick()) {
    return;
  }

   if (stage === "curatorialNote") {
    handleCuratorialClick();
    return;
  }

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
    stage = "objectsOverview";
    return;
  }

  if (activeObject === "bag") {
    handleBagClick();
    return;
  }

  if (activeObject === "book") {
    if (handleBookVideoClick()) return;
  }

  if (activeObject) {
    if (
      mouseX < width * 0.15 ||
      mouseX > width * 0.85 ||
      mouseY < height * 0.12 ||
      mouseY > height * 0.88
    ) {
      let wasBook = activeObject === "book";
  
      activeObject = null;
  
      if (bookVideo) {
        bookVideo.pause();
      }
  
      isBookVideoPlaying = false;
  
      if (wasBook) {
        if (scene3Sound && !scene3Sound.isPlaying()) {
          scene3Sound.loop();
          scene3Sound.setVolume(0.45);
        }
      
        currentMusicState = "scene3";
      }
    }
  
    return;
  }

  if (stage === "objectsOverview") {
    stage = "objectsZoomed";
    return;
  }

  if (stage === "objectsZoomed") {
    if (hitObject(objects.camera)) {
      activeObject = "camera";
      visitedObjects.camera = true;
    } else if (hitObject(objects.book)) {
      activeObject = "book";
      visitedObjects.book = true;
    } else if (hitObject(objects.bag)) {
      activeObject = "bag";
      visitedObjects.bag = true;
    } else if (allObjectsVisited() && hitCuratorialButton()) {
      stage = "curatorialNote";
      navigationUnlocked = true;
      updateRomanNavHTML();
    }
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

function drawSearchBackground() {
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
  let alpha = map(sin(frameCount * 0.06), -1, 1, 95, 225);

  push();
  translate(width / 2, height / 2 + 20);

  drawingContext.shadowColor = "rgba(220,185,105,0.75)";
  drawingContext.shadowBlur = 22;

  noFill();
  stroke(220, 185, 105, alpha);
  strokeWeight(1.7);
  circle(0, 0, 48 * pulse);

  fill(220, 185, 105, alpha);
  noStroke();
  circle(0, 0, 8);

  drawingContext.shadowBlur = 0;

  drawOutlinedText("click here to discover more", 0, 60, 16);

  pop();
}

function drawOutlinedText(str, x, y, size) {
  textAlign(CENTER, CENTER);
  textSize(size);

  stroke(0, 220);
  strokeWeight(4);
  fill(220, 185, 105, 210);
  text(str, x, y);

  noStroke();
  fill(220, 185, 105, 220);
  text(str, x, y);
}

function drawColosseumBackground(allowZoom) {
  let targetZoom = allowZoom && (stage === "objectsZoomed" || activeObject) ? 1 : 0;
  zoomProgress = lerp(zoomProgress, targetZoom, 0.055);

  let s = min(width * 0.9 / bgImg.width, height * 0.76 / bgImg.height);
  let zoom = lerp(1, 1.35, zoomProgress);

  let w = bgImg.width * s * zoom;
  let h = bgImg.height * s * zoom;
  let x = width / 2 - w / 2;
  let y = height / 2 - h / 2 + lerp(30, -20, zoomProgress);

  tint(255, lerp(245, 135, zoomProgress));
  image(bgImg, x, y, w, h);
  noTint();
}

function setupObjects() {
  let camRatio = cameraImg.height / cameraImg.width;

  let camW = 260;
  let camH = camW * camRatio;

  objects = {
    camera: { x: width * 0.25, y: height * 0.50, w: camW, h: camH, label: "camera" },
    book: { x: width * 0.53, y: height * 0.50, w: 150, h: 235, label: "history book" },
    bag: { x: width * 0.75, y: height * 0.51, w: 165, h: 225, label: "plastic bag" }
  };
}

function drawIntroHint() {
  drawOutlinedText("click to zoom into the archive", width / 2, height - 70, 16);
}

function drawObjectsLayer() {
  drawObjectGlow(objects.camera);
  drawObjectGlow(objects.book);
  drawObjectGlow(objects.bag);

  drawCameraObject(objects.camera);
  drawBookObject();
  drawBagObject();

  drawObjectLabel(objects.camera);
  drawObjectLabel(objects.book);
  drawObjectLabel(objects.bag);
}

function drawObjectGlow(o) {
  drawingContext.shadowColor = "rgba(220,185,105,0.48)";
  drawingContext.shadowBlur = 24;

  noFill();
  stroke(220, 185, 105, 70);
  strokeWeight(1.2);
  rect(o.x - o.w / 2 - 12, o.y - o.h / 2 - 12, o.w + 24, o.h + 24, 22);

  drawingContext.shadowBlur = 0;
}

function drawCameraObject(o) {
  push();
  translate(o.x, o.y);
  rotate(-0.03);
  imageMode(CENTER);

  let screenW = o.w * 0.525;
  let screenH = o.h * 0.61;
  let screenX = -o.w * 0.205;
  let screenY = o.h * 0.065;

  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(screenX - screenW / 2, screenY - screenH / 2, screenW, screenH);
  drawingContext.clip();

  drawImageCover(cameraPhoto, screenX, screenY, screenW, screenH);
  drawingContext.restore();

  tint(255, 245);
  image(cameraClean, 0, 0, o.w, o.h);
  noTint();

  pop();
}

function drawBookObject() {
  let o = objects.book;

  push();
  translate(o.x, o.y);
  rotate(0.045);
  imageMode(CENTER);

  tint(255, 238);
  image(bookImg, 0, 0, o.w, o.h);
  noTint();

  pop();
}

function drawBagObject() {
  let o = objects.bag;

  push();
  translate(o.x, o.y);
  rotate(-0.025);
  imageMode(CENTER);

  tint(255, 165);
  image(bagImg, 0, 0, o.w, o.h);
  noTint();

  pop();
}

function drawObjectLabel(o) {
  fill(235, 215, 170, 180);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(14);
  text(o.label, o.x, o.y + o.h / 2 + 34);
}

function hitObject(o) {
  return (
    mouseX > o.x - o.w / 2 &&
    mouseX < o.x + o.w / 2 &&
    mouseY > o.y - o.h / 2 &&
    mouseY < o.y + o.h / 2
  );
}

function drawArchiveOverlay(type) {
  if (type === "camera") {
    fill(0, 214);
  } else {
    fill(0, 255);
  }

  noStroke();
  rect(0, 0, width, height);

  fill(8, 8, 8, 240);
  stroke(220, 185, 105, 75);
  strokeWeight(1.2);

  if (type === "book") {
    rect(width * 0.31, height * 0.07, width * 0.38, height * 0.86, 28);
  }

  if (type === "camera") {
    rect(width * 0.15, height * 0.12, width * 0.7, height * 0.76, 28);
  }

  if (type === "camera") drawCameraArchive();
  if (type === "book") drawBookArchive();
  if (type === "bag") drawBagArchive();

  fill(220, 185, 105, 120);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(13);

  if (type === "book") {
    text("click outside to close", width / 2, height * 0.90);
  } else {
    text("click outside to close", width / 2, height * 0.84);
  }
}

function drawCameraArchive() {
  fill(235, 215, 170, 230);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(24);
  text("Camera Archive", width / 2, height * 0.19);

  updateCameraGestureSlideshow();

  let camRatio = cameraImg.height / cameraImg.width;
  let camW = width * 0.50;
  let camH = camW * camRatio;

  push();
  translate(width / 2, height / 2 + sin(frameCount * 0.03) * 5);
  drawGestureCameraObject({ x: 0, y: 0, w: camW, h: camH });
  pop();

  drawHandsGuide();
  drawCameraArchiveHint();
}

function updateCameraGestureSlideshow() {
  checkGesture();

  if (isGestureOn) {
    if (millis() - lastSwitchTime >= switchInterval) {
      currentPhotoIndex = (currentPhotoIndex + 1) % photos.length;
      lastSwitchTime = millis();
    }
  } else {
    lastSwitchTime = millis();
  }
}

function drawGestureCameraObject(o) {
  push();
  translate(o.x, o.y);
  imageMode(CENTER);

  let screenW = o.w * 0.525;
  let screenH = o.h * 0.61;
  let screenX = -o.w * 0.205;
  let screenY = o.h * 0.065;

  drawingContext.save();

  drawingContext.beginPath();
  drawingContext.roundRect(
    screenX - screenW / 2,
    screenY - screenH / 2,
    screenW,
    screenH,
    8
  );
  drawingContext.clip();

  let yOffset = currentPhotoIndex === 5 ? 0 : 20;

  drawImageCoverWithOffset(
    photos[currentPhotoIndex],
    screenX,
    screenY,
    screenW,
    screenH,
    yOffset
  );

  drawingContext.restore();

  tint(255, 245);
  image(cameraClean, 0, 0, o.w, o.h);
  noTint();

  pop();
}

function drawImageCoverWithOffset(img, cx, cy, w, h, yOffset) {
  if (!img) return;

  let scaleFactor = max(w / img.width, h / img.height);
  let drawW = img.width * scaleFactor;
  let drawH = img.height * scaleFactor;

  image(img, cx, cy + yOffset, drawW, drawH);
}

function checkGesture() {
  const hands = handsfree?.data?.hands;

  if (!hands?.multiHandLandmarks || hands.multiHandLandmarks.length < 2) {
    isGestureOn = false;
    return;
  }

  const hand0 = hands.multiHandLandmarks[0];
  const hand1 = hands.multiHandLandmarks[1];

  let maxDist = dist(hand0[8].x, hand0[8].y, hand0[7].x, hand0[7].y);
  let targetDistA = dist(hand0[8].x, hand0[8].y, hand1[4].x, hand1[4].y);
  let targetDistB = dist(hand0[4].x, hand0[4].y, hand1[8].x, hand1[8].y);

  if (targetDistA < maxDist * 3 && targetDistB < maxDist * 3) {
    if (!isGestureOn) lastSwitchTime = millis();
    isGestureOn = true;
  } else {
    isGestureOn = false;
  }
}

function drawCameraArchiveHint() {
  push();

  let boxX = width * 0.62;
  let boxY = height * 0.22;
  let boxW = 190;
  let boxH = 62;

  noStroke();
  fill(0, 135);
  rect(boxX, boxY, boxW, boxH, 14);

  fill(235, 215, 170, 230);
  textAlign(LEFT, CENTER);
  textSize(12.5);
  text("Hold the photo gesture", boxX + 16, boxY + 22);
  text("to browse the archive", boxX + 16, boxY + 42);

  pop();
}

function drawBookArchive() {
  fill(235, 215, 170, 230);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(24);
  text("Book Archive", width / 2, height * 0.12);

  let maxW = width * 0.42;
  let maxH = height * 0.72;

  let vw = bookVideo.elt.videoWidth || 720;
  let vh = bookVideo.elt.videoHeight || 1280;

  let scaleFactor = min(maxW / vw, maxH / vh);

  let videoW = vw * scaleFactor;
  let videoH = vh * scaleFactor;

  push();
  translate(width / 2, height / 2 + 15);
  imageMode(CENTER);
  image(bookVideo, 0, 0, videoW, videoH);

  if (!isBookVideoPlaying) {
    fill(0, 120);
    noStroke();
    circle(0, 0, 64);

    fill(235, 215, 170, 230);
    triangle(-9, -16, -9, 16, 19, 0);
  }

  pop();
}

function handleBookVideoClick() {
  let maxW = width * 0.36;
  let maxH = height * 0.62;

  let vw = bookVideo.elt.videoWidth || 720;
  let vh = bookVideo.elt.videoHeight || 1280;

  let scaleFactor = min(maxW / vw, maxH / vh);

  let videoW = vw * scaleFactor;
  let videoH = vh * scaleFactor;

  if (
    mouseX > width / 2 - videoW / 2 &&
    mouseX < width / 2 + videoW / 2 &&
    mouseY > height / 2 - videoH / 2 &&
    mouseY < height / 2 + videoH / 2
  ) {
    if (bookVideo.elt.paused) {
      // 视频开始播放：暂停 scene3 BGM
      if (scene3Sound && scene3Sound.isPlaying()) {
        scene3Sound.pause();
      }
    
      bookVideo.play();
      isBookVideoPlaying = true;
    
    } else {
      // 视频暂停：恢复 scene3 BGM
      bookVideo.pause();
      isBookVideoPlaying = false;
    
      if (scene3Sound && !scene3Sound.isPlaying()) {
        scene3Sound.loop();
        scene3Sound.setVolume(0.45);
      }
    
      currentMusicState = "scene3";
    }
    return true;
  }

  return false;
}

function drawBagArchive() {
  fill(235, 215, 170, 230);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(24);
  text("Plastic Bag Archive", width / 2, height * 0.19);

  let baseX = width * 0.50;
  let baseY = height * 0.52;

  let maxBaseW = width * 0.42;
  let maxBaseH = height * 0.58;

  let baseScale = min(maxBaseW / bagBaseImg.width, maxBaseH / bagBaseImg.height);

  let baseW = bagBaseImg.width * baseScale;
  let baseH = bagBaseImg.height * baseScale;

  push();
  imageMode(CENTER);
  image(bagBaseImg, baseX, baseY, baseW, baseH);
  pop();

  for (let h of bagHotspots) {
    drawBagHotspot(h, baseX, baseY, baseW, baseH);
  }

  let openedHotspots = bagHotspots
    .filter(h => h.open)
    .sort((a, b) => a.layer - b.layer);

  for (let h of openedHotspots) {
    push();
    imageMode(CENTER);
    image(h.img, h.popupX, h.popupY, h.popupW, h.popupH);
    pop();
  }
}

function handleBagClick() {
  let baseX = width * 0.50;
  let baseY = height * 0.52;

  let maxBaseW = width * 0.42;
  let maxBaseH = height * 0.58;

  let baseScale = min(maxBaseW / bagBaseImg.width, maxBaseH / bagBaseImg.height);

  let baseW = bagBaseImg.width * baseScale;
  let baseH = bagBaseImg.height * baseScale;

  for (let h of bagHotspots) {
    let px = baseX - baseW / 2 + h.x * baseW;
    let py = baseY - baseH / 2 + h.y * baseH;

    if (dist(mouseX, mouseY, px, py) < 26) {
      h.open = !h.open;

      if (h.open) {
        bagLayerCounter++;
        h.layer = bagLayerCounter;
      }

      return;
    }
  }

  if (
    mouseX < width * 0.15 ||
    mouseX > width * 0.85 ||
    mouseY < height * 0.12 ||
    mouseY > height * 0.88
  ) {
    activeObject = null;
  }
}

function setupBagHotspots() {
  bagHotspots = [
    { x: 0.55, y: 0.25, img: bagDetailImgs[0], popupX: width * 0.70, popupY: height * 0.30, popupW: 180, popupH: 260, open: false, layer: 0 },
    { x: 0.42, y: 0.38, img: bagDetailImgs[1], popupX: width * 0.72, popupY: height * 0.55, popupW: 180, popupH: 260, open: false, layer: 0 },
    { x: 0.62, y: 0.48, img: bagDetailImgs[2], popupX: width * 0.23, popupY: height * 0.28, popupW: 180, popupH: 260, open: false, layer: 0 },
    { x: 0.38, y: 0.62, img: bagDetailImgs[3], popupX: width * 0.22, popupY: height * 0.58, popupW: 180, popupH: 260, open: false, layer: 0 },
    { x: 0.67, y: 0.67, img: bagDetailImgs[4], popupX: width * 0.74, popupY: height * 0.78, popupW: 180, popupH: 260, open: false, layer: 0 },
    { x: 0.50, y: 0.78, img: bagDetailImgs[5], popupX: width * 0.32, popupY: height * 0.80, popupW: 180, popupH: 260, open: false, layer: 0 },
    { x: 0.25, y: 0.45, img: bagDetailImgs[6], popupX: width * 0.18, popupY: height * 0.42, popupW: 180, popupH: 260, open: false, layer: 0 },
    { x: 0.72, y: 0.34, img: bagDetailImgs[7], popupX: width * 0.80, popupY: height * 0.38, popupW: 180, popupH: 260, open: false, layer: 0 },
    { x: 0.48, y: 0.52, img: bagDetailImgs[8], popupX: width * 0.50, popupY: height * 0.82, popupW: 180, popupH: 260, open: false, layer: 0 }
  ];
}

function drawBagHotspot(h, baseX, baseY, baseW, baseH) {
  let px = baseX - baseW / 2 + h.x * baseW;
  let py = baseY - baseH / 2 + h.y * baseH;

  let d = dist(mouseX, mouseY, px, py);
  let isHover = d < 22;

  let innerR = isHover ? 12 : 8;
  let outerR = isHover ? 26 : 20;

  drawingContext.shadowColor = "rgba(235,215,170,0.95)";
  drawingContext.shadowBlur = isHover ? 28 : 18;

  noFill();
  stroke(235, 215, 170, h.open ? 240 : 180);
  strokeWeight(1.8);
  circle(px, py, outerR);

  noStroke();
  fill(255, 230, 150, h.open ? 255 : 220);
  circle(px, py, innerR);

  drawingContext.shadowBlur = 0;
}

function drawImageCover(img, cx, cy, w, h) {
  let imgRatio = img.width / img.height;
  let boxRatio = w / h;

  let drawW;
  let drawH;

  if (imgRatio > boxRatio) {
    drawH = h;
    drawW = h * imgRatio;
  } else {
    drawW = w;
    drawH = w / imgRatio;
  }

  image(img, cx, cy, drawW, drawH);
}

function removeWhiteBackground(img) {
  let pg = createGraphics(img.width, img.height);
  pg.pixelDensity(1);
  pg.image(img, 0, 0);
  pg.loadPixels();

  for (let i = 0; i < pg.pixels.length; i += 4) {
    let r = pg.pixels[i];
    let g = pg.pixels[i + 1];
    let b = pg.pixels[i + 2];

    if (r > 240 && g > 240 && b > 240) {
      pg.pixels[i + 3] = 0;
    }
  }

  pg.updatePixels();
  return pg;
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

function drawHandsGuide() {
  const hands = handsfree?.data?.hands;
  if (!hands?.multiHandLandmarks) return;

  stroke(0, 255, 0);
  strokeWeight(2);
  fill(255, 0, 0);

  hands.multiHandLandmarks.forEach((hand) => {
    hand.forEach((landmark) => {
      let x = width - landmark.x * width;
      let y = landmark.y * height;
      circle(x, y, 8);
    });

    drawFingerLine(hand, [0, 1, 2, 3, 4]);
    drawFingerLine(hand, [0, 5, 6, 7, 8]);
    drawFingerLine(hand, [0, 9, 10, 11, 12]);
    drawFingerLine(hand, [0, 13, 14, 15, 16]);
    drawFingerLine(hand, [0, 17, 18, 19, 20]);
  });
}

function drawFingerLine(hand, indexes) {
  noFill();
  beginShape();

  indexes.forEach((i) => {
    let x = width - hand[i].x * width;
    let y = hand[i].y * height;
    vertex(x, y);
  });

  endShape();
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
  setupObjects();
  setupBagHotspots();

  clickCount = 0;
  revealQueue = [];
  stage = "reveal";
  scrollY = 0;
  activeObject = null;
  zoomProgress = 0;
}

function updateBackgroundMusic() {
  if (!audioStarted) return;

  let target = "";

  if (stage === "reveal" || stage === "readyToSearch") {
    target = "scene1";
  } else if (
    stage === "search" ||
    stage === "feed" ||
    stage === "treasure"
  ) {
    target = "scene2";
  } else if (
    stage === "objectsOverview" ||
    stage === "objectsZoomed" ||
    stage === "curatorialNote" ||
    activeObject === "camera" ||
    activeObject === "book" ||
    activeObject === "bag"
  ) {
    target = "scene3";
  } else {
    target = "silent";
  }

  if (target === currentMusicState) return;

  stopAllSceneMusic();

  if (target === "scene1") {
    scene1Sound.setLoop(true);
    scene1Sound.setVolume(0.55);
    scene1Sound.play();
  }

  if (target === "scene2") {
    scene2Sound.setLoop(true);
    scene2Sound.setVolume(0.55);
    scene2Sound.play();
  }

  if (target === "scene3") {
    scene3Sound.setLoop(true);
    scene3Sound.setVolume(0.45);
    scene3Sound.play();
  }

  currentMusicState = target;
}

function allObjectsVisited() {
  return visitedObjects.camera && visitedObjects.book && visitedObjects.bag;
}

function drawCuratorialButton() {
  let x = width / 2;
  let y = height * 0.18;
  let w = 260;
  let h = 52;

  push();

  drawingContext.shadowColor = "rgba(220,185,105,0.45)";
  drawingContext.shadowBlur = 16;

  fill(8, 8, 8, 215);
  stroke(220, 185, 105, 120);
  strokeWeight(1.2);
  rect(x - w / 2, y - h / 2, w, h, 28);

  drawingContext.shadowBlur = 0;

  fill(220, 185, 105, 220);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(15);
  text("Note", x, y);

  pop();
}

function hitCuratorialButton() {
  let x = width / 2;
  let y = height * 0.18;
  let w = 260;
  let h = 52;

  return (
    mouseX > x - w / 2 &&
    mouseX < x + w / 2 &&
    mouseY > y - h / 2 &&
    mouseY < y + h / 2
  );
}

function drawCuratorialCard() {
  let cardW = min(width * 0.62, 760);
  let cardH = min(height * 0.68, 560);
  let cardX = width / 2 - cardW / 2;
  let cardY = height / 2 - cardH / 2;

  let pages = getCuratorialPages();
  let page = pages[notePage];

  push();

  fill(0, 185);
  noStroke();
  rect(0, 0, width, height);

  drawingContext.shadowColor = "rgba(220,185,105,0.35)";
  drawingContext.shadowBlur = 24;

  fill(8, 8, 8, 238);
  stroke(220, 185, 105, 120);
  strokeWeight(1.2);
  rect(cardX, cardY, cardW, cardH, 30);

  drawingContext.shadowBlur = 0;

  fill(235, 215, 170, 235);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(22);
  text(page.title, width / 2, cardY + 54);

  fill(235, 215, 170, 205);
  textAlign(LEFT, TOP);
  textSize(14);
  textLeading(22);

  let textX = cardX + 58;
  let textY = cardY + 100;
  let textW = cardW - 116;
  let textH = cardH - 190;

  text(page.body, textX, textY, textW, textH);

  drawCuratorialArrows(cardX, cardY, cardW, cardH);
  drawCuratorialDots(cardX, cardY, cardW, cardH);

  fill(220, 185, 105, 105);
  textAlign(CENTER, CENTER);
  textSize(12);
  text("click outside to return to the archive", width / 2, cardY + cardH - 28);

  pop();
}

function drawCuratorialArrows(cardX, cardY, cardW, cardH) {
  fill(220, 185, 105, notePage > 0 ? 210 : 70);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(28);
  text("<", cardX + 38, cardY + cardH / 2);

  fill(220, 185, 105, notePage < 6 ? 210 : 70);
  text(">", cardX + cardW - 38, cardY + cardH / 2);
}

function drawCuratorialDots(cardX, cardY, cardW, cardH) {
  let startX = width / 2 - 54;
  let y = cardY + cardH - 62;

  for (let i = 0; i < 7; i++) {
    if (i === notePage) {
      fill(220, 185, 105, 230);
    } else {
      fill(220, 185, 105, 80);
    }

    noStroke();
    circle(startX + i * 18, y, 7);
  }
}

function handleCuratorialClick() {
  let cardW = min(width * 0.62, 760);
  let cardH = min(height * 0.68, 560);
  let cardX = width / 2 - cardW / 2;
  let cardY = height / 2 - cardH / 2;

  let insideCard =
    mouseX > cardX &&
    mouseX < cardX + cardW &&
    mouseY > cardY &&
    mouseY < cardY + cardH;

    if (!insideCard) {
      stage = "objectsZoomed";
      navigationUnlocked = true;
      updateRomanNavHTML();
      return;
    }

  // left arrow
  if (
    mouseX > cardX + 16 &&
    mouseX < cardX + 70 &&
    mouseY > cardY + cardH / 2 - 40 &&
    mouseY < cardY + cardH / 2 + 40
  ) {
    notePage = max(0, notePage - 1);
    return;
  }

  // right arrow
  if (
    mouseX > cardX + cardW - 70 &&
    mouseX < cardX + cardW - 16 &&
    mouseY > cardY + cardH / 2 - 40 &&
    mouseY < cardY + cardH / 2 + 40
  ) {
    notePage = min(6, notePage + 1);
    return;
  }
}

function getCuratorialPages() {
  return [

    {
      title: "Ritual",
      body:
        "The concept of ritual originally emerged within the religious domain and has long been used to examine the relationship between culture and religion. Ritual sense refers to the psychological state formed through participation in ritual activities (Weinberger, 2015). Durkheim (2016) argues that rituals are closely associated with sacredness, identity, and social cohesion. As rituals have gradually expanded beyond religious contexts into everyday social life, they have become important mechanisms through which individuals construct meaning and connect themselves to larger social and cultural frameworks."
    },

    {
      title: "Tourism Ritual",
      body:
        "Within tourism studies, scholars have increasingly understood tourism as a ritualized experience. Bunden and Graburn (2018) conceptualize tourism as a transition between 'sacred (ordinary) and secular (working at home) life', corresponding to the movement between secular and sacred time. Building on this perspective, tourism ritual refers to the emotional responses generated through participation in tourism-related activities and connections with the external world, including feelings such as awe, happiness, pleasure, and dignity (Yan & Yang, 2020)."
    },

    {
      title: "Inner and Outer Ritual Sense",
      body:
        "Jiang et al. (2025) further distinguish between two dimensions of tourism ritual: inner ritual sense and outer ritual sense. Inner ritual sense emerges from the special meaning that tourists attach to a journey and is formed when tourism becomes connected to personal feelings and life experiences. Thus, inner ritual sense is generally established before travelling. By contrast, outer ritual sense is generated through ritual activities, symbolic environments, and ceremonial practices encountered during the visit itself."
    },

    {
      title: "The Colosseum Textbook Relay I",
      body:
        "The history textbook phenomenon observed at the Colosseum can be understood through the interaction between inner and outer ritual sense. For many Chinese visitors, the Colosseum is first encountered through history education rather than through physical travel. Therefore, the textbook carries memories of school life, examinations, and historical imagination. Long before arriving in Rome, visitors have already attached personal significance to the site. In addition, many tourists encounter images of history textbooks left at the Colosseum through social media platforms such as RedNote before travelling, further reinforcing the symbolic meaning of the practice and shaping expectations about how the site should be experienced."
    },

    {
      title: "The Colosseum Textbook Relay II",
      body:
        "Upon arrival, visitors encounter a range of ritualized practices surrounding the textbooks. These include leaving textbooks at the site, taking photos with the textbooks in front of the Colosseum, writing messages within the books, placing Chinese snacks, cigarettes, talismans, and other objects nearby, or contributing new items to the collection. Through participation in these practices, visitors enter an existing symbolic environment and generate an outer ritual sense through direct engagement with the site."
    },

    {
      title: "The Colosseum Textbook Relay III",
      body:
        "The significance of this phenomenon lies in the interaction between these two dimensions of tourism ritual. The personal meanings attached to the Colosseum through education, memory, and historical imagination (inner ritual sense) become materialized through participation in collective symbolic practices at the site (outer ritual sense). As a result, the history textbook is transformed from an educational object into a symbolic artifact through which visitors express memory, attachment, and connection to the Colosseum."
    },

    {
      title: "A Platform-Mediated Tourism Ritual",
      body:
        "Unlike many tourism rituals discussed in previous studies, however, this practice is not intentionally organized by destination managers or heritage institutions. Instead, it emerges through the circulation of images and practices across social media platforms and is continuously reproduced through visitor participation. In this sense, RedNote does not merely document the Colosseum experience but actively contributes to the creation and maintenance of a platform-mediated tourism ritual."
    }

  ];
}


function handleRomanNavigationClick() {
  if (!navigationUnlocked) return false;

  let x = width - 210;
  let y = height - 42;

  for (let i = 0; i < 4; i++) {
    let px = x + i * 48;

    if (dist(mouseX, mouseY, px, y) < 22) {
      goToSection(i + 1);
      return true;
    }
  }

  return false;
}

function goToSection(section) {
  currentSection = section;

  activeObject = null;
  isDragging = false;

  if (bookVideo) {
    bookVideo.pause();
    isBookVideoPlaying = false;
  }

  if (section === 1) {
    stage = "readyToSearch";
    clickCount = maxClicks;
    revealQueue = [];
  }

  if (section === 2) {
    stage = "search";
    keyword.x = keyword.ox;
    keyword.y = keyword.oy;
    scrollY = 0;
  }

  if (section === 3) {
    stage = "objectsZoomed";
  }

  if (section === 4) {
    stage = "curatorialNote";
  }

  currentMusicState = "";
}

function createRomanNavHTML() {
  const nav = document.createElement("div");
  nav.id = "roman-nav";
  nav.innerHTML = `
    <span data-section="1">Ⅰ</span>
    <span class="line">—</span>
    <span data-section="2">Ⅱ</span>
    <span class="line">—</span>
    <span data-section="3">Ⅲ</span>
    <span class="line">—</span>
    <span data-section="4">Ⅳ</span>
  `;

  document.body.appendChild(nav);

  nav.querySelectorAll("span[data-section]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      goToSection(Number(el.dataset.section));
    });
  });
}

function updateRomanNavHTML() {
  const nav = document.getElementById("roman-nav");
  if (!nav) return;

  nav.style.display = navigationUnlocked ? "block" : "none";

  nav.querySelectorAll("span[data-section]").forEach((el) => {
    const n = Number(el.dataset.section);

    if (n === currentSection) {
      el.classList.add("active");
    } else {
      el.classList.remove("active");
    }
  });
}

function drawRomanNavigation() {
  if (!navigationUnlocked) return;

  let x = width - 210;
  let y = height - 42;

  let sections = ["Ⅰ", "Ⅱ", "Ⅲ", "Ⅳ"];

  push();

  textAlign(CENTER, CENTER);
  textSize(18);
  noStroke();

  for (let i = 0; i < sections.length; i++) {
    let px = x + i * 48;

    if (i < sections.length - 1) {
      fill(220, 185, 105, 55);
      text("—", px + 24, y);
    }

    if (i + 1 === currentSection) {
      fill(220, 185, 105, 255);
    } else {
      fill(220, 185, 105, 95);
    }

    text(sections[i], px, y);
  }

  pop();
}

function stopAllSceneMusic() {
  if (scene1Sound && scene1Sound.isPlaying()) scene1Sound.stop();
  if (scene2Sound && scene2Sound.isPlaying()) scene2Sound.stop();
  if (scene3Sound && scene3Sound.isPlaying()) scene3Sound.stop();
}