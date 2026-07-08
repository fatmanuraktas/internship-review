// Pattern is generated from an uploaded image instead of a hardcoded array.
let povPattern = [];

function buildFallbackPattern(size = 64) {
  const nextPattern = [];
  for (let y = 0; y < size; y++) {
    const row = [];
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const v = y / (size - 1);
      const r = Math.round(255 * (0.5 + 0.5 * Math.sin(u * Math.PI * 2)));
      const g = Math.round(255 * (0.4 + 0.6 * (1 - Math.abs(u - 0.5) * 2)));
      const b = Math.round(255 * (0.5 + 0.5 * Math.cos(v * Math.PI * 2)));
      row.push((r << 16) | (g << 8) | b);
    }
    nextPattern.push(row);
  }
  povPattern = nextPattern;
}

function buildPatternFromImage(img, size = 64) {
  const resolvedSize = Math.max(8, Math.min(128, size || 64));
  const offscreen = document.createElement('canvas');
  offscreen.width = resolvedSize;
  offscreen.height = resolvedSize;
  const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
  offCtx.imageSmoothingEnabled = false;

  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;
  const srcSize = Math.min(srcWidth, srcHeight);
  const sx = (srcWidth - srcSize) / 2;
  const sy = (srcHeight - srcSize) / 2;

  offCtx.clearRect(0, 0, resolvedSize, resolvedSize);
  offCtx.drawImage(img, sx, sy, srcSize, srcSize, 0, 0, resolvedSize, resolvedSize);

  const { data } = offCtx.getImageData(0, 0, resolvedSize, resolvedSize);
  const nextPattern = [];

  for (let y = 0; y < resolvedSize; y++) {
    const row = [];
    for (let x = 0; x < resolvedSize; x++) {
      const idx = (y * resolvedSize + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];
      const colorValue = a < 128 ? 0 : ((r << 16) | (g << 8) | b);
      row.push(colorValue);
    }
    nextPattern.push(row);
  }

  povPattern = nextPattern;
}

function handleImageUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    alert('Please upload a valid image.');
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      currentImage = img;
      const size = parseInt(sizeInput?.value || '64', 10) || 64;
      buildPatternFromImage(img, size);
      showPreview(img);
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

const imageInput = document.getElementById('imageInput');
const sizeInput = document.getElementById('sizeInput');
const previewCanvas = document.getElementById('previewCanvas');
const previewCtx = previewCanvas ? previewCanvas.getContext('2d', { willReadFrequently: true }) : null;
let currentImage = null;

function showPreview(img) {
  if (!previewCanvas || !previewCtx) return;

  previewCanvas.width = 140;
  previewCanvas.height = 140;
  previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
  previewCtx.imageSmoothingEnabled = false;

  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;
  const srcSize = Math.min(srcWidth, srcHeight);
  const sx = (srcWidth - srcSize) / 2;
  const sy = (srcHeight - srcSize) / 2;

  previewCtx.drawImage(img, sx, sy, srcSize, srcSize, 0, 0, previewCanvas.width, previewCanvas.height);
}

if (imageInput) {
  imageInput.addEventListener('change', handleImageUpload);
}

if (sizeInput) {
  sizeInput.addEventListener('change', () => {
    const size = parseInt(sizeInput.value, 10) || 64;
    if (currentImage) {
      buildPatternFromImage(currentImage, size);
      showPreview(currentImage);
    }
  });
}

// The animation will use an uploaded image when available, otherwise it falls back to a generated gradient pattern.
buildFallbackPattern();

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');

const W = canvas.width, H = canvas.height;
const CX = W / 2, CY = H / 2;
const R  = Math.min(W, H) / 2 - 40;     // wheel radius in px
const TWO_PI = Math.PI * 2;

// ---- LED strip config ----
const N = 16;                            // LEDs along the spoke
const LED_R = 3;                         // drawn LED dot radius (px)

// ---- state ----
let angle = 0;              // current spoke angle (rad, wheel frame)
let running = true;
let raf = null;
let stepsPerFrame = 1;     // wheel speed: spoke positions drawn per frame
let alpha = 0.13;           // canvas fade per frame (trail length)

// ---- controls ----
document.getElementById('spd').oninput = e => stepsPerFrame = +e.target.value;
document.getElementById('trail').oninput = e => {
  alpha = e.target.value * 0.01;
  console.log('Trail value:', alpha);
};

canvas.onclick = () => {
  running = !running;
  running ? loop() : cancelAnimationFrame(raf);
};

// ---- initial black background ----
ctx.fillStyle = '#000000';
ctx.fillRect(0, 0, W, H);

let frameNumber = 0;
// ------------------------------------------------------------
// Draw one spoke pass: draw all LEDs as dots using Cartesian mapping
// ------------------------------------------------------------
function drawStrip(spokeAngle) {
  // Get the N x N size of our pattern (e.g., 64)
  const matrixSize = povPattern.length || 64;
  const halfSize = matrixSize / 2;

  for (let i = 0; i < N; i++) {
    // Physical radial position of the current LED
    const r = ((i + 0.5) / N) * R;                
    
    // Physical distances from the center
    const dx = Math.cos(spokeAngle) * r;
    const dy = Math.sin(spokeAngle) * r;
    
    // Canvas coordinates for drawing the dot
    const x = CX + dx;
    const y = CY + dy;

    // Map physical dx, dy (-R to +R) to matrix array indices (0 to matrixSize-1)
    let mapX = Math.floor((dx / R) * halfSize + halfSize);
    let mapY = Math.floor((dy / R) * halfSize + halfSize);

    // Security check: Clamp limits to avoid out-of-bounds array errors
    mapX = Math.max(0, Math.min(matrixSize - 1, mapX));
    mapY = Math.max(0, Math.min(matrixSize - 1, mapY));

    // Fetch the color from the Cartesian array
    const row = povPattern[mapY] || [];
    const colorValue = row[mapX];
    
    // Turn off LED (black) if data is null, else format to HEX string
    const color = colorValue == null
      ? '#000000'
      : '#' + colorValue.toString(16).padStart(6, '0');

    ctx.beginPath();
    ctx.arc(x, y, LED_R, 0, TWO_PI);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

// ------------------------------------------------------------
// Frame: fade whole canvas, then draw several spoke positions
// (multiple positions per frame = higher simulated RPM)
// ------------------------------------------------------------
function frame() {
  // persistence-of-vision fade
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.fillRect(0, 0, W, H);

  const step = TWO_PI / 360;   // 1° angular resolution
  for (let s = 0; s < stepsPerFrame; s++) {
    drawStrip(angle);
    angle = (angle + step) % TWO_PI;
  }

  frameNumber++;
  
}




function loop() {
  frame();
  if (running) raf = requestAnimationFrame(loop);
}

loop();