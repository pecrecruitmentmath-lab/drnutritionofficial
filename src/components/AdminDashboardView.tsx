import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  CheckCircle2,
  CreditCard,
  Database,
  LayoutDashboard,
  MessageSquare,
  PhoneCall,
  Plus,
  Search,
  Send,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  Course,
  CourseLevel,
  CourseModule,
  Enrollment,
  NotificationCategory,
  Payment,
  PaymentMethod,
  PaymentStatus,
  SupportSettings,
  SupportThread,
  UserProfile,
} from '../types';
import {
  adminUpsertEnrollment,
  broadcastNotificationToAll,
  createManualPaymentAdmin,
  deleteCourse,
  fetchAllCoursesAdmin,
  fetchAllEnrollmentsAdmin,
  fetchAllPaymentsAdmin,
  fetchAllUsersAdmin,
  formatWhatsAppUrl,
  seedDefaultCatalog,
  sendNotificationToUser,
  setClientAdminRole,
  subscribeAllSupportThreadsAdmin,
  updatePaymentStatusAdmin,
  updateUserAdmin,
  upsertCourse,
} from '../lib/academyService';
import { DEFAULT_COURSES } from '../data/defaultCourses';
import { AdminLiveChatPanel } from './AdminLiveChatPanel';

interface AdminDashboardViewProps {
  adminUser: UserProfile;
  supportSettings: SupportSettings;
  onCoursesMutated: () => Promise<void>;
}

type AdminSection = 'overview' | 'courses' | 'clients' | 'payments' | 'notifications' | 'chat';

