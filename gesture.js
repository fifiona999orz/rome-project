let capture;
let handsfree;

let cameraImg;
let photos = [];
let currentPhotoIndex = 0;

let isGestureOn = false;
let lastSwitchTime = 0;
let switchInterval = 2500;

// 取景框位置
let screenX = 62;
let screenY = 216;
let screenW = 538;
let screenH = 398;

function preload() {
  cameraImg = loadImage("camera.png");

  photos[0] = loadImage("photo1.PNG");
  photos[1] = loadImage("photo2.PNG");
  photos[2] = loadImage("photo3.PNG");
  photos[3] = loadImage("photo4.PNG");
  photos[4] = loadImage("photo5.PNG");
  photos[5] = loadImage("photo6.JPG");
}

function setup() {
  createCanvas(cameraImg.width, cameraImg.height);

  capture = createCapture(VIDEO);
  capture.size(640, 480);
  capture.hide();

  handsfree = new Handsfree({
    showDebug: false,
    hands: true,
    maxNumHands: 2
  });

  handsfree.start();

  imageMode(CORNER);
  textSize(18);
}

function draw() {
  clear();

  checkGesture();

  if (isGestureOn) {
    if (millis() - lastSwitchTime >= switchInterval) {
      currentPhotoIndex = (currentPhotoIndex + 1) % photos.length;
      lastSwitchTime = millis();
    }
  } else {
    lastSwitchTime = millis();
  }

  // 关键：先画相机，再把照片盖进白色取景框
  image(cameraImg, 0, 0, width, height);

  drawPhotoInsideCameraScreen(photos[currentPhotoIndex]);
  

  // 画手势点点和线
  drawHandsGuide();
  drawCornerHint();

  fill(isGestureOn ? "green" : "red");
  noStroke();
  text(isGestureOn ? "GESTURE ON" : "GESTURE OFF", 20, 30);
  text("photo: " + (currentPhotoIndex + 1), 20, 55);
}

function drawPhotoInsideCameraScreen(img) {
  if (!img) return;

  push();

  drawingContext.save();
  drawingContext.beginPath();
  let radius = 12;

  drawingContext.beginPath();
  drawingContext.roundRect(screenX, screenY, screenW, screenH, radius);
  drawingContext.clip();

  // cover 模式：铺满取景框，多余裁掉
  let scaleFactor = max(screenW / img.width, screenH / img.height);

  let drawW = img.width * scaleFactor;
  let drawH = img.height * scaleFactor;

  let drawX = screenX + (screenW - drawW) / 2;
  let yOffset = currentPhotoIndex === 5 ? 0 : 20;
  let drawY = screenY + (screenH - drawH) / 2 + yOffset;

  image(img, drawX, drawY, drawW, drawH);

  drawingContext.restore();

  pop();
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

function drawHandsGuide() {
  const hands = handsfree.data?.hands;

  if (!hands?.multiHandLandmarks) return;

  stroke(0, 255, 0);
  strokeWeight(2);
  fill(255, 0, 0);

  hands.multiHandLandmarks.forEach((hand) => {
    // 画点
    hand.forEach((landmark) => {
      let x = width - landmark.x * width;
      let y = landmark.y * height;
      circle(x, y, 8);
    });

    // 画简单手指线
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

function drawCornerHint() {
  push();

  let boxX = width - 245;
  let boxY = 20;
  let boxW = 220;
  let boxH = 70;

  noStroke();
  fill(0, 120);
  rect(boxX, boxY, boxW, boxH, 12);

  fill(255);
  textAlign(LEFT, CENTER);
  textSize(13);

  text("📷 Hold the photo gesture", boxX + 16, boxY + 24);
  text("to browse photos", boxX + 16, boxY + 45);

  pop();
}