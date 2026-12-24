// Copyright (c) 2026 CymaVis (https://cymavis.com) · MIT · see CymaVis-LICENSE.txt
// Extracted from cymavis-mcp@0.9.0/dist/index.js. Keep the upstream ordering,
// tie-breaks and log boundaries. cymatics_frequency passes no previous index.
// ../src/lib/cymatics/plate-modes.ts
var pairs = [
  [0, 2],
  [1, 3],
  [2, 4],
  [0, 4],
  [1, 5],
  [3, 5],
  [2, 6],
  [0, 6],
  [4, 6],
  [1, 7],
  [3, 7],
  [5, 7],
  [2, 8],
  [0, 8],
  [4, 8],
  [6, 8],
  [1, 9],
  [3, 9],
  [5, 9],
  [7, 9],
  [2, 10],
  [0, 10],
  [4, 10],
  [6, 10],
  [8, 10],
  [1, 11],
  [3, 11],
  [5, 11],
  [7, 11],
  [9, 11],
  [2, 12],
  [4, 12],
  [6, 12],
  [8, 12],
  [10, 12]
];
var FIGURES = pairs.flatMap(
  ([m, n2], i) => [1, -1].map((s) => ({
    m,
    n: n2,
    s,
    lambda: m * m + n2 * n2 + i * 1e-6
  }))
).sort((a, b) => a.lambda - b.lambda);

var logPosition = (frequency, length) => Math.max(
  0,
  Math.min(
    length - 1,
    Math.floor(Math.log(Math.max(20, Math.min(5e3, frequency)) / 20) / Math.log(5e3 / 20) * (length - 1))
  )
);
function figureIndex(frequency, previous, length = FIGURES.length) {
  const next = logPosition(frequency, length);
  if (previous === void 0 || next === previous) return next;
  const boundaryIndex = Math.max(previous, next);
  const boundary = 20 * Math.pow(5e3 / 20, boundaryIndex / (length - 1));
  return next > previous ? frequency > boundary * 1.03 ? next : previous : frequency < boundary / 1.03 ? next : previous;
}
var squareFigureForFrequency = (frequency, previous) => FIGURES[figureIndex(frequency, previous, FIGURES.length)];

// ../src/content/frequencies.ts
var NOTE_NAMES = ["A", "A\u266F", "B", "C", "C\u266F", "D", "D\u266F", "E", "F", "F\u266F", "G", "G\u266F"];
var SPEED_OF_SOUND = 343;

function frequencyFacts(hz) {
  const semis = 12 * Math.log2(hz / 440);
  const nearest2 = Math.round(semis);
  const cents = Math.round((semis - nearest2) * 100);
  const name = NOTE_NAMES[(nearest2 % 12 + 12) % 12];
  const octave = 4 + Math.floor((nearest2 + 9) / 12);
  const noteHz = 440 * 2 ** (nearest2 / 12);
  const figure = squareFigureForFrequency(hz);
  return {
    note: `${name}${octave}`,
    noteHz: Math.round(noteHz * 10) / 10,
    cents,
    wavelengthCm: Math.round(SPEED_OF_SOUND / hz * 1e3) / 10,
    periodMs: Math.round(1e3 / hz * 100) / 100,
    chladniMode: `(${figure.m}, ${figure.n}) ${figure.s > 0 ? "+" : "\u2212"}`
  };
}

export {FIGURES, figureIndex, squareFigureForFrequency, frequencyFacts};
