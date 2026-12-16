import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  LogOut,
  Search,
  User,
} from 'lucide-react';
import type {
  AppView,
  Certificate,
  Course,
  Enrollment,
  Payment,
  ProfileNotification,
  UserProfile,
} from '../types';

interface ClientPortalViewProps {
  userProfile: UserProfile | null;
  courses: Course[];
  enrollments: Enrollment[];
  payments: Payment[];
  notifications: ProfileNotification[];
  onSignIn: () => void;
  onSignOut: () => void;
  onSaveProfile: (updates: Pick<UserProfile, 'displayName' | 'phone' | 'specialty' | 'location' | 'goals'>) => Promise<void>;
  onMarkNotificationRead: (notifId: string, read: boolean) => Promise<void>;
  onStartCourse: (course: Course) => void;
  onNavigate: (view: AppView) => void;
  onVerifyCertificate: (code: string) => Promise<Certificate | null>;
}

type PortalTab = 'courses' | 'notifications' | 'payments' | 'profile' | 'verify';

export function ClientPortalView({
  userProfile,
  courses,
  enrollments,
  payments,
  notifications,
  onSignIn,
  onSignOut,
  onSaveProfile,
  onMarkNotificationRead,
  onStartCourse,
  onNavigate,
  onVerifyCertificate,
}: ClientPortalViewProps) {
  const [tab, setTab] = useState<PortalTab>('courses');
  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [specialty, setSpecialty] = useState(userProfile?.specialty || '');
  const [location, setLocation] = useState(userProfile?.location || '');
  const [goals, setGoals] = useState(userProfile?.goals || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState('');

  useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName || '');
      setPhone(userProfile.phone || '');
      setSpecialty(userProfile.specialty || '');
      setLocation(userProfile.location || '');
      setGoals(userProfile.goals || '');
    }
  }, [userProfile]);

  const [certQuery, setCertQuery] = useState('');
  const [certResult, setCertResult] = useState<Certificate | null | undefined>(undefined);
  const [verifyingCert, setVerifyingCert] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  if (!userProfile) {
    return (
      <div className="bg-[#FAFDFB] min-h-[calc(100vh-4rem)] py-16 px-4">
        <div className="max-w-lg mx-auto bg-white border border-[#DCE7DF] rounded-2xl p-8 text-center shadow-sm">
          <User className="w-10 h-10 text-[#2E7D4F] mx-auto mb-3" />
          <h1 className="font-display text-2xl font-semibold text-[#15201B] mb-2">
            Client &amp; Learner Portal
          </h1>
          <p className="text-sm text-[#52635A] leading-relaxed mb-6">
            Sign in with your Google account to access your enrolled courses, CPD progress, payment receipts, and
            direct notifications from Dr. Nutrition mentors.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="w-full py-3 px-5 bg-[#2E7D4F] text-white text-sm font-semibold rounded-xl hover:bg-[#1F5A37] transition-colors cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSavedMsg('');
    try {
      await onSaveProfile({ displayName, phone, specialty, location, goals });
      setProfileSavedMsg('Profile details saved successfully.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCertLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certQuery.trim()) return;
    setVerifyingCert(true);
    try {
      const found = await onVerifyCertificate(certQuery.trim());
      setCertResult(found);
    } finally {
      setVerifyingCert(false);
    }
  };

  return (
    <div className="bg-[#FAFDFB] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCE7DF] pb-6 mb-6">
          <div>
            <p className="text-xs font-semibold text-[#2E7D4F] mb-1">
              {userProfile.email} · {userProfile.role === 'admin' ? 'Administrator Account' : 'Client & Learner Profile'}
            </p>
            <h1 className="font-display text-3xl font-semibold text-[#15201B]">
              Welcome, {userProfile.displayName}
            </h1>
          </div>
          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => onNavigate('courses')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#2E7D4F] rounded-xl hover:bg-[#1F5A37] cursor-pointer"
            >
              Browse Courses
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#52635A] bg-white border border-[#DCE7DF] rounded-xl hover:text-[#15201B] hover:bg-[#F3F9F5] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Client Quick Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white border border-[#DCE7DF] rounded-2xl p-4">
            <div className="text-xs text-[#52635A]">Active Courses</div>
            <div className="font-mono text-2xl font-semibold text-[#15201B] tabular-nums mt-1">
              {enrollments.filter((e) => e.status === 'active').length}
            </div>
          </div>
          <div className="bg-white border border-[#DCE7DF] rounded-2xl p-4">
            <div className="text-xs text-[#52635A]">Unread Profile Alerts</div>
            <div className="font-mono text-2xl font-semibold text-[#2E7D4F] tabular-nums mt-1">
              {unreadCount}
            </div>
          </div>
          <div className="bg-white border border-[#DCE7DF] rounded-2xl p-4">
            <div className="text-xs text-[#52635A]">Certificates Earned</div>
            <div className="font-mono text-2xl font-semibold text-[#15201B] tabular-nums mt-1">
              {enrollments.filter((e) => Boolean(e.certificateCode)).length}
            </div>
          </div>
          <div className="bg-white border border-[#DCE7DF] rounded-2xl p-4">
            <div className="text-xs text-[#52635A]">CPD Hours Completed</div>
            <div className="font-mono text-2xl font-semibold text-[#15201B] tabular-nums mt-1">
              {enrollments
                .filter((e) => e.progressPercent === 100 || Boolean(e.certificateCode))
                .reduce((acc, e) => {
                  const found = courses.find((c) => c.id === e.courseId);
                  return acc + (found?.cpdHours || 0);
                }, 0)
                .toFixed(1)}
            </div>
          </div>
        </div>

        {/* Segmented Tab Bar */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#ECF6EF] border border-[#DCE7DF] rounded-xl mb-8 w-fit">
          {(
            [
              { id: 'courses', label: `My Courses (${enrollments.length})` },
              { id: 'notifications', label: `Notifications${unreadCount > 0 ? ` (${unreadCount})` : ''}` },
              { id: 'payments', label: `Payments (${payments.length})` },
              { id: 'profile', label: 'Profile Details' },
              { id: 'verify', label: 'Verify Certificate' },
            ] as { id: PortalTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t.id ? 'bg-white text-[#1F5A37] shadow-sm' : 'text-[#52635A] hover:text-[#15201B]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab 1: My Courses */}
        {tab === 'courses' && (
          <div className="space-y-6">
            {enrollments.length === 0 ? (
              <div className="bg-white border border-[#DCE7DF] rounded-2xl p-10 text-center">
                <BookOpen className="w-8 h-8 text-[#2E7D4F] mx-auto mb-3" />
                <h2 className="font-display text-xl font-semibold text-[#15201B]">No enrolled courses yet</h2>
                <p className="text-sm text-[#52635A] mt-1 mb-5">
                  Start with our complimentary Introduction to Nutrition CPD course or explore clinical tracks.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('courses')}
                  className="px-5 py-2.5 bg-[#2E7D4F] text-white text-sm font-semibold rounded-xl hover:bg-[#1F5A37] cursor-pointer"
                >
                  Explore Course Library
                </button>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {enrollments.map((enr) => {
                  const course = courses.find((c) => c.id === enr.courseId);
                  return (
                    <motion.div
                      key={enr.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white border border-[#DCE7DF] rounded-2xl p-6 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs mb-2">
                          <span
                            className={`font-semibold inline-flex items-center gap-1 ${
                              enr.status === 'active'
                                ? 'text-[#1F5A37]'
                                : enr.status === 'pending'
                                ? 'text-[#B45309]'
                                : 'text-[#B42318]'
                            }`}
                          >
                            {enr.status === 'active' ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                            {enr.status === 'active'
                              ? 'ACTIVE ACCESS'
                              : enr.status === 'pending'
                              ? 'PENDING APPROVAL'
                              : 'REVOKED'}
                          </span>
                          <span className="font-mono tabular-nums text-[#52635A]">{enr.progressPercent}%</span>
                        </div>
                        <h3 className="font-display text-lg font-semibold text-[#15201B] mb-3">
                          {enr.courseTitle}
                        </h3>
                        <div className="h-2 bg-[#ECF2EE] rounded-full overflow-hidden mb-4">
                          <div
                            className="h-full bg-[#2E7D4F]"
                            style={{ width: `${enr.progressPercent}%` }}
                          />
                        </div>
                        {enr.certificateCode && (
                          <div className="text-xs font-mono text-[#1F5A37] bg-[#ECF6EF] rounded-lg px-3 py-2 mb-4">
                            Certificate: {enr.certificateCode}
                          </div>
                        )}
                      </div>

                      {enr.status === 'active' && course ? (
                        <button
                          type="button"
                          onClick={() => onStartCourse(course)}
                          className="w-full py-2.5 px-4 bg-[#2E7D4F] text-white text-xs font-semibold rounded-xl hover:bg-[#1F5A37] cursor-pointer"
                        >
                          {enr.progressPercent > 0 ? 'Continue Learning' : 'Start Course'}
                        </button>
                      ) : (
                        <div className="text-xs text-[#52635A]">
                          {enr.status === 'pending'
                            ? 'Awaiting admin payment verification.'
                            : 'Contact drnutrition24@gmail.com for assistance.'}
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Profile Notifications Inbox */}
        {tab === 'notifications' && (
          <div className="max-w-3xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-semibold text-[#15201B]">
                Profile Notifications Inbox
              </h2>
              <div className="flex items-center gap-3">
                <span className="text-xs text-[#52635A] font-mono tabular-nums">
                  {unreadCount} unread · {notifications.length} total
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      notifications
                        .filter((n) => !n.read)
                        .forEach((n) => onMarkNotificationRead(n.id, true));
                    }}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#ECF6EF] text-[#1F5A37] border border-[#BBD4C3] rounded-lg hover:bg-[#DCEFE2] cursor-pointer"
                  >
                    Mark All Read
                  </button>
                )}
              </div>
            </div>

            {notifications.length === 0 ? (
              <div className="bg-white border border-[#DCE7DF] rounded-2xl p-8 text-center text-sm text-[#52635A]">
                <Bell className="w-7 h-7 text-[#52635A] mx-auto mb-2" />
                No notifications yet. Admin announcements, payment updates, and clinical messages appear here.
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-2xl border p-5 transition-colors ${
                    n.read ? 'bg-white border-[#DCE7DF]' : 'bg-[#ECF6EF] border-[#BBD4C3]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="text-xs font-medium text-[#1F5A37]">
                        {n.category.toUpperCase()} · From {n.createdBy}
                      </div>
                      <h3 className="font-semibold text-base text-[#15201B]">{n.title}</h3>
                      <p className="text-sm text-[#52635A] leading-relaxed">{n.message}</p>
                      {n.actionUrl?.startsWith('learn:') && (() => {
                        const targetCourse = courses.find((c) => c.id === n.actionUrl?.slice(6));
                        if (!targetCourse) return null;
                        return (
                          <button
                            type="button"
                            onClick={() => onStartCourse(targetCourse)}
                            className="inline-flex items-center gap-1.5 mt-2 px-3 py-1.5 text-xs font-semibold bg-[#2E7D4F] text-white rounded-lg hover:bg-[#1F5A37] cursor-pointer"
                          >
                            Open {targetCourse.title}
                          </button>
                        );
                      })()}
                    </div>
                    <button
                      type="button"
                      onClick={() => onMarkNotificationRead(n.id, !n.read)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white border border-[#DCE7DF] rounded-lg text-[#1F5A37] hover:bg-[#F3F9F5] cursor-pointer shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{n.read ? 'Mark Unread' : 'Mark Read'}</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 3: Payments & Orders */}
        {tab === 'payments' && (
          <div className="bg-white border border-[#DCE7DF] rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#DCE7DF] flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#2E7D4F]" />
              <h2 className="font-display text-lg font-semibold text-[#15201B]">My Payments &amp; Orders</h2>
            </div>
            {payments.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#52635A]">No orders recorded yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F3F9F5] text-xs font-semibold text-[#15201B]">
                    <tr>
                      <th className="px-5 py-3">Reference</th>
                      <th className="px-5 py-3">Course</th>
                      <th className="px-5 py-3">Method</th>
                      <th className="px-5 py-3 text-right">Amount</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECF2EE]">
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="px-5 py-3.5 font-mono text-xs text-[#15201B] tabular-nums">
                          {p.reference}
                        </td>
                        <td className="px-5 py-3.5 text-sm text-[#15201B]">{p.courseTitle}</td>
                        <td className="px-5 py-3.5 text-xs text-[#52635A]">{p.method}</td>
                        <td className="px-5 py-3.5 font-mono text-sm text-right tabular-nums">
                          {p.currency} {p.amount.toFixed(2)}
                        </td>
                        <td className="px-5 py-3.5 text-xs font-semibold">
                          <span
                            className={
                              p.status === 'paid'
                                ? 'text-[#1F5A37]'
                                : p.status === 'pending'
                                ? 'text-[#B45309]'
                                : 'text-[#B42318]'
                            }
                          >
                            {p.status.toUpperCase()}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Profile Editor */}
        {tab === 'profile' && (
          <form
            onSubmit={handleProfileSave}
            className="max-w-2xl bg-white border border-[#DCE7DF] rounded-2xl p-6 sm:p-8 space-y-5"
          >
            <h2 className="font-display text-xl font-semibold text-[#15201B]">
              Personal &amp; Clinical Profile Details
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block text-xs font-semibold text-[#15201B] space-y-1.5">
                <span>Full Name (Displayed on Certificates)</span>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#C8D8CD] rounded-xl text-sm"
                />
              </label>

              <label className="block text-xs font-semibold text-[#15201B] space-y-1.5">
                <span>Phone / WhatsApp</span>
                <input
                  type="tel"
                  maxLength={40}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 555 010 2030"
                  className="w-full px-3.5 py-2.5 border border-[#C8D8CD] rounded-xl text-sm"
                />
              </label>

              <label className="block text-xs font-semibold text-[#15201B] space-y-1.5">
                <span>Role / Clinical Specialty</span>
                <input
                  type="text"
                  maxLength={100}
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder="e.g. Nutrition Student, Dietitian, Wellness Coach"
                  className="w-full px-3.5 py-2.5 border border-[#C8D8CD] rounded-xl text-sm"
                />
              </label>

              <label className="block text-xs font-semibold text-[#15201B] space-y-1.5">
                <span>City &amp; Country</span>
                <input
                  type="text"
                  maxLength={100}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Lahore, Pakistan / London, UK"
                  className="w-full px-3.5 py-2.5 border border-[#C8D8CD] rounded-xl text-sm"
                />
              </label>
            </div>

            <label className="block text-xs font-semibold text-[#15201B] space-y-1.5">
              <span>Learning &amp; Nutrition Goals</span>
              <textarea
                rows={3}
                maxLength={600}
                value={goals}
                onChange={(e) => setGoals(e.target.value)}
                placeholder="Describe your CPD focus areas or clinical nutrition interests..."
                className="w-full px-3.5 py-2.5 border border-[#C8D8CD] rounded-xl text-sm"
              />
            </label>

            {profileSavedMsg && (
              <div className="p-3 rounded-xl bg-[#ECF6EF] text-[#1F5A37] text-xs font-medium">
                {profileSavedMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 bg-[#2E7D4F] text-white text-sm font-semibold rounded-xl hover:bg-[#1F5A37] disabled:opacity-60 cursor-pointer"
            >
              {savingProfile ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </form>
        )}

        {/* Tab 5: Certificate Verifier */}
        {tab === 'verify' && (
          <div className="max-w-xl bg-white border border-[#DCE7DF] rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2.5">
              <Award className="w-5 h-5 text-[#2E7D4F]" />
              <h2 className="font-display text-xl font-semibold text-[#15201B]">
                Certificate Verification
              </h2>
            </div>
            <p className="text-sm text-[#52635A]">
              Enter a Dr. Nutrition Academy certificate code (e.g. <span className="font-mono">DRN-CERT-...</span>)
              to verify authenticity.
            </p>
            <form onSubmit={handleCertLookup} className="flex gap-2">
              <input
                type="text"
                value={certQuery}
                onChange={(e) => setCertQuery(e.target.value)}
                placeholder="DRN-CERT-..."
                className="flex-1 px-3.5 py-2.5 border border-[#C8D8CD] rounded-xl text-sm font-mono"
              />
              <button
                type="submit"
                disabled={verifyingCert}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#2E7D4F] text-white text-sm font-semibold rounded-xl hover:bg-[#1F5A37] cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>{verifyingCert ? 'Checking...' : 'Verify'}</span>
              </button>
            </form>

            {certResult === null && (
              <div className="p-4 rounded-xl bg-[#FEE4E2] text-[#B42318] text-xs font-medium">
                No certificate found matching that verification code.
              </div>
            )}

            {certResult && (
              <div className="p-5 rounded-xl bg-[#ECF6EF] border border-[#BBD4C3] space-y-1.5 text-sm">
                <div className="text-xs font-semibold text-[#1F5A37]">VERIFIED CERTIFICATE</div>
                <div className="font-display text-lg font-semibold text-[#15201B]">{certResult.userName}</div>
                <div className="text-[#52635A]">Course: {certResult.courseTitle}</div>
                <div className="font-mono text-xs tabular-nums text-[#15201B]">
                  Duration: {certResult.duration} · Final Score: {certResult.scorePercent}%
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
