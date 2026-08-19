const endHoursInput = document.getElementById('endHours');
const endMinutesInput = document.getElementById('endMinutes');
//const currentTimeEl = document.getElementById('currentTime');
const targetInfoEl = document.getElementById('targetInfo');
const display = document.getElementById('display');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const status = document.getElementById('status');

let endTime = null;
let startTime = null;
let elapsed = 0;
let interval = null;
let running = false;
let lastSpokenMinute = -1;
let wakeLock = null;
let liveClockInterval = null;

// Format HH:MM:SS
function format(secs) {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return [h,m,s].map(n => n.toString().padStart(2,'0')).join(':');
}

// Format Date → HH:MM:SS
function formatTime(date) {
  const h = date.getHours();
  const m = date.getMinutes();
  const s = date.getSeconds();
  return [h,m,s].map(n => n.toString().padStart(2,'0')).join(':');
}

// Format Date → HH:MM
function formatTimeHM(date) {
  const h = date.getHours();
  const m = date.getMinutes();
  return `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}`;
}

// Speak text
function speak(text) {
  if ('speechSynthesis' in window) {
    //window.speechSynthesis.cancel();
    //window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.volume = 1.0;   // 🔊 MAX VOLUME (0.0 to 1.0)
    utter.rate = 1.05;    // Slightly clearer pace
    utter.pitch = 1.1;    // Slightly higher, easier to hear
    utter.volume = Math.min(Math.max(utter.volume, 0), 1); // Ensure max
    window.speechSynthesis.speak(utter);
  }
}

// Keep screen on
async function requestWakeLock() {
  if ('wakeLock' in navigator) {
    try { wakeLock = await navigator.wakeLock.request('screen'); }
    catch (e) { status.textContent += ' • Wake lock failed'; }
  }
}
function releaseWakeLock() { if (wakeLock) { wakeLock.release(); wakeLock = null; } }

// Update live current time (idle state)
function updateLiveClock() {
  const now = new Date();
  const jjj='00:00:00';
  //currentTimeEl.textContent = 'Current: ' + formatTime(now);
  if (!running) display.textContent = jjj;
}

// Count-up logic
function updateCounter() {
  const now = new Date();
  elapsed = Math.round((now - startTime) / 1000);

  if (now >= endTime) {
    display.textContent = format(elapsed);
    if (running) done();
    return;
  }

  display.textContent = format(elapsed);

  // Speak every minute
  const currentMin = Math.floor(elapsed / 60);
  if (running && currentMin !== lastSpokenMinute) {
    lastSpokenMinute = currentMin;
    const h = Math.floor(elapsed / 3600);
    const m = currentMin % 60;
    let msg = '';
    if (h > 0) msg += `${h} hour${h!==1?'s':''} `;
    msg += `${m} minute${m!==1?'s':''} elapsed`;
    speak(msg);
  }
}

// Start button
startBtn.addEventListener('click', async () => {
  if (!running) {
    const h = parseInt(endHoursInput.value);
    const m = parseInt(endMinutesInput.value);
    if (isNaN(h) || isNaN(m) || h<0 || h>23 || m<0 || m>59) {
      return status.textContent = 'Set valid target time (HH:MM)';
    }

    // Set start = right now
    const now = new Date();
    startTime = now;
    endTime = new Date();
    endTime.setHours(h, m, 0, 0);
    if (endTime <= now) endTime.setDate(endTime.getDate() + 1);

    targetInfoEl.textContent = 'Target: ' + formatTimeHM(endTime);
    running = true;
    lastSpokenMinute = -1;
    startBtn.disabled = true;
    pauseBtn.disabled = false;
    status.textContent = 'Counting up • Screen active';
    await requestWakeLock();

    clearInterval(liveClockInterval);
    interval = setInterval(updateCounter, 1000);
  }
});

// Pause
pauseBtn.addEventListener('click', () => {
  clearInterval(interval);
  running = false;
  startBtn.disabled = false;
  pauseBtn.disabled = true;
  status.textContent = 'Paused • Screen may dim';
  releaseWakeLock();
  speak('Timer paused');
  liveClockInterval = setInterval(updateLiveClock, 1000);
});

// Reset
resetBtn.addEventListener('click', () => {
  clearInterval(interval);
  clearInterval(liveClockInterval);
  running = false;
  endTime = null;
  startTime = null;
  elapsed = 0;
  lastSpokenMinute = -1;
  startBtn.disabled = false;
  pauseBtn.disabled = true;
  status.textContent = 'Ready • Set target time';
  targetInfoEl.textContent = 'Target: ' + endHoursInput.value + ':' + endMinutesInput.value.padStart(2,'0');
  releaseWakeLock();
  speak('Timer reset');
  updateLiveClock();
  liveClockInterval = setInterval(updateLiveClock, 1000);
});

// Target reached
function done() {
  clearInterval(interval);
  running = false;
  startBtn.disabled = false;
  pauseBtn.disabled = true;
  status.textContent = '⏰ TARGET TIME REACHED!';
  releaseWakeLock();
  speak('Target time reached! Check your motorcycle!');
  if (Notification.permission === 'granted') {
    new Notification('🏍️ Count-Up Complete!');
  }
  liveClockInterval = setInterval(updateLiveClock, 1000);
}

// Initialize: live clock only, NO auto-start
window.addEventListener('load', () => {
  Notification.requestPermission();
  updateLiveClock();
  liveClockInterval = setInterval(updateLiveClock, 1000);

  // Run the function immediately once so the page doesn't show default placeholder numbers
        updateClock();

        // Call the updateClock function continuously every 1000ms (1 second)
        setInterval(updateClock, 1000);
});

// Re-lock wake lock if returning to app
document.addEventListener('visibilitychange', async () => {
  if (running && document.visibilityState === 'visible' && !wakeLock) await requestWakeLock();
});

function updateClock() {
    // Get the current local system date and time
    const now = new Date();
    
    // Format the time string automatically (e.g., "10:30:15 AM")
    //const timeString = now.toLocaleTimeString();
    const timeString = now.toLocaleTimeString('en-US', { hour12: false });
    
    // Update the DOM container element with the new time
    document.getElementById('clock').textContent = timeString;
}

        
