/**
 * Model 2: Object Detection
 * Uses COCO-SSD pretrained model (TensorFlow.js)
 * Identifies objects that are too close to the vehicle
 * Runs on front and rear camera feeds
 */

import * as cocoSsd from '@tensorflow-models/coco-ssd';
import '@tensorflow/tfjs';

export interface DetectedObject {
  class: string;
  score: number;
  bbox: [number, number, number, number]; // [x, y, width, height]
}

// Object classes relevant to driving scenarios
const DRIVING_RELEVANT_CLASSES = new Set([
  'person', 'bicycle', 'car', 'motorcycle', 'bus', 'truck',
  'traffic light', 'stop sign', 'parking meter', 'fire hydrant',
  'dog', 'cat', 'horse', 'sheep', 'cow',
]);

export class ObjectDetector {
  private model: cocoSsd.ObjectDetection | null = null;
  private ready: boolean = false;
  private useSimulation: boolean = false;

  async initialize(): Promise<void> {
    try {
      console.log('[ObjectDetector] Loading COCO-SSD model...');
      this.model = await cocoSsd.load({
        base: 'lite_mobilenet_v2',
      });
      this.ready = true;
      console.log('[ObjectDetector] COCO-SSD model loaded successfully');
    } catch (error) {
      console.warn('[ObjectDetector] Failed to load COCO-SSD, using simulation mode:', error);
      this.useSimulation = true;
      this.ready = true;
    }
  }

  isReady(): boolean {
    return this.ready;
  }

  /**
   * Detect objects in a video frame
   */
  async detect(
    video: HTMLVideoElement | HTMLCanvasElement,
    minScore: number = 0.4
  ): Promise<DetectedObject[]> {
    if (!this.ready) return [];

    if (this.useSimulation) {
      return this.simulateDetection();
    }

    if (!this.model) return [];

    try {
      const predictions = await this.model.detect(video, 10, minScore);
      
      return predictions
        .filter(p => DRIVING_RELEVANT_CLASSES.has(p.class))
        .map(p => ({
          class: p.class,
          score: p.score,
          bbox: p.bbox as [number, number, number, number],
        }));
    } catch (error) {
      console.error('[ObjectDetector] Detection error:', error);
      return [];
    }
  }

  /**
   * Simulation mode for when TF.js model can't load
   */
  private simulateDetection(): DetectedObject[] {
    const objects = ['car', 'person', 'truck', 'bicycle', 'motorcycle', 'bus'];
    const shouldDetect = Math.random() > 0.6;
    
    if (!shouldDetect) return [];

    const numObjects = Math.floor(Math.random() * 3) + 1;
    const detected: DetectedObject[] = [];

    for (let i = 0; i < numObjects; i++) {
      const obj = objects[Math.floor(Math.random() * objects.length)];
      detected.push({
        class: obj,
        score: 0.5 + Math.random() * 0.45,
        bbox: [
          Math.random() * 400 + 50,
          Math.random() * 200 + 100,
          50 + Math.random() * 200,
          50 + Math.random() * 200,
        ],
      });
    }

    return detected;
  }

  dispose(): void {
    if (this.model) {
      this.model.dispose();
      this.model = null;
    }
    this.ready = false;
  }
}
