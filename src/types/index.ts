export type VocabType = 'Word' | 'Phrase' | 'Saying';

export interface VocabItem {
  ID: string;            // e.g. "FR-007"
  Type: VocabType;
  Topic: string;         // e.g. "Café & Ordering"
  French: string;        // e.g. "prendre un verre"
  English: string;       // e.g. "to grab a drink"
  Sprite_Sheet: string;  // e.g. "cafe_pack.png"
  Sprite_Coords: string; // Format: "ROWSxCOLS:ROW,COL" e.g. "2x3:1,3" (1-indexed)
  Example_FR: string;    // Full French example sentence
  Notes: string;         // Grammar / cultural nuance
  Date_Added: string;    // YYYY-MM-DD
  SRS_Box: number;       // 0 to 6 (Leitner)
  Next_Review: string;   // YYYY-MM-DD
  Miss_Count: number;
}

export interface DashboardMetric {
  Metric: string;
  Value: string | number;
}

export interface SrsConfigItem {
  SRS_Box: number;
  Interval_Days: number;
  Meaning: string;
}

export interface ApiResponse {
  dashboard: DashboardMetric[];
  queueNew: VocabItem[];
  queueReview: VocabItem[];
  srsConfig: SrsConfigItem[];
  sprites: Record<string, string>;
  dailyGameName: string;
  dailyGameHtml: string;
}

export interface GameResultPayload {
  gameName: string;
  accuracy: number;
  struggledIds: string[];
  completedIds: string[];
  newCount: number;
}

export interface QueuedSubmission {
  id: string;
  timestamp: string;
  payload: GameResultPayload;
}

export interface AppSettings {
  apiUrl: string;
  apiKey: string;
  audioEnabled: boolean;
  hapticsEnabled: boolean;
  theme: 'dark' | 'light';
  accentTolerant: boolean;
}

export interface OtaManifest {
  version: string;
  url: string;
  publishedAt?: string;
  commit?: string;
}

export interface OtaStatus {
  currentVersion: string;
  latestVersion: string | null;
  state: 'idle' | 'checking' | 'up-to-date' | 'downloading' | 'ready' | 'error' | 'web-only';
  message?: string;
  lastChecked?: string;
}

export type TabId = 'home' | 'daily' | 'arcade' | 'settings';

export type PermanentGameId =
  | 'pretest'
  | 'refill-match'
  | 'cloze'
  | 'phrase-builder'
  | 'visual-recall';

export interface GameSessionResult {
  gameName: string;
  accuracy: number;
  struggledIds: string[];
  completedIds: string[];
  newCount: number;
  totalQuestions: number;
  correctCount: number;
}
