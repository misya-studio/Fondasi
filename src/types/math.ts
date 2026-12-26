export type TrackId = 'tka' | 'tkb' | 'sd1';

export type NavTab = 'path' | 'reading' | 'iqro' | 'practice' | 'parent' | 'admin';

export type ItemKind =
  | 'apple'
  | 'orange'
  | 'star'
  | 'fish'
  | 'carrot'
  | 'butterfly'
  | 'balloon'
  | 'candy'
  | 'pencil'
  | 'cookie';

export type ShapeKind =
  | 'circle'
  | 'triangle'
  | 'square'
  | 'rectangle'
  | 'diamond'
  | 'heart';

export type ShapeColor = 'red' | 'blue' | 'yellow' | 'green' | 'orange' | 'purple';

export interface OptionItem {
  value: string;
  label: string;
  sublabel?: string;
  shape?: { kind: ShapeKind; color: ShapeColor };
  countVisual?: { item: ItemKind; count: number };
}

export type QuestionVisual =
  | { kind: 'objects'; item: ItemKind; count: number }
  | { kind: 'groups_add'; item: ItemKind; left: number; right: number }
  | { kind: 'groups_sub'; item: ItemKind; total: number; take: number }
  | { kind: 'shape'; shape: ShapeKind; color: ShapeColor; label?: string }
  | { kind: 'clock'; hour: number; minute: number }
  | { kind: 'coins'; values: number[] }
  | { kind: 'base10'; tens: number; ones: number }
  | { kind: 'ruler'; topLen: number; bottomLen: number; topLabel: string; bottomLabel: string }
  | { kind: 'equation'; text: string };

export interface BaseQuestion {
  id: string;
  prompt: string;
  speakText?: string;
  hint: string;
  explanation: string;
}

export interface CountTapQuestion extends BaseQuestion {
  type: 'count_tap';
  item: ItemKind;
  count: number;
  options: number[];
  answer: number;
}

export interface MultipleChoiceQuestion extends BaseQuestion {
  type: 'multiple_choice';
  visual?: QuestionVisual;
  options: OptionItem[];
  answer: string;
}

export interface TenFrameQuestion extends BaseQuestion {
  type: 'ten_frame';
  item: ItemKind;
  maxSlots: 10 | 20;
  preset: number;
  target: number;
  expression?: string;
}

export interface CompareQuestion extends BaseQuestion {
  type: 'compare';
  mode: 'objects' | 'numbers';
  item?: ItemKind;
  leftValue: number;
  rightValue: number;
  answer: '<' | '=' | '>';
}

export interface NumberLineQuestion extends BaseQuestion {
  type: 'number_line';
  min: number;
  max: number;
  start: number;
  delta: number;
  options: number[];
  answer: number;
}

export interface SequenceToken {
  label: string;
  shape?: { kind: ShapeKind; color: ShapeColor };
}

export interface FillSequenceQuestion extends BaseQuestion {
  type: 'fill_sequence';
  tokens: (SequenceToken | null)[];
  missingIndex: number;
  options: SequenceToken[];
  answerLabel: string;
}

export interface WordProblemQuestion extends BaseQuestion {
  type: 'word_problem';
  story: string;
  item: ItemKind;
  startCount: number;
  changeCount: number;
  operator: '+' | '-';
  options: number[];
  answer: number;
}

export type MathQuestion =
  | CountTapQuestion
  | MultipleChoiceQuestion
  | TenFrameQuestion
  | CompareQuestion
  | NumberLineQuestion
  | FillSequenceQuestion
  | WordProblemQuestion;

export type LessonIconName =
  | 'sparkles'
  | 'apple'
  | 'star'
  | 'shapes'
  | 'plus'
  | 'minus'
  | 'scale'
  | 'train'
  | 'clock'
  | 'coins'
  | 'ruler'
  | 'trophy'
  | 'layers'
  | 'book';

export interface LessonNode {
  id: string;
  unitId: string;
  title: string;
  subtitle: string;
  xpReward: number;
  icon: LessonIconName;
  questions: MathQuestion[];
}

export interface UnitDefinition {
  id: string;
  trackId: TrackId;
  semester: 1 | 2;
  order: number;
  title: string;
  description: string;
  capaian: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
  lessons: LessonNode[];
}

export interface TrackTheme {
  id: TrackId;
  label: string;
  shortLabel: string;
  ageRange: string;
  faseLabel: string;
  description: string;
  parentTip: string;
  image: string;
  bgSoft: string;
  borderSoft: string;
  accentHex: string;
  accentDarkHex: string;
  buttonClass: string;
  textClass: string;
  ringClass: string;
  badgeBgClass: string;
}

export interface LessonCompletion {
  stars: 1 | 2 | 3;
  bestAccuracy: number;
  completedCount: number;
  lastCompletedAt: string;
}

export interface ReadingProgress {
  masteredLetters: string[];
  masteredWords: string[];
  masteredSentences: string[];
  quizzesCompleted: number;
  completedLessons?: Record<string, LessonCompletion>;
}

export interface IqroProgress {
  masteredLetters: string[];
  completedLessons: Record<string, LessonCompletion>;
}

export interface UserProgress {
  activeTrack: TrackId;
  xp: number;
  dailyXp: number;
  dailyGoal: number;
  lastActiveDate: string;
  streak: number;
  hearts: number;
  maxHearts: number;
  perfectLessons: number;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  completedLessons: Record<string, LessonCompletion>;
  readingProgress?: ReadingProgress;
  iqroProgress?: IqroProgress;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  accentHex: string;
  icon: 'star' | 'flame' | 'trophy' | 'target' | 'book' | 'award' | 'heart' | 'crown';
  check: (p: UserProgress) => boolean;
}

export type UserRole = 'user' | 'admin';

export type SubscriptionStatus = 'free' | 'active' | 'revoked';

export type SubscriptionPlan = 'free' | 'monthly' | 'yearly' | 'lifetime';

export type LearningModule = 'math' | 'reading' | 'iqro';

export interface FirestoreTimestampLike {
  toDate: () => Date;
  toMillis: () => number;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string | null;
  role: UserRole;
  subscriptionStatus: SubscriptionStatus;
  subscriptionPlan: SubscriptionPlan;
  subscriptionExpiresAt: FirestoreTimestampLike | Date | null;
  adminNote?: string;
  maxDevices: number;
  maxChildren?: number;
  progressData?: Partial<UserProgress>;
  createdAt?: FirestoreTimestampLike | Date | null;
  updatedAt?: FirestoreTimestampLike | Date | null;
}

export interface DeviceSlot {
  deviceId: string;
  ownerId: string;
  label: string;
  createdAt?: FirestoreTimestampLike | Date | null;
  lastActiveAt?: FirestoreTimestampLike | Date | null;
}

export type ChildAvatarColor = 'sky' | 'emerald' | 'amber' | 'rose' | 'violet' | 'teal';

export interface ChildProfile {
  id: string;
  ownerId: string;
  nickname: string;
  avatarColor: ChildAvatarColor;
  activeTrack: TrackId;
  progressData: UserProgress;
  createdAt?: FirestoreTimestampLike | Date | null;
  updatedAt?: FirestoreTimestampLike | Date | null;
}

export interface AppSettings {
  defaultMaxDevices: number;
  updatedAt?: FirestoreTimestampLike | Date | null;
}

export interface AppLinks {
  englishUrl: string;
  englishEnabled: boolean;
  updatedAt?: FirestoreTimestampLike | Date | null;
}
