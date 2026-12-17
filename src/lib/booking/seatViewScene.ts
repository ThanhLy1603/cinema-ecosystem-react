import {
   AmbientLight,
   BoxGeometry,
   BufferGeometry,
   CanvasTexture,
   Color,
   FogExp2,
   Float32BufferAttribute,
   HemisphereLight,
   InstancedMesh,
   MathUtils,
   Mesh,
   MeshBasicMaterial,
   MeshLambertMaterial,
   NoBlending,
   Object3D,
   PerspectiveCamera,
   PlaneGeometry,
   PointLight,
   Points,
   PointsMaterial,
   RepeatWrapping,
   Scene,
   SphereGeometry,
   SRGBColorSpace,
   VideoTexture,
   WebGLRenderer,
   type Material,
} from 'three';
import { CSS3DObject, CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { getRowIndex } from '@/lib/cinema/seatMap';
import { buildYoutubeScreenEmbedUrl, type TrailerSource } from '@/lib/movie/trailer';
import type { ScreenType } from '@/types/cinema/cinema';
import {
   SEAT_VIEW_CELL_PITCH,
   SEAT_VIEW_ROW_PITCH,
   getRowDistance,
   getScreenCenterY,
   getSeatCenterX,
   getSeatEyePoint,
   getSeatFloorHeight,
   type SeatViewLayout,
   type SeatViewPoint,
   type SeatViewSeat,
} from './seatViewGeometry';

export interface SeatViewSceneOptions {
   container: HTMLElement;
   layout: SeatViewLayout;
   seats: SeatViewSeat[];
   screenType: ScreenType;
   posterUrl: string | null;
   trailerSource: TrailerSource | null;
   movieTitle: string;
   viewSeat: SeatViewSeat;
   selectedSeatIds: ReadonlySet<number>;
}

export interface SeatViewController {
   setViewSeat(seatViewSeat: SeatViewSeat): void;
   updateSeats(seats: SeatViewSeat[], selectedSeatIds: ReadonlySet<number>): void;
   resetView(): void;
   setTrailerMuted(isMuted: boolean): void;
   dispose(): void;
}

interface SeatViewTheme {
   wallColor: string;
   ledColor: number;
   glowColor: number;
}

interface ViewState {
   x: number;
   y: number;
   z: number;
   yaw: number;
   pitch: number;
   yawOffset: number;
   pitchOffset: number;
}

interface ViewTransition {
   startTime: number;
   from: ViewState;
   to: ViewState;
}

const THEMES: Record<ScreenType, SeatViewTheme> = {
   '2D': { wallColor: '#6a56b8', ledColor: 0xb894ff, glowColor: 0xc9b8ff },
   '3D': { wallColor: '#2f7f9c', ledColor: 0x57e3ff, glowColor: 0xb4f0ff },
   IMAX: { wallColor: '#2f58b8', ledColor: 0x7ab4ff, glowColor: 0xc2d9ff },
   '4DX': { wallColor: '#a23a58', ledColor: 0xff6b80, glowColor: 0xffc2cb },
};

const SEAT_TYPE_COLORS: Record<string, string> = {
   STANDARD: '#5b4fc4',
   VIP: '#a97c24',
   SWEETBOX: '#c4558f',
};

const SEAT_STATE_COLORS: Record<'selected' | 'sold' | 'held' | 'maintenance', string> = {
   selected: '#8fd600',
   sold: '#7a2430',
   held: '#b8742a',
   maintenance: '#2c2a38',
};

const SKIN_COLORS: string[] = ['#f2c9a5', '#e0ac80', '#c58c63', '#8d5a3b', '#6b4430'];
const HAIR_COLORS: string[] = ['#1b1410', '#2c1d12', '#4a3322', '#0f0f12', '#7a5a3a', '#9a9a9a', '#3b2a20'];
const SHIRT_COLORS: string[] = [
   '#e4572e',
   '#3f88c5',
   '#f3a712',
   '#5b8e7d',
   '#a23b72',
   '#2e4057',
   '#d9d9d9',
   '#6a4c93',
   '#1d3557',
   '#c1121f',
];

const SEAT_WIDTH_GAP: number = 0.06;
const ARM_THICKNESS: number = 0.08;
const TARGET_HORIZONTAL_FIELD_OF_VIEW: number = (88 * Math.PI) / 180;
const MIN_VERTICAL_FIELD_OF_VIEW: number = 60;
const MAX_VERTICAL_FIELD_OF_VIEW: number = 100;
const MIN_ZOOM: number = 0.55;
const MAX_ZOOM: number = 1.25;
const MAX_PITCH_OFFSET: number = 1.3;
const FULL_TURN: number = Math.PI * 2;
const DRAG_SENSITIVITY: number = 0.0032;
const KEY_ROTATION_STEP: number = 0.08;
const TRANSITION_DURATION: number = 650;
const SCREEN_CANVAS_WIDTH: number = 1600;
const STAR_COUNT: number = 260;

function createRandom(seed: number): () => number {
   let state: number = seed;
   return function nextRandom(): number {
      state = (state + 0x6d2b79f5) | 0;
      let mixed: number = Math.imul(state ^ (state >>> 15), 1 | state);
      mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
      return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
   };
}

function easeInOut(progress: number): number {
   return progress < 0.5 ? 4 * progress * progress * progress : 1 - Math.pow(-2 * progress + 2, 3) / 2;
}

function lerp(from: number, to: number, progress: number): number {
   return from + (to - from) * progress;
}

function createWallTexture(wallColor: string): CanvasTexture {
   const tileCount: number = 8;
   const canvasSize: number = 512;
   const tileSize: number = canvasSize / tileCount;
   const canvas: HTMLCanvasElement = document.createElement('canvas');
   canvas.width = canvasSize;
   canvas.height = canvasSize;
   const context: CanvasRenderingContext2D = canvas.getContext('2d') as CanvasRenderingContext2D;
   const baseColor: Color = new Color(wallColor);
   const random: () => number = createRandom(7);
   context.fillStyle = '#0b0818';
   context.fillRect(0, 0, canvasSize, canvasSize);
   for (let tileRow: number = 0; tileRow < tileCount; tileRow += 1) {
      for (let tileColumn: number = 0; tileColumn < tileCount; tileColumn += 1) {
         const brightness: number = 0.32 + random() * 0.4;
         const tileColor: Color = baseColor.clone().multiplyScalar(brightness);
         context.fillStyle = `#${tileColor.getHexString()}`;
         context.fillRect(tileColumn * tileSize + 2, tileRow * tileSize + 2, tileSize - 4, tileSize - 4);
      }
   }
   const wallTexture: CanvasTexture = new CanvasTexture(canvas);
   wallTexture.wrapS = RepeatWrapping;
   wallTexture.wrapT = RepeatWrapping;
   wallTexture.colorSpace = SRGBColorSpace;
   wallTexture.anisotropy = 4;
   return wallTexture;
}

function paintScreen(
   canvas: HTMLCanvasElement,
   posterImage: HTMLImageElement | null,
   movieTitle: string,
   theme: SeatViewTheme,
): void {
   const context: CanvasRenderingContext2D = canvas.getContext('2d') as CanvasRenderingContext2D;
   const { width, height }: { width: number; height: number } = canvas;
   const glowColor: Color = new Color(theme.glowColor);
   const gradient: CanvasGradient = context.createLinearGradient(0, 0, width, height);
   gradient.addColorStop(0, `#${glowColor.clone().multiplyScalar(0.28).getHexString()}`);
   gradient.addColorStop(1, '#0a0716');
   context.fillStyle = gradient;
   context.fillRect(0, 0, width, height);

   if (posterImage !== null && posterImage.naturalWidth > 0) {
      const coverScale: number = Math.max(width / posterImage.naturalWidth, height / posterImage.naturalHeight);
      const coverWidth: number = posterImage.naturalWidth * coverScale;
      const coverHeight: number = posterImage.naturalHeight * coverScale;
      context.save();
      const supportsFilter: boolean = 'filter' in context;
      if (supportsFilter) {
         context.filter = 'blur(26px) brightness(0.62) saturate(1.2)';
      }
      context.drawImage(posterImage, (width - coverWidth) / 2, (height - coverHeight) / 2, coverWidth, coverHeight);
      context.restore();
      if (!supportsFilter) {
         context.fillStyle = 'rgba(8, 6, 20, 0.7)';
         context.fillRect(0, 0, width, height);
      }
      const posterHeight: number = height * 0.88;
      const posterWidth: number = (posterHeight * posterImage.naturalWidth) / posterImage.naturalHeight;
      context.save();
      context.shadowColor = 'rgba(0, 0, 0, 0.6)';
      context.shadowBlur = 40;
      context.drawImage(posterImage, (width - posterWidth) / 2, (height - posterHeight) / 2, posterWidth, posterHeight);
      context.restore();
      return;
   }

   context.fillStyle = '#ffffff';
   context.textAlign = 'center';
   context.textBaseline = 'middle';
   context.font = '700 96px system-ui, sans-serif';
   context.fillText(movieTitle, width / 2, height / 2, width * 0.82);
}

function createScreenTexture(
   layout: SeatViewLayout,
   movieTitle: string,
   theme: SeatViewTheme,
): { screenTexture: CanvasTexture; repaint: (posterImage: HTMLImageElement | null) => void } {
   const canvas: HTMLCanvasElement = document.createElement('canvas');
   canvas.width = SCREEN_CANVAS_WIDTH;
   canvas.height = Math.round((SCREEN_CANVAS_WIDTH * layout.screenHeight) / layout.screenWidth);
   paintScreen(canvas, null, movieTitle, theme);
   const screenTexture: CanvasTexture = new CanvasTexture(canvas);
   screenTexture.colorSpace = SRGBColorSpace;
   screenTexture.anisotropy = 4;
   function repaint(posterImage: HTMLImageElement | null): void {
      paintScreen(canvas, posterImage, movieTitle, theme);
      screenTexture.needsUpdate = true;
   }
   return { screenTexture, repaint };
}

function resolveSeatColor(seatViewSeat: SeatViewSeat, isSelected: boolean): Color {
   if (isSelected) {
      return new Color(SEAT_STATE_COLORS.selected);
   }
   if (seatViewSeat.state === 'SOLD') {
      return new Color(SEAT_STATE_COLORS.sold);
   }
   if (seatViewSeat.state === 'HELD') {
      return new Color(SEAT_STATE_COLORS.held);
   }
   if (seatViewSeat.state === 'UNAVAILABLE') {
      return new Color(SEAT_STATE_COLORS.maintenance);
   }
   return new Color(SEAT_TYPE_COLORS[seatViewSeat.type] ?? SEAT_TYPE_COLORS.STANDARD);
}

function createBoxMesh(geometry: BufferGeometry, material: Material, x: number, y: number, z: number): Mesh {
   const mesh: Mesh = new Mesh(geometry, material);
   mesh.position.set(x, y, z);
   return mesh;
}

function buildStars(layout: SeatViewLayout): Points {
   const random: () => number = createRandom(21);
   const positions: number[] = [];
   for (let starIndex: number = 0; starIndex < STAR_COUNT; starIndex += 1) {
      positions.push(
         (random() - 0.5) * (layout.hallWidth - 0.6),
         layout.ceilingHeight - 0.03,
         0.3 + random() * (layout.backDistance - 0.3),
      );
   }
   const starGeometry: BufferGeometry = new BufferGeometry();
   starGeometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
   const starMaterial: PointsMaterial = new PointsMaterial({
      color: 0xffffff,
      size: 0.08,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
   });
   return new Points(starGeometry, starMaterial);
}

export function createSeatViewScene(options: SeatViewSceneOptions): SeatViewController {
   const { container, layout, screenType, posterUrl, movieTitle, trailerSource }: SeatViewSceneOptions = options;
   const isEmbeddedTrailer: boolean = trailerSource?.kind === 'youtube';
   const theme: SeatViewTheme = THEMES[screenType];
   const renderer: WebGLRenderer = new WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
   });
   renderer.setClearColor(0x07050f, isEmbeddedTrailer ? 0 : 1);
   renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
   const canvasElement: HTMLCanvasElement = renderer.domElement;
   canvasElement.style.display = 'block';
   canvasElement.style.width = '100%';
   canvasElement.style.height = '100%';
   canvasElement.style.touchAction = 'none';
   canvasElement.style.position = 'absolute';
   canvasElement.style.inset = '0';
   canvasElement.style.zIndex = '1';
   canvasElement.tabIndex = 0;
   container.style.position = 'relative';
   container.style.zIndex = '0';
   container.appendChild(canvasElement);

   const scene: Scene = new Scene();
   scene.fog = new FogExp2(0x07050f, 0.018);
   const camera: PerspectiveCamera = new PerspectiveCamera(62, 1, 0.1, 140);
   const disposables: { dispose: () => void }[] = [];
   const hallHalfWidth: number = layout.hallWidth / 2;
   const frontZ: number = -0.6;
   const hallLength: number = layout.backDistance - frontZ;
   const hallCenterZ: number = (layout.backDistance + frontZ) / 2;
   const screenCenterY: number = getScreenCenterY(layout);

   function track<ResourceType extends { dispose: () => void }>(resource: ResourceType): ResourceType {
      disposables.push(resource);
      return resource;
   }

   scene.add(new AmbientLight(0xffffff, 0.3));
   scene.add(new HemisphereLight(0xb6a6ff, 0x120a26, 0.7));
   const screenLight: PointLight = new PointLight(theme.glowColor, 110, 0, 1.6);
   screenLight.position.set(0, screenCenterY, 2.2);
   scene.add(screenLight);
   const hallLight: PointLight = new PointLight(0xffe2c4, 40, 0, 1.6);
   hallLight.position.set(0, layout.ceilingHeight - 0.6, layout.backDistance * 0.55);
   scene.add(hallLight);

   const wallTexture: CanvasTexture = track(createWallTexture(theme.wallColor));
   const sideWallMaterial: MeshLambertMaterial = track(new MeshLambertMaterial({ map: wallTexture }));
   const sideWallGeometry: PlaneGeometry = track(new PlaneGeometry(hallLength, layout.ceilingHeight));
   const leftWall: Mesh = new Mesh(sideWallGeometry, sideWallMaterial);
   leftWall.position.set(-hallHalfWidth, layout.ceilingHeight / 2, hallCenterZ);
   leftWall.rotation.y = Math.PI / 2;
   const rightWall: Mesh = new Mesh(sideWallGeometry, sideWallMaterial);
   rightWall.position.set(hallHalfWidth, layout.ceilingHeight / 2, hallCenterZ);
   rightWall.rotation.y = -Math.PI / 2;
   wallTexture.repeat.set(hallLength / 4.8, layout.ceilingHeight / 4.8);
   scene.add(leftWall, rightWall);

   const endWallGeometry: PlaneGeometry = track(new PlaneGeometry(layout.hallWidth, layout.ceilingHeight));
   const frontWall: Mesh = new Mesh(endWallGeometry, track(new MeshLambertMaterial({ color: 0x050409 })));
   frontWall.position.set(0, layout.ceilingHeight / 2, frontZ);
   const backWallTexture: CanvasTexture = track(createWallTexture(theme.wallColor));
   backWallTexture.repeat.set(layout.hallWidth / 4.8, layout.ceilingHeight / 4.8);
   const backWall: Mesh = new Mesh(endWallGeometry, track(new MeshLambertMaterial({ map: backWallTexture })));
   backWall.position.set(0, layout.ceilingHeight / 2, layout.backDistance);
   backWall.rotation.y = Math.PI;
   const ceilingGeometry: PlaneGeometry = track(new PlaneGeometry(layout.hallWidth, hallLength));
   const ceiling: Mesh = new Mesh(ceilingGeometry, track(new MeshLambertMaterial({ color: 0x0b0817 })));
   ceiling.position.set(0, layout.ceilingHeight, hallCenterZ);
   ceiling.rotation.x = Math.PI / 2;
   scene.add(frontWall, backWall, ceiling);
   const stars: Points = buildStars(layout);
   track(stars.geometry);
   track(stars.material as PointsMaterial);
   scene.add(stars);

   const exitSignMaterial: MeshBasicMaterial = track(new MeshBasicMaterial({ color: 0x3dff7a }));
   const exitSignGeometry: BoxGeometry = track(new BoxGeometry(0.6, 0.22, 0.04));
   for (const side of [-1, 1]) {
      scene.add(
         createBoxMesh(
            exitSignGeometry,
            exitSignMaterial,
            side * (hallHalfWidth - 1.1),
            layout.ceilingHeight - 1.3,
            layout.backDistance - 0.03,
         ),
      );
   }
   scene.add(
      createBoxMesh(
         track(new BoxGeometry(2.2, 0.55, 0.05)),
         track(new MeshBasicMaterial({ color: 0xcfe0ff })),
         0,
         layout.ceilingHeight - 1.8,
         layout.backDistance - 0.03,
      ),
   );
   const backLight: PointLight = new PointLight(0xffd9b0, 30, 0, 1.6);
   backLight.position.set(0, layout.ceilingHeight - 0.8, layout.backDistance - 1.2);
   scene.add(backLight);

   const ledMaterial: MeshBasicMaterial = track(new MeshBasicMaterial({ color: theme.ledColor }));
   const ledGeometry: BoxGeometry = track(new BoxGeometry(0.06, 0.06, hallLength - 0.4));
   for (const ledHeightRatio of [0.42, 0.7, 0.96]) {
      for (const side of [-1, 1]) {
         scene.add(
            createBoxMesh(
               ledGeometry,
               ledMaterial,
               side * (hallHalfWidth - 0.03),
               layout.ceilingHeight * ledHeightRatio,
               hallCenterZ,
            ),
         );
      }
   }

   const airConditionerMaterial: MeshLambertMaterial = track(new MeshLambertMaterial({ color: 0xeceef4 }));
   const airConditionerSlotMaterial: MeshLambertMaterial = track(new MeshLambertMaterial({ color: 0x1b1d26 }));
   const airConditionerLightMaterial: MeshBasicMaterial = track(new MeshBasicMaterial({ color: 0x45f08a }));
   const cassetteBodyGeometry: BoxGeometry = track(new BoxGeometry(1.1, 0.14, 1.1));
   const cassetteGrilleGeometry: BoxGeometry = track(new BoxGeometry(0.86, 0.03, 0.86));
   const cassetteLightGeometry: BoxGeometry = track(new BoxGeometry(0.06, 0.03, 0.06));
   const cassetteXs: number[] = layout.hallWidth > 11 ? [-layout.hallWidth * 0.25, layout.hallWidth * 0.25] : [0];
   for (let cassetteZ: number = 3.5; cassetteZ < layout.backDistance - 1.2; cassetteZ += 4.6) {
      for (const cassetteX of cassetteXs) {
         const cassetteY: number = layout.ceilingHeight - 0.08;
         scene.add(createBoxMesh(cassetteBodyGeometry, airConditionerMaterial, cassetteX, cassetteY, cassetteZ));
         scene.add(
            createBoxMesh(cassetteGrilleGeometry, airConditionerSlotMaterial, cassetteX, cassetteY - 0.08, cassetteZ),
         );
         scene.add(
            createBoxMesh(
               cassetteLightGeometry,
               airConditionerLightMaterial,
               cassetteX + 0.46,
               cassetteY - 0.075,
               cassetteZ + 0.46,
            ),
         );
      }
   }
   const wallUnitBodyGeometry: BoxGeometry = track(new BoxGeometry(0.24, 0.34, 1.2));
   const wallUnitSlotGeometry: BoxGeometry = track(new BoxGeometry(0.03, 0.07, 1.0));
   const wallUnitLightGeometry: BoxGeometry = track(new BoxGeometry(0.03, 0.04, 0.04));
   for (let wallUnitZ: number = 4; wallUnitZ < layout.backDistance - 1.5; wallUnitZ += 6.5) {
      for (const side of [-1, 1]) {
         const wallUnitX: number = side * (hallHalfWidth - 0.12);
         const wallUnitY: number = layout.ceilingHeight * 0.83;
         scene.add(createBoxMesh(wallUnitBodyGeometry, airConditionerMaterial, wallUnitX, wallUnitY, wallUnitZ));
         scene.add(
            createBoxMesh(
               wallUnitSlotGeometry,
               airConditionerSlotMaterial,
               side * (hallHalfWidth - 0.245),
               wallUnitY - 0.1,
               wallUnitZ,
            ),
         );
         scene.add(
            createBoxMesh(
               wallUnitLightGeometry,
               airConditionerLightMaterial,
               side * (hallHalfWidth - 0.245),
               wallUnitY + 0.08,
               wallUnitZ + 0.5,
            ),
         );
      }
   }

   const carpetMaterial: MeshLambertMaterial = track(new MeshLambertMaterial({ color: 0x241a40 }));
   const frontFloorLength: number = getRowDistance(layout, 0) - SEAT_VIEW_ROW_PITCH / 2 - frontZ;
   const frontFloor: Mesh = createBoxMesh(
      track(new BoxGeometry(layout.hallWidth, 0.1, frontFloorLength)),
      carpetMaterial,
      0,
      -0.05,
      frontZ + frontFloorLength / 2,
   );
   scene.add(frontFloor);
   const riserGeometry: BoxGeometry = track(new BoxGeometry(layout.hallWidth - 0.1, 0.045, 0.03));
   for (let rowIndex: number = 0; rowIndex < layout.rowCount; rowIndex += 1) {
      const floorHeight: number = getSeatFloorHeight(rowIndex);
      const platformHeight: number = Math.max(floorHeight, 0) + 0.1;
      const rowZ: number = getRowDistance(layout, rowIndex);
      const platform: Mesh = createBoxMesh(
         track(new BoxGeometry(layout.hallWidth, platformHeight, SEAT_VIEW_ROW_PITCH)),
         carpetMaterial,
         0,
         floorHeight - platformHeight / 2,
         rowZ,
      );
      scene.add(platform);
      scene.add(
         createBoxMesh(riserGeometry, ledMaterial, 0, floorHeight - 0.05, rowZ - SEAT_VIEW_ROW_PITCH / 2 + 0.02),
      );
   }

   const screenFrame: Mesh = createBoxMesh(
      track(new BoxGeometry(layout.screenWidth + 0.5, layout.screenHeight + 0.5, 0.2)),
      track(new MeshBasicMaterial({ color: 0x020205 })),
      0,
      screenCenterY,
      -0.2,
   );
   scene.add(screenFrame);
   const {
      screenTexture,
      repaint,
   }: { screenTexture: CanvasTexture; repaint: (image: HTMLImageElement | null) => void } = createScreenTexture(
      layout,
      movieTitle,
      theme,
   );
   track(screenTexture);
   const screenMaterial: MeshBasicMaterial = track(
      isEmbeddedTrailer
         ? new MeshBasicMaterial({ color: 0x000000, opacity: 0, blending: NoBlending })
         : new MeshBasicMaterial({ map: screenTexture, toneMapped: false }),
   );
   const screenMesh: Mesh = createBoxMesh(
      track(new PlaneGeometry(layout.screenWidth, layout.screenHeight)),
      screenMaterial,
      0,
      screenCenterY,
      -0.08,
   );
   scene.add(screenMesh);

   let cssRenderer: CSS3DRenderer | null = null;
   let trailerFrame: HTMLIFrameElement | null = null;
   let trailerVideo: HTMLVideoElement | null = null;
   if (trailerSource?.kind === 'youtube' && trailerSource.youtubeId) {
      const screenPixelWidth: number = 1280;
      const trailerElement: HTMLDivElement = document.createElement('div');
      trailerElement.style.width = `${screenPixelWidth}px`;
      trailerElement.style.height = `${Math.round((screenPixelWidth * layout.screenHeight) / layout.screenWidth)}px`;
      trailerElement.style.background = '#000';
      trailerFrame = document.createElement('iframe');
      trailerFrame.src = buildYoutubeScreenEmbedUrl(trailerSource.youtubeId);
      trailerFrame.title = `Trailer phim ${movieTitle}`;
      trailerFrame.allow = 'autoplay; encrypted-media';
      trailerFrame.style.width = '100%';
      trailerFrame.style.height = '100%';
      trailerFrame.style.border = '0';
      trailerElement.appendChild(trailerFrame);
      const trailerObject: CSS3DObject = new CSS3DObject(trailerElement);
      trailerElement.style.pointerEvents = 'none';
      trailerObject.position.set(0, screenCenterY, -0.09);
      trailerObject.scale.setScalar(layout.screenWidth / screenPixelWidth);
      scene.add(trailerObject);
      cssRenderer = new CSS3DRenderer();
      cssRenderer.domElement.style.position = 'absolute';
      cssRenderer.domElement.style.inset = '0';
      cssRenderer.domElement.style.zIndex = '0';
      cssRenderer.domElement.style.pointerEvents = 'none';
      container.insertBefore(cssRenderer.domElement, canvasElement);
   } else if (trailerSource?.kind === 'video') {
      const videoElement: HTMLVideoElement = document.createElement('video');
      videoElement.crossOrigin = 'anonymous';
      videoElement.loop = true;
      videoElement.muted = true;
      videoElement.playsInline = true;
      videoElement.src = trailerSource.url;
      const videoTexture: VideoTexture = track(new VideoTexture(videoElement));
      videoTexture.colorSpace = SRGBColorSpace;
      screenMaterial.map = videoTexture;
      screenMaterial.needsUpdate = true;
      trailerVideo = videoElement;
      videoElement.addEventListener('playing', (): void => scheduleFrame());
      videoElement.addEventListener('error', (): void => {
         screenMaterial.map = screenTexture;
         screenMaterial.needsUpdate = true;
         trailerVideo = null;
         scheduleFrame();
      });
      void videoElement.play().catch((): void => undefined);
   }

   let isDisposed: boolean = false;
   if (posterUrl !== null) {
      const loadingImage: HTMLImageElement = new Image();
      loadingImage.crossOrigin = 'anonymous';
      loadingImage.onload = (): void => {
         if (!isDisposed) {
            repaint(loadingImage);
            scheduleFrame();
         }
      };
      loadingImage.src = posterUrl;
   }

   const seatCount: number = options.seats.length;
   const seatIndexById: Map<number, number> = new Map<number, number>();
   options.seats.forEach((seatViewSeat, seatIndex) => seatIndexById.set(seatViewSeat.id, seatIndex));
   const seatMaterial: MeshLambertMaterial = track(new MeshLambertMaterial({ color: 0xffffff }));
   const fixtureMaterial: MeshLambertMaterial = track(new MeshLambertMaterial({ color: 0x15122a }));
   const cushionGeometry: RoundedBoxGeometry = track(new RoundedBoxGeometry(1, 1, 1, 3, 0.18));
   const backGeometry: RoundedBoxGeometry = track(new RoundedBoxGeometry(1, 1, 1, 3, 0.2));
   const fixtureGeometry: BoxGeometry = track(new BoxGeometry(1, 1, 1));
   const cushionMesh: InstancedMesh = new InstancedMesh(cushionGeometry, seatMaterial, seatCount);
   const backMesh: InstancedMesh = new InstancedMesh(backGeometry, seatMaterial, seatCount);
   const pedestalMesh: InstancedMesh = new InstancedMesh(fixtureGeometry, fixtureMaterial, seatCount);
   const armMesh: InstancedMesh = new InstancedMesh(fixtureGeometry, fixtureMaterial, seatCount * 2);
   for (const instancedMesh of [cushionMesh, backMesh, pedestalMesh, armMesh]) {
      instancedMesh.frustumCulled = false;
      scene.add(instancedMesh);
   }
   const dummy: Object3D = new Object3D();

   function placePart(
      instancedMesh: InstancedMesh,
      instanceIndex: number,
      position: SeatViewPoint,
      scale: SeatViewPoint,
      tilt: number,
   ): void {
      dummy.position.set(position.x, position.y, position.z);
      dummy.rotation.set(tilt, 0, 0);
      dummy.scale.set(scale.x, scale.y, scale.z);
      dummy.updateMatrix();
      instancedMesh.setMatrixAt(instanceIndex, dummy.matrix);
   }

   function writeSeat(seatViewSeat: SeatViewSeat, isVisible: boolean): void {
      const seatIndex: number | undefined = seatIndexById.get(seatViewSeat.id);
      if (seatIndex === undefined) {
         return;
      }
      const floorHeight: number = getSeatFloorHeight(getRowIndex(seatViewSeat.row));
      const centerX: number = getSeatCenterX(layout, seatViewSeat);
      const centerZ: number = getRowDistance(layout, getRowIndex(seatViewSeat.row));
      const seatWidth: number = seatViewSeat.span * SEAT_VIEW_CELL_PITCH - SEAT_WIDTH_GAP;
      const bodyWidth: number = seatWidth - ARM_THICKNESS * 2;
      const factor: number = isVisible ? 1 : 0;
      placePart(
         cushionMesh,
         seatIndex,
         { x: centerX, y: floorHeight + 0.42, z: centerZ - 0.06 },
         { x: bodyWidth * factor, y: 0.2 * factor, z: 0.54 * factor },
         0,
      );
      placePart(
         backMesh,
         seatIndex,
         { x: centerX, y: floorHeight + 0.82, z: centerZ + 0.26 },
         { x: bodyWidth * factor, y: 0.74 * factor, z: 0.16 * factor },
         0.14,
      );
      placePart(
         pedestalMesh,
         seatIndex,
         { x: centerX, y: floorHeight + 0.2, z: centerZ + 0.04 },
         { x: 0.22 * factor, y: 0.4 * factor, z: 0.3 * factor },
         0,
      );
      for (const side of [-1, 1]) {
         placePart(
            armMesh,
            seatIndex * 2 + (side === -1 ? 0 : 1),
            { x: centerX + side * (seatWidth / 2 - ARM_THICKNESS / 2), y: floorHeight + 0.62, z: centerZ - 0.02 },
            { x: ARM_THICKNESS * factor, y: 0.1 * factor, z: 0.58 * factor },
            0,
         );
      }
   }

   const personBaseBySeatId: Map<number, number> = new Map<number, number>();
   let personCount: number = 0;
   for (const seatViewSeat of options.seats) {
      personBaseBySeatId.set(seatViewSeat.id, personCount);
      personCount += seatViewSeat.span;
   }
   const headGeometry: SphereGeometry = track(new SphereGeometry(1, 14, 10));
   const torsoGeometry: RoundedBoxGeometry = track(new RoundedBoxGeometry(1, 1, 1, 2, 0.3));
   const headMesh: InstancedMesh = new InstancedMesh(headGeometry, seatMaterial, personCount);
   const hairMesh: InstancedMesh = new InstancedMesh(headGeometry, seatMaterial, personCount);
   const torsoMesh: InstancedMesh = new InstancedMesh(torsoGeometry, seatMaterial, personCount);
   const lapMesh: InstancedMesh = new InstancedMesh(fixtureGeometry, seatMaterial, personCount);
   const personMeshes: InstancedMesh[] = [headMesh, hairMesh, torsoMesh, lapMesh];
   for (const personMesh of personMeshes) {
      personMesh.frustumCulled = false;
      scene.add(personMesh);
   }

   function pickColor(colors: string[], variant: number): Color {
      return new Color(colors[variant % colors.length]);
   }

   for (const seatViewSeat of options.seats) {
      const personBase: number = personBaseBySeatId.get(seatViewSeat.id) ?? 0;
      for (let slotIndex: number = 0; slotIndex < seatViewSeat.span; slotIndex += 1) {
         const variant: number = seatViewSeat.id * 7 + slotIndex * 3;
         headMesh.setColorAt(personBase + slotIndex, pickColor(SKIN_COLORS, variant));
         hairMesh.setColorAt(personBase + slotIndex, pickColor(HAIR_COLORS, variant * 5 + 1));
         torsoMesh.setColorAt(personBase + slotIndex, pickColor(SHIRT_COLORS, variant * 3 + 2));
         lapMesh.setColorAt(personBase + slotIndex, new Color('#232b3d'));
      }
   }
   for (const personMesh of personMeshes) {
      if (personMesh.instanceColor) {
         personMesh.instanceColor.needsUpdate = true;
      }
   }

   function writePerson(
      personIndex: number,
      centerX: number,
      floorHeight: number,
      centerZ: number,
      variant: number,
      isPresent: boolean,
   ): void {
      const factor: number = isPresent ? 1 : 0;
      const widthScale: number = 0.92 + (variant % 5) * 0.04;
      placePart(
         lapMesh,
         personIndex,
         { x: centerX, y: floorHeight + 0.62, z: centerZ - 0.1 },
         { x: 0.3 * factor, y: 0.12 * factor, z: 0.42 * factor },
         0,
      );
      placePart(
         torsoMesh,
         personIndex,
         { x: centerX, y: floorHeight + 0.88, z: centerZ + 0.13 },
         { x: 0.36 * widthScale * factor, y: 0.5 * factor, z: 0.2 * factor },
         0.06,
      );
      placePart(
         headMesh,
         personIndex,
         { x: centerX, y: floorHeight + 1.28, z: centerZ + 0.1 },
         { x: 0.115 * factor, y: 0.125 * factor, z: 0.115 * factor },
         0,
      );
      placePart(
         hairMesh,
         personIndex,
         { x: centerX, y: floorHeight + 1.3, z: centerZ + 0.115 },
         { x: 0.124 * factor, y: 0.12 * factor, z: 0.122 * factor },
         0,
      );
   }

   function writePeople(): void {
      for (const seatViewSeat of currentSeats) {
         const personBase: number | undefined = personBaseBySeatId.get(seatViewSeat.id);
         if (personBase === undefined) {
            continue;
         }
         const rowIndex: number = getRowIndex(seatViewSeat.row);
         const isOccupied: boolean =
            (seatViewSeat.state === 'SOLD' || seatViewSeat.state === 'HELD') &&
            !currentSelectedSeatIds.has(seatViewSeat.id);
         for (let slotIndex: number = 0; slotIndex < seatViewSeat.span; slotIndex += 1) {
            writePerson(
               personBase + slotIndex,
               getSeatCenterX(layout, seatViewSeat) + (slotIndex - (seatViewSeat.span - 1) / 2) * SEAT_VIEW_CELL_PITCH,
               getSeatFloorHeight(rowIndex),
               getRowDistance(layout, rowIndex),
               seatViewSeat.id * 7 + slotIndex * 3,
               isOccupied,
            );
         }
      }
      for (const personMesh of personMeshes) {
         personMesh.instanceMatrix.needsUpdate = true;
      }
   }

   let currentSeats: SeatViewSeat[] = options.seats;
   let currentSelectedSeatIds: ReadonlySet<number> = options.selectedSeatIds;
   let viewSeat: SeatViewSeat = options.viewSeat;

   function refreshSeats(): void {
      currentSeats.forEach((seatViewSeat, seatIndex) => {
         writeSeat(seatViewSeat, seatViewSeat.id !== viewSeat.id);
         const seatColor: Color = resolveSeatColor(seatViewSeat, currentSelectedSeatIds.has(seatViewSeat.id));
         cushionMesh.setColorAt(seatIndex, seatColor);
         backMesh.setColorAt(seatIndex, seatColor);
      });
      writePeople();
      for (const instancedMesh of [cushionMesh, backMesh, pedestalMesh, armMesh]) {
         instancedMesh.instanceMatrix.needsUpdate = true;
         if (instancedMesh.instanceColor) {
            instancedMesh.instanceColor.needsUpdate = true;
         }
      }
   }

   function computeTargetState(seatViewSeat: SeatViewSeat): ViewState {
      const eyePoint: SeatViewPoint = getSeatEyePoint(layout, seatViewSeat);
      const directionX: number = 0 - eyePoint.x;
      const directionY: number = screenCenterY - eyePoint.y;
      const directionZ: number = 0 - eyePoint.z;
      return {
         x: eyePoint.x,
         y: eyePoint.y,
         z: eyePoint.z,
         yaw: Math.atan2(-directionX, -directionZ),
         pitch: Math.atan2(directionY, Math.hypot(directionX, directionZ)),
         yawOffset: 0,
         pitchOffset: 0,
      };
   }

   let viewState: ViewState = computeTargetState(viewSeat);
   let viewTransition: ViewTransition | null = null;
   let animationFrameId: number | null = null;

   function applyViewState(): void {
      camera.position.set(viewState.x, viewState.y, viewState.z);
      camera.rotation.set(viewState.pitch + viewState.pitchOffset, viewState.yaw + viewState.yawOffset, 0, 'YXZ');
   }

   function renderFrame(timestamp: number): void {
      animationFrameId = null;
      if (isDisposed) {
         return;
      }
      if (viewTransition !== null) {
         const progress: number = MathUtils.clamp((timestamp - viewTransition.startTime) / TRANSITION_DURATION, 0, 1);
         const easedProgress: number = easeInOut(progress);
         const { from, to }: ViewTransition = viewTransition;
         viewState = {
            x: lerp(from.x, to.x, easedProgress),
            y: lerp(from.y, to.y, easedProgress),
            z: lerp(from.z, to.z, easedProgress),
            yaw: lerp(from.yaw, to.yaw, easedProgress),
            pitch: lerp(from.pitch, to.pitch, easedProgress),
            yawOffset: lerp(from.yawOffset, to.yawOffset, easedProgress),
            pitchOffset: lerp(from.pitchOffset, to.pitchOffset, easedProgress),
         };
         if (progress >= 1) {
            viewTransition = null;
         }
      }
      applyViewState();
      renderer.render(scene, camera);
      cssRenderer?.render(scene, camera);
      if (viewTransition !== null || isTrailerVideoPlaying()) {
         scheduleFrame();
      }
   }

   function isTrailerVideoPlaying(): boolean {
      return trailerVideo !== null && !trailerVideo.paused && !trailerVideo.ended;
   }

   function scheduleFrame(): void {
      if (animationFrameId === null && !isDisposed) {
         animationFrameId = window.requestAnimationFrame(renderFrame);
      }
   }

   function startTransition(targetState: ViewState): void {
      viewTransition = { startTime: performance.now(), from: viewState, to: targetState };
      scheduleFrame();
   }

   let zoomFactor: number = 1;
   let baseFieldOfView: number = 62;

   function applyFieldOfView(): void {
      camera.fov = MathUtils.clamp(baseFieldOfView * zoomFactor, 30, 110);
      camera.updateProjectionMatrix();
   }

   function resize(): void {
      const width: number = Math.max(container.clientWidth, 1);
      const height: number = Math.max(container.clientHeight, 1);
      renderer.setSize(width, height, false);
      cssRenderer?.setSize(width, height);
      camera.aspect = width / height;
      const verticalFieldOfView: number =
         (2 * Math.atan(Math.tan(TARGET_HORIZONTAL_FIELD_OF_VIEW / 2) / camera.aspect) * 180) / Math.PI;
      baseFieldOfView = MathUtils.clamp(verticalFieldOfView, MIN_VERTICAL_FIELD_OF_VIEW, MAX_VERTICAL_FIELD_OF_VIEW);
      applyFieldOfView();
      scheduleFrame();
   }

   let dragPointerId: number | null = null;
   let lastPointerX: number = 0;
   let lastPointerY: number = 0;

   function rotateView(yawDelta: number, pitchDelta: number): void {
      viewTransition = null;
      viewState = {
         ...viewState,
         yawOffset: MathUtils.euclideanModulo(viewState.yawOffset + yawDelta + Math.PI, FULL_TURN) - Math.PI,
         pitchOffset: MathUtils.clamp(viewState.pitchOffset + pitchDelta, -MAX_PITCH_OFFSET, MAX_PITCH_OFFSET),
      };
      scheduleFrame();
   }

   function handlePointerDown(pointerEvent: PointerEvent): void {
      dragPointerId = pointerEvent.pointerId;
      lastPointerX = pointerEvent.clientX;
      lastPointerY = pointerEvent.clientY;
      canvasElement.setPointerCapture(pointerEvent.pointerId);
      canvasElement.style.cursor = 'grabbing';
   }

   function handlePointerMove(pointerEvent: PointerEvent): void {
      if (dragPointerId !== pointerEvent.pointerId) {
         return;
      }
      const fieldOfViewScale: number = zoomFactor;
      rotateView(
         (pointerEvent.clientX - lastPointerX) * DRAG_SENSITIVITY * fieldOfViewScale,
         (pointerEvent.clientY - lastPointerY) * DRAG_SENSITIVITY * fieldOfViewScale,
      );
      lastPointerX = pointerEvent.clientX;
      lastPointerY = pointerEvent.clientY;
   }

   function handlePointerEnd(pointerEvent: PointerEvent): void {
      if (dragPointerId !== pointerEvent.pointerId) {
         return;
      }
      dragPointerId = null;
      canvasElement.style.cursor = 'grab';
      if (canvasElement.hasPointerCapture(pointerEvent.pointerId)) {
         canvasElement.releasePointerCapture(pointerEvent.pointerId);
      }
   }

   function handleWheel(wheelEvent: WheelEvent): void {
      wheelEvent.preventDefault();
      zoomFactor = MathUtils.clamp(zoomFactor + wheelEvent.deltaY * 0.001, MIN_ZOOM, MAX_ZOOM);
      applyFieldOfView();
      scheduleFrame();
   }

   function handleKeyDown(keyboardEvent: KeyboardEvent): void {
      const keyRotations: Record<string, [number, number]> = {
         ArrowLeft: [KEY_ROTATION_STEP, 0],
         ArrowRight: [-KEY_ROTATION_STEP, 0],
         ArrowUp: [0, KEY_ROTATION_STEP],
         ArrowDown: [0, -KEY_ROTATION_STEP],
      };
      const keyRotation: [number, number] | undefined = keyRotations[keyboardEvent.key];
      if (keyRotation !== undefined) {
         keyboardEvent.preventDefault();
         rotateView(keyRotation[0], keyRotation[1]);
      }
   }

   canvasElement.style.cursor = 'grab';
   canvasElement.addEventListener('pointerdown', handlePointerDown);
   canvasElement.addEventListener('pointermove', handlePointerMove);
   canvasElement.addEventListener('pointerup', handlePointerEnd);
   canvasElement.addEventListener('pointercancel', handlePointerEnd);
   canvasElement.addEventListener('wheel', handleWheel, { passive: false });
   canvasElement.addEventListener('keydown', handleKeyDown);
   const resizeObserver: ResizeObserver = new ResizeObserver(resize);
   resizeObserver.observe(container);

   refreshSeats();
   resize();
   applyViewState();
   scheduleFrame();

   return {
      setViewSeat(seatViewSeat: SeatViewSeat): void {
         viewSeat = seatViewSeat;
         refreshSeats();
         startTransition(computeTargetState(seatViewSeat));
      },
      updateSeats(seats: SeatViewSeat[], selectedSeatIds: ReadonlySet<number>): void {
         currentSeats = seats;
         currentSelectedSeatIds = selectedSeatIds;
         viewSeat = seats.find((seatViewSeat) => seatViewSeat.id === viewSeat.id) ?? viewSeat;
         refreshSeats();
         scheduleFrame();
      },
      resetView(): void {
         zoomFactor = 1;
         applyFieldOfView();
         startTransition({ ...computeTargetState(viewSeat) });
      },
      setTrailerMuted(isMuted: boolean): void {
         if (trailerVideo !== null) {
            trailerVideo.muted = isMuted;
         }
         trailerFrame?.contentWindow?.postMessage(
            JSON.stringify({ event: 'command', func: isMuted ? 'mute' : 'unMute', args: [] }),
            '*',
         );
      },
      dispose(): void {
         isDisposed = true;
         if (animationFrameId !== null) {
            window.cancelAnimationFrame(animationFrameId);
         }
         resizeObserver.disconnect();
         canvasElement.removeEventListener('pointerdown', handlePointerDown);
         canvasElement.removeEventListener('pointermove', handlePointerMove);
         canvasElement.removeEventListener('pointerup', handlePointerEnd);
         canvasElement.removeEventListener('pointercancel', handlePointerEnd);
         canvasElement.removeEventListener('wheel', handleWheel);
         canvasElement.removeEventListener('keydown', handleKeyDown);
         for (const disposable of disposables) {
            disposable.dispose();
         }
         for (const instancedMesh of [cushionMesh, backMesh, pedestalMesh, armMesh, ...personMeshes]) {
            instancedMesh.dispose();
         }
         if (trailerFrame !== null) {
            trailerFrame.src = 'about:blank';
         }
         if (trailerVideo !== null) {
            trailerVideo.pause();
            trailerVideo.removeAttribute('src');
            trailerVideo.load();
         }
         cssRenderer?.domElement.remove();
         renderer.dispose();
         renderer.forceContextLoss();
         canvasElement.remove();
      },
   };
}
