let bgImg, cameraImg, cameraClean, cameraPhoto, bagImg, bookImg;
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

let stage = "overview";
let activeObject = null;
let zoomProgress = 0;
let objects = {};

function preload() {
  bgImg = loadImage("colodot.png");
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
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  noCursor();

  cameraClean = removeWhiteBackground(cameraImg);
  setupObjects();
  setupBagHotspots();

  handsfree = new Handsfree({
    showDebug: false,
    hands: true,
    maxNumHands: 2
  });

  handsfree.start();

  bookVideo = createVideo("bookvideo.mp4");
  bookVideo.hide();
  bookVideo.volume(1);
  bookVideo.pause();

}

function draw() {
  background(0);
  drawColosseumBackground();

  if (stage === "overview") drawIntroHint();
  if (stage === "zoomed") drawObjectsLayer();
  if (activeObject) drawArchiveOverlay(activeObject);

  drawCursor();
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

function drawColosseumBackground() {
  let targetZoom = stage === "zoomed" || activeObject ? 1 : 0;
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

function drawIntroHint() {
  fill(220, 185, 105, 150);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(16);
  text("click to zoom into the archive", width / 2, height - 70);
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

function mousePressed() {
   if (activeObject === "bag") {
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
  }

  // 如果现在打开的是 book archive，点击视频区域就播放/暂停
  if (activeObject === "book") {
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
        bookVideo.play();
        isBookVideoPlaying = true;
      } else {
        bookVideo.pause();
        isBookVideoPlaying = false;
      }
      return;
    }
  }

  // 你原来的关闭 archive 逻辑
  if (activeObject) {
    if (
      mouseX < width * 0.15 ||
      mouseX > width * 0.85 ||
      mouseY < height * 0.12 ||
      mouseY > height * 0.88
    ) {
      activeObject = null;
    }
    return;
  }

  if (stage === "overview") {
    stage = "zoomed";
    return;
  }

  if (stage === "zoomed") {
    if (hitObject(objects.camera)) activeObject = "camera";
    else if (hitObject(objects.book)) activeObject = "book";
    else if (hitObject(objects.bag)) activeObject = "bag";
  }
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
  // 背景遮罩
   if (type === "camera") {
    fill(0,214);   // 半透明
}
else {
    fill(0,255);   // book 和 bag 完全遮住
}
 noStroke();
 rect(0,0,width,height);

  // 只给 book / camera 画外框，bag 不画
  fill(8, 8, 8, 240);
  stroke(220, 185, 105, 75);
  strokeWeight(1.2);

  if (type === "book") {
    rect(width * 0.31, height * 0.07, width * 0.38, height * 0.86, 28);
  }

  if (type === "camera") {
    rect(width * 0.15, height * 0.12, width * 0.7, height * 0.76, 28);
  }

  // 内容
  if (type === "camera") drawCameraArchive();
  if (type === "book") drawBookArchive();
  if (type === "bag") drawBagArchive();

  // 关闭提示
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

  let radius = 8;

  drawingContext.beginPath();
  drawingContext.roundRect(
    screenX - screenW / 2,
    screenY - screenH / 2,
    screenW,
    screenH,
    radius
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
  const hands = handsfree.data?.hands;

  if (!hands?.multiHandLandmarks || hands.multiHandLandmarks.length < 2) {
    isGestureOn = false;
    return;
  }

  const hand0 = hands.multiHandLandmarks[0];
  const hand1 = hands.multiHandLandmarks[1];

  let maxDist = dist(
    hand0[8].x,
    hand0[8].y,
    hand0[7].x,
    hand0[7].y
  );

  let targetDistA = dist(
    hand0[8].x,
    hand0[8].y,
    hand1[4].x,
    hand1[4].y
  );

  let targetDistB = dist(
    hand0[4].x,
    hand0[4].y,
    hand1[8].x,
    hand1[8].y
  );

  if (targetDistA < maxDist * 3 && targetDistB < maxDist * 3) {
    if (!isGestureOn) {
      lastSwitchTime = millis();
    }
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
  text("to browse the archive ", boxX + 16, boxY + 42);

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

  imageMode(CENTER);
  image(bagBaseImg, baseX, baseY, baseW, baseH);

  for (let h of bagHotspots) {
    drawBagHotspot(h, baseX, baseY, baseW, baseH);
  }

  let openedHotspots = bagHotspots
  .filter(h => h.open)
  .sort((a, b) => a.layer - b.layer);

 for (let h of openedHotspots) {
  imageMode(CENTER);
  image(h.img, h.popupX, h.popupY, h.popupW, h.popupH);
}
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

  if (stage === "overview" || stage === "zoomed") {
    noStroke();
    fill(220, 185, 105, 150);
    textSize(16);
    textAlign(LEFT, CENTER);
    text("click", 38, 12);
  }

  pop();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  setupObjects();
}

function drawHandsGuide() {
  const hands = handsfree.data?.hands;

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

function setupBagHotspots() {
  bagHotspots = [
    { x: 0.55, y: 0.25, img: bagDetailImgs[0], popupX: width * 0.70, popupY: height * 0.30, popupW: 180, popupH: 260, open: false, layer: 0},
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