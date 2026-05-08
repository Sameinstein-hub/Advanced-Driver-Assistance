/**
 * Model 1: Proximity Detection
 * Based on nuScenes dataset methodology
 * Detects if objects are too close to the vehicle using bounding box size analysis
 * In production: trained on nuScenes 3D object detection data with distance estimation
 */

export interface ProximityResult {
  tooClose: boolean;
  estimatedDistance: number; // in meters
  objectBbox: [number, number, number, number];
  confidence: number;
}

// nuScenes-inspired distance thresholds by object class (meters)
const DISTANCE_THRESHOLDS: Record<string, number> = {
  car: 3.0,
  truck: 5.0,
  bus: 5.0,
  motorcycle: 2.5,
  bicycle: 2.0,
  person: 2.0,
  pedestrian: 2.0,
  'traffic light': 8.0,
  'stop sign': 5.0,
  default: 3.0,
};

// Approximate object real-world widths in meters (for distance estimation)
const OBJECT_WIDTHS: Record<string, number> = {
  car: 1.8,
  truck: 2.5,
  bus: 2.5,
  motorcycle: 0.8,
  bicycle: 0.6,
  person: 0.5,
  default: 1.5,
};

export class ProximityDetector {
  private focalLength: number = 600; // approximate focal length in pixels
  private ready: boolean = false;

  async initialize(): Promise<void> {
    // Simulate model loading (in production: load nuScenes-trained proximity model)
    await new Promise(resolve => setTimeout(resolve, 1500));
    this.ready = true;
    console.log('[ProximityDetector] Model loaded - nuScenes distance estimation ready');
  }

  isReady(): boolean {
    return this.ready;
  }

  /**
   * Estimate distance from camera to object using bounding box size
   * Uses pinhole camera model: distance = (realWidth * focalLength) / pixelWidth
   */
  estimateDistance(
    bbox: [number, number, number, number],
    objectClass: string,
    frameWidth: number
  ): number {
    const [, , bboxWidth] = bbox;
    const realWidth = OBJECT_WIDTHS[objectClass] || OBJECT_WIDTHS.default;
    const pixelWidth = Math.max(bboxWidth, 1);
    
    // Adjust focal length based on frame width
    const adjustedFocal = this.focalLength * (frameWidth / 640);
    
    const distance = (realWidth * adjustedFocal) / pixelWidth;
    return Math.round(distance * 10) / 10;
  }

  /**
   * Check if detected object is too close
   */
  checkProximity(
    bbox: [number, number, number, number],
    objectClass: string,
    frameWidth: number,
    _frameHeight: number
  ): ProximityResult {
    const distance = this.estimateDistance(bbox, objectClass, frameWidth);
    const threshold = DISTANCE_THRESHOLDS[objectClass] || DISTANCE_THRESHOLDS.default;
    
    // Calculate confidence based on bbox size (larger = more confident)
    const [, , bw, bh] = bbox;
    const bboxArea = bw * bh;
    const frameArea = frameWidth * _frameHeight;
    const sizeRatio = bboxArea / frameArea;
    const confidence = Math.min(0.99, 0.5 + sizeRatio * 10);

    return {
      tooClose: distance < threshold,
      estimatedDistance: distance,
      objectBbox: bbox,
      confidence,
    };
  }
}
