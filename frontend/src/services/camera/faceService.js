import * as faceapi from 'face-api.js';

// Weights from GitHub (npm package does not include them). Use /models if you copy weights to public/models.
const MODEL_URL = 'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights';
let modelsLoaded = false;

export async function loadModels() {
  if (modelsLoaded) return;
  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
    faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
    faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
  ]);
  modelsLoaded = true;
}

export function getFaceDescriptorFromCanvas(canvas) {
  return faceapi
    .detectSingleFace(canvas, new faceapi.TinyFaceDetectorOptions())
    .withFaceLandmarks()
    .withFaceDescriptor();
}

export function getFaceDescriptorFromVideo(video, { fast = false } = {}) {
  const opts = fast
    ? new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.35 })
    : new faceapi.TinyFaceDetectorOptions();
  return faceapi
    .detectSingleFace(video, opts)
    .withFaceLandmarks()
    .withFaceDescriptor();
}

const faceDetectorOptions = new faceapi.TinyFaceDetectorOptions({
  inputSize: 224,
  scoreThreshold: 0.35,
});

export function detectAllFaces(video) {
  return faceapi.detectAllFaces(video, faceDetectorOptions).withFaceLandmarks().withFaceDescriptors();
}

export function euclideanDistance(a, b) {
  if (!a || !b || a.length !== b.length) return Infinity;
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += (a[i] - b[i]) ** 2;
  }
  return Math.sqrt(sum);
}

export function descriptorToArray(descriptor) {
  if (!descriptor || !descriptor.descriptor) return null;
  return Array.from(descriptor.descriptor);
}

/**
 * Eye Aspect Ratio (EAR) - drops during blink. Uses 6 eye points.
 * EAR formula: (|p2-p6| + |p3-p5|) / (2 * |p1-p4|)
 */
function eyeAspectRatio(eyePoints) {
  if (!eyePoints || eyePoints.length < 6) return 1;
  const p1 = eyePoints[0];
  const p2 = eyePoints[1];
  const p3 = eyePoints[2];
  const p4 = eyePoints[3];
  const p5 = eyePoints[4];
  const p6 = eyePoints[5];
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const v = dist(p2, p6) + dist(p3, p5);
  const h = 2 * dist(p1, p4);
  if (h < 1e-6) return 1;
  return v / h;
}

/**
 * Returns average EAR for the face (0 = eyes closed, ~0.25+ = open).
 * Blink typically gives EAR < 0.2.
 */
export function getEyeAspectRatio(faceWithLandmarks) {
  if (!faceWithLandmarks?.landmarks) return null;
  const landmarks = faceWithLandmarks.landmarks;
  const leftEye = landmarks.getLeftEye?.() || [];
  const rightEye = landmarks.getRightEye?.() || [];
  const earLeft = eyeAspectRatio(leftEye);
  const earRight = eyeAspectRatio(rightEye);
  if (earLeft == null && earRight == null) return null;
  if (earLeft != null && earRight != null) return (earLeft + earRight) / 2;
  return earLeft ?? earRight;
}

/**
 * Face quality: 0-1 score based on face size (relative to frame) and rough frontal-ness.
 * Assumes face has detection box. Larger, centered face = higher quality.
 */
export function getFaceQualityScore(faceWithLandmarks, videoWidth, videoHeight) {
  if (!faceWithLandmarks?.detection || !videoWidth || !videoHeight) return null;
  const box = faceWithLandmarks.detection.box;
  const area = box.width * box.height;
  const frameArea = videoWidth * videoHeight;
  const sizeRatio = Math.min(1, area / (frameArea * 0.15)); // 15% of frame = ideal
  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;
  const offsetX = Math.abs(centerX - videoWidth / 2) / (videoWidth / 2);
  const offsetY = Math.abs(centerY - videoHeight / 2) / (videoHeight / 2);
  const centered = Math.max(0, 1 - (offsetX + offsetY) / 2);
  return (sizeRatio * 0.6 + centered * 0.4);
}
