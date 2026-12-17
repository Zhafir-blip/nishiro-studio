export type AspectRatioKey = '9:16' | '4:5' | '16:9' | '1:1';

export type ProductType = 'cloud_editor' | 'digital_file';

export type EditorTabId = 'media' | 'text' | 'audio';

export type EncoderColor = 'blue' | 'ochre' | 'mint' | 'orange';

export interface TemplateOffer {
  slug: string;
  code: string;
  remotionId: string;
  name: string;
  tagline: string;
  category: 'romantic' | 'lyric' | 'sticker' | 'recap';
  aspectLabel: string;
  aspectRatio: AspectRatioKey;
  dualAspect?: boolean;
  width: number;
  height: number;
  fps: number;
  durationSec: number;
  totalFrames: number;
  price: number;
  originalPrice: number;
  discountPercent: number;
  soldCount: number;
  defaultQuota: number;
  previewVideo: string;
  posterImage: string;
  defaultAudio: string;
  defaultAudioTitle: string;
  pills: string[];
  hasStickerAI?: boolean;
  comingSoon?: boolean;
  promoEndIso?: string;
  productType?: ProductType;
  downloadUrl?: string;
  downloadInstructions?: string;
  hasDownloadFile?: boolean;
}

export interface MediaSlotSchema {
  key: string;
  label: string;
  hint: string;
  supportsStickerAI?: boolean;
  supportsCrop?: boolean;
  defaultCrop?: 'top' | 'center' | 'bottom';
}

export interface TextFieldSchema {
  key: string;
  label: string;
  placeholder: string;
  type: 'text' | 'textarea' | 'dateNumber';
  maxLength?: number;
  hint?: string;
  group: string;
}

export interface ColorFieldSchema {
  key: string;
  label: string;
  swatches: string[];
}

export interface SceneCue {
  id: string;
  code: string;
  label: string;
  timeSec: number;
  description: string;
}

export interface RenderPresetOption {
  id: string;
  label: string;
  resolution: string;
  fpsLabel: string;
  badge?: string;
}

export interface EditorTabMeta {
  id: EditorTabId;
  code: string;
  label: string;
  color: EncoderColor;
}

export interface TemplateSchema {
  slug: string;
  tabs: EditorTabMeta[];
  mediaSlots: MediaSlotSchema[];
  textFields: TextFieldSchema[];
  colorFields?: ColorFieldSchema[];
  scenes: SceneCue[];
  renderPresets: RenderPresetOption[];
  supportsStickerMode?: boolean;
  supportsCalendarDate?: boolean;
  defaults: EditorConfigState;
}

export type StickerMode = 'diecut' | 'rounded' | 'circle';
export type StickerFraming = 'upper' | 'full';

export interface EditorConfigState {
  media: Record<string, string>;
  crops: Record<string, 'top' | 'center' | 'bottom'>;
  stickerMasks: Record<string, string>;
  texts: Record<string, string>;
  colors: Record<string, string>;
  audioUrl: string;
  audioFileName: string;
  audioStartSec: number;
  renderPresetId: string;
  selectedAspect: AspectRatioKey;
  stickerMode: StickerMode;
  stickerFraming: StickerFraming;
  calendarDay: number;
}

export interface RenderJobRecord {
  id: string;
  orderId: string;
  slug: string;
  presetName: string;
  engine?: string;
  resolution: string;
  fpsLabel: string;
  createdAt: string;
  expiresAt: string;
  downloadUrl: string;
  streamUrl?: string;
  status: 'queued' | 'running' | 'completed' | 'cancelled' | 'failed';
  progress?: number;
  stage?: string;
  currentFrame?: number;
  totalFrames?: number;
  etaSec?: number;
  errorMessage?: string;
}

export interface OwnedOrder {
  orderId: string;
  slug: string;
  remainingQuota: number;
  totalQuota: number;
  purchasedAt: string;
  updatedAt: string;
  config: EditorConfigState;
  renderHistory: RenderJobRecord[];
  digitalDownloadUrl?: string;
  digitalInstructions?: string;
}

export interface TransactionRecord {
  id: string;
  code: string;
  type: 'preset' | 'quota';
  items: { slug: string; name: string; price: number }[];
  subtotal: number;
  discount: number;
  uniqueCode: number;
  totalPaid: number;
  status: 'LUNAS' | 'PENDING';
  provider?: string;
  qrString?: string;
  rrnClaim?: string;
  createdAt: string;
}

export interface DemoUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  avatarInitials: string;
  avatarUrl?: string;
}

export interface BackendHealth {
  ok: boolean;
  db: string;
  remotionAvailable: boolean;
  remotionProjectDir: string;
  bundleReady: boolean;
  ffmpegAvailable: boolean;
  paymentProvider: 'qris_dynamic' | 'sandbox' | 'midtrans';
  qrisMerchantName?: string | null;
  qrisNmid?: string | null;
  renderEngine?: 'local' | 'github_actions';
  telegramConfigured?: boolean;
  googleAuthConfigured?: boolean;
  supabaseConfigured?: boolean;
  activeRenderJobId: string | null;
}

export interface StudioStoreState {
  user: DemoUser | null;
  cart: string[];
  ownedOrders: OwnedOrder[];
  transactions: TransactionRecord[];
}
