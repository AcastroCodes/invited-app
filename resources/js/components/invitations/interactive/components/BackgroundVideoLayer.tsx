import { useEffect, useRef } from 'react';

interface BackgroundVideoLayerProps {
  src: string;
  poster?: string;
  opacity: number; // 0 to 1
  blurPx: number; // px
  speed?: number; // 0.25 to 2.0
  loop?: boolean;
}

/**
 * Full-bleed muted autoplay background video layer shared by EditorCanvas and InvitationViewer.
 * Updates playbackRate live without remounting or restarting the clip.
 */
export function BackgroundVideoLayer({
  src,
  poster,
  opacity,
  blurPx,
  speed = 1,
  loop = true,
}: BackgroundVideoLayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = Math.max(0.25, Math.min(2.0, speed));
  }, [speed, src]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    void video.play().catch(() => {
      // Autoplay may wait until user gesture on strict browsers
    });
  }, [src]);

  return (
    <video
      key={src}
      ref={videoRef}
      src={src}
      poster={poster}
      autoPlay
      muted
      loop={loop}
      playsInline
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
      style={{
        opacity,
        filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
        transform: blurPx > 0 ? 'scale(1.06)' : undefined,
        zIndex: 0,
      }}
    />
  );
}
