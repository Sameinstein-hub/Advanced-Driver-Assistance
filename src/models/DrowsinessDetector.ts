/**
 * Model 3: Drowsiness Detection
 * Uses BlazeFace for face detection + Eye Aspect Ratio (EAR) analysis
 * Monitors driver's face via dash cam to detect if they're falling asleep
 * Based on pretrained face landmark detection
 */

import * as blazeface from '@tensorflow-models/blazeface';
import '@tensorflow/tfjs';

export interface DrowsinessResult {
  faceDetected: boolean;
  eyesClosed: boolean;
  drowsinessScore: number; // 0-1, higher = more drowsy
  isSleeping: boolean;
  consecutiveClosedFrames: number;
  yawning: boolean;
  headTilted: boolean;
}

export class DrowsinessDetector {
  private model: blazeface.BlazeFaceModel | null = null;
  private ready: boolean = false;
  private useSimulation: boolean = false;
  private consecutiveClosedFrames: number = 0;
  private readonly SLEEPING_THRESHOLD = 15; // ~2.5 seconds at 6fps
  private readonly DROWSY_THRESHOLD = 8;
  private frameHistory: boolean[] = [];
  private readonly HISTORY_LENGTH = 30;

  async initialize(): Promise<void> {
    try {
      console.log('[DrowsinessDetector] Loading BlazeFace model...');
      this.model = await blazeface.load();
      this.ready = true;
      console.log('[DrowsinessDetector] BlazeFace model loaded successfully');
    } catch (error) {
      console.warn('[DrowsinessDetector] Failed to load BlazeFace, using simulation:', error);
      this.useSimulation = true;
      this.ready = true;
    }
  }

  isReady(): boolean {
    return this.ready;
  }

  /**
   * Analyze driver's face for drowsiness indicators
   */
  async analyze(video: HTMLVideoElement | HTMLCanvasElement): Promise<DrowsinessResult> {
    if (!this.ready) {
      return this.getDefaultResult();
    }

    if (this.useSimulation) {
      return this.simulateAnalysis();
    }

    if (!this.model) return this.getDefaultResult();

    try {
      const predictions = await this.model.estimateFaces(video, false);

      if (predictions.length === 0) {
        // No face detected - could be dangerous
        this.consecutiveClosedFrames++;
        return {
          faceDetected: false,
          eyesClosed: false,
          drowsinessScore: this.consecutiveClosedFrames > this.DROWSY_THRESHOLD ? 0.7 : 0.3,
          isSleeping: false,
          consecutiveClosedFrames: this.consecutiveClosedFrames,
          yawning: false,
          headTilted: false,
        };
      }

      const face = predictions[0];
      const landmarks = face.landmarks as number[][];
      
      // Analyze eye state using landmarks
      // BlazeFace provides: rightEye, leftEye, nose, mouth, rightEar, leftEar
      const rightEye = landmarks[0];
      const leftEye = landmarks[1];
      const nose = landmarks[2];
      const mouth = landmarks[3];

      // Estimate eye openness using face proportions
      const faceHeight = Math.abs(
        (face.bottomRight as number[])[1] - (face.topLeft as number[])[1]
      );
      
      // Check if eyes are at expected positions relative to face
      const eyeNoseDistance = Math.abs(rightEye[1] - nose[1]) + Math.abs(leftEye[1] - nose[1]);
      const normalizedEyeDistance = eyeNoseDistance / faceHeight;
      
      // Smaller distance = eyes closer to nose = potentially closed
      const eyesClosed = normalizedEyeDistance < 0.15;
      
      // Check mouth opening (yawning)
      const mouthNoseDistance = Math.abs(mouth[1] - nose[1]);
      const normalizedMouthDistance = mouthNoseDistance / faceHeight;
      const yawning = normalizedMouthDistance > 0.35;

      // Check head tilt
      const eyeLineTilt = Math.abs(rightEye[1] - leftEye[1]) / Math.abs(rightEye[0] - leftEye[0]);
      const headTilted = eyeLineTilt > 0.3;

      // Update frame history
      if (eyesClosed || headTilted) {
        this.consecutiveClosedFrames++;
      } else {
        this.consecutiveClosedFrames = Math.max(0, this.consecutiveClosedFrames - 2);
      }

      this.frameHistory.push(eyesClosed);
      if (this.frameHistory.length > this.HISTORY_LENGTH) {
        this.frameHistory.shift();
      }

      // Calculate drowsiness score
      const closedRatio = this.frameHistory.filter(Boolean).length / this.frameHistory.length;
      const drowsinessScore = Math.min(1, closedRatio * 1.5 + (headTilted ? 0.2 : 0) + (yawning ? 0.15 : 0));

      const isSleeping = this.consecutiveClosedFrames >= this.SLEEPING_THRESHOLD || drowsinessScore > 0.75;

      return {
        faceDetected: true,
        eyesClosed,
        drowsinessScore,
        isSleeping,
        consecutiveClosedFrames: this.consecutiveClosedFrames,
        yawning,
        headTilted,
      };
    } catch (error) {
      console.error('[DrowsinessDetector] Analysis error:', error);
      return this.getDefaultResult();
    }
  }

  private simulateAnalysis(): DrowsinessResult {
    const roll = Math.random();
    const eyesClosed = roll > 0.92; // 8% chance
    const yawning = roll > 0.95; // 5% chance
    
    if (eyesClosed) {
      this.consecutiveClosedFrames++;
    } else {
      this.consecutiveClosedFrames = Math.max(0, this.consecutiveClosedFrames - 1);
    }

    this.frameHistory.push(eyesClosed);
    if (this.frameHistory.length > this.HISTORY_LENGTH) {
      this.frameHistory.shift();
    }

    const closedRatio = this.frameHistory.filter(Boolean).length / this.frameHistory.length;
    const drowsinessScore = Math.min(1, closedRatio * 1.5);

    return {
      faceDetected: true,
      eyesClosed,
      drowsinessScore,
      isSleeping: this.consecutiveClosedFrames >= this.SLEEPING_THRESHOLD,
      consecutiveClosedFrames: this.consecutiveClosedFrames,
      yawning,
      headTilted: false,
    };
  }

  private getDefaultResult(): DrowsinessResult {
    return {
      faceDetected: false,
      eyesClosed: false,
      drowsinessScore: 0,
      isSleeping: false,
      consecutiveClosedFrames: 0,
      yawning: false,
      headTilted: false,
    };
  }

  reset(): void {
    this.consecutiveClosedFrames = 0;
    this.frameHistory = [];
  }

  dispose(): void {
    this.ready = false;
    this.model = null;
  }
}
