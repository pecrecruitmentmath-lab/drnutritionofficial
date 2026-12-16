import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, isBootstrappedAdmin, OperationType } from './firebase';
import {
  SCHEMA_LIMITS,
  type Certificate,
  type ChatSenderRole,
  type Course,
  type CourseModule,
  type Enrollment,
  type EnrollmentStatus,
  type NotificationCategory,
  type Payment,
  type PaymentMethod,
  type PaymentStatus,
  type ProfileNotification,
  type SupportMessage,
  type SupportSettings,
  type SupportThread,
  type SupportThreadStatus,
  type UserProfile,
} from '../types';

function clampStr(val: string | undefined | null, max: number): string {
  if (!val) return '';
  return val.trim().slice(0, max);
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').slice(0, SCHEMA_LIMITS.ID_MAX);
  return cleaned || `id-${Date.now()}`;
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function serializeModulesForFirestore(modules: CourseModule[] | undefined): unknown[] {
  return (modules || []).slice(0, SCHEMA_LIMITS.MODULES_MAX_ITEMS).map((mod) =>
    stripUndefined({
      ...mod,
      lessons: (mod.lessons || []).map((lesson) => {
        if (!lesson.table) return lesson;
        const rawRows = lesson.table.rows as unknown[];
        const serializedRows = rawRows.map((row) =>
          Array.isArray(row) ? { cells: row } : row
        );
        return {
          ...lesson,
          table: {
            headers: lesson.table.headers,
            rows: serializedRows,
          },
        };
      }),
    })
  );
}

function hydrateCourseFromFirestore(raw: Course): Course {
  return {
    ...raw,
    modules: (raw.modules || []).map((mod) => ({
      ...mod,
      lessons: (mod.lessons || []).map((lesson) => {
        if (!lesson.table) return lesson;
        const rawRows = lesson.table.rows as unknown[];
        const hydratedRows: string[][] = rawRows.map((row) => {
          if (Array.isArray(row)) return row as string[];
          if (row && typeof row === 'object' && Array.isArray((row as { cells?: unknown }).cells)) {
            return (row as { cells: string[] }).cells;
          }
          return [];
        });
        return {
          ...lesson,
          table: {
            headers: lesson.table.headers || [],
            rows: hydratedRows,
          },
        };
      }),
    })),
  };
}

export async function fetchPublishedCourses(): Promise<Course[]> {
  const path = 'courses';
  try {
    const q = query(collection(db, path), where('published', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => hydrateCourseFromFirestore(d.data() as Course));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllCoursesAdmin(): Promise<Course[]> {
  const path = 'courses';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => hydrateCourseFromFirestore(d.data() as Course));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertCourse(course: Course): Promise<void> {
  const id = sanitizeId(course.id || course.slug || course.title.toLowerCase());
  const path = `courses/${id}`;
  try {
    const ref = doc(db, 'courses', id);
    const existing = await getDoc(ref);
    const payload: Record<string, unknown> = {
      id,
      title: clampStr(course.title, SCHEMA_LIMITS.COURSE_TITLE_MAX),
      slug: sanitizeId(course.slug || id).slice(0, SCHEMA_LIMITS.COURSE_SLUG_MAX),
      category: clampStr(course.category, SCHEMA_LIMITS.COURSE_CATEGORY_MAX),
      level: course.level,
      duration: clampStr(course.duration, SCHEMA_LIMITS.COURSE_DURATION_MAX),
      price: Math.max(0, Number(course.price) || 0),
      currency: clampStr(course.currency || 'USD', 10),
      summary: clampStr(course.summary, SCHEMA_LIMITS.COURSE_SUMMARY_MAX),
      description: clampStr(course.description, SCHEMA_LIMITS.COURSE_DESC_MAX),
      instructor: clampStr(course.instructor || 'Dr. Nutrition Faculty', SCHEMA_LIMITS.INSTRUCTOR_MAX),
      icon: clampStr(course.icon || '🥗', 16),
      published: Boolean(course.published),
      featured: Boolean(course.featured),
      cpdHours: Math.max(0, Number(course.cpdHours) || 1),
      objectives: (course.objectives || []).slice(0, SCHEMA_LIMITS.OBJECTIVES_MAX_ITEMS).map((o) => clampStr(o, 240)),
      modules: serializeModulesForFirestore(course.modules),
      createdAt: existing.exists() ? existing.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCourse(courseId: string): Promise<void> {
  const id = sanitizeId(courseId);
  const path = `courses/${id}`;
  try {
    await deleteDoc(doc(db, 'courses', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDefaultCatalog(courses: Course[]): Promise<number> {
  const path = 'courses';
  try {
    const existingSnap = await getDocs(query(collection(db, path), limit(100)));
    const existingCreatedAt = new Map<string, unknown>();
    existingSnap.docs.forEach((d) => {
      existingCreatedAt.set(d.id, d.data().createdAt);
    });

    const batch = writeBatch(db);
    let count = 0;
    for (const c of courses.slice(0, 10)) {
      const id = sanitizeId(c.id);
      const ref = doc(db, 'courses', id);
      batch.set(ref, {
        id,
        title: clampStr(c.title, SCHEMA_LIMITS.COURSE_TITLE_MAX),
        slug: sanitizeId(c.slug).slice(0, SCHEMA_LIMITS.COURSE_SLUG_MAX),
        category: clampStr(c.category, SCHEMA_LIMITS.COURSE_CATEGORY_MAX),
        level: c.level,
        duration: clampStr(c.duration, SCHEMA_LIMITS.COURSE_DURATION_MAX),
        price: Math.max(0, Number(c.price) || 0),
        currency: clampStr(c.currency || 'USD', 10),
        summary: clampStr(c.summary, SCHEMA_LIMITS.COURSE_SUMMARY_MAX),
        description: clampStr(c.description, SCHEMA_LIMITS.COURSE_DESC_MAX),
        instructor: clampStr(c.instructor, SCHEMA_LIMITS.INSTRUCTOR_MAX),
        icon: clampStr(c.icon, 16),
        published: Boolean(c.published),
        featured: Boolean(c.featured),
        cpdHours: Number(c.cpdHours) || 1,
        objectives: (c.objectives || []).slice(0, SCHEMA_LIMITS.OBJECTIVES_MAX_ITEMS),
        modules: serializeModulesForFirestore(c.modules),
        createdAt: existingCreatedAt.get(id) ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    }
    await batch.commit();
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function ensureUserProfile(firebaseUser: User): Promise<UserProfile> {
  const uid = sanitizeId(firebaseUser.uid);
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const adminUser = isBootstrappedAdmin(firebaseUser);
    const profilePayload = {
      uid,
      displayName: clampStr(firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Learner', SCHEMA_LIMITS.DISPLAY_NAME_MAX),
      email: clampStr(firebaseUser.email || '', SCHEMA_LIMITS.EMAIL_MAX),
      phone: '',
      specialty: '',
      location: '',
      goals: '',
      adminNotes: '',
      role: adminUser ? ('admin' as const) : ('student' as const),
      status: 'active' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profilePayload);

    // Create initial welcome notification
    const notifId = `welcome-${Date.now()}`;
    await setDoc(doc(db, 'users', uid, 'notifications', notifId), {
      id: notifId,
      userId: uid,
      title: 'Welcome to Dr Nutrition Academy',
      message:
        'Your learner profile is ready. Explore our evidence-based foundation course, track your CPD progress, and receive updates directly here.',
      category: 'course',
      read: false,
      actionUrl: 'courses',
      createdBy: 'drnutrition24@gmail.com',
      createdAt: serverTimestamp(),
    });

    const createdSnap = await getDoc(ref);
    return createdSnap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateMyProfile(
  uid: string,
  updates: Pick<UserProfile, 'displayName' | 'phone' | 'specialty' | 'location' | 'goals'>
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}`;
  try {
    await updateDoc(doc(db, 'users', safeUid), {
      displayName: clampStr(updates.displayName, SCHEMA_LIMITS.DISPLAY_NAME_MAX) || 'Learner',
      phone: clampStr(updates.phone, SCHEMA_LIMITS.PHONE_MAX),
      specialty: clampStr(updates.specialty, SCHEMA_LIMITS.SPECIALTY_MAX),
      location: clampStr(updates.location, SCHEMA_LIMITS.LOCATION_MAX),
      goals: clampStr(updates.goals, SCHEMA_LIMITS.GOALS_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateUserAdmin(
  uid: string,
  updates: Partial<Pick<UserProfile, 'displayName' | 'phone' | 'specialty' | 'location' | 'goals' | 'adminNotes' | 'role' | 'status'>>
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.displayName !== undefined) clean.displayName = clampStr(updates.displayName, SCHEMA_LIMITS.DISPLAY_NAME_MAX);
    if (updates.phone !== undefined) clean.phone = clampStr(updates.phone, SCHEMA_LIMITS.PHONE_MAX);
    if (updates.specialty !== undefined) clean.specialty = clampStr(updates.specialty, SCHEMA_LIMITS.SPECIALTY_MAX);
    if (updates.location !== undefined) clean.location = clampStr(updates.location, SCHEMA_LIMITS.LOCATION_MAX);
    if (updates.goals !== undefined) clean.goals = clampStr(updates.goals, SCHEMA_LIMITS.GOALS_MAX);
    if (updates.adminNotes !== undefined) clean.adminNotes = clampStr(updates.adminNotes, SCHEMA_LIMITS.ADMIN_NOTES_MAX);
    if (updates.role !== undefined) clean.role = updates.role;
    if (updates.status !== undefined) clean.status = updates.status;
    await updateDoc(doc(db, 'users', safeUid), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function checkIsAdminRecord(uid: string): Promise<boolean> {
  const safeUid = sanitizeId(uid);
  try {
    const snap = await getDoc(doc(db, 'admins', safeUid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function setClientAdminRole(
  client: UserProfile,
  makeAdmin: boolean
): Promise<void> {
  const safeUid = sanitizeId(client.uid);
  const path = `admins/${safeUid}`;
  try {
    if (makeAdmin) {
      await setDoc(doc(db, 'admins', safeUid), {
        uid: safeUid,
        email: clampStr(client.email, SCHEMA_LIMITS.EMAIL_MAX),
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'users', safeUid), {
        role: 'admin',
        updatedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(doc(db, 'admins', safeUid));
      await updateDoc(doc(db, 'users', safeUid), {
        role: 'student',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeNotifications(
  uid: string,
  onData: (items: ProfileNotification[]) => void
): Unsubscribe {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/notifications`;
  const q = query(collection(db, 'users', safeUid, 'notifications'), orderBy('createdAt', 'desc'), limit(40));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as ProfileNotification));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function markNotificationRead(uid: string, notificationId: string, read = true): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeNotif = sanitizeId(notificationId);
  const path = `users/${safeUid}/notifications/${safeNotif}`;
  try {
    await updateDoc(doc(db, 'users', safeUid, 'notifications', safeNotif), { read });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function sendNotificationToUser(
  targetUserId: string,
  payload: {
    title: string;
    message: string;
    category: NotificationCategory;
    actionUrl?: string;
  },
  senderEmail: string
): Promise<void> {
  const safeUid = sanitizeId(targetUserId);
  const notifId = sanitizeId(`notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const path = `users/${safeUid}/notifications/${notifId}`;
  try {
    await setDoc(doc(db, 'users', safeUid, 'notifications', notifId), {
      id: notifId,
      userId: safeUid,
      title: clampStr(payload.title, SCHEMA_LIMITS.NOTIF_TITLE_MAX),
      message: clampStr(payload.message, SCHEMA_LIMITS.NOTIF_MESSAGE_MAX),
      category: payload.category,
      read: false,
      actionUrl: clampStr(payload.actionUrl || 'portal', 200),
      createdBy: clampStr(senderEmail || 'drnutrition24@gmail.com', SCHEMA_LIMITS.EMAIL_MAX),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function broadcastNotificationToAll(
  userIds: string[],
  payload: {
    title: string;
    message: string;
    category: NotificationCategory;
    actionUrl?: string;
  },
  senderEmail: string
): Promise<number> {
  let sent = 0;
  for (const uid of userIds) {
    await sendNotificationToUser(uid, payload, senderEmail);
    sent += 1;
  }
  return sent;
}

export async function fetchMyEnrollments(uid: string): Promise<Enrollment[]> {
  const safeUid = sanitizeId(uid);
  const path = 'enrollments';
  try {
    const q = query(collection(db, path), where('userId', '==', safeUid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Enrollment);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllEnrollmentsAdmin(): Promise<Enrollment[]> {
  const path = 'enrollments';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Enrollment);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function enrollInCourse(
  user: UserProfile,
  course: Course,
  method: PaymentMethod,
  notes?: string
): Promise<{ enrollment: Enrollment; payment: Payment }> {
  const isFree = course.price <= 0;
  const enrollmentId = sanitizeId(`${user.uid}_${course.id}`);
  const paymentId = sanitizeId(`pay_${user.uid.slice(0, 8)}_${course.id.slice(0, 12)}_${Date.now()}`);
  const reference = sanitizeId(`DRN-${Math.random().toString(36).substring(2, 8).toUpperCase()}`);

  const enrollmentStatus: EnrollmentStatus = isFree ? 'active' : 'pending';
  const paymentStatus: PaymentStatus = isFree ? 'paid' : 'pending';
  const effectiveMethod: PaymentMethod = isFree ? 'Free Enrollment' : method;

  try {
    const paymentPayload = {
      id: paymentId,
      reference,
      userId: user.uid,
      userEmail: clampStr(user.email, SCHEMA_LIMITS.EMAIL_MAX),
      userName: clampStr(user.displayName, SCHEMA_LIMITS.DISPLAY_NAME_MAX),
      courseId: course.id,
      courseTitle: clampStr(course.title, SCHEMA_LIMITS.COURSE_TITLE_MAX),
      amount: Math.max(0, Number(course.price)),
      currency: clampStr(course.currency || 'USD', 10),
      method: effectiveMethod,
      status: paymentStatus,
      notes: clampStr(notes || (isFree ? 'Complimentary foundation access' : `Submitted via ${method}`), SCHEMA_LIMITS.PAYMENT_NOTES_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'payments', paymentId), paymentPayload);

    const enrollmentPayload = {
      id: enrollmentId,
      userId: user.uid,
      userEmail: clampStr(user.email, SCHEMA_LIMITS.EMAIL_MAX),
      userName: clampStr(user.displayName, SCHEMA_LIMITS.DISPLAY_NAME_MAX),
      courseId: course.id,
      courseTitle: clampStr(course.title, SCHEMA_LIMITS.COURSE_TITLE_MAX),
      status: enrollmentStatus,
      progressPercent: 0,
      completedLessonIds: [] as string[],
      quizScores: {},
      enrolledAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'enrollments', enrollmentId), enrollmentPayload);

    const notifId = sanitizeId(`order-${Date.now()}`);
    await setDoc(doc(db, 'users', user.uid, 'notifications', notifId), {
      id: notifId,
      userId: user.uid,
      title: isFree ? `Enrolled: ${course.title}` : `Order ${reference} Received`,
      message: isFree
        ? `You now have full access to ${course.title}. Start Module 1 whenever you are ready.`
        : `Your enrollment request (${reference}) for ${course.title} (${course.currency} ${course.price.toFixed(2)}) is pending admin verification.`,
      category: isFree ? 'course' : 'payment',
      read: false,
      actionUrl: isFree ? `learn:${course.id}` : 'portal',
      createdBy: user.email,
      createdAt: serverTimestamp(),
    });

    return {
      enrollment: enrollmentPayload as unknown as Enrollment,
      payment: paymentPayload as unknown as Payment,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `enrollments/${enrollmentId}`);
  }
}

export async function updateEnrollmentProgress(
  enrollmentId: string,
  updates: {
    progressPercent: number;
    completedLessonIds: string[];
    quizScores?: Record<string, number>;
    finalScore?: number;
    certificateCode?: string;
  }
): Promise<void> {
  const safeId = sanitizeId(enrollmentId);
  const path = `enrollments/${safeId}`;
  try {
    const clean: Record<string, unknown> = {
      progressPercent: Math.min(100, Math.max(0, Math.round(updates.progressPercent))),
      completedLessonIds: updates.completedLessonIds.slice(0, 100),
      updatedAt: serverTimestamp(),
    };
    if (updates.quizScores !== undefined) clean.quizScores = updates.quizScores;
    if (updates.finalScore !== undefined) clean.finalScore = Math.min(100, Math.max(0, updates.finalScore));
    if (updates.certificateCode !== undefined) clean.certificateCode = clampStr(updates.certificateCode, 64);

    await updateDoc(doc(db, 'enrollments', safeId), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpsertEnrollment(
  user: UserProfile,
  course: Course,
  status: EnrollmentStatus
): Promise<void> {
  const enrollmentId = sanitizeId(`${user.uid}_${course.id}`);
  const path = `enrollments/${enrollmentId}`;
  try {
    const ref = doc(db, 'enrollments', enrollmentId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, { status, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        id: enrollmentId,
        userId: user.uid,
        userEmail: clampStr(user.email, SCHEMA_LIMITS.EMAIL_MAX),
        userName: clampStr(user.displayName, SCHEMA_LIMITS.DISPLAY_NAME_MAX),
        courseId: course.id,
        courseTitle: clampStr(course.title, SCHEMA_LIMITS.COURSE_TITLE_MAX),
        status,
        progressPercent: 0,
        completedLessonIds: [],
        quizScores: {},
        enrolledAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchMyPayments(uid: string): Promise<Payment[]> {
  const safeUid = sanitizeId(uid);
  const path = 'payments';
  try {
    const q = query(collection(db, path), where('userId', '==', safeUid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Payment);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllPaymentsAdmin(): Promise<Payment[]> {
  const path = 'payments';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Payment);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updatePaymentStatusAdmin(
  payment: Payment,
  newStatus: PaymentStatus,
  adminEmail: string
): Promise<void> {
  const safePayId = sanitizeId(payment.id);
  const enrollmentId = sanitizeId(`${payment.userId}_${payment.courseId}`);
  const path = `payments/${safePayId}`;
  try {
    await updateDoc(doc(db, 'payments', safePayId), {
      status: newStatus,
      updatedAt: serverTimestamp(),
    });

    // Sync matching enrollment status
    const enrRef = doc(db, 'enrollments', enrollmentId);
    const enrSnap = await getDoc(enrRef);
    const targetEnrollStatus: EnrollmentStatus =
      newStatus === 'paid' ? 'active' : newStatus === 'refunded' || newStatus === 'failed' ? 'revoked' : 'pending';

    if (enrSnap.exists()) {
      await updateDoc(enrRef, {
        status: targetEnrollStatus,
        updatedAt: serverTimestamp(),
      });
    } else if (newStatus === 'paid') {
      await setDoc(enrRef, {
        id: enrollmentId,
        userId: payment.userId,
        userEmail: payment.userEmail,
        userName: payment.userName,
        courseId: payment.courseId,
        courseTitle: payment.courseTitle,
        status: 'active',
        progressPercent: 0,
        completedLessonIds: [],
        quizScores: {},
        enrolledAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // Push status notification directly to client's profile
    const notifTitle =
      newStatus === 'paid'
        ? `Payment Verified: ${payment.courseTitle}`
        : newStatus === 'refunded'
        ? `Order ${payment.reference} Refunded`
        : `Payment Update: ${payment.reference}`;
    const notifMsg =
      newStatus === 'paid'
        ? `Payment ${payment.reference} (${payment.currency} ${payment.amount.toFixed(2)}) has been verified. Your course is now unlocked!`
        : newStatus === 'refunded'
        ? `Order ${payment.reference} for ${payment.courseTitle} has been marked refunded.`
        : `Status for order ${payment.reference} is now ${newStatus}.`;

    await sendNotificationToUser(
      payment.userId,
      {
        title: notifTitle,
        message: notifMsg,
        category: 'payment',
        actionUrl: newStatus === 'paid' ? `learn:${payment.courseId}` : 'portal',
      },
      adminEmail
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createManualPaymentAdmin(
  user: UserProfile,
  course: Course,
  amount: number,
  method: PaymentMethod,
  status: PaymentStatus,
  notes: string,
  adminEmail: string
): Promise<void> {
  const paymentId = sanitizeId(`pay_adm_${Date.now()}`);
  const reference = sanitizeId(`DRN-${Math.random().toString(36).substring(2, 8).toUpperCase()}`);
  const path = `payments/${paymentId}`;
  try {
    const paymentDoc: Payment = {
      id: paymentId,
      reference,
      userId: user.uid,
      userEmail: clampStr(user.email, SCHEMA_LIMITS.EMAIL_MAX),
      userName: clampStr(user.displayName, SCHEMA_LIMITS.DISPLAY_NAME_MAX),
      courseId: course.id,
      courseTitle: clampStr(course.title, SCHEMA_LIMITS.COURSE_TITLE_MAX),
      amount: Math.max(0, Number(amount)),
      currency: clampStr(course.currency || 'USD', 10),
      method,
      status,
      notes: clampStr(notes, SCHEMA_LIMITS.PAYMENT_NOTES_MAX),
    };
    await setDoc(doc(db, 'payments', paymentId), {
      ...paymentDoc,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (status === 'paid') {
      await adminUpsertEnrollment(user, course, 'active');
      await sendNotificationToUser(
        user.uid,
        {
          title: `Course Access Granted: ${course.title}`,
          message: `An administrator recorded payment ${reference} (${course.currency} ${amount.toFixed(2)}) and activated your access.`,
          category: 'payment',
          actionUrl: `learn:${course.id}`,
        },
        adminEmail
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function issueCertificate(
  enrollment: Enrollment,
  user: UserProfile,
  course: Course,
  scorePercent: number
): Promise<Certificate> {
  const certCode = sanitizeId(`DRN-CERT-${course.slug.slice(0, 6).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`);
  const path = `certificates/${certCode}`;
  try {
    const certPayload = {
      id: certCode,
      certificateCode: certCode,
      userId: user.uid,
      userName: clampStr(user.displayName, SCHEMA_LIMITS.DISPLAY_NAME_MAX),
      courseId: course.id,
      courseTitle: clampStr(course.title, SCHEMA_LIMITS.COURSE_TITLE_MAX),
      duration: clampStr(course.duration, SCHEMA_LIMITS.COURSE_DURATION_MAX),
      scorePercent: Math.max(70, Math.min(100, Math.round(scorePercent))),
      issuedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'certificates', certCode), certPayload);

    await updateEnrollmentProgress(enrollment.id, {
      progressPercent: 100,
      completedLessonIds: enrollment.completedLessonIds,
      quizScores: enrollment.quizScores,
      finalScore: scorePercent,
      certificateCode: certCode,
    });

    return certPayload as unknown as Certificate;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function verifyCertificateByCode(code: string): Promise<Certificate | null> {
  const safeCode = sanitizeId(code);
  const path = `certificates/${safeCode}`;
  try {
    const snap = await getDoc(doc(db, 'certificates', safeCode));
    return snap.exists() ? (snap.data() as Certificate) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export const DEFAULT_SUPPORT_SETTINGS: SupportSettings = {
  id: 'support',
  whatsappNumber: '',
  whatsappMessage: 'Hello Dr Nutrition Academy, I would like to inquire about your clinical nutrition courses.',
  supportHours: 'Mon–Sat · 9:00 AM – 8:00 PM',
  liveChatEnabled: true,
  updatedBy: 'drnutrition24@gmail.com',
};

export function formatWhatsAppUrl(rawNumber: string, text?: string): string | null {
  const digits = (rawNumber || '').replace(/[^0-9]/g, '');
  if (digits.length < 7) return null;
  const encoded = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${digits}${encoded}`;
}

export function subscribeSupportSettings(onData: (settings: SupportSettings) => void): Unsubscribe {
  const path = 'settings/support';
  return onSnapshot(
    doc(db, 'settings', 'support'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as SupportSettings);
      } else {
        onData(DEFAULT_SUPPORT_SETTINGS);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveSupportSettings(
  settings: Pick<SupportSettings, 'whatsappNumber' | 'whatsappMessage' | 'supportHours' | 'liveChatEnabled'>,
  adminEmail: string
): Promise<void> {
  const path = 'settings/support';
  try {
    await setDoc(doc(db, 'settings', 'support'), {
      id: 'support',
      whatsappNumber: clampStr(settings.whatsappNumber, SCHEMA_LIMITS.WHATSAPP_NUMBER_MAX),
      whatsappMessage: clampStr(settings.whatsappMessage || DEFAULT_SUPPORT_SETTINGS.whatsappMessage, SCHEMA_LIMITS.WHATSAPP_MESSAGE_MAX),
      supportHours: clampStr(settings.supportHours || DEFAULT_SUPPORT_SETTINGS.supportHours, SCHEMA_LIMITS.SUPPORT_HOURS_MAX),
      liveChatEnabled: Boolean(settings.liveChatEnabled),
      updatedBy: clampStr(adminEmail || 'drnutrition24@gmail.com', SCHEMA_LIMITS.EMAIL_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeMySupportThread(
  uid: string,
  onData: (thread: SupportThread | null) => void
): Unsubscribe {
  const safeUid = sanitizeId(uid);
  const path = `supportThreads/${safeUid}`;
  return onSnapshot(
    doc(db, 'supportThreads', safeUid),
    (snap) => {
      onData(snap.exists() ? (snap.data() as SupportThread) : null);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeAllSupportThreadsAdmin(
  onData: (threads: SupportThread[]) => void
): Unsubscribe {
  const path = 'supportThreads';
  const q = query(collection(db, path), orderBy('updatedAt', 'desc'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as SupportThread));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeThreadMessages(
  threadId: string,
  onData: (messages: SupportMessage[]) => void
): Unsubscribe {
  const safeId = sanitizeId(threadId);
  const path = `supportThreads/${safeId}/messages`;
  const q = query(collection(db, 'supportThreads', safeId, 'messages'), orderBy('createdAt', 'asc'), limit(120));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as SupportMessage));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function sendLiveChatMessage(params: {
  threadOwner: Pick<UserProfile, 'uid' | 'displayName' | 'email' | 'phone'>;
  senderId: string;
  senderName: string;
  senderRole: ChatSenderRole;
  text: string;
  topic?: string;
}): Promise<void> {
  const threadId = sanitizeId(params.threadOwner.uid);
  const cleanText = clampStr(params.text, SCHEMA_LIMITS.CHAT_TEXT_MAX);
  if (!cleanText) return;

  const msgId = sanitizeId(`msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const threadRef = doc(db, 'supportThreads', threadId);
  const msgRef = doc(db, 'supportThreads', threadId, 'messages', msgId);
  const path = `supportThreads/${threadId}/messages/${msgId}`;

  try {
    const existingSnap = await getDoc(threadRef);
    const batch = writeBatch(db);
    const preview = clampStr(cleanText, SCHEMA_LIMITS.CHAT_PREVIEW_MAX);
    const cleanTopic = clampStr(params.topic || 'General Nutrition & Course Support', SCHEMA_LIMITS.CHAT_TOPIC_MAX);

    if (!existingSnap.exists()) {
      batch.set(threadRef, {
        id: threadId,
        userId: threadId,
        userName: clampStr(params.threadOwner.displayName || 'Learner', SCHEMA_LIMITS.DISPLAY_NAME_MAX),
        userEmail: clampStr(params.threadOwner.email || '', SCHEMA_LIMITS.EMAIL_MAX),
        userPhone: clampStr(params.threadOwner.phone || '', SCHEMA_LIMITS.PHONE_MAX),
        topic: cleanTopic,
        status: 'open',
        lastMessageText: preview,
        lastMessageSenderRole: params.senderRole,
        unreadByAdmin: params.senderRole === 'client' ? 1 : 0,
        unreadByUser: params.senderRole === 'admin' ? 1 : 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (params.senderRole === 'client') {
      batch.update(threadRef, {
        userName: clampStr(params.threadOwner.displayName || 'Learner', SCHEMA_LIMITS.DISPLAY_NAME_MAX),
        userPhone: clampStr(params.threadOwner.phone || '', SCHEMA_LIMITS.PHONE_MAX),
        topic: cleanTopic,
        status: 'open',
        lastMessageText: preview,
        lastMessageSenderRole: 'client',
        unreadByAdmin: increment(1),
        unreadByUser: 0,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(threadRef, {
        status: 'open',
        lastMessageText: preview,
        lastMessageSenderRole: 'admin',
        unreadByAdmin: 0,
        unreadByUser: increment(1),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(msgRef, {
      id: msgId,
      threadId,
      senderId: sanitizeId(params.senderId),
      senderName: clampStr(params.senderName || 'Dr Nutrition Team', SCHEMA_LIMITS.DISPLAY_NAME_MAX),
      senderRole: params.senderRole,
      text: cleanText,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function markSupportThreadRead(threadId: string, readerRole: ChatSenderRole): Promise<void> {
  const safeId = sanitizeId(threadId);
  const path = `supportThreads/${safeId}`;
  try {
    if (readerRole === 'admin') {
      await updateDoc(doc(db, 'supportThreads', safeId), {
        unreadByAdmin: 0,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'supportThreads', safeId), {
        unreadByUser: 0,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateSupportThreadStatus(
  threadId: string,
  status: SupportThreadStatus
): Promise<void> {
  const safeId = sanitizeId(threadId);
  const path = `supportThreads/${safeId}`;
  try {
    await updateDoc(doc(db, 'supportThreads', safeId), {
      status,
      unreadByAdmin: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
