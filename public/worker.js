let history = new Array(256).fill(0);

// Discrete Fourier Transform with DC Offset Removal
function computeDFT(signal) {
    const N = signal.length;
    let magnitudes = new Float32Array(N / 2);
    
    // Subtract average (DC Offset Removal) to isolate vibrations
    const avgIntensity = signal.reduce((a, b) => a + b, 0) / N;
    const cleanSignal = signal.map(val => val - avgIntensity);

    for (let k = 0; k < N / 2; k++) {
        let sumReal = 0;
        let sumImag = 0;
        for (let n = 0; n < N; n++) {
            const angle = (2 * Math.PI * k * n) / N;
            sumReal += cleanSignal[n] * Math.cos(angle);
            sumImag -= cleanSignal[n] * Math.sin(angle);
        }
        magnitudes[k] = Math.sqrt(sumReal * sumReal + sumImag * sumImag);
    }
    return magnitudes;
}

self.onmessage = function(e) {
    const pixels = new Uint8ClampedArray(e.data);
    let totalLuminance = 0;

    // Convert RGB to Luminance (Y = 0.299R + 0.587G + 0.114B)
    for (let i = 0; i < pixels.length; i += 4) {
        totalLuminance += (0.299 * pixels[i] + 0.587 * pixels[i+1] + 0.114 * pixels[i+2]);
    }
    
    const intensity = totalLuminance / (pixels.length / 4);
    
    history.push(intensity);
    history.shift();

    // AI Decision: Detect Intensity Spikes
    const recentAvg = history.slice(0, 240).reduce((a, b) => a + b, 0) / 240;
    const isAnomaly = intensity > (recentAvg + 40); 

    // Frequency Domain Analysis
    const freqData = computeDFT(history);

    self.postMessage({ 
        intensity, 
        isAnomaly, 
        history: history.slice(-100), // Only send last 100 for the time chart
        freqData: Array.from(freqData) 
    });
};