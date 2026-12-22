import { useCallback, useEffect, useRef, useState } from 'react';

export type GyroStatus =
  | 'idle'
  | 'active' // Receiving real DeviceOrientation events
  | 'listening' // Permission granted / listener attached, waiting for hardware readings
  | 'denied'
  | 'unsupported';

interface ParallaxVector {
  x: number; // -1 to 1
  y: number; // -1 to 1
}

interface UseGyroParallaxOptions {
  /** Maximum physical tilt degrees mapped to ±1 parallax. Lower = more sensitive. */
  maxTiltDeg?: number;
  /** Smoothing factor per frame (0.04 silky heavy .. 0.22 snappy). */
  smoothing?: number;
  /** Enable automatic mouse pointer fallback when no gyroscope data is active. */
  enablePointerFallback?: boolean;
}

interface DeviceOrientationEventConstructorWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

function getScreenAngle(): number {
  if (typeof window === 'undefined') return 0;
  const screenAngle = window.screen?.orientation?.angle;
  if (typeof screenAngle === 'number') return screenAngle;
  const legacyAngle = (window as unknown as { orientation?: number }).orientation;
  return typeof legacyAngle === 'number' ? legacyAngle : 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Calibrated 2.5D gyroscope parallax hook with:
 * - iOS 13+ explicit permission handling
 * - Auto resting-angle calibration & manual recalibration
 * - Screen orientation axis compensation (portrait/landscape)
 * - Low-pass deadzone + 60fps spring-lerp interpolation
 * - Automatic pointer fallback and desktop tilt simulation
 */
export function useGyroParallax(options: UseGyroParallaxOptions = {}) {
  const {
    maxTiltDeg = 22,
    smoothing = 0.09,
    enablePointerFallback = true,
  } = options;

  const [parallax, setParallax] = useState<ParallaxVector>({ x: 0, y: 0 });
  const [status, setStatus] = useState<GyroStatus>('idle');
  const [enabled, setEnabled] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  const targetRef = useRef<ParallaxVector>({ x: 0, y: 0 });
  const currentRef = useRef<ParallaxVector>({ x: 0, y: 0 });
  const baselineRef = useRef<{ beta: number; gamma: number } | null>(null);
  const lastRawRef = useRef<{ beta: number; gamma: number } | null>(null);
  const lastGyroChangeRef = useRef<number>(0);
  const simulatedRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Continuous 60fps lerp loop (hardware-friendly, avoids React churn when settled)
  useEffect(() => {
    if (reducedMotion) {
      currentRef.current = { x: 0, y: 0 };
      targetRef.current = { x: 0, y: 0 };
      setParallax({ x: 0, y: 0 });
      return;
    }

    let rafId = 0;
    const tick = () => {
      const cur = currentRef.current;
      const tgt = targetRef.current;
      cur.x += (tgt.x - cur.x) * smoothing;
      cur.y += (tgt.y - cur.y) * smoothing;

      // Snap tiny tail values to zero to stop pointless state updates
      if (Math.abs(tgt.x - cur.x) < 0.0005 && Math.abs(tgt.y - cur.y) < 0.0005) {
        cur.x = tgt.x;
        cur.y = tgt.y;
      }

      setParallax((prev) =>
        Math.abs(prev.x - cur.x) > 0.0015 || Math.abs(prev.y - cur.y) > 0.0015
          ? { x: cur.x, y: cur.y }
          : prev
      );

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [smoothing, reducedMotion]);

  // Attach DeviceOrientationEvent listener when listening/active
  useEffect(() => {
    if (reducedMotion || !enabled) return;
    if (status !== 'listening' && status !== 'active') return;

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null || simulatedRef.current) return;

      // Ignore static/zero synthetic events emitted by some desktop browsers
      const prevRaw = lastRawRef.current;
      const movedMeaningfully =
        prevRaw !== null &&
        (Math.abs(e.beta - prevRaw.beta) > 0.3 || Math.abs(e.gamma - prevRaw.gamma) > 0.3);
      lastRawRef.current = { beta: e.beta, gamma: e.gamma };

      // Capture natural resting grip angle automatically on first sample
      if (!baselineRef.current) {
        baselineRef.current = {
          beta: clamp(e.beta, -10, 85),
          gamma: clamp(e.gamma, -40, 40),
        };
        return;
      }

      if (movedMeaningfully) {
        lastGyroChangeRef.current = Date.now();
      } else if (Date.now() - lastGyroChangeRef.current > 1500) {
        return;
      }

      const rawDeltaBeta = e.beta - baselineRef.current.beta;
      const rawDeltaGamma = e.gamma - baselineRef.current.gamma;

      // Rotate axes to match device orientation angle
      const angle = getScreenAngle();
      let dx = rawDeltaGamma;
      let dy = rawDeltaBeta;
      if (angle === 90) {
        dx = rawDeltaBeta;
        dy = -rawDeltaGamma;
      } else if (angle === -90 || angle === 270) {
        dx = -rawDeltaBeta;
        dy = rawDeltaGamma;
      } else if (angle === 180) {
        dx = -rawDeltaGamma;
        dy = -rawDeltaBeta;
      }

      // Apply subtle 0.8deg deadzone to suppress hand tremor noise
      const applyDeadzone = (deg: number) => (Math.abs(deg) < 0.8 ? 0 : deg);
      const nx = clamp(applyDeadzone(dx) / maxTiltDeg, -1, 1);
      const ny = clamp(applyDeadzone(dy) / maxTiltDeg, -1, 1);

      targetRef.current = { x: nx, y: ny };
      if (status !== 'active') {
        setStatus('active');
      }
    };

    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation, true);
    };
  }, [status, enabled, reducedMotion, maxTiltDeg]);

  // Global mouse fallback: when no real moving gyroscope is active, mouse acts as gyroscope
  useEffect(() => {
    if (!enablePointerFallback || reducedMotion || typeof window === 'undefined') return;

    const handleMouseMove = (e: MouseEvent) => {
      if (simulatedRef.current) return;
      if (enabled && Date.now() - lastGyroChangeRef.current < 1500) return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const nx = clamp((e.clientX / w - 0.5) * 2, -1, 1);
      const ny = clamp((e.clientY / h - 0.5) * 2, -1, 1);
      targetRef.current = { x: nx, y: ny };
    };

    const handleMouseLeave = () => {
      if (simulatedRef.current) return;
      if (enabled && Date.now() - lastGyroChangeRef.current < 1500) return;
      targetRef.current = { x: 0, y: 0 };
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [enablePointerFallback, reducedMotion, enabled]);

  // Must be triggered from a user gesture on iOS 13+
  const requestPermission = useCallback(async (): Promise<GyroStatus> => {
    if (reducedMotion) return 'unsupported';
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setStatus('unsupported');
      return 'unsupported';
    }

    try {
      const DOE = DeviceOrientationEvent as unknown as DeviceOrientationEventConstructorWithPermission;
      if (typeof DOE.requestPermission === 'function') {
        const result = await DOE.requestPermission();
        if (result === 'granted') {
          baselineRef.current = null;
          simulatedRef.current = false;
          setEnabled(true);
          setStatus('listening');
          return 'listening';
        }
        setStatus('denied');
        return 'denied';
      }

      // Android / non-iOS browsers allow immediate attachment
      baselineRef.current = null;
      simulatedRef.current = false;
      setEnabled(true);
      setStatus('listening');
      return 'listening';
    } catch {
      setStatus('denied');
      return 'denied';
    }
  }, [reducedMotion]);

  const recalibrate = useCallback(() => {
    if (lastRawRef.current) {
      baselineRef.current = { ...lastRawRef.current };
    } else {
      baselineRef.current = null;
    }
    simulatedRef.current = false;
    targetRef.current = { x: 0, y: 0 };
  }, []);

  const toggleGyro = useCallback(async () => {
    if (!enabled && (status === 'active' || status === 'listening')) {
      setEnabled(true);
      recalibrate();
      return;
    }
    if (enabled && status === 'active') {
      setEnabled(false);
      targetRef.current = { x: 0, y: 0 };
      return;
    }
    await requestPermission();
  }, [enabled, status, recalibrate, requestPermission]);

  const setPointerParallax = useCallback(
    (nx: number, ny: number) => {
      if (!enablePointerFallback || reducedMotion) return;
      if (simulatedRef.current) return;
      if (enabled && Date.now() - lastGyroChangeRef.current < 1500) return;
      targetRef.current = {
        x: clamp(nx, -1, 1),
        y: clamp(ny, -1, 1),
      };
    },
    [enablePointerFallback, reducedMotion, enabled]
  );

  const resetPointer = useCallback(() => {
    if (simulatedRef.current) return;
    if (enabled && Date.now() - lastGyroChangeRef.current < 1500) return;
    targetRef.current = { x: 0, y: 0 };
  }, [enabled]);

  const setSimulatedTilt = useCallback((nx: number, ny: number, active = true) => {
    simulatedRef.current = active;
    targetRef.current = active
      ? { x: clamp(nx, -1, 1), y: clamp(ny, -1, 1) }
      : { x: 0, y: 0 };
  }, []);

  return {
    parallax,
    status,
    isGyroActive: enabled && status === 'active',
    isListening: enabled && status === 'listening',
    reducedMotion,
    requestPermission,
    recalibrate,
    toggleGyro,
    setPointerParallax,
    resetPointer,
    setSimulatedTilt,
  };
}
