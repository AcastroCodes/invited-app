import type { CSSProperties } from 'react';
import type { CameraConfig, TransitionType } from '../types/invitation';

export type TransitionCategory =
  | 'Clásicas'
  | 'Deslizamiento'
  | 'Zoom'
  | '3D y Editorial'
  | 'Revelado';

export interface TransitionOption {
  value: TransitionType;
  label: string;
  description: string;
  category: TransitionCategory;
}

export const TRANSITION_CATEGORIES: TransitionCategory[] = [
  'Clásicas',
  'Deslizamiento',
  'Zoom',
  '3D y Editorial',
  'Revelado',
];

export const TRANSITION_OPTIONS: TransitionOption[] = [
  {
    value: 'camera_25d',
    label: 'Cámara 2.5D libre',
    description: 'Usa desplazamiento X/Y, escala y rotación por escena.',
    category: 'Clásicas',
  },
  {
    value: 'fade',
    label: 'Fundido suave',
    description: 'Disuelve suavemente una página sobre la siguiente.',
    category: 'Clásicas',
  },
  {
    value: 'blur_fade',
    label: 'Desenfoque editorial',
    description: 'Fundido con desenfoque de lente (bokeh) elegante.',
    category: 'Clásicas',
  },
  {
    value: 'slide_left',
    label: 'Deslizar izquierda',
    description: 'Entrada lateral tipo historia (derecha a izquierda).',
    category: 'Deslizamiento',
  },
  {
    value: 'slide_right',
    label: 'Deslizar derecha',
    description: 'Entrada lateral inversa (izquierda a derecha).',
    category: 'Deslizamiento',
  },
  {
    value: 'slide_up',
    label: 'Deslizar hacia arriba',
    description: 'Ascenso editorial suave desde abajo.',
    category: 'Deslizamiento',
  },
  {
    value: 'slide_down',
    label: 'Deslizar hacia abajo',
    description: 'Descenso delicado desde la parte superior.',
    category: 'Deslizamiento',
  },
  {
    value: 'diagonal_sweep',
    label: 'Barrido diagonal',
    description: 'Movimiento diagonal fluido con profundidad sutil.',
    category: 'Deslizamiento',
  },
  {
    value: 'zoom',
    label: 'Zoom de entrada',
    description: 'Acercamiento profundo desde el fondo hacia el frente.',
    category: 'Zoom',
  },
  {
    value: 'zoom_out',
    label: 'Zoom de salida',
    description: 'Apertura suave desde primer plano hacia el centro.',
    category: 'Zoom',
  },
  {
    value: 'tilt_3d',
    label: 'Giro en perspectiva',
    description: 'Rotación 3D sutil en el eje vertical con profundidad.',
    category: '3D y Editorial',
  },
  {
    value: 'flip_y',
    label: 'Volteo de tarjeta',
    description: 'Giro completo 3D estilo postal o invitación impresa.',
    category: '3D y Editorial',
  },
  {
    value: 'book_page',
    label: 'Pasar página',
    description: 'Giro desde el lomo izquierdo como abrir un libro.',
    category: '3D y Editorial',
  },
  {
    value: 'swing_top',
    label: 'Péndulo superior',
    description: 'Apertura inclinada desde el borde superior como un sobre.',
    category: '3D y Editorial',
  },
  {
    value: 'curtain_open',
    label: 'Cortina central',
    description: 'Revelado horizontal simétrico desde el centro.',
    category: 'Revelado',
  },
  {
    value: 'iris_circle',
    label: 'Iris circular',
    description: 'Apertura circular cinematográfica desde el centro.',
    category: 'Revelado',
  },
];

/**
 * Returns the inactive/exit transform for a scene based on its chosen transitionType.
 * direction: -1 (previous/already passed scene), +1 (upcoming scene).
 */
