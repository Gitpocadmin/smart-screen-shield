import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

let faceLandmarker = null;
let loadingPromise = null;

// Key landmark indices from MediaPipe's 478-point face mesh
const LM = {
  NOSE_TIP: 1,
  NOSE_BRIDGE: 6,
  FOREHEAD: 10,
  CHIN: 152,
  LEFT_EYE_INNER: 133,
  LEFT_EYE_OUTER: 33,
  RIGHT_EYE_INNER: 362,
  RIGHT_EYE_OUTER: 263,
  LEFT_EAR: 234,
  RIGHT_EAR: 454,
  UPPER_LIP: 13,
  LOWER_LIP: 14,
  LEFT_CHEEK: 123,
  RIGHT_CHEEK: 352,
  LEFT_BROW_INNER: 107,
  RIGHT_BROW_INNER: 336,
  LEFT_BROW_OUTER: 70,
  RIGHT_BROW_OUTER: 300,
};

const DEPTH_SPOOF_THRESHOLD = 0.012;
const GEOMETRY_MATCH_THRESHOLD = 0.15;

export async function loadFaceMesh3D() {
  if (faceLandmarker) return faceLandmarker;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    try {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
      );
      faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numFaces: 2,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: false,
      });
      loadingPromise = null;
      return faceLandmarker;
    } catch (err) {
      loadingPromise = null;
      console.warn('FaceMesh3D failed to load:', err);
      throw err;
    }
  })();

  return loadingPromise;
}

export function isFaceMesh3DReady() {
  return faceLandmarker != null;
}

function dist3D(a, b) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2);
}

/**
 * Compute a 3D face geometry descriptor — 12 normalized ratios from key landmarks.
 * These ratios are scale-invariant and capture the structural shape of the face.
 */
export function computeGeometryDescriptor(landmarks) {
  if (!landmarks || landmarks.length < 468) return null;

  const p = (idx) => landmarks[idx];
  const faceWidth = dist3D(p(LM.LEFT_EAR), p(LM.RIGHT_EAR));
  if (faceWidth < 1e-6) return null;
  const faceHeight = dist3D(p(LM.FOREHEAD), p(LM.CHIN));
  if (faceHeight < 1e-6) return null;

  const interEyeDist = dist3D(p(LM.LEFT_EYE_INNER), p(LM.RIGHT_EYE_INNER));
  const leftEyeWidth = dist3D(p(LM.LEFT_EYE_INNER), p(LM.LEFT_EYE_OUTER));
  const rightEyeWidth = dist3D(p(LM.RIGHT_EYE_INNER), p(LM.RIGHT_EYE_OUTER));
  const noseLength = dist3D(p(LM.NOSE_BRIDGE), p(LM.NOSE_TIP));
  const mouthWidth = dist3D(p(LM.LEFT_CHEEK), p(LM.RIGHT_CHEEK));
  const lipHeight = dist3D(p(LM.UPPER_LIP), p(LM.LOWER_LIP));
  const browSpan = dist3D(p(LM.LEFT_BROW_OUTER), p(LM.RIGHT_BROW_OUTER));
  const foreheadToNose = dist3D(p(LM.FOREHEAD), p(LM.NOSE_TIP));
  const noseToChiN = dist3D(p(LM.NOSE_TIP), p(LM.CHIN));
  const leftBrowToEye = dist3D(p(LM.LEFT_BROW_INNER), p(LM.LEFT_EYE_INNER));
  const rightBrowToEye = dist3D(p(LM.RIGHT_BROW_INNER), p(LM.RIGHT_EYE_INNER));

  return [
    interEyeDist / faceWidth,
    leftEyeWidth / faceWidth,
    rightEyeWidth / faceWidth,
    noseLength / faceHeight,
    mouthWidth / faceWidth,
    lipHeight / faceHeight,
    browSpan / faceWidth,
    foreheadToNose / faceHeight,
    noseToChiN / faceHeight,
    leftBrowToEye / faceHeight,
    rightBrowToEye / faceHeight,
    faceWidth / faceHeight,
  ];
}

/**
 * Depth-based anti-spoofing: a real face has natural z-depth variation across landmarks.
 * A photo of a face held in front of the camera has nearly flat z values.
 * Returns { isReal: boolean, depthVariance: number }
 */
export function checkDepthLiveness(landmarks) {
  if (!landmarks || landmarks.length < 468) return { isReal: false, depthVariance: 0 };

  const zValues = landmarks.map((lm) => lm.z);
  const mean = zValues.reduce((s, z) => s + z, 0) / zValues.length;
  const variance = zValues.reduce((s, z) => s + (z - mean) ** 2, 0) / zValues.length;
  const stdDev = Math.sqrt(variance);

  return {
    isReal: stdDev >= DEPTH_SPOOF_THRESHOLD,
    depthVariance: stdDev,
  };
}

/**
 * Compare two 3D geometry descriptors using euclidean distance.
 */
export function geometryDistance(a, b) {
  if (!a || !b || a.length !== b.length) return Infinity;
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += (a[i] - b[i]) ** 2;
  }
  return Math.sqrt(sum);
}

/**
 * Check if two geometry descriptors match.
 */
export function geometryMatches(stored, current) {
  return geometryDistance(stored, current) <= GEOMETRY_MATCH_THRESHOLD;
}

/**
 * Run the full 3D face mesh on a video frame.
 * Returns array of results per face, each with { landmarks, geometry, depthCheck }.
 */
export function detectFaceMesh3D(video) {
  if (!faceLandmarker || !video) return [];

  const timestamp = performance.now();
  const result = faceLandmarker.detectForVideo(video, timestamp);
  if (!result?.faceLandmarks?.length) return [];

  return result.faceLandmarks.map((landmarks) => ({
    landmarks,
    geometry: computeGeometryDescriptor(landmarks),
    depthCheck: checkDepthLiveness(landmarks),
  }));
}

/**
 * Persist 3D geometry to localStorage for the current session.
 */
export function storeGeometry3D(geometry) {
  if (!geometry) return;
  localStorage.setItem('smartscreenshield_face_geometry3d', JSON.stringify(geometry));
}

/**
 * Load stored 3D geometry from localStorage.
 */
export function getStoredGeometry3D() {
  try {
    const raw = localStorage.getItem('smartscreenshield_face_geometry3d');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearStoredGeometry3D() {
  localStorage.removeItem('smartscreenshield_face_geometry3d');
}

export { DEPTH_SPOOF_THRESHOLD, GEOMETRY_MATCH_THRESHOLD };
