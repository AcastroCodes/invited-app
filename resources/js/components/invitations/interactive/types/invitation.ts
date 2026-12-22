export type InvitationStatus = 'draft' | 'published' | 'archived';

export type ElementType =
  | 'text'
  | 'svg_ornament'
  | 'image'
  | 'button'
  | 'video'
  | 'gallery'
  | 'countdown'
  | 'timeline'
  | 'swatches'
  | 'map';

export type ActionType = 'rsvp' | 'map' | 'calendar' | 'url' | 'copy';

export type ParticlePreset =
  | 'dandelion'
  | 'gold_dust'
  | 'petals'
  | 'sparkles'
  | 'bokeh'
  | 'fireflies'
  | 'confetti'
  | 'snow'
  | 'none';

export type ParticleDirection = 'default' | 'up' | 'down' | 'drift';

export type ParticleLayer = 'front' | 'back';

export type MapStyleMode = 'theme' | 'custom' | 'classic' | 'dark' | 'light' | 'sepia';

export type BackgroundStyle = 'radial' | 'linear' | 'solid' | 'image' | 'video';

export type TexturePreset = 'none' | 'fine_paper' | 'linen' | 'film';

export type FontFamilyKey =
  | 'Great Vibes'
  | 'Pinyon Script'
  | 'Cormorant Garamond'
  | 'Cinzel'
  | 'Plus Jakarta Sans';

export type OrnamentSourceType = 'preset' | 'svg' | 'image' | 'video';

export type OrnamentAnimation = 'none' | 'sway' | 'float' | 'pulse';

export type OrnamentVideoKeyMode = 'chroma' | 'screen' | 'alpha';

export type BotanicalOrnamentId =
  | 'ranunculus'
  | 'magnolia-branch'
  | 'berry-sprig'
  | 'wildflower-cluster'
  | 'hanging-rose'
  | 'dandelion-seed'
  | 'corner-botanical'
  | 'divider-ornament';

export type EasingCurve =
  | 'cubic-bezier(0.22, 1, 0.36, 1)'
  | 'cubic-bezier(0.16, 1, 0.3, 1)'
  | 'cubic-bezier(0.65, 0, 0.35, 1)'
  | 'cubic-bezier(0.34, 1.56, 0.64, 1)'
  | 'ease-in-out';

