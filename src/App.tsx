/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AlertCircle, Database, ShieldAlert, X } from 'lucide-react';
import { MotionConfig } from 'motion/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { LandingView } from './components/LandingView';
import { CourseCatalogView } from './components/CourseCatalogView';
import { NutritionLabView } from './components/NutritionLabView';
import { CourseDetailModal } from './components/CourseDetailModal';
import { CoursePlayerView } from './components/CoursePlayerView';
import { ClientPortalView } from './components/ClientPortalView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { LiveChatWidget } from './components/LiveChatWidget';
import { DEFAULT_COURSES } from './data/defaultCourses';
import {
  auth,
  isBootstrappedAdmin,
  signInWithGoogle,
  signOutUser,
} from './lib/firebase';
import {
  checkIsAdminRecord,
  DEFAULT_SUPPORT_SETTINGS,
  enrollInCourse,
  ensureUserProfile,
  fetchMyEnrollments,
  fetchMyPayments,
  fetchPublishedCourses,
  issueCertificate,
  markNotificationRead,
  seedDefaultCatalog,
  subscribeNotifications,
  subscribeSupportSettings,
  updateEnrollmentProgress,
  updateMyProfile,
  verifyCertificateByCode,
} from './lib/academyService';
import type {
  AppView,
  Certificate,
  Course,
  Enrollment,
  Payment,
  PaymentMethod,
  ProfileNotification,
  SupportSettings,
  UserProfile,
} from './types';

function enrichCourseWithDefaultMeta(course: Course): Course {
  const match = DEFAULT_COURSES.find((d) => d.id === course.id);
  if (!match) return course;
  return {
    ...course,
    finalQuiz: course.finalQuiz ?? match.finalQuiz,
    pdfAssetUrl: course.pdfAssetUrl ?? match.pdfAssetUrl,
  };
}

