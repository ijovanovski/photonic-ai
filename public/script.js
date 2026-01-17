const video = document.getElementById('videoFeed');
const alertBox = document.getElementById('alert');
const peakText = document.getElementById('peakFreq');
const worker = new Worker('worker.js');

// Offscreen canvas for pixel extraction
const sampleCanvas = document.createElement('canvas');
const sCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
sampleCanvas.width = 50;
sampleCanvas.height = 50;

// Setup Time Domain Chart (Intensity)
const timeCtx = document.getElementById('timeChart').getContext('2d');
const timeChart = new Chart(timeCtx, {
    type: 'line',
    data: {
        labels: new Array(100).fill(''),
        datasets: [{ label: 'Light Intensity', data: [], borderColor: '#00ffcc', borderWidth: 2, pointRadius: 0 }]
    },
    options: { animation: false, scales: { y: { min: 0, max: 255 } } }
});

// Setup Frequency Domain Chart (Spectrum)
const freqCtx = document.getElementById('freqChart').getContext('2d');
const freqChart = new Chart(freqCtx, {
    type: 'bar',
    data: {
        labels: new Array(128).fill(0).map((_, i) => `${i}`),
        datasets: [{ label: 'Magnitude', data: [], backgroundColor: '#ff00ff' }]
    },
    options: { animation: false, scales: { y: { beginAtZero: true } } }
});

// Access Webcam Hardware
navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } })
    .then(stream => { video.srcObject = stream; })
    .catch(err => console.error("Hardware Error:", err));

// Main Loop: Extract photonic data
function processFrame() {
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
        sCtx.drawImage(video, 135, 95, 50, 50, 0, 0, 50, 50);
        const imgData = sCtx.getImageData(0, 0, 50, 50);
        // Transfer raw binary to worker
        worker.postMessage(imgData.data.buffer, [imgData.data.buffer]);
    }
    requestAnimationFrame(processFrame);
}

// Unified Message Handler
worker.onmessage = (e) => {
    const { intensity, isAnomaly, history, freqData } = e.data;
    
    // 1. Update Intensity Chart
    timeChart.data.datasets[0].data = history;
    timeChart.update();

    // 2. Update Frequency Chart
    freqChart.data.datasets[0].data = freqData;
    freqChart.update();

    // 3. Update Anomaly UI
    if (isAnomaly) alertBox.classList.add('active');
    else alertBox.classList.remove('active');

    // 4. Find Peak Frequency (excluding DC near 0)
    const peakIdx = freqData.slice(2).indexOf(Math.max(...freqData.slice(2))) + 2;
    if (freqData[peakIdx] > 10) {
        peakText.innerText = `PROBE DETECTED PULSE AT: ~${peakIdx} Hz`;
    } else {
        peakText.innerText = `SIGNAL STABLE`;
    }
};

processFrame();