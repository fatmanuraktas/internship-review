// ============================================================
// POV Wheel simulation: 40-LED spoke, rotating white dots
// ============================================================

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
// Draw one spoke pass: draw all LEDs as dots
// ------------------------------------------------------------
function drawStrip(spokeAngle) {
  for (let i = 0; i < N; i++) {
    const r = ((i + 0.5) / N) * R;                // LED radial position
    const x = CX + Math.cos(spokeAngle) * r;
    const y = CY + Math.sin(spokeAngle) * r;

    ctx.beginPath();
    ctx.arc(x, y, LED_R, 0, TWO_PI);
    //ctx.fillStyle = '#ffffff';
    if (frameNumber % 2 === 0) {
      ctx.fillStyle = 'blue';
    } else {
      ctx.fillStyle = 'yellow';
    }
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