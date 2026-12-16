import { useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  FileText,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { Course, Enrollment, PaymentMethod, UserProfile } from '../types';

interface CourseDetailModalProps {
  course: Course;
  enrollment?: Enrollment;
  userProfile: UserProfile | null;
  onClose: () => void;
  onSignIn: () => void;
  onEnroll: (course: Course, method: PaymentMethod, notes: string) => Promise<void>;
  onStartCourse: (course: Course) => void;
}

export function CourseDetailModal({
  course,
  enrollment,
  userProfile,
  onClose,
  onSignIn,
  onEnroll,
  onStartCourse,
}: CourseDetailModalProps) {
  const [method, setMethod] = useState<PaymentMethod>(course.price === 0 ? 'Free Enrollment' : 'Card');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [openModuleIdx, setOpenModuleIdx] = useState<number | null>(0);

  const isActive = enrollment?.status === 'active';
  const isPending = enrollment?.status === 'pending';

  const handleCheckout = async () => {
    setErrorMsg('');
    if (!userProfile) {
      onSignIn();
      return;
    }
    setSubmitting(true);
    try {
      await onEnroll(course, method, notes);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to complete enrollment');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F1F16]/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="bg-white border border-[#DCE7DF] rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-xl"
      >
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm border-b border-[#DCE7DF] px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#2E7D4F] truncate">
              {course.category} · {course.level} · {course.cpdHours} CPD hrs
            </p>
            <h2 id="course-modal-title" className="font-display text-xl sm:text-2xl font-semibold text-[#15201B] truncate">
              {course.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg border border-[#DCE7DF] text-[#52635A] hover:text-[#15201B] hover:bg-[#F3F9F5] cursor-pointer shrink-0"
            aria-label="Close course details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 grid lg:grid-cols-12 gap-8">
          {/* Left: Overview & Curriculum */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#15201B] mb-2">Course Overview</h3>
              <p className="text-sm text-[#52635A] leading-relaxed">{course.description || course.summary}</p>
            </div>

            {course.objectives && course.objectives.length > 0 && (
              <div>
                <h3 className="font-display text-lg font-semibold text-[#15201B] mb-2.5">
                  Learning Objectives
                </h3>
                <ul className="space-y-2">
                  {course.objectives.map((obj, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-[#15201B]">
                      <CheckCircle2 className="w-4 h-4 text-[#2E7D4F] shrink-0 mt-0.5" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <h3 className="font-display text-lg font-semibold text-[#15201B] mb-3">
                Curriculum ({course.modules.length} {course.modules.length === 1 ? 'Module' : 'Modules'})
              </h3>
              <div className="space-y-2.5">
                {course.modules.map((mod, idx) => {
                  const open = openModuleIdx === idx;
                  return (
                    <div key={mod.id} className="border border-[#DCE7DF] rounded-xl overflow-hidden bg-[#FAFDFB]">
                      <button
                        type="button"
                        onClick={() => setOpenModuleIdx(open ? null : idx)}
                        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F2F8F4] transition-colors cursor-pointer"
                      >
                        <div>
                          <div className="text-sm font-semibold text-[#15201B]">{mod.title}</div>
                          <div className="text-xs text-[#52635A] font-mono tabular-nums mt-0.5">
                            {mod.lessons.length} lessons · {mod.quiz.length} quiz questions · {mod.durationMin} min
                          </div>
                        </div>
                        <ChevronDown
                          className={`w-4 h-4 text-[#52635A] transition-transform ${open ? 'rotate-180' : ''}`}
                        />
                      </button>
                      {open && (
                        <div className="px-4 pb-3 pt-1 border-t border-[#ECF2EE] bg-white space-y-1.5">
                          <p className="text-xs text-[#52635A] mb-2">{mod.summary}</p>
                          {mod.lessons.map((l) => (
                            <div key={l.id} className="text-xs text-[#15201B] flex items-center justify-between py-1">
                              <span>· {l.title}</span>
                              <span className="font-mono text-[#52635A] tabular-nums">{l.durationMin}m</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {course.pdfAssetUrl && (
              <a
                href={course.pdfAssetUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#2E7D4F] hover:text-[#1F5A37]"
              >
                <FileText className="w-4 h-4" />
                <span>Download Reference Slide Deck (PDF)</span>
              </a>
            )}
          </div>

          {/* Right: Enrollment & Payment Panel */}
          <div className="lg:col-span-5">
            <div className="bg-[#F5FAF6] border border-[#DCE7DF] rounded-2xl p-6 space-y-5 sticky top-24">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs text-[#52635A]">Course Tuition</span>
                  <div className="font-mono text-3xl font-semibold text-[#15201B] tabular-nums">
                    {course.price === 0 ? 'Free' : `${course.currency} ${course.price.toFixed(2)}`}
                  </div>
                </div>
                <span className="text-3xl" aria-hidden="true">
                  {course.icon}
                </span>
              </div>

              <div className="text-xs text-[#52635A] space-y-1.5 border-y border-[#DCE7DF] py-3">
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#2E7D4F]" />
                  <span>Duration: {course.duration}</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#2E7D4F]" />
                  <span>Instructor: {course.instructor}</span>
                </div>
              </div>

              {isActive ? (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-[#ECF6EF] border border-[#BBD4C3] text-xs font-medium text-[#1F5A37]">
                    Active Enrollment · {enrollment.progressPercent}% complete
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartCourse(course)}
                    className="w-full py-3 px-4 bg-[#2E7D4F] text-white text-sm font-semibold rounded-xl hover:bg-[#1F5A37] transition-colors cursor-pointer"
                  >
                    Open Course Player
                  </button>
                </div>
              ) : isPending ? (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-[#FEF3C7] border border-[#F5D98A] text-xs text-[#7A4A05] leading-relaxed">
                    <strong>Pending Payment Verification:</strong> Your order has been recorded. An administrator will
                    verify and unlock your access shortly, and you will receive a notification on your profile.
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {course.price > 0 && (
                    <>
                      <label className="block text-xs font-semibold text-[#15201B] space-y-1.5">
                        <span>Payment Method</span>
                        <select
                          value={method}
                          onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                          className="w-full px-3 py-2.5 bg-white border border-[#C8D8CD] rounded-xl text-sm"
                        >
                          <option value="Card">Card Payment Request</option>
                          <option value="Bank Transfer">Bank Transfer / IBAN</option>
                          <option value="Clinic Voucher">Clinic / Institutional Voucher</option>
                        </select>
                      </label>

                      <label className="block text-xs font-semibold text-[#15201B] space-y-1.5">
                        <span>Transfer Reference or Note (Optional)</span>
                        <input
                          type="text"
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="e.g. Receipt #4910 or voucher code"
                          maxLength={250}
                          className="w-full px-3 py-2 bg-white border border-[#C8D8CD] rounded-xl text-sm"
                        />
                      </label>

                      <div className="p-3 rounded-xl bg-white border border-[#DCE7DF] text-[11px] text-[#52635A] leading-relaxed space-y-1">
                        <div className="font-semibold text-[#15201B]">What happens after you submit:</div>
                        <div>1. Your Order Reference is saved immediately in My Portal.</div>
                        <div>2. Our team verifies your payment and unlocks course access.</div>
                        <div>3. You receive an instant alert directly on your profile.</div>
                      </div>
                    </>
                  )}

                  {errorMsg && (
                    <div className="p-3 rounded-xl bg-[#FEE4E2] text-[#B42318] text-xs">{errorMsg}</div>
                  )}

                  <button
                    type="button"
                    onClick={handleCheckout}
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#2E7D4F] text-white text-sm font-semibold rounded-xl hover:bg-[#1F5A37] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>
                      {!userProfile
                        ? 'Sign In to Enroll'
                        : submitting
                        ? 'Processing...'
                        : course.price === 0
                        ? 'Enroll Free & Start Learning'
                        : `Submit Enrollment (${course.currency} ${course.price.toFixed(2)})`}
                    </span>
                  </button>

                  <p className="text-[11px] text-[#52635A] leading-relaxed">
                    Educational use only. Does not constitute medical advice or professional licensure.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
