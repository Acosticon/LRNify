/* Tonehøydedeteksjon med McLeod Pitch Method (MPM / NSDF).
   Fungerer godt på stemmer (også flere stemmer i unison), og velger
   grunntonen framfor overtonene. Ingen avhengigheter. */
(function (global) {
  'use strict';

  function detectPitch(buf, sampleRate, opts) {
    opts = opts || {};
    var minF = opts.minFreq || 70;
    var maxF = opts.maxFreq || 1100;
    var n = buf.length;

    var sum = 0;
    for (var i = 0; i < n; i++) sum += buf[i] * buf[i];
    var rms = Math.sqrt(sum / n);

    var minTau = Math.max(2, Math.floor(sampleRate / maxF));
    var maxTau = Math.min(Math.floor(n / 2), Math.ceil(sampleRate / minF));
    var nsdf = new Float32Array(maxTau + 2);

    for (var tau = 0; tau <= maxTau + 1; tau++) {
      var acf = 0, m = 0, lim = n - tau;
      for (var j = 0; j < lim; j++) {
        var a = buf[j], b = buf[j + tau];
        acf += a * b;
        m += a * a + b * b;
      }
      nsdf[tau] = m > 0 ? (2 * acf) / m : 0;
    }

    // Finn toppen i hver positive "bølge" etter den første nullkryssingen.
    var peaks = [];
    var t = 1;
    while (t <= maxTau && nsdf[t] > 0) t++;
    var highest = 0;
    while (t <= maxTau) {
      while (t <= maxTau && nsdf[t] <= 0) t++;
      var lobeMax = -Infinity, lobeTau = -1;
      while (t <= maxTau && nsdf[t] > 0) {
        if (nsdf[t] > lobeMax) { lobeMax = nsdf[t]; lobeTau = t; }
        t++;
      }
      if (lobeTau >= minTau) {
        peaks.push(lobeTau);
        if (lobeMax > highest) highest = lobeMax;
      }
    }
    if (!peaks.length) return { freq: 0, clarity: 0, rms: rms };

    var k = 0.88 * highest;
    var chosen = peaks[0];
    for (var p = 0; p < peaks.length; p++) {
      if (nsdf[peaks[p]] >= k) { chosen = peaks[p]; break; }
    }

    // Parabelinterpolasjon for presisjon under én sample.
    var x0 = nsdf[chosen - 1], x1 = nsdf[chosen], x2 = nsdf[chosen + 1];
    var denom = x0 - 2 * x1 + x2;
    var shift = denom !== 0 ? (0.5 * (x0 - x2)) / denom : 0;
    if (Math.abs(shift) > 1) shift = 0;
    var period = chosen + shift;
    var clarity = x1 - 0.25 * (x0 - x2) * shift;

    return { freq: sampleRate / period, clarity: Math.min(1, clarity), rms: rms };
  }

  function freqToMidi(f) { return 69 + 12 * Math.log2(f / 440); }
  function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  var api = { detectPitch: detectPitch, freqToMidi: freqToMidi, midiToFreq: midiToFreq };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.Pitch = api;
})(this);