export function AdminDashboardView({ adminUser, supportSettings, onCoursesMutated }: AdminDashboardViewProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [loading, setLoading] = useState(true);
  const [statusBanner, setStatusBanner] = useState('');

  const [courses, setCourses] = useState<Course[]>([]);
  const [clients, setClients] = useState<UserProfile[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [threads, setThreads] = useState<SupportThread[]>([]);
  const [selectedChatThreadId, setSelectedChatThreadId] = useState<string | null>(null);

  // Course Editor State
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);

  // Client Detail / Notification Drawer State
  const [selectedClient, setSelectedClient] = useState<UserProfile | null>(null);
  const [clientSearch, setClientSearch] = useState('');
  const [clientNotesDraft, setClientNotesDraft] = useState('');
  const [grantCourseId, setGrantCourseId] = useState('');

  // Targeted Notification Form
  const [notifTargetUid, setNotifTargetUid] = useState('ALL');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifCategory, setNotifCategory] = useState<NotificationCategory>('announcement');
  const [sendingNotif, setSendingNotif] = useState(false);

  // Payment Filter & Manual Payment Modal
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentStatus>('all');
  const [showManualPayModal, setShowManualPayModal] = useState(false);
  const [manualUserId, setManualUserId] = useState('');
  const [manualCourseId, setManualCourseId] = useState('');
  const [manualAmount, setManualAmount] = useState(49);
  const [manualMethod, setManualMethod] = useState<PaymentMethod>('Bank Transfer');
  const [manualNotes, setManualNotes] = useState('');

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [cList, uList, eList, pList] = await Promise.all([
        fetchAllCoursesAdmin(),
        fetchAllUsersAdmin(),
        fetchAllEnrollmentsAdmin(),
        fetchAllPaymentsAdmin(),
      ]);
      setCourses(cList);
      setClients(uList);
      setEnrollments(eList);
      setPayments(pList);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  useEffect(() => {
    const unsub = subscribeAllSupportThreadsAdmin((items) => {
      setThreads(items);
    });
    return () => unsub();
  }, []);

  const totalRevenue = useMemo(
    () => payments.filter((p) => p.status === 'paid').reduce((sum, p) => sum + Number(p.amount || 0), 0),
    [payments]
  );

  const pendingPaymentsCount = useMemo(
    () => payments.filter((p) => p.status === 'pending').length,
    [payments]
  );

  const unreadChatCount = useMemo(
    () => threads.reduce((sum, t) => sum + (t.unreadByAdmin || 0), 0),
    [threads]
  );

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.displayName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.specialty || '').toLowerCase().includes(q)
    );
  }, [clients, clientSearch]);

  const filteredPayments = useMemo(() => {
    if (paymentFilter === 'all') return payments;
    return payments.filter((p) => p.status === paymentFilter);
  }, [payments, paymentFilter]);

  const handleSeedCatalog = async () => {
    const count = await seedDefaultCatalog(DEFAULT_COURSES);
    setStatusBanner(`Synced ${count} default Dr. Nutrition Academy courses into Firestore.`);
    await loadAdminData();
    await onCoursesMutated();
  };

  const handleOpenNewCourse = () => {
    setEditingCourse({
      id: `course-${Date.now()}`,
      title: '',
      slug: `course-${Date.now()}`,
      category: 'Clinical Nutrition',
      level: 'Intermediate',
      duration: '4 hours',
      price: 49,
      currency: 'USD',
      summary: '',
      description: '',
      instructor: 'Dr. Nutrition Faculty',
      icon: '🥗',
      published: true,
      featured: true,
      cpdHours: 4,
      objectives: ['Understand evidence-based nutrition assessment'],
      modules: [
        {
          id: `mod-${Date.now()}`,
          title: 'Module 1: Core Clinical Concepts',
          durationMin: 40,
          summary: 'Foundational pathophysiology and dietary guidance.',
          outcomes: ['Apply guideline-aligned principles'],
          lessons: [
            {
              id: `les-${Date.now()}`,
              title: 'Introduction & Assessment Framework',
              durationMin: 20,
              summary: 'Overview of clinical evaluation and nutritional priorities.',
              keyPoints: ['Review client history, dietary intake, and referral thresholds.'],
            },
          ],
          quiz: [
            {
              id: `q-${Date.now()}`,
              prompt: 'Which step begins the Nutrition Care Process?',
              options: ['Nutrition Assessment', 'Diagnosis', 'Intervention', 'Monitoring'],
              correctIndex: 0,
              explanation: 'Nutrition Assessment is always the first step.',
            },
          ],
        },
      ],
    });
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse) return;
    await upsertCourse(editingCourse);
    setStatusBanner(`Saved course "${editingCourse.title}".`);
    setEditingCourse(null);
    await loadAdminData();
    await onCoursesMutated();
  };

  const handleDeleteCourse = async (course: Course) => {
    await deleteCourse(course.id);
    setStatusBanner(`Deleted course "${course.title}".`);
    await loadAdminData();
    await onCoursesMutated();
  };

  const handleApprovePayment = async (payment: Payment, status: PaymentStatus) => {
    await updatePaymentStatusAdmin(payment, status, adminUser.email);
    setStatusBanner(
      `Updated payment ${payment.reference} to "${status}" and notified ${payment.userName}'s profile.`
    );
    await loadAdminData();
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitle.trim() || !notifMessage.trim()) return;
    setSendingNotif(true);
    try {
      if (notifTargetUid === 'ALL') {
        const count = await broadcastNotificationToAll(
          clients.map((c) => c.uid),
          { title: notifTitle, message: notifMessage, category: notifCategory },
          adminUser.email
        );
        setStatusBanner(`Broadcast sent to ${count} client profiles.`);
      } else {
        await sendNotificationToUser(
          notifTargetUid,
          { title: notifTitle, message: notifMessage, category: notifCategory },
          adminUser.email
        );
        setStatusBanner('Notification delivered directly to the selected client profile.');
      }
      setNotifTitle('');
      setNotifMessage('');
    } finally {
      setSendingNotif(false);
    }
  };

  const handleSaveClientAdminNotes = async () => {
    if (!selectedClient) return;
    await updateUserAdmin(selectedClient.uid, {
      adminNotes: clientNotesDraft,
      status: selectedClient.status,
    });
    setStatusBanner(`Updated client profile for ${selectedClient.displayName}.`);
    await loadAdminData();
  };

  const handleManualEnrollClient = async () => {
    if (!selectedClient || !grantCourseId) return;
    const course = courses.find((c) => c.id === grantCourseId);
    if (!course) return;
    await adminUpsertEnrollment(selectedClient, course, 'active');
    await sendNotificationToUser(
      selectedClient.uid,
      {
        title: `Course Unlocked: ${course.title}`,
        message: `An administrator granted you active access to ${course.title}.`,
        category: 'course',
        actionUrl: `learn:${course.id}`,
      },
      adminUser.email
    );
    setStatusBanner(`Granted ${selectedClient.displayName} access to ${course.title} and sent alert.`);
    setGrantCourseId('');
    await loadAdminData();
  };

  const handleToggleAdminRole = async () => {
    if (!selectedClient) return;
    const makeAdmin = selectedClient.role !== 'admin';
    await setClientAdminRole(selectedClient, makeAdmin);
    setSelectedClient({ ...selectedClient, role: makeAdmin ? 'admin' : 'student' });
    setStatusBanner(
      makeAdmin
        ? `Granted Administrator access to ${selectedClient.displayName} (${selectedClient.email}).`
        : `Reverted ${selectedClient.displayName} to standard Learner role.`
    );
    await loadAdminData();
  };

  const handleCreateManualPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const client = clients.find((c) => c.uid === manualUserId);
    const course = courses.find((c) => c.id === manualCourseId);
    if (!client || !course) return;
    await createManualPaymentAdmin(
      client,
      course,
      manualAmount,
      manualMethod,
      'paid',
      manualNotes,
      adminUser.email
    );
    setShowManualPayModal(false);
    setManualNotes('');
    setStatusBanner(`Recorded paid order for ${client.displayName} (${course.title}).`);
    await loadAdminData();
  };

  const addModuleToEditingCourse = () => {
    if (!editingCourse) return;
    const idx = editingCourse.modules.length + 1;
    const newMod: CourseModule = {
      id: `mod-${Date.now()}`,
      title: `Module ${idx}: New Module`,
      durationMin: 30,
      summary: 'Clinical nutrition module overview.',
      outcomes: ['Module learning outcome'],
      lessons: [
        {
          id: `les-${Date.now()}`,
          title: `Lesson ${idx}.1: Core Concepts`,
          durationMin: 15,
          summary: 'Lesson summary.',
          keyPoints: ['Key clinical takeaway'],
        },
      ],
      quiz: [],
    };
    setEditingCourse({ ...editingCourse, modules: [...editingCourse.modules, newMod] });
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#FAFDFB] grid lg:grid-cols-12">
      {/* Admin Left Sidebar */}
      <aside className="lg:col-span-3 xl:col-span-2 bg-white border-r border-[#DCE7DF] p-5 space-y-6">
        <div>
          <p className="text-xs font-semibold text-[#2E7D4F]">Admin Workspace</p>
          <h1 className="font-display text-lg font-semibold text-[#15201B] mt-0.5">Dr Nutrition</h1>
        </div>

        <nav className="space-y-1" aria-label="Admin Navigation">
          {[
            { id: 'overview', label: 'Overview', icon: LayoutDashboard, badge: 0 },
            { id: 'chat', label: `Live Chat (${threads.length})`, icon: MessageSquare, badge: unreadChatCount },
            { id: 'courses', label: `Courses (${courses.length})`, icon: BookOpen, badge: 0 },
            { id: 'clients', label: `Clients (${clients.length})`, icon: Users, badge: 0 },
            { id: 'payments', label: `Payments (${payments.length})`, icon: CreditCard, badge: pendingPaymentsCount },
            { id: 'notifications', label: 'Notifications', icon: Bell, badge: 0 },
          ].map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id as AdminSection)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2E7D4F] text-white'
                    : 'text-[#52635A] hover:bg-[#F2F8F4] hover:text-[#15201B]'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span
                    className={`font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                      active ? 'bg-white text-[#1F5A37]' : 'bg-[#ECF6EF] text-[#1F5A37]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-[#DCE7DF]">
          <button
            type="button"
            onClick={handleSeedCatalog}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#1F5A37] bg-[#ECF6EF] border border-[#BBD4C3] rounded-xl hover:bg-[#DCEFE2] cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
            <span>Sync Default Courses</span>
          </button>
        </div>
      </aside>

      {/* Main Admin Content */}
      <main className="lg:col-span-9 xl:col-span-10 p-6 sm:p-8 space-y-6">
        {statusBanner && (
          <div className="bg-[#ECF6EF] border border-[#BBD4C3] text-[#1F5A37] px-4 py-3 rounded-xl text-xs font-medium flex items-center justify-between gap-3">
            <span>{statusBanner}</span>
            <button type="button" onClick={() => setStatusBanner('')} className="cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-28 bg-white border border-[#DCE7DF] rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            {/* SECTION 1: OVERVIEW */}
            {section === 'overview' && (
              <div className="space-y-8">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#15201B]">Academy Overview</h2>
                  <p className="text-xs text-[#52635A] mt-1">
                    Manage courses, client profiles, payment approvals, and direct profile notifications.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white border border-[#DCE7DF] rounded-2xl p-5">
                    <div className="text-xs text-[#52635A]">Verified Revenue</div>
                    <div className="font-mono text-2xl font-semibold text-[#15201B] tabular-nums mt-1">
                      USD {totalRevenue.toFixed(2)}
                    </div>
                  </div>
                  <div className="bg-white border border-[#DCE7DF] rounded-2xl p-5">
                    <div className="text-xs text-[#52635A]">Registered Clients</div>
                    <div className="font-mono text-2xl font-semibold text-[#15201B] tabular-nums mt-1">
                      {clients.length}
                    </div>
                  </div>
                  <div className="bg-white border border-[#DCE7DF] rounded-2xl p-5">
                    <div className="text-xs text-[#52635A]">Active Courses</div>
                    <div className="font-mono text-2xl font-semibold text-[#15201B] tabular-nums mt-1">
                      {courses.filter((c) => c.published).length} / {courses.length}
                    </div>
                  </div>
                  <div className="bg-white border border-[#DCE7DF] rounded-2xl p-5">
                    <div className="text-xs text-[#52635A]">Pending Payments</div>
                    <div className="font-mono text-2xl font-semibold text-[#B45309] tabular-nums mt-1">
                      {pendingPaymentsCount}
                    </div>
                  </div>
                </div>

                {/* Live Chat & WhatsApp Quick Status Strip */}
                <div className="bg-[#ECF6EF] border border-[#BBD4C3] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-[#1F5A37]">Live Support Desk</div>
                    <div className="text-sm font-semibold text-[#15201B] mt-0.5">
                      {unreadChatCount > 0
                        ? `${unreadChatCount} unread client chat message${unreadChatCount > 1 ? 's' : ''} waiting`
                        : `${threads.length} live chat conversation${threads.length === 1 ? '' : 's'} · ${
                            supportSettings.whatsappNumber ? `WhatsApp: ${supportSettings.whatsappNumber}` : 'Add WhatsApp number in Live Chat'
                          }`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSection('chat')}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#2E7D4F] text-white text-xs font-semibold rounded-xl hover:bg-[#1F5A37] cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Open Live Chat Desk</span>
                  </button>
                </div>

                <div className="grid lg:grid-cols-2 gap-6">
                  <div className="bg-white border border-[#DCE7DF] rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-display text-lg font-semibold text-[#15201B]">Recent Orders</h3>
                      <button
                        type="button"
                        onClick={() => setSection('payments')}
                        className="text-xs font-semibold text-[#2E7D4F] hover:underline cursor-pointer"
                      >
                        Manage Payments
                      </button>
                    </div>
                    {payments.length === 0 ? (
                      <p className="text-xs text-[#52635A]">No orders recorded yet.</p>
                    ) : (
                      <div className="divide-y divide-[#ECF2EE] text-xs">
                        {payments.slice(0, 5).map((p) => (
                          <div key={p.id} className="py-3 flex items-center justify-between gap-2">
                            <div>
                              <div className="font-semibold text-[#15201B]">{p.userName}</div>
                              <div className="text-[#52635A]">
                                {p.courseTitle} · <span className="font-mono">{p.reference}</span>
                              </div>
                            </div>
                            <div className="text-right font-mono tabular-nums">
                              <div className="font-semibold text-[#15201B]">
                                {p.currency} {p.amount.toFixed(2)}
                              </div>
                              <div
                                className={
                                  p.status === 'paid'
                                    ? 'text-[#1F5A37]'
                                    : p.status === 'pending'
                                    ? 'text-[#B45309]'
                                    : 'text-[#B42318]'
                                }
                              >
                                {p.status.toUpperCase()}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="bg-white border border-[#DCE7DF] rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-display text-lg font-semibold text-[#15201B]">Recent Clients</h3>
                      <button
                        type="button"
                        onClick={() => setSection('clients')}
                        className="text-xs font-semibold text-[#2E7D4F] hover:underline cursor-pointer"
                      >
                        View All Clients
                      </button>
                    </div>
                    <div className="divide-y divide-[#ECF2EE] text-xs">
                      {clients.slice(0, 5).map((u) => (
                        <div key={u.uid} className="py-3 flex items-center justify-between gap-2">
                          <div>
                            <div className="font-semibold text-[#15201B]">{u.displayName}</div>
                            <div className="text-[#52635A]">{u.email}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSection('notifications');
                              setNotifTargetUid(u.uid);
                            }}
                            className="px-3 py-1.5 bg-[#ECF6EF] text-[#1F5A37] font-semibold rounded-lg hover:bg-[#2E7D4F] hover:text-white transition-colors cursor-pointer"
                          >
                            Notify
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 2: COURSES MANAGEMENT */}
            {section === 'courses' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#15201B]">Courses Management</h2>
                    <p className="text-xs text-[#52635A] mt-1">
                      Add new courses, edit curriculum modules and lessons, adjust pricing, or toggle visibility.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenNewCourse}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#2E7D4F] text-white text-xs font-semibold rounded-xl hover:bg-[#1F5A37] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add New Course</span>
                  </button>
                </div>

                {editingCourse ? (
                  <form
                    onSubmit={handleSaveCourse}
                    className="bg-white border border-[#DCE7DF] rounded-2xl p-6 space-y-5"
                  >
                    <div className="flex items-center justify-between border-b border-[#DCE7DF] pb-4">
                      <h3 className="font-display text-xl font-semibold text-[#15201B]">
                        {editingCourse.title ? `Edit: ${editingCourse.title}` : 'Create New Course'}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setEditingCourse(null)}
                        className="text-xs font-semibold text-[#52635A] hover:text-[#15201B] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <label className="text-xs font-semibold text-[#15201B] space-y-1">
                        <span>Course Title</span>
                        <input
                          required
                          maxLength={160}
                          value={editingCourse.title}
                          onChange={(e) => setEditingCourse({ ...editingCourse, title: e.target.value })}
                          className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm"
                        />
                      </label>
                      <label className="text-xs font-semibold text-[#15201B] space-y-1">
                        <span>Slug (URL ID)</span>
                        <input
                          required
                          maxLength={120}
                          value={editingCourse.slug}
                          onChange={(e) =>
                            setEditingCourse({
                              ...editingCourse,
                              slug: e.target.value.replace(/[^a-zA-Z0-9_-]/g, '-'),
                            })
                          }
                          className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm font-mono"
                        />
                      </label>
                      <label className="text-xs font-semibold text-[#15201B] space-y-1">
                        <span>Category</span>
                        <input
                          required
                          maxLength={80}
                          value={editingCourse.category}
                          onChange={(e) => setEditingCourse({ ...editingCourse, category: e.target.value })}
                          className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm"
                        />
                      </label>
                      <label className="text-xs font-semibold text-[#15201B] space-y-1">
                        <span>Level</span>
                        <select
                          value={editingCourse.level}
                          onChange={(e) =>
                            setEditingCourse({ ...editingCourse, level: e.target.value as CourseLevel })
                          }
                          className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm"
                        >
                          <option value="Foundation">Foundation</option>
                          <option value="Intermediate">Intermediate</option>
                          <option value="Advanced">Advanced</option>
                        </select>
                      </label>
                      <label className="text-xs font-semibold text-[#15201B] space-y-1">
                        <span>Price (USD, 0 for Free)</span>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={editingCourse.price}
                          onChange={(e) => setEditingCourse({ ...editingCourse, price: Number(e.target.value) })}
                          className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm font-mono"
                        />
                      </label>
                      <label className="text-xs font-semibold text-[#15201B] space-y-1">
                        <span>Duration &amp; Icon</span>
                        <div className="flex gap-2">
                          <input
                            required
                            maxLength={60}
                            value={editingCourse.duration}
                            onChange={(e) => setEditingCourse({ ...editingCourse, duration: e.target.value })}
                            className="flex-1 px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm"
                          />
                          <input
                            maxLength={8}
                            value={editingCourse.icon}
                            onChange={(e) => setEditingCourse({ ...editingCourse, icon: e.target.value })}
                            className="w-16 px-2 py-2 border border-[#C8D8CD] rounded-lg text-sm text-center"
                          />
                        </div>
                      </label>
                    </div>

                    <label className="block text-xs font-semibold text-[#15201B] space-y-1">
                      <span>Short Summary</span>
                      <input
                        required
                        maxLength={400}
                        value={editingCourse.summary}
                        onChange={(e) => setEditingCourse({ ...editingCourse, summary: e.target.value })}
                        className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm"
                      />
                    </label>

                    <label className="block text-xs font-semibold text-[#15201B] space-y-1">
                      <span>Full Course Description</span>
                      <textarea
                        rows={3}
                        maxLength={3000}
                        value={editingCourse.description}
                        onChange={(e) => setEditingCourse({ ...editingCourse, description: e.target.value })}
                        className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm"
                      />
                    </label>

                    <label className="block text-xs font-semibold text-[#15201B] space-y-1">
                      <span>Learning Objectives (one per line)</span>
                      <textarea
                        rows={3}
                        value={(editingCourse.objectives || []).join('\n')}
                        onChange={(e) =>
                          setEditingCourse({
                            ...editingCourse,
                            objectives: e.target.value
                              .split('\n')
                              .map((line) => line.trim())
                              .filter(Boolean),
                          })
                        }
                        placeholder="Enter one learning objective per line"
                        className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm"
                      />
                    </label>

                    <div className="flex flex-wrap items-center gap-6 text-xs font-semibold text-[#15201B]">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingCourse.published}
                          onChange={(e) => setEditingCourse({ ...editingCourse, published: e.target.checked })}
                          className="accent-[#2E7D4F]"
                        />
                        <span>Published (Visible in Library)</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingCourse.featured}
                          onChange={(e) => setEditingCourse({ ...editingCourse, featured: e.target.checked })}
                          className="accent-[#2E7D4F]"
                        />
                        <span>Featured on Home Page</span>
                      </label>
                    </div>

                    {/* Modules, Lessons & Quizzes Editor */}
                    <div className="border-t border-[#DCE7DF] pt-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#15201B]">
                          Curriculum Modules ({editingCourse.modules.length})
                        </span>
                        <button
                          type="button"
                          onClick={addModuleToEditingCourse}
                          className="px-3 py-1.5 text-xs font-semibold bg-[#ECF6EF] text-[#1F5A37] rounded-lg hover:bg-[#DCEFE2] cursor-pointer"
                        >
                          + Add Module
                        </button>
                      </div>
                      {editingCourse.modules.map((m, idx) => (
                        <div key={m.id} className="p-4 bg-[#F8FBF9] border border-[#DCE7DF] rounded-xl space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <input
                              value={m.title}
                              onChange={(e) => {
                                const next = [...editingCourse.modules];
                                next[idx] = { ...m, title: e.target.value };
                                setEditingCourse({ ...editingCourse, modules: next });
                              }}
                              placeholder="Module title"
                              className="flex-1 px-2.5 py-1.5 bg-white border border-[#C8D8CD] rounded-lg text-xs font-semibold"
                            />
                            <input
                              type="number"
                              min={5}
                              value={m.durationMin}
                              onChange={(e) => {
                                const next = [...editingCourse.modules];
                                next[idx] = { ...m, durationMin: Number(e.target.value) || 15 };
                                setEditingCourse({ ...editingCourse, modules: next });
                              }}
                              title="Duration in minutes"
                              className="w-20 px-2 py-1.5 bg-white border border-[#C8D8CD] rounded-lg text-xs font-mono text-center"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const next = editingCourse.modules.filter((_, i) => i !== idx);
                                setEditingCourse({ ...editingCourse, modules: next });
                              }}
                              className="p-1.5 text-[#B42318] hover:bg-[#FEE4E2] rounded-lg cursor-pointer"
                              aria-label="Remove module"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <input
                            value={m.summary}
                            onChange={(e) => {
                              const next = [...editingCourse.modules];
                              next[idx] = { ...m, summary: e.target.value };
                              setEditingCourse({ ...editingCourse, modules: next });
                            }}
                            placeholder="Module summary"
                            className="w-full px-2.5 py-1.5 bg-white border border-[#C8D8CD] rounded-lg text-xs"
                          />

                          {/* Lessons inside module */}
                          <div className="pt-2 border-t border-[#E6EFE9] space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold text-[#1F5A37]">
                                Lessons ({m.lessons.length})
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...editingCourse.modules];
                                  next[idx] = {
                                    ...m,
                                    lessons: [
                                      ...m.lessons,
                                      {
                                        id: `les-${Date.now()}-${m.lessons.length + 1}`,
                                        title: `Lesson ${m.lessons.length + 1}`,
                                        durationMin: 15,
                                        summary: '',
                                        keyPoints: ['Key clinical takeaway'],
                                      },
                                    ],
                                  };
                                  setEditingCourse({ ...editingCourse, modules: next });
                                }}
                                className="text-[11px] font-semibold text-[#2E7D4F] hover:underline cursor-pointer"
                              >
                                + Add Lesson
                              </button>
                            </div>
                            {m.lessons.map((les, lIdx) => (
                              <div key={les.id} className="p-2.5 bg-white border border-[#DCE7DF] rounded-lg space-y-1.5">
                                <div className="flex items-center gap-2">
                                  <input
                                    value={les.title}
                                    onChange={(e) => {
                                      const next = [...editingCourse.modules];
                                      const nextLessons = [...m.lessons];
                                      nextLessons[lIdx] = { ...les, title: e.target.value };
                                      next[idx] = { ...m, lessons: nextLessons };
                                      setEditingCourse({ ...editingCourse, modules: next });
                                    }}
                                    placeholder="Lesson title"
                                    className="flex-1 px-2 py-1 border border-[#DCE7DF] rounded text-xs font-medium"
                                  />
                                  <input
                                    type="number"
                                    min={5}
                                    value={les.durationMin}
                                    onChange={(e) => {
                                      const next = [...editingCourse.modules];
                                      const nextLessons = [...m.lessons];
                                      nextLessons[lIdx] = { ...les, durationMin: Number(e.target.value) || 10 };
                                      next[idx] = { ...m, lessons: nextLessons };
                                      setEditingCourse({ ...editingCourse, modules: next });
                                    }}
                                    className="w-16 px-2 py-1 border border-[#DCE7DF] rounded text-xs font-mono text-center"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = [...editingCourse.modules];
                                      next[idx] = {
                                        ...m,
                                        lessons: m.lessons.filter((_, i) => i !== lIdx),
                                      };
                                      setEditingCourse({ ...editingCourse, modules: next });
                                    }}
                                    className="text-[11px] text-[#B42318] hover:underline cursor-pointer"
                                  >
                                    Remove
                                  </button>
                                </div>
                                <input
                                  value={les.summary}
                                  onChange={(e) => {
                                    const next = [...editingCourse.modules];
                                    const nextLessons = [...m.lessons];
                                    nextLessons[lIdx] = { ...les, summary: e.target.value };
                                    next[idx] = { ...m, lessons: nextLessons };
                                    setEditingCourse({ ...editingCourse, modules: next });
                                  }}
                                  placeholder="Lesson summary"
                                  className="w-full px-2 py-1 border border-[#DCE7DF] rounded text-xs"
                                />
                                <textarea
                                  rows={2}
                                  value={(les.keyPoints || []).join('\n')}
                                  onChange={(e) => {
                                    const next = [...editingCourse.modules];
                                    const nextLessons = [...m.lessons];
                                    nextLessons[lIdx] = {
                                      ...les,
                                      keyPoints: e.target.value
                                        .split('\n')
                                        .map((p) => p.trim())
                                        .filter(Boolean),
                                    };
                                    next[idx] = { ...m, lessons: nextLessons };
                                    setEditingCourse({ ...editingCourse, modules: next });
                                  }}
                                  placeholder="Key points (one per line)"
                                  className="w-full px-2 py-1 border border-[#DCE7DF] rounded text-xs"
                                />
                              </div>
                            ))}
                          </div>

                          {/* Quiz questions inside module */}
                          <div className="pt-2 border-t border-[#E6EFE9] space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold text-[#52635A]">
                                Knowledge Check Questions ({m.quiz.length})
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...editingCourse.modules];
                                  next[idx] = {
                                    ...m,
                                    quiz: [
                                      ...m.quiz,
                                      {
                                        id: `q-${Date.now()}-${m.quiz.length + 1}`,
                                        prompt: '',
                                        options: ['Option A', 'Option B', 'Option C', 'Option D'],
                                        correctIndex: 0,
                                        explanation: '',
                                      },
                                    ],
                                  };
                                  setEditingCourse({ ...editingCourse, modules: next });
                                }}
                                className="text-[11px] font-semibold text-[#2E7D4F] hover:underline cursor-pointer"
                              >
                                + Add Quiz Question
                              </button>
                            </div>
                            {m.quiz.map((q, qIdx) => (
                              <div key={q.id} className="p-2.5 bg-white border border-[#DCE7DF] rounded-lg space-y-1.5">
                                <div className="flex items-center gap-2">
                                  <input
                                    value={q.prompt}
                                    onChange={(e) => {
                                      const next = [...editingCourse.modules];
                                      const nextQuiz = [...m.quiz];
                                      nextQuiz[qIdx] = { ...q, prompt: e.target.value };
                                      next[idx] = { ...m, quiz: nextQuiz };
                                      setEditingCourse({ ...editingCourse, modules: next });
                                    }}
                                    placeholder="Quiz question prompt"
                                    className="flex-1 px-2 py-1 border border-[#DCE7DF] rounded text-xs font-medium"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = [...editingCourse.modules];
                                      next[idx] = { ...m, quiz: m.quiz.filter((_, i) => i !== qIdx) };
                                      setEditingCourse({ ...editingCourse, modules: next });
                                    }}
                                    className="text-[11px] text-[#B42318] hover:underline cursor-pointer"
                                  >
                                    Remove
                                  </button>
                                </div>
                                <div className="grid grid-cols-2 gap-1.5">
                                  {q.options.map((opt, oIdx) => (
                                    <div key={oIdx} className="flex items-center gap-1">
                                      <input
                                        type="radio"
                                        name={`correct-${q.id}`}
                                        checked={q.correctIndex === oIdx}
                                        onChange={() => {
                                          const next = [...editingCourse.modules];
                                          const nextQuiz = [...m.quiz];
                                          nextQuiz[qIdx] = { ...q, correctIndex: oIdx };
                                          next[idx] = { ...m, quiz: nextQuiz };
                                          setEditingCourse({ ...editingCourse, modules: next });
                                        }}
                                        title="Mark as correct option"
                                        className="accent-[#2E7D4F]"
                                      />
                                      <input
                                        value={opt}
                                        onChange={(e) => {
                                          const next = [...editingCourse.modules];
                                          const nextQuiz = [...m.quiz];
                                          const nextOpts = [...q.options];
                                          nextOpts[oIdx] = e.target.value;
                                          nextQuiz[qIdx] = { ...q, options: nextOpts };
                                          next[idx] = { ...m, quiz: nextQuiz };
                                          setEditingCourse({ ...editingCourse, modules: next });
                                        }}
                                        className="flex-1 px-2 py-1 border border-[#DCE7DF] rounded text-[11px]"
                                      />
                                    </div>
                                  ))}
                                </div>
                                <input
                                  value={q.explanation}
                                  onChange={(e) => {
                                    const next = [...editingCourse.modules];
                                    const nextQuiz = [...m.quiz];
                                    nextQuiz[qIdx] = { ...q, explanation: e.target.value };
                                    next[idx] = { ...m, quiz: nextQuiz };
                                    setEditingCourse({ ...editingCourse, modules: next });
                                  }}
                                  placeholder="Answer explanation"
                                  className="w-full px-2 py-1 border border-[#DCE7DF] rounded text-[11px]"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-3 pt-2">
                      <button
                        type="submit"
                        className="px-5 py-2.5 bg-[#2E7D4F] text-white text-sm font-semibold rounded-xl hover:bg-[#1F5A37] cursor-pointer"
                      >
                        Save Course
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCourse(null)}
                        className="px-5 py-2.5 bg-white border border-[#DCE7DF] text-sm font-semibold rounded-xl hover:bg-[#F3F9F5] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="bg-white border border-[#DCE7DF] rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[#F3F9F5] text-xs font-semibold text-[#15201B]">
                          <tr>
                            <th className="px-5 py-3">Course</th>
                            <th className="px-5 py-3">Category</th>
                            <th className="px-5 py-3">Price</th>
                            <th className="px-5 py-3">Status</th>
                            <th className="px-5 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECF2EE]">
                          {courses.map((c) => (
                            <tr key={c.id} className="hover:bg-[#FAFDFB]">
                              <td className="px-5 py-3.5">
                                <div className="font-semibold text-[#15201B]">
                                  {c.icon} {c.title}
                                </div>
                                <div className="text-xs text-[#52635A] font-mono">
                                  {c.modules.length} modules · {c.duration}
                                </div>
                              </td>
                              <td className="px-5 py-3.5 text-xs text-[#52635A]">
                                {c.category} · {c.level}
                              </td>
                              <td className="px-5 py-3.5 font-mono text-xs tabular-nums font-semibold">
                                {c.price === 0 ? 'Free' : `${c.currency} ${c.price.toFixed(2)}`}
                              </td>
                              <td className="px-5 py-3.5 text-xs font-semibold">
                                <span className={c.published ? 'text-[#1F5A37]' : 'text-[#52635A]'}>
                                  {c.published ? 'PUBLISHED' : 'DRAFT'}
                                </span>
                              </td>
                              <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setEditingCourse(c)}
                                  className="px-3 py-1.5 text-xs font-semibold bg-[#ECF6EF] text-[#1F5A37] rounded-lg hover:bg-[#2E7D4F] hover:text-white cursor-pointer"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCourse(c)}
                                  className="px-3 py-1.5 text-xs font-semibold bg-[#FEE4E2] text-[#B42318] rounded-lg hover:bg-[#B42318] hover:text-white cursor-pointer"
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* SECTION 3: CLIENTS & PROFILES */}
            {section === 'clients' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#15201B]">
                      Clients &amp; Learner Profiles
                    </h2>
                    <p className="text-xs text-[#52635A] mt-1">
                      Inspect client details, record clinical notes, unlock courses, and push profile alerts.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-[#52635A] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={clientSearch}
                      onChange={(e) => setClientSearch(e.target.value)}
                      placeholder="Search clients by name or email..."
                      className="w-full pl-9 pr-3 py-2 bg-white border border-[#C8D8CD] rounded-xl text-xs"
                    />
                  </div>
                </div>

                <div className="grid lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 bg-white border border-[#DCE7DF] rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[#F3F9F5] text-xs font-semibold text-[#15201B]">
                          <tr>
                            <th className="px-4 py-3">Client</th>
                            <th className="px-4 py-3">Specialty / Location</th>
                            <th className="px-4 py-3">Enrollments</th>
                            <th className="px-4 py-3 text-right">Manage</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECF2EE]">
                          {filteredClients.map((u) => {
                            const count = enrollments.filter((e) => e.userId === u.uid).length;
                            return (
                              <tr key={u.uid} className="hover:bg-[#FAFDFB]">
                                <td className="px-4 py-3">
                                  <div className="font-semibold text-[#15201B] text-xs">{u.displayName}</div>
                                  <div className="text-[11px] text-[#52635A]">{u.email}</div>
                                </td>
                                <td className="px-4 py-3 text-xs text-[#52635A]">
                                  {u.specialty || 'Learner'} {u.location ? `· ${u.location}` : ''}
                                </td>
                                <td className="px-4 py-3 font-mono text-xs tabular-nums">{count}</td>
                                <td className="px-4 py-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedClient(u);
                                      setClientNotesDraft(u.adminNotes || '');
                                    }}
                                    className="px-3 py-1.5 text-xs font-semibold bg-[#ECF6EF] text-[#1F5A37] rounded-lg hover:bg-[#2E7D4F] hover:text-white cursor-pointer"
                                  >
                                    Inspect
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Client Detail Inspector */}
                  <div className="lg:col-span-5 bg-white border border-[#DCE7DF] rounded-2xl p-5">
                    {!selectedClient ? (
                      <div className="text-center py-12 text-xs text-[#52635A]">
                        Select a client from the table to view their details, enrolled courses, and send profile
                        notifications.
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#ECF2EE] pb-3">
                          <div>
                            <h3 className="font-display text-lg font-semibold text-[#15201B]">
                              {selectedClient.displayName}
                            </h3>
                            <p className="text-xs text-[#52635A]">{selectedClient.email}</p>
                            {selectedClient.phone && (
                              <p className="text-xs font-mono text-[#52635A] mt-0.5">{selectedClient.phone}</p>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {formatWhatsAppUrl(selectedClient.phone || '', `Hello ${selectedClient.displayName}, this is Dr Nutrition Academy.`) && (
                              <a
                                href={formatWhatsAppUrl(selectedClient.phone || '', `Hello ${selectedClient.displayName}, this is Dr Nutrition Academy.`) || '#'}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#1F7A4C] text-white text-xs font-semibold rounded-lg hover:bg-[#165C39]"
                              >
                                <PhoneCall className="w-3.5 h-3.5" />
                                <span>WhatsApp</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedChatThreadId(selectedClient.uid);
                                setSection('chat');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#ECF6EF] text-[#1F5A37] text-xs font-semibold rounded-lg hover:bg-[#DCEFE2] cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>Live Chat</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSection('notifications');
                                setNotifTargetUid(selectedClient.uid);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#2E7D4F] text-white text-xs font-semibold rounded-lg hover:bg-[#1F5A37] cursor-pointer"
                            >
                              <Bell className="w-3.5 h-3.5" />
                              <span>Alert</span>
                            </button>
                          </div>
                        </div>

                        {selectedClient.goals && (
                          <div className="text-xs bg-[#F8FBF9] border border-[#DCE7DF] rounded-xl p-3">
                            <span className="font-semibold text-[#15201B]">Client Goals: </span>
                            <span className="text-[#52635A]">{selectedClient.goals}</span>
                          </div>
                        )}

                        <div>
                          <div className="text-xs font-semibold text-[#15201B] mb-1.5">
                            Enrolled Courses (
                            {enrollments.filter((e) => e.userId === selectedClient.uid).length})
                          </div>
                          <div className="space-y-1.5">
                            {enrollments
                              .filter((e) => e.userId === selectedClient.uid)
                              .map((e) => (
                                <div
                                  key={e.id}
                                  className="flex items-center justify-between text-xs bg-[#FAFDFB] border border-[#DCE7DF] rounded-lg px-3 py-2"
                                >
                                  <span className="truncate font-medium">{e.courseTitle}</span>
                                  <span className="font-mono tabular-nums text-[#1F5A37]">
                                    {e.status.toUpperCase()} · {e.progressPercent}%
                                  </span>
                                </div>
                              ))}
                          </div>
                        </div>

                        {/* Grant Course Access */}
                        <div className="pt-2 border-t border-[#ECF2EE] space-y-2">
                          <div className="text-xs font-semibold text-[#15201B]">
                            Grant Direct Course Access
                          </div>
                          <div className="flex gap-2">
                            <select
                              value={grantCourseId}
                              onChange={(e) => setGrantCourseId(e.target.value)}
                              className="flex-1 px-2.5 py-2 border border-[#C8D8CD] rounded-lg text-xs"
                            >
                              <option value="">Select a course...</option>
                              {courses.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.title}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={handleManualEnrollClient}
                              disabled={!grantCourseId}
                              className="px-3 py-2 bg-[#ECF6EF] text-[#1F5A37] text-xs font-semibold rounded-lg hover:bg-[#2E7D4F] hover:text-white disabled:opacity-50 cursor-pointer"
                            >
                              Unlock
                            </button>
                          </div>
                        </div>

                        {/* Admin Private Notes */}
                        <div className="pt-2 border-t border-[#ECF2EE] space-y-2">
                          <label className="block text-xs font-semibold text-[#15201B] space-y-1">
                            <span>Admin Notes (Internal Only)</span>
                            <textarea
                              rows={3}
                              value={clientNotesDraft}
                              onChange={(e) => setClientNotesDraft(e.target.value)}
                              className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-xs"
                            />
                          </label>
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={handleSaveClientAdminNotes}
                              className="px-4 py-2 bg-[#2E7D4F] text-white text-xs font-semibold rounded-lg hover:bg-[#1F5A37] cursor-pointer"
                            >
                              Save Client Notes
                            </button>
                            {selectedClient.uid !== adminUser.uid && (
                              <button
                                type="button"
                                onClick={handleToggleAdminRole}
                                className="px-3.5 py-2 bg-[#F3F9F5] border border-[#BBD4C3] text-[#1F5A37] text-xs font-semibold rounded-lg hover:bg-[#ECF6EF] cursor-pointer"
                              >
                                {selectedClient.role === 'admin' ? 'Revoke Admin Access' : 'Grant Admin Access'}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 4: PAYMENTS & ORDERS */}
            {section === 'payments' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#15201B]">
                      Payments &amp; Orders
                    </h2>
                    <p className="text-xs text-[#52635A] mt-1">
                      Approve pending client payments to unlock course access and notify their profile automatically.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 p-1 bg-[#ECF6EF] border border-[#DCE7DF] rounded-xl">
                      {(['all', 'pending', 'paid', 'refunded'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setPaymentFilter(st)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize cursor-pointer ${
                            paymentFilter === st ? 'bg-white text-[#1F5A37] shadow-sm' : 'text-[#52635A]'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setManualUserId(clients[0]?.uid || '');
                        setManualCourseId(courses[0]?.id || '');
                        setManualAmount(courses[0]?.price || 49);
                        setShowManualPayModal(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2E7D4F] text-white text-xs font-semibold rounded-xl hover:bg-[#1F5A37] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Record Payment</span>
                    </button>
                  </div>
                </div>

                <div className="bg-white border border-[#DCE7DF] rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#F3F9F5] text-xs font-semibold text-[#15201B]">
                        <tr>
                          <th className="px-4 py-3">Reference</th>
                          <th className="px-4 py-3">Client</th>
                          <th className="px-4 py-3">Course</th>
                          <th className="px-4 py-3 text-right">Amount</th>
                          <th className="px-4 py-3">Method</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECF2EE]">
                        {filteredPayments.map((p) => (
                          <tr key={p.id}>
                            <td className="px-4 py-3 font-mono text-xs tabular-nums">{p.reference}</td>
                            <td className="px-4 py-3 text-xs">
                              <div className="font-semibold text-[#15201B]">{p.userName}</div>
                              <div className="text-[#52635A]">{p.userEmail}</div>
                            </td>
                            <td className="px-4 py-3 text-xs text-[#15201B]">{p.courseTitle}</td>
                            <td className="px-4 py-3 font-mono text-xs text-right tabular-nums font-semibold">
                              {p.currency} {p.amount.toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-xs text-[#52635A]">
                              <div>{p.method}</div>
                              {p.notes && <div className="text-[11px] truncate max-w-[160px]">{p.notes}</div>}
                            </td>
                            <td className="px-4 py-3 text-xs font-semibold">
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
                            <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                              {p.status !== 'paid' && (
                                <button
                                  type="button"
                                  onClick={() => handleApprovePayment(p, 'paid')}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#2E7D4F] text-white text-xs font-semibold rounded-lg hover:bg-[#1F5A37] cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Approve &amp; Unlock</span>
                                </button>
                              )}
                              {p.status === 'paid' && (
                                <button
                                  type="button"
                                  onClick={() => handleApprovePayment(p, 'refunded')}
                                  className="px-3 py-1.5 bg-[#FEE4E2] text-[#B42318] text-xs font-semibold rounded-lg hover:bg-[#B42318] hover:text-white cursor-pointer"
                                >
                                  Refund
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Manual Payment Modal */}
                {showManualPayModal && (
                  <div className="fixed inset-0 z-50 bg-[#0F1F16]/50 flex items-center justify-center p-4">
                    <form
                      onSubmit={handleCreateManualPayment}
                      className="bg-white border border-[#DCE7DF] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-lg font-semibold text-[#15201B]">
                          Record Offline / Manual Payment
                        </h3>
                        <button type="button" onClick={() => setShowManualPayModal(false)} className="cursor-pointer">
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <label className="block text-xs font-semibold space-y-1">
                        <span>Client</span>
                        <select
                          required
                          value={manualUserId}
                          onChange={(e) => setManualUserId(e.target.value)}
                          className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm"
                        >
                          {clients.map((c) => (
                            <option key={c.uid} value={c.uid}>
                              {c.displayName} ({c.email})
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="block text-xs font-semibold space-y-1">
                        <span>Course</span>
                        <select
                          required
                          value={manualCourseId}
                          onChange={(e) => {
                            setManualCourseId(e.target.value);
                            const found = courses.find((c) => c.id === e.target.value);
                            if (found) setManualAmount(found.price);
                          }}
                          className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm"
                        >
                          {courses.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.title} ({c.currency} {c.price})
                            </option>
                          ))}
                        </select>
                      </label>

                      <div className="grid grid-cols-2 gap-3">
                        <label className="block text-xs font-semibold space-y-1">
                          <span>Amount (USD)</span>
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={manualAmount}
                            onChange={(e) => setManualAmount(Number(e.target.value))}
                            className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm font-mono"
                          />
                        </label>
                        <label className="block text-xs font-semibold space-y-1">
                          <span>Method</span>
                          <select
                            value={manualMethod}
                            onChange={(e) => setManualMethod(e.target.value as PaymentMethod)}
                            className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm"
                          >
                            <option value="Bank Transfer">Bank Transfer</option>
                            <option value="Card">Card</option>
                            <option value="Clinic Voucher">Clinic Voucher</option>
                          </select>
                        </label>
                      </div>

                      <label className="block text-xs font-semibold space-y-1">
                        <span>Receipt / Notes</span>
                        <input
                          type="text"
                          value={manualNotes}
                          onChange={(e) => setManualNotes(e.target.value)}
                          placeholder="e.g. Verified wire transfer"
                          className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm"
                        />
                      </label>

                      <button
                        type="submit"
                        className="w-full py-2.5 bg-[#2E7D4F] text-white text-sm font-semibold rounded-xl hover:bg-[#1F5A37] cursor-pointer"
                      >
                        Record Payment &amp; Unlock Course
                      </button>
                    </form>
                  </div>
                )}
              </div>
            )}

            {/* SECTION 5: NOTIFICATIONS DISPATCH */}
            {section === 'notifications' && (
              <div className="max-w-2xl space-y-6">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#15201B]">
                    Send Client Profile Notifications
                  </h2>
                  <p className="text-xs text-[#52635A] mt-1">
                    Deliver real-time alerts, payment confirmations, or clinical reminders straight to a client&apos;s
                    profile inbox.
                  </p>
                </div>

                <form
                  onSubmit={handleSendNotification}
                  className="bg-white border border-[#DCE7DF] rounded-2xl p-6 space-y-4"
                >
                  <div className="grid sm:grid-cols-2 gap-4">
                    <label className="block text-xs font-semibold text-[#15201B] space-y-1.5">
                      <span>Recipient Client</span>
                      <select
                        value={notifTargetUid}
                        onChange={(e) => setNotifTargetUid(e.target.value)}
                        className="w-full px-3 py-2.5 border border-[#C8D8CD] rounded-xl text-sm"
                      >
                        <option value="ALL">All Registered Clients ({clients.length})</option>
                        {clients.map((c) => (
                          <option key={c.uid} value={c.uid}>
                            {c.displayName} ({c.email})
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block text-xs font-semibold text-[#15201B] space-y-1.5">
                      <span>Notification Category</span>
                      <select
                        value={notifCategory}
                        onChange={(e) => setNotifCategory(e.target.value as NotificationCategory)}
                        className="w-full px-3 py-2.5 border border-[#C8D8CD] rounded-xl text-sm"
                      >
                        <option value="announcement">Academy Announcement</option>
                        <option value="clinical">Clinical Mentor Note</option>
                        <option value="course">Course Update</option>
                        <option value="payment">Payment / Billing</option>
                        <option value="certificate">Certificate Notice</option>
                      </select>
                    </label>
                  </div>

                  <label className="block text-xs font-semibold text-[#15201B] space-y-1.5">
                    <span>Notification Title</span>
                    <input
                      required
                      maxLength={140}
                      value={notifTitle}
                      onChange={(e) => setNotifTitle(e.target.value)}
                      placeholder="e.g. New Module Unlocked or Live Clinical Q&A Reminder"
                      className="w-full px-3.5 py-2.5 border border-[#C8D8CD] rounded-xl text-sm"
                    />
                  </label>

                  <label className="block text-xs font-semibold text-[#15201B] space-y-1.5">
                    <span>Message Body</span>
                    <textarea
                      required
                      rows={4}
                      maxLength={1000}
                      value={notifMessage}
                      onChange={(e) => setNotifMessage(e.target.value)}
                      placeholder="Write the message that will appear on the client's profile..."
                      className="w-full px-3.5 py-2.5 border border-[#C8D8CD] rounded-xl text-sm"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={sendingNotif || clients.length === 0}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2E7D4F] text-white text-sm font-semibold rounded-xl hover:bg-[#1F5A37] disabled:opacity-60 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>{sendingNotif ? 'Delivering...' : 'Send Profile Notification'}</span>
                  </button>
                </form>
              </div>
            )}

            {/* SECTION 6: LIVE CHAT & WHATSAPP DESK */}
            {section === 'chat' && (
              <AdminLiveChatPanel
                adminUser={adminUser}
                threads={threads}
                clients={clients}
                supportSettings={supportSettings}
                initialThreadId={selectedChatThreadId}
                onStatusBanner={(msg) => setStatusBanner(msg)}
                onInspectClient={(client) => {
                  setSelectedClient(client);
                  setClientNotesDraft(client.adminNotes || '');
                  setSection('clients');
                }}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