export function getInactiveSceneTransform(
  camera: CameraConfig,
  direction: -1 | 1
): string {
  const type: TransitionType = camera.transitionType ?? 'camera_25d';

  switch (type) {
    case 'fade':
      return 'translate3d(0, 0, 0) scale(1)';
    case 'blur_fade':
      return 'translate3d(0, 0, 0) scale(1.04)';
    case 'slide_left':
      return `translate3d(${direction * 110}%, 0, 0) scale(0.98)`;
    case 'slide_right':
      return `translate3d(${direction * -110}%, 0, 0) scale(0.98)`;
    case 'slide_up':
      return `translate3d(0, ${direction * 55}%, 0) scale(0.98)`;
    case 'slide_down':
      return `translate3d(0, ${direction * -55}%, 0) scale(0.98)`;
    case 'diagonal_sweep':
      return `translate3d(${direction * 46}%, ${direction * 34}%, -60px) scale(0.94) rotate(${direction * 4}deg)`;
    case 'zoom':
      return direction === 1
        ? 'translate3d(0, 0, -140px) scale(0.84)'
        : 'translate3d(0, 0, 90px) scale(1.16)';
    case 'zoom_out':
      return direction === 1
        ? 'translate3d(0, 0, 120px) scale(1.22)'
        : 'translate3d(0, 0, -130px) scale(0.82)';
    case 'tilt_3d':
      return `translate3d(${direction * 38}%, 0, -110px) rotateY(${direction * -28}deg) scale(0.92)`;
    case 'flip_y':
      return `translate3d(0, 0, -80px) rotateY(${direction * -92}deg) scale(0.92)`;
    case 'book_page':
      return `translate3d(0, 0, 0) rotateY(${direction * -76}deg) scale(0.96)`;
    case 'swing_top':
      return `translate3d(0, ${direction * -12}%, -60px) rotateX(${direction * 44}deg) scale(0.95)`;
    case 'curtain_open':
      return 'translate3d(0, 0, 0) scale(1.03)';
    case 'iris_circle':
      return 'translate3d(0, 0, 0) scale(1.05)';
    case 'camera_25d':
    default:
      return `translate3d(${direction * Math.max(42, Math.abs(camera.x) + 32)}px, ${direction * Math.max(20, Math.abs(camera.y) * 0.4)}px, -90px) scale(0.95) rotate(${direction * 3.5}deg)`;
  }
}

function getTransformOrigin(type: TransitionType): string {
  if (type === 'book_page') return '0% 50%';
  if (type === 'swing_top') return '50% 0%';
  return '50% 50%';
}

function getClipPath(type: TransitionType, isActive: boolean): string | undefined {
  if (type === 'curtain_open') {
    return isActive ? 'inset(-18% -18% -18% -18%)' : 'inset(-18% 50% -18% 50%)';
  }
  if (type === 'iris_circle') {
    return isActive ? 'circle(145% at 50% 50%)' : 'circle(0% at 50% 50%)';
  }
  return undefined;
}

/**
 * Full inline style for a scene wrapper inside InvitationViewer.
 */
export function getSceneTransitionStyle(
  camera: CameraConfig,
  isActive: boolean,
  direction: -1 | 1
): CSSProperties {
  const type: TransitionType = camera.transitionType ?? 'camera_25d';
  const durationMs = camera.durationMs;
  const opacityMs =
    type === 'curtain_open' || type === 'iris_circle'
      ? Math.min(durationMs * 0.45, 500)
      : Math.min(durationMs * 0.78, 950);

  const transitionParts = [
    `opacity ${opacityMs}ms ease`,
    `transform ${durationMs}ms ${camera.easing}`,
  ];
  if (type === 'blur_fade') {
    transitionParts.push(`filter ${durationMs}ms ${camera.easing}`);
  }
  if (type === 'curtain_open' || type === 'iris_circle') {
    transitionParts.push(`clip-path ${durationMs}ms ${camera.easing}`);
  }

  return {
    transformStyle: 'preserve-3d',
    transformOrigin: getTransformOrigin(type),
    backfaceVisibility: type === 'flip_y' || type === 'book_page' ? 'hidden' : undefined,
    opacity: isActive ? 1 : 0,
    pointerEvents: isActive ? 'auto' : 'none',
    transform: isActive
      ? 'translate3d(0, 0, 0) scale(1) rotate(0deg) rotateX(0deg) rotateY(0deg)'
      : getInactiveSceneTransform(camera, direction),
    filter: type === 'blur_fade' ? (isActive ? 'blur(0px)' : 'blur(12px)') : undefined,
    clipPath: getClipPath(type, isActive),
    transition: transitionParts.join(', '),
  };
}