function AcademyApp() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [courses, setCourses] = useState<Course[]>(DEFAULT_COURSES);
  const [isCatalogSeeded, setIsCatalogSeeded] = useState<boolean>(true);
  const [seedingCatalog, setSeedingCatalog] = useState<boolean>(false);

  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [notifications, setNotifications] = useState<ProfileNotification[]>([]);

  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [learningCourse, setLearningCourse] = useState<Course | null>(null);
  const [hasAdminDoc, setHasAdminDoc] = useState(false);
  const [supportSettings, setSupportSettings] = useState<SupportSettings>(DEFAULT_SUPPORT_SETTINGS);
  const [toast, setToast] = useState<{ type: 'info' | 'error'; text: string } | null>(null);

  const isAdmin = useMemo(
    () => Boolean(isBootstrappedAdmin(firebaseUser) || hasAdminDoc || userProfile?.role === 'admin'),
    [firebaseUser, hasAdminDoc, userProfile]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const loadCourses = useCallback(async () => {
    try {
      const firestoreCourses = await fetchPublishedCourses();
      if (firestoreCourses.length > 0) {
        setCourses(firestoreCourses.map(enrichCourseWithDefaultMeta));
        setIsCatalogSeeded(true);
      } else {
        setCourses(DEFAULT_COURSES);
        setIsCatalogSeeded(false);
      }
    } catch (err) {
      console.error('Failed to load published courses:', err);
      setCourses(DEFAULT_COURSES);
    }
  }, []);

  const loadUserRecords = useCallback(async (uid: string) => {
    try {
      const [enr, pay] = await Promise.all([
        fetchMyEnrollments(uid),
        fetchMyPayments(uid),
      ]);
      setEnrollments(enr);
      setPayments(pay);
    } catch (err) {
      console.error('Failed to load user records:', err);
    }
  }, []);

  // Load published catalog & public support settings on mount
  useEffect(() => {
    loadCourses();
    const unsubSettings = subscribeSupportSettings((next) => {
      setSupportSettings(next);
    });
    return () => unsubSettings();
  }, [loadCourses]);

  // Auth state gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const [profile, adminDocExists] = await Promise.all([
            ensureUserProfile(user),
            checkIsAdminRecord(user.uid),
          ]);
          setUserProfile(profile);
          setHasAdminDoc(adminDocExists);
          await loadUserRecords(user.uid);
        } catch (err) {
          console.error('Failed to ensure user profile:', err);
          setToast({
            type: 'error',
            text: err instanceof Error ? err.message : 'Unable to initialize your profile.',
          });
        }
      } else {
        setUserProfile(null);
        setHasAdminDoc(false);
        setEnrollments([]);
        setPayments([]);
        setNotifications([]);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadUserRecords]);

  // Live profile notifications subscription only when authenticated
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const unsubscribe = subscribeNotifications(firebaseUser.uid, (items) => {
      setNotifications(items);
    });
    return () => unsubscribe();
  }, [authReady, firebaseUser]);

  // Refresh user records when switching into portal/courses
  useEffect(() => {
    if (authReady && firebaseUser && (activeView === 'portal' || activeView === 'courses')) {
      loadUserRecords(firebaseUser.uid);
    }
  }, [activeView, authReady, firebaseUser, loadUserRecords]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setToast(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled or failed.';
      setToast({ type: 'error', text: msg });
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setLearningCourse(null);
    setSelectedCourse(null);
    if (activeView === 'admin' || activeView === 'learn') {
      setActiveView('home');
    }
  };

  const handleInitializeCatalog = async () => {
    if (!isAdmin) return;
    setSeedingCatalog(true);
    try {
      const count = await seedDefaultCatalog(DEFAULT_COURSES);
      await loadCourses();
      setToast({
        type: 'info',
        text: `Initialized ${count} Dr. Nutrition Academy courses in Firestore.`,
      });
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to initialize catalog.',
      });
    } finally {
      setSeedingCatalog(false);
    }
  };

  const handleEnroll = async (course: Course, method: PaymentMethod, notes: string) => {
    if (!userProfile) {
      await handleSignIn();
      return;
    }

    // Ensure Firestore catalog exists before writing enrollment if admin is testing immediately
    if (!isCatalogSeeded) {
      if (isAdmin) {
        await seedDefaultCatalog(DEFAULT_COURSES);
        await loadCourses();
      } else {
        throw new Error(
          'The course catalog is still being initialized by the academy administrator. Please try again shortly.'
        );
      }
    }

    const { enrollment } = await enrollInCourse(userProfile, course, method, notes);
    await loadUserRecords(userProfile.uid);

    if (enrollment.status === 'active') {
      setSelectedCourse(null);
      setLearningCourse(enrichCourseWithDefaultMeta(course));
      setActiveView('learn');
      setToast({
        type: 'info',
        text: `Enrolled in ${course.title}. Welcome to Module 1!`,
      });
    } else {
      setSelectedCourse(null);
      setActiveView('portal');
      setToast({
        type: 'info',
        text: `Order submitted for ${course.title}. You will receive a profile alert once verified.`,
      });
    }
  };

  const handleStartCourse = (course: Course) => {
    setSelectedCourse(null);
    setLearningCourse(enrichCourseWithDefaultMeta(course));
    setActiveView('learn');
  };

  const handleSaveProfile = async (
    updates: Pick<UserProfile, 'displayName' | 'phone' | 'specialty' | 'location' | 'goals'>
  ) => {
    if (!userProfile) return;
    await updateMyProfile(userProfile.uid, updates);
    setUserProfile((prev) => (prev ? { ...prev, ...updates } : prev));
  };

  const handleMarkNotificationRead = async (notifId: string, read: boolean) => {
    if (!userProfile) return;
    await markNotificationRead(userProfile.uid, notifId, read);
  };

  const handleUpdateProgress = async (
    enrollmentId: string,
    updates: {
      progressPercent: number;
      completedLessonIds: string[];
      quizScores?: Record<string, number>;
    }
  ) => {
    await updateEnrollmentProgress(enrollmentId, updates);
    setEnrollments((prev) =>
      prev.map((e) =>
        e.id === enrollmentId
          ? {
              ...e,
              progressPercent: updates.progressPercent,
              completedLessonIds: updates.completedLessonIds,
              quizScores: updates.quizScores ?? e.quizScores,
            }
          : e
      )
    );
  };

  const handleIssueCertificate = async (
    enrollment: Enrollment,
    scorePercent: number
  ): Promise<Certificate> => {
    if (!userProfile || !learningCourse) {
      throw new Error('Active learner session required to issue certificate.');
    }
    const cert = await issueCertificate(enrollment, userProfile, learningCourse, scorePercent);
    await loadUserRecords(userProfile.uid);
    return cert;
  };

  const handleVerifyCertificate = async (code: string) => {
    return verifyCertificateByCode(code);
  };

  const handleAdminMutated = async () => {
    await loadCourses();
    if (firebaseUser) {
      await loadUserRecords(firebaseUser.uid);
    }
  };

  const selectedEnrollment = selectedCourse
    ? enrollments.find((e) => e.courseId === selectedCourse.id)
    : undefined;

  const learningEnrollment = learningCourse
    ? enrollments.find((e) => e.courseId === learningCourse.id)
    : undefined;

  return (
    <div className="min-h-screen bg-[#FAFDFB] text-[#15201B] font-sans">
      <Navbar
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        userProfile={userProfile}
        isAdmin={isAdmin}
        unreadCount={unreadCount}
        onSignIn={handleSignIn}
        signingIn={signingIn}
      />

      {/* Owner 1-Click Catalog Publish Banner when live catalog is empty */}
      {authReady && isAdmin && !isCatalogSeeded && activeView !== 'admin' && (
        <div className="bg-[#ECF6EF] border-b border-[#BBD4C3] px-4 sm:px-8 py-2.5 no-print">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-[#1F5A37] font-medium">
              Academy Setup: Publish your 9 starter Dr. Nutrition courses to the live catalog so clients can enroll
              immediately.
            </span>
            <button
              type="button"
              disabled={seedingCatalog}
              onClick={handleInitializeCatalog}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2E7D4F] text-white font-semibold rounded-lg hover:bg-[#1F5A37] disabled:opacity-60 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>{seedingCatalog ? 'Publishing...' : 'Publish Starter Courses'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Transient Feedback Banner */}
      {toast && (
        <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-4 no-print">
          <div
            role="status"
            className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-xs font-medium ${
              toast.type === 'error'
                ? 'bg-[#FEE4E2] border-[#F4B4AE] text-[#B42318]'
                : 'bg-[#ECF6EF] border-[#BBD4C3] text-[#1F5A37]'
            }`}
          >
            <div className="flex items-center gap-2">
              {toast.type === 'error' && <AlertCircle className="w-4 h-4 shrink-0" />}
              <span>{toast.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="p-1 rounded-md hover:bg-black/5 cursor-pointer"
              aria-label="Dismiss message"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {activeView === 'home' && (
        <LandingView
          courses={courses}
          supportSettings={supportSettings}
          onNavigate={setActiveView}
          onSelectCourse={(course) => setSelectedCourse(course)}
        />
      )}

      {activeView === 'courses' && (
        <CourseCatalogView
          courses={courses}
          enrollments={enrollments}
          onSelectCourse={(course) => setSelectedCourse(course)}
          onStartCourse={handleStartCourse}
        />
      )}

      {activeView === 'lab' && <NutritionLabView />}

      {activeView === 'portal' && (
        <ClientPortalView
          userProfile={userProfile}
          courses={courses}
          enrollments={enrollments}
          payments={payments}
          notifications={notifications}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onSaveProfile={handleSaveProfile}
          onMarkNotificationRead={handleMarkNotificationRead}
          onStartCourse={handleStartCourse}
          onNavigate={setActiveView}
          onVerifyCertificate={handleVerifyCertificate}
        />
      )}

      {activeView === 'learn' && (
        <>
          {learningCourse && learningEnrollment && userProfile ? (
            <CoursePlayerView
              course={learningCourse}
              enrollment={learningEnrollment}
              userProfile={userProfile}
              onExit={() => setActiveView('portal')}
              onUpdateProgress={handleUpdateProgress}
              onIssueCertificate={handleIssueCertificate}
            />
          ) : (
            <div className="max-w-lg mx-auto my-16 bg-white border border-[#DCE7DF] rounded-2xl p-8 text-center">
              <h2 className="font-display text-xl font-semibold text-[#15201B] mb-2">
                Select an Enrolled Course
              </h2>
              <p className="text-sm text-[#52635A] mb-5">
                Choose any active course from your portal or catalog to begin learning.
              </p>
              <button
                type="button"
                onClick={() => setActiveView('courses')}
                className="px-5 py-2.5 bg-[#2E7D4F] text-white text-sm font-semibold rounded-xl hover:bg-[#1F5A37] cursor-pointer"
              >
                Browse Course Library
              </button>
            </div>
          )}
        </>
      )}

      {activeView === 'admin' && (
        <>
          {isAdmin && userProfile ? (
            <AdminDashboardView
              adminUser={userProfile}
              supportSettings={supportSettings}
              onCoursesMutated={handleAdminMutated}
            />
          ) : (
            <div className="max-w-lg mx-auto my-16 bg-white border border-[#DCE7DF] rounded-2xl p-8 text-center">
              <ShieldAlert className="w-9 h-9 text-[#B45309] mx-auto mb-3" />
              <h2 className="font-display text-xl font-semibold text-[#15201B] mb-2">
                Administrator Access Required
              </h2>
              <p className="text-sm text-[#52635A] mb-5">
                Sign in with an authorized Dr. Nutrition administrator account to manage courses, clients, payments,
                and profile notifications.
              </p>
              {!userProfile && (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="px-5 py-2.5 bg-[#2E7D4F] text-white text-sm font-semibold rounded-xl hover:bg-[#1F5A37] cursor-pointer"
                >
                  Sign In with Google
                </button>
              )}
            </div>
          )}
        </>
      )}

      {selectedCourse && (
        <CourseDetailModal
          course={selectedCourse}
          enrollment={selectedEnrollment}
          userProfile={userProfile}
          onClose={() => setSelectedCourse(null)}
          onSignIn={handleSignIn}
          onEnroll={handleEnroll}
          onStartCourse={handleStartCourse}
        />
      )}

      {activeView !== 'admin' && (
        <LiveChatWidget
          userProfile={userProfile}
          supportSettings={supportSettings}
          isAdmin={isAdmin}
          onSignIn={handleSignIn}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AcademyApp />
      </MotionConfig>
    </ErrorBoundary>
  );
}
