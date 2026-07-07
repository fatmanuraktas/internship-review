const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
ctx.font = '17px Arial';

const radiusFromCenter = 100;
const dotRadius = 20;
const WIDTH = 400;
const HEIGHT = 400;
const centerX = WIDTH / 2;
const centerY = HEIGHT / 2;

// Sizes
const hourHandWidth = 80; 
const hourHandHeight = 10;
const minuteHandWidth = 100;
const minuteHandHeight = 20;

// ADJUSTABLE PARAMETERS: 
// Use these to fine-tune the starting angle if your images are not perfectly horizontal
const hourHandOffset = 5;   // Degrees
const minuteHandOffset = 5+
; // Degrees

let imagesLoaded = 0;
const totalImages = 2;

function checkImagesLoaded() { imagesLoaded++; }

const hourImage = new Image();
hourImage.src = 'hour.png';
hourImage.onload = checkImagesLoaded;

const minuteImage = new Image();
minuteImage.src = 'minute.png';
minuteImage.onload = checkImagesLoaded;

function drawCircle(x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fill();
}

function drawHands() {
    const now = new Date();
    // Convert degrees to radians for the offset
    const hOffsetRad = (hourHandOffset * Math.PI) / 180;
    const mOffsetRad = (minuteHandOffset * Math.PI) / 180;

    const hourAngle = (Math.PI / 6) * (now.getHours() % 12 + now.getMinutes() / 60);
    const minuteAngle = (Math.PI / 30) * (now.getMinutes() + now.getSeconds() / 60);

    // Draw Hour Hand
    ctx.save();
    ctx.translate(centerX, centerY);
    // Rotate: Calculate angle, subtract PI/2 to align with 12 o'clock, add your custom offset
    ctx.rotate(hourAngle - Math.PI / 2 + hOffsetRad); 
    if (imagesLoaded >= totalImages) {
        // Draw at 0 (pivot point)
        ctx.drawImage(hourImage, 0, -hourHandHeight / 2, hourHandWidth, hourHandHeight);
    } else {
        ctx.strokeStyle = 'red';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(50, 0);
        ctx.stroke();
    }
    ctx.restore();

    // Draw Minute Hand
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(minuteAngle - Math.PI / 2 + mOffsetRad);
    if (imagesLoaded >= totalImages) {
        ctx.drawImage(minuteImage, 0, -minuteHandHeight / 2, minuteHandWidth, minuteHandHeight);
    } else {
        ctx.strokeStyle = 'black';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(80, 0);
        ctx.stroke();
    }
    ctx.restore();
}

function render() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    
    // Draw background dots
    for (let i = 1; i <= 12; i++) {
        const angleRad = (i * 30 * Math.PI) / 180 - Math.PI / 2;
        const x = centerX + radiusFromCenter * Math.cos(angleRad);
        const y = centerY + radiusFromCenter * Math.sin(angleRad);
        ctx.fillStyle = (i % 3 === 0) ? 'red' : (i % 3 === 1) ? 'green' : 'blue';
        drawCircle(x, y, dotRadius);
        ctx.fillStyle = 'white';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(i, x, y);
    }

    drawHands();
    requestAnimationFrame(render);
}

render();