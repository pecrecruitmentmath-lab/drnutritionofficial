export type AppView =
  | 'home'
  | 'courses'
  | 'lab'
  | 'portal'
  | 'learn'
  | 'admin';

export type CourseLevel = 'Foundation' | 'Intermediate' | 'Advanced';

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonTable {
  headers: string[];
  rows: string[][];
}

export interface CourseLesson {
  id: string;
  title: string;
  durationMin: number;
  summary: string;
  keyPoints: string[];
  calloutTitle?: string;
  calloutText?: string;
  table?: LessonTable;
  workedExample?: {
    title: string;
    lines: string[];
  };
  chartType?: 'fibre-targets' | 'fatty-acids' | 'macro-energy' | 'malnutrition-who';
}

export interface CourseModule {
  id: string;
  title: string;
  durationMin: number;
  summary: string;
  outcomes: string[];
  lessons: CourseLesson[];
  quiz: QuizQuestion[];
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  category: string;
  level: CourseLevel;
  duration: string;
  price: number;
  currency: string;
  summary: string;
  description: string;
  instructor: string;
  icon: string;
  published: boolean;
  featured: boolean;
  cpdHours: number;
  objectives: string[];
  modules: CourseModule[];
  finalQuiz?: QuizQuestion[];
  pdfAssetUrl?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  specialty?: string;
  location?: string;
  goals?: string;
  adminNotes?: string;
  role: 'student' | 'admin';
  status: 'active' | 'suspended';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type EnrollmentStatus = 'pending' | 'active' | 'revoked';

export interface Enrollment {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  courseId: string;
  courseTitle: string;
  status: EnrollmentStatus;
  progressPercent: number;
  completedLessonIds: string[];
  quizScores?: Record<string, number>;
  finalScore?: number;
  certificateCode?: string;
  enrolledAt?: unknown;
  updatedAt?: unknown;
}

export type PaymentMethod = 'Card' | 'Bank Transfer' | 'Clinic Voucher' | 'Free Enrollment';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface Payment {
  id: string;
  reference: string;
  userId: string;
  userEmail: string;
  userName: string;
  courseId: string;
  courseTitle: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  status: PaymentStatus;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type NotificationCategory =
  | 'announcement'
  | 'payment'
  | 'course'
  | 'clinical'
  | 'certificate';

export interface ProfileNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: NotificationCategory;
  read: boolean;
  actionUrl?: string;
  createdBy: string;
  createdAt?: unknown;
}

export interface Certificate {
  id: string;
  certificateCode: string;
  userId: string;
  userName: string;
  courseId: string;
  courseTitle: string;
  duration: string;
  scorePercent: number;
  issuedAt?: unknown;
}

export interface SupportSettings {
  id: string;
  whatsappNumber: string;
  whatsappMessage: string;
  supportHours: string;
  liveChatEnabled: boolean;
  updatedBy: string;
  updatedAt?: unknown;
}

export type SupportThreadStatus = 'open' | 'resolved';
export type ChatSenderRole = 'client' | 'admin';

export interface SupportThread {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone?: string;
  topic: string;
  status: SupportThreadStatus;
  lastMessageText: string;
  lastMessageSenderRole: ChatSenderRole;
  unreadByAdmin: number;
  unreadByUser: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SupportMessage {
  id: string;
  threadId: string;
  senderId: string;
  senderName: string;
  senderRole: ChatSenderRole;
  text: string;
  createdAt?: unknown;
}

// Validation limits synchronized verbatim with firebase-blueprint.json
export const SCHEMA_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  ID_MAX: 128,
  DISPLAY_NAME_MAX: 120,
  EMAIL_MAX: 160,
  PHONE_MAX: 40,
  SPECIALTY_MAX: 100,
  LOCATION_MAX: 100,
  GOALS_MAX: 600,
  ADMIN_NOTES_MAX: 1000,
  COURSE_TITLE_MAX: 160,
  COURSE_SLUG_MAX: 120,
  COURSE_CATEGORY_MAX: 80,
  COURSE_DURATION_MAX: 60,
  COURSE_SUMMARY_MAX: 400,
  COURSE_DESC_MAX: 3000,
  INSTRUCTOR_MAX: 120,
  NOTIF_TITLE_MAX: 140,
  NOTIF_MESSAGE_MAX: 1000,
  PAYMENT_NOTES_MAX: 500,
  OBJECTIVES_MAX_ITEMS: 10,
  MODULES_MAX_ITEMS: 12,
  WHATSAPP_NUMBER_MAX: 30,
  WHATSAPP_MESSAGE_MAX: 300,
  SUPPORT_HOURS_MAX: 120,
  CHAT_TOPIC_MAX: 120,
  CHAT_PREVIEW_MAX: 500,
  CHAT_TEXT_MAX: 2000,
} as const;