export interface SafeAreas {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface CanvasConfig {
  width: number;
  height: number;
  aspectRatio: '9:16';
  safeAreas: SafeAreas;
}

export interface AudioTrack {
  id: string;
  title: string;
  url: string;
  volume: number; // 0 to 100
  loop: boolean;
  startAtSec?: number; // default start offset in seconds
}

export type SceneAudioMode = 'inherit' | 'track' | 'mute';

export interface SceneAudioConfig {
  mode: SceneAudioMode;
  trackId?: string;
  startAtSec?: number; // override start time in seconds when entering this scene
  fadeMs?: number; // crossfade duration in ms
}

export interface ThemeConfig {
  presetId: string;
  name: string;
  backgroundColor: string;
  backgroundGlowColor?: string;
  backgroundStyle?: BackgroundStyle;
  backgroundGradient: string;
  backgroundImageUrl?: string;
  backgroundImageOpacity?: number; // 0 to 100 (shared media opacity)
  backgroundImageBlur?: number; // 0 to 20 px (shared media blur)
  backgroundVideoUrl?: string;
  backgroundVideoPosterUrl?: string;
  backgroundVideoSpeed?: number; // 0.25 to 2.0
  backgroundVideoLoop?: boolean;
  texturePreset?: TexturePreset;
  ambientGlowOpacity?: number; // 0 to 100
  vignetteOpacity: number;
  accentColor: string;
  secondaryAccent: string;
  textPrimary: string;
  textMuted: string;
  particleType: ParticlePreset;
  particleDensity: number; // 0 to 100
  particleSpeed: number; // 0.2 to 2.5
  particleColor?: string; // optional override; falls back to accentColor
  particleSize?: number; // 0.5 to 2.0 multiplier
  particleOpacity?: number; // 10 to 100
  particleDirection?: ParticleDirection;
  particleLayer?: ParticleLayer;
  particleInteractive?: boolean; // gentle cursor/touch breeze
  particleBurstEnabled?: boolean; // burst on opening / RSVP
  parallaxStrength: number; // 0 to 100
  ambientAudioEnabled: boolean;
  audioUrl?: string;
  audioTitle?: string;
  audioVolume?: number; // 0 to 100
  audioLoop?: boolean;
  audioTracks?: AudioTrack[];
  globalAudioTrackId?: string;
  openingGateEnabled: boolean;
  openingGateLabel: string;
}

export type TransitionType =
  | 'camera_25d'
  | 'fade'
  | 'blur_fade'
  | 'slide_left'
  | 'slide_right'
  | 'slide_up'
  | 'slide_down'
  | 'diagonal_sweep'
  | 'zoom'
  | 'zoom_out'
  | 'tilt_3d'
  | 'flip_y'
  | 'book_page'
  | 'swing_top'
  | 'curtain_open'
  | 'iris_circle';

export interface CameraConfig {
  x: number; // px offset (-240 to 240)
  y: number; // px offset (-320 to 320)
  scale: number; // 0.6 to 1.8
  rotate: number; // degrees (-25 to 25)
  durationMs: number; // transition duration
  holdMs: number; // auto-story delay before advancing
  easing: EasingCurve;
  transitionType?: TransitionType;
}

export interface ElementAction {
  type: ActionType;
  label?: string;
  address?: string;
  mapUrl?: string;
  eventTitle?: string;
  eventStartIso?: string;
  eventEndIso?: string;
  eventLocation?: string;
  eventDescription?: string;
  url?: string;
  copyText?: string;
  copyLabel?: string;
  placeName?: string;
  lat?: number;
  lng?: number;
  zoom?: number;
  mapStyle?: MapStyleMode;
  mapBaseColor?: string;
  mapPinColor?: string;
  mapTintStrength?: number;
}

export interface BaseElement {
  id: string;
  type: ElementType;
  name: string;
  x: number; // % of canvas width (0-100)
  y: number; // % of canvas height (0-100)
  width: number; // % of canvas width (5-120)
  rotate: number; // degrees
  opacity: number; // 0-1
  depth: number; // parallax depth (-200 to +150)
  zIndex: number;
  hidden?: boolean;
}

export interface TextElement extends BaseElement {
  type: 'text';
  content: string;
  fontFamily: FontFamilyKey;
  fontSize: number; // px on 390x844 base
  fontWeight: 400 | 500 | 600 | 700;
  fontStyle: 'normal' | 'italic';
  color: string;
  foilGradient?: boolean;
  letterSpacing: number; // em
  lineHeight: number;
  textAlign: 'left' | 'center' | 'right';
  textTransform?: 'none' | 'uppercase';
}

export interface OrnamentElement extends BaseElement {
  type: 'svg_ornament';
  ornamentId: BotanicalOrnamentId;
  color: string;
  scale: number;
  flipX?: boolean;
  flipY?: boolean;
  strokeWidth?: number;
  sourceType?: OrnamentSourceType;
  customSrc?: string;
  recolorCustom?: boolean;
  videoKeyMode?: OrnamentVideoKeyMode;
  chromaColor?: string;
  chromaSimilarity?: number; // 0 to 100
  chromaSmoothness?: number; // 0 to 100
  chromaSpill?: number; // 0 to 100
  videoSpeed?: number; // 0.3 to 2.0
  animation?: OrnamentAnimation;
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string;
  alt: string;
  objectFit: 'cover' | 'contain';
  borderRadius: number;
}

export interface ButtonElement extends BaseElement {
  type: 'button';
  label: string;
  styleVariant: 'outline-gold' | 'solid-gold' | 'ghost-gold';
  fontFamily: FontFamilyKey;
  fontSize: number;
  color: string;
  backgroundColor?: string;
  action: ElementAction;
}

export interface VideoElement extends BaseElement {
  type: 'video';
  src: string; // MP4/WebM URL, data URL, YouTube or Vimeo link
  posterUrl?: string;
  caption?: string;
  aspectRatio: '16:9' | '9:16' | '4:5' | '1:1';
  borderRadius: number;
  autoplay?: boolean;
  muted?: boolean;
  loop?: boolean;
  controls?: boolean;
}

export interface GalleryPhotoItem {
  id: string;
  src: string;
  caption?: string;
}

export interface GalleryElement extends BaseElement {
  type: 'gallery';
  items: GalleryPhotoItem[];
  layout: 'carousel' | 'grid';
  borderRadius: number;
  accentColor: string;
}

export interface CountdownElement extends BaseElement {
  type: 'countdown';
  targetIso: string;
  color: string;
  labelColor: string;
  showSeconds: boolean;
}

export interface TimelineItem {
  id: string;
  time: string;
  title: string;
  detail?: string;
}

export interface TimelineElement extends BaseElement {
  type: 'timeline';
  items: TimelineItem[];
  color: string;
  accentColor: string;
}

export interface SwatchItem {
  id: string;
  hex: string;
  label: string;
}

export interface SwatchesElement extends BaseElement {
  type: 'swatches';
  title?: string;
  items: SwatchItem[];
  color: string;
}

export interface MapElement extends BaseElement {
  type: 'map';
  placeName?: string;
  address: string;
  lat: number;
  lng: number;
  zoom: number;
  heightPx: number;
  borderRadius: number;
  mapStyle: MapStyleMode;
  baseColor?: string;
  pinColor?: string;
  tintStrength?: number; // 0 to 100
  showAddressCard?: boolean;
  showOpenButton?: boolean;
}

export type InvitationElement =
  | TextElement
  | OrnamentElement
  | ImageElement
  | ButtonElement
  | VideoElement
  | GalleryElement
  | CountdownElement
  | TimelineElement
  | SwatchesElement
  | MapElement;

export interface SceneBackgroundOverride {
  enabled: boolean;
  backgroundStyle?: BackgroundStyle;
  backgroundColor?: string;
  backgroundGlowColor?: string;
  backgroundImageUrl?: string;
  backgroundVideoUrl?: string;
  backgroundVideoPosterUrl?: string;
  backgroundVideoSpeed?: number;
  backgroundVideoLoop?: boolean;
  overlayOpacity?: number; // 0 to 100
}

export interface InvitationScene {
  id: string;
  name: string;
  subtitle?: string;
  hidden?: boolean;
  backgroundOverlay?: string;
  backgroundOverride?: SceneBackgroundOverride;
  audio?: SceneAudioConfig;
  camera: CameraConfig;
  elements: InvitationElement[];
}

export interface InvitationEventMeta {
  coupleTitle: string;
  monogram: string;
  dateDisplay: string;
  rsvpDeadline: string;
  venueSummary: string;
}

export interface InvitationSchema {
  id: string;
  slug: string;
  version: number;
  status: InvitationStatus;
  userId?: string;
  updatedAt: string;
  publishedAt?: string | null;
  meta: InvitationEventMeta;
  canvas: CanvasConfig;
  theme: ThemeConfig;
  scenes: InvitationScene[];
}

export interface RsvpSubmission {
  id: string;
  invitationSlug: string;
  guestName: string;
  email: string;
  attending: 'yes' | 'no' | 'maybe';
  guestsCount: number;
  dietaryNotes: string;
  message: string;
  submittedAt: string;
  synced: boolean;
}

export interface UploadedAsset {
  id: string;
  url: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}

export type SaveStatus = 'saved' | 'saving' | 'offline_pending' | 'conflict' | 'error';

export interface OfflineQueueItem {
  id: string;
  kind: 'save_invitation' | 'publish_invitation' | 'submit_rsvp';
  payload: unknown;
  createdAt: string;
}