/**
 * Preview transform used inside the Desktop Editor when testing a scene transition.
 */
export function getEditorPreviewTransform(camera: CameraConfig): string {
  const type: TransitionType = camera.transitionType ?? 'camera_25d';

  switch (type) {
    case 'fade':
      return 'translate3d(0, 0, 0) scale(0.99)';
    case 'blur_fade':
      return 'translate3d(0, 0, 0) scale(1.04)';
    case 'slide_left':
      return 'translate3d(28%, 0, 0) scale(0.98)';
    case 'slide_right':
      return 'translate3d(-28%, 0, 0) scale(0.98)';
    case 'slide_up':
      return 'translate3d(0, 22%, 0) scale(0.98)';
    case 'slide_down':
      return 'translate3d(0, -22%, 0) scale(0.98)';
    case 'diagonal_sweep':
      return 'translate3d(22%, 18%, -40px) scale(0.94) rotate(3.5deg)';
    case 'zoom':
      return 'translate3d(0, 0, -120px) scale(0.86)';
    case 'zoom_out':
      return 'translate3d(0, 0, 90px) scale(1.18)';
    case 'tilt_3d':
      return 'translate3d(16%, 0, -90px) rotateY(-24deg) scale(0.94)';
    case 'flip_y':
      return 'translate3d(0, 0, -60px) rotateY(-78deg) scale(0.92)';
    case 'book_page':
      return 'translate3d(0, 0, 0) rotateY(-58deg) scale(0.96)';
    case 'swing_top':
      return 'translate3d(0, -8%, -40px) rotateX(36deg) scale(0.95)';
    case 'curtain_open':
      return 'translate3d(0, 0, 0) scale(1.03)';
    case 'iris_circle':
      return 'translate3d(0, 0, 0) scale(1.05)';
    case 'camera_25d':
    default:
      return `translate3d(${(-camera.x * 0.25).toFixed(1)}px, ${(-camera.y * 0.18).toFixed(1)}px, 0) scale(${camera.scale}) rotate(${(camera.rotate * 0.45).toFixed(1)}deg)`;
  }
}

/**
 * Full inline preview style used inside EditorCanvas when animating a scene transition.
 */
export function getEditorPreviewStyle(
  camera: CameraConfig,
  animating: boolean,
  restTransform: string
): CSSProperties {
  const type: TransitionType = camera.transitionType ?? 'camera_25d';
  const durationMs = camera.durationMs;

  if (!animating) {
    return {
      perspective: '900px',
      transformOrigin: getTransformOrigin(type),
      transform: restTransform,
      opacity: 1,
      filter: type === 'blur_fade' ? 'blur(0px)' : undefined,
      clipPath: getClipPath(type, true),
      transition: `transform 160ms ease-out, opacity 260ms ease${
        type === 'blur_fade' ? ', filter 260ms ease' : ''
      }${type === 'curtain_open' || type === 'iris_circle' ? ', clip-path 320ms ease' : ''}`,
    };
  }

  return {
    perspective: '900px',
    transformOrigin: getTransformOrigin(type),
    transform: getEditorPreviewTransform(camera),
    opacity: type === 'fade' || type === 'blur_fade' ? 0.12 : type === 'curtain_open' || type === 'iris_circle' ? 0.72 : 1,
    filter: type === 'blur_fade' ? 'blur(10px)' : undefined,
    clipPath: getClipPath(type, false),
    transition: `transform ${durationMs}ms ${camera.easing}, opacity ${Math.min(durationMs, 750)}ms ease${
      type === 'blur_fade' ? `, filter ${durationMs}ms ${camera.easing}` : ''
    }${type === 'curtain_open' || type === 'iris_circle' ? `, clip-path ${durationMs}ms ${camera.easing}` : ''}`,
  };
}
