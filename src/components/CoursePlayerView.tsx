import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardList,
  FileText,
  NotebookPen,
  Printer,
  XCircle,
} from 'lucide-react';
import type { Certificate, Course, Enrollment, UserProfile } from '../types';
import { LOGO_URL } from './Navbar';

interface CoursePlayerViewProps {
  course: Course;
  enrollment: Enrollment;
  userProfile: UserProfile;
  onExit: () => void;
  onUpdateProgress: (
    enrollmentId: string,
    updates: {
      progressPercent: number;
      completedLessonIds: string[];
      quizScores?: Record<string, number>;
    }
  ) => Promise<void>;
  onIssueCertificate: (enrollment: Enrollment, scorePercent: number) => Promise<Certificate>;
}

type ActiveStage =
  | { type: 'lesson'; moduleIdx: number; lessonIdx: number }
  | { type: 'quiz'; moduleIdx: number }
  | { type: 'final' }
  | { type: 'certificate' };

export function CoursePlayerView({
  course,
  enrollment,
  userProfile,
  onExit,
  onUpdateProgress,
  onIssueCertificate,
}: CoursePlayerViewProps) {
  const [stage, setStage] = useState<ActiveStage>({ type: 'lesson', moduleIdx: 0, lessonIdx: 0 });
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState<Record<string, boolean>>({});
  const [finalAnswers, setFinalAnswers] = useState<Record<string, number>>({});
  const [finalSubmitted, setFinalSubmitted] = useState(false);
  const [finalResultScore, setFinalResultScore] = useState<number | null>(enrollment.finalScore ?? null);
  const [issuedCertCode, setIssuedCertCode] = useState<string | null>(enrollment.certificateCode ?? null);
  const [saving, setSaving] = useState(false);

  const [reflection1, setReflection1] = useState('');
  const [reflection2, setReflection2] = useState('');
  const [notesOpen, setNotesOpen] = useState(false);
  const notesKey = `drn_study_notes_${course.id}`;
  const [studyNotes, setStudyNotes] = useState<string>(() => {
    try {
      return window.localStorage.getItem(notesKey) || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(notesKey, studyNotes);
    } catch {
      // ignore storage failure
    }
  }, [notesKey, studyNotes]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [stage]);

  const allLessonIds = useMemo(
    () => course.modules.flatMap((m) => m.lessons.map((l) => l.id)),
    [course]
  );

  const completedSet = useMemo(
    () => new Set(enrollment.completedLessonIds || []),
    [enrollment.completedLessonIds]
  );

  const toggleLessonComplete = async (lessonId: string) => {
    setSaving(true);
    try {
      const nextSet = new Set(completedSet);
      if (nextSet.has(lessonId)) {
        nextSet.delete(lessonId);
      } else {
        nextSet.add(lessonId);
      }
      const nextIds = Array.from(nextSet);
      const pct = allLessonIds.length > 0 ? Math.round((nextIds.length / allLessonIds.length) * 100) : 100;
      await onUpdateProgress(enrollment.id, {
        progressPercent: pct,
        completedLessonIds: nextIds,
        quizScores: enrollment.quizScores || {},
      });
    } finally {
      setSaving(false);
    }
  };

  const handleQuizSubmit = async (moduleId: string, questions: { id: string; correctIndex: number }[]) => {
    const correctCount = questions.reduce(
      (acc, q) => acc + (quizAnswers[q.id] === q.correctIndex ? 1 : 0),
      0
    );
    const pct = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 100;
    setQuizSubmitted((prev) => ({ ...prev, [moduleId]: true }));

    const nextScores = { ...(enrollment.quizScores || {}), [moduleId]: pct };
    await onUpdateProgress(enrollment.id, {
      progressPercent: enrollment.progressPercent,
      completedLessonIds: enrollment.completedLessonIds,
      quizScores: nextScores,
    });
  };

  const finalQuestions = useMemo(() => {
    if (course.finalQuiz && course.finalQuiz.length > 0) return course.finalQuiz;
    return course.modules.flatMap((m) => m.quiz);
  }, [course]);

  const handleFinalSubmit = async () => {
    const correctCount = finalQuestions.reduce(
      (acc, q) => acc + (finalAnswers[q.id] === q.correctIndex ? 1 : 0),
      0
    );
    const pct = finalQuestions.length > 0 ? Math.round((correctCount / finalQuestions.length) * 100) : 100;
    setFinalSubmitted(true);
    setFinalResultScore(pct);

    if (pct >= 70 && !issuedCertCode) {
      setSaving(true);
      try {
        const cert = await onIssueCertificate(enrollment, pct);
        setIssuedCertCode(cert.certificateCode);
      } finally {
        setSaving(false);
      }
    }
  };

  const currentModule = stage.type === 'lesson' || stage.type === 'quiz' ? course.modules[stage.moduleIdx] : null;
  const currentLesson =
    stage.type === 'lesson' && currentModule ? currentModule.lessons[stage.lessonIdx] : null;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#FAFDFB] grid lg:grid-cols-12">
      {/* Left LMS Sidebar */}
      <aside className="lg:col-span-4 xl:col-span-3 bg-[#F2F8F4] border-r border-[#DCE7DF] p-5 space-y-5 no-print">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F5A37] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Portal</span>
        </button>

        <div>
          <h2 className="font-display text-lg font-semibold text-[#15201B]">{course.title}</h2>
          <div className="mt-2 h-2 w-full bg-[#DCE7DF] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#2E7D4F] transition-all duration-300"
              style={{ width: `${enrollment.progressPercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-[#52635A] font-mono tabular-nums mt-1.5">
            <span>{enrollment.progressPercent}% complete</span>
            <span>
              {enrollment.completedLessonIds.length}/{allLessonIds.length} lessons
            </span>
          </div>
        </div>

        {course.pdfAssetUrl && (
          <a
            href={course.pdfAssetUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 px-3 py-2 bg-white border border-[#DCE7DF] rounded-xl text-xs font-semibold text-[#1F5A37] hover:bg-[#ECF6EF]"
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>Download CPD Slide Deck (PDF)</span>
          </a>
        )}

        <nav className="space-y-4" aria-label="Course Modules">
          {course.modules.map((mod, mIdx) => (
            <div key={mod.id} className="space-y-1">
              <div className="text-xs font-semibold text-[#15201B] px-2 pt-1">{mod.title}</div>
              {mod.lessons.map((lesson, lIdx) => {
                const isDone = completedSet.has(lesson.id);
                const isCur = stage.type === 'lesson' && stage.moduleIdx === mIdx && stage.lessonIdx === lIdx;
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => setStage({ type: 'lesson', moduleIdx: mIdx, lessonIdx: lIdx })}
                    className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center gap-2 transition-colors cursor-pointer ${
                      isCur
                        ? 'bg-[#2E7D4F] text-white font-semibold'
                        : 'text-[#52635A] hover:bg-[#E4EFE7] hover:text-[#15201B]'
                    }`}
                  >
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isCur ? 'text-white' : isDone ? 'text-[#2E7D4F]' : 'text-[#B5C9BC]'
                      }`}
                    />
                    <span className="truncate">{lesson.title}</span>
                  </button>
                );
              })}

              {mod.quiz.length > 0 && (
                <button
                  type="button"
                  onClick={() => setStage({ type: 'quiz', moduleIdx: mIdx })}
                  className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    stage.type === 'quiz' && stage.moduleIdx === mIdx
                      ? 'bg-[#2E7D4F] text-white font-semibold'
                      : 'text-[#1F5A37] hover:bg-[#E4EFE7]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <ClipboardList className="w-3.5 h-3.5 shrink-0" />
                    <span>Knowledge Check</span>
                  </span>
                  {enrollment.quizScores?.[mod.id] !== undefined && (
                    <span className="font-mono tabular-nums text-[11px]">
                      {enrollment.quizScores[mod.id]}%
                    </span>
                  )}
                </button>
              )}
            </div>
          ))}

          <div className="pt-3 border-t border-[#DCE7DF] space-y-1">
            <button
              type="button"
              onClick={() => setStage({ type: 'final' })}
              className={`w-full text-left px-2.5 py-2.5 rounded-lg text-xs font-semibold flex items-center justify-between cursor-pointer ${
                stage.type === 'final' ? 'bg-[#2E7D4F] text-white' : 'bg-white border border-[#DCE7DF] text-[#15201B]'
              }`}
            >
              <span>Final Assessment</span>
              {finalResultScore !== null && (
                <span className="font-mono tabular-nums">{finalResultScore}%</span>
              )}
            </button>

            {issuedCertCode && (
              <button
                type="button"
                onClick={() => setStage({ type: 'certificate' })}
                className={`w-full text-left px-2.5 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                  stage.type === 'certificate'
                    ? 'bg-[#143322] text-white'
                    : 'bg-[#ECF6EF] border border-[#BBD4C3] text-[#1F5A37]'
                }`}
              >
                <Award className="w-4 h-4 shrink-0" />
                <span>Certificate of Completion</span>
              </button>
            )}
          </div>
        </nav>
      </aside>

      {/* Main Content Stage */}
      <main className="lg:col-span-8 xl:col-span-9 p-6 sm:p-10 max-w-4xl">
        {stage.type === 'lesson' && currentModule && currentLesson && (
          <motion.div
            key={currentLesson.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            <div>
              <p className="text-xs font-semibold text-[#2E7D4F] mb-1">
                {currentModule.title} · {currentLesson.durationMin} min
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#15201B]">
                {currentLesson.title}
              </h1>
              <p className="text-base text-[#52635A] mt-3 leading-relaxed">{currentLesson.summary}</p>
            </div>

            <div className="space-y-3">
              {currentLesson.keyPoints.map((point, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-[#DCE7DF] rounded-xl p-4 flex items-start gap-3.5"
                >
                  <span className="w-6 h-6 rounded-full bg-[#2E7D4F] text-white font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {idx + 1}
                  </span>
                  <p className="text-sm text-[#15201B] leading-relaxed">{point}</p>
                </div>
              ))}
            </div>

            {currentLesson.table && (
              <div className="bg-white border border-[#DCE7DF] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#2E7D4F] text-white">
                      <tr>
                        {currentLesson.table.headers.map((h) => (
                          <th key={h} className="px-4 py-3 font-semibold text-xs">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECF2EE]">
                      {currentLesson.table.rows.map((row, rIdx) => (
                        <tr key={rIdx} className={rIdx % 2 === 0 ? 'bg-[#F8FBF9]' : 'bg-white'}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className={`px-4 py-3 text-xs sm:text-sm ${cIdx === 0 ? 'font-semibold text-[#15201B]' : 'text-[#52635A]'}`}>
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {currentLesson.workedExample && (
              <div className="bg-[#ECF6EF] border border-[#C8E0CF] rounded-xl p-6 space-y-2">
                <div className="text-xs font-semibold text-[#1F5A37]">{currentLesson.workedExample.title}</div>
                {currentLesson.workedExample.lines.map((line, i) => (
                  <p key={i} className="text-sm font-mono tabular-nums text-[#15201B]">
                    {line}
                  </p>
                ))}
              </div>
            )}

            {currentLesson.calloutTitle && (
              <div className="bg-[#F3F9F5] border border-[#DCE7DF] rounded-xl p-5">
                <div className="text-xs font-semibold text-[#1F5A37] mb-1">{currentLesson.calloutTitle}</div>
                <p className="text-sm text-[#15201B] leading-relaxed">{currentLesson.calloutText}</p>
              </div>
            )}

            {/* Embedded Data Visuals from PDF */}
            {currentLesson.chartType === 'fibre-targets' && (
              <div className="bg-white border border-[#DCE7DF] rounded-xl p-6">
                <h3 className="font-display text-base font-semibold text-[#15201B] mb-4">
                  WHO Daily Targets by Age (Naturally Occurring Fibre &amp; Fruit/Vegetables)
                </h3>
                <div className="grid sm:grid-cols-3 gap-4 font-mono tabular-nums text-center">
                  {[
                    { age: '2–5 yrs', fv: '250 g/day', fibre: '15 g/day' },
                    { age: '6–9 yrs', fv: '350 g/day', fibre: '21 g/day' },
                    { age: '10+ yrs', fv: '400 g/day', fibre: '25 g/day' },
                  ].map((item) => (
                    <div key={item.age} className="p-4 rounded-xl bg-[#F3F9F5] border border-[#DCE7DF]">
                      <div className="text-xs text-[#52635A]">{item.age}</div>
                      <div className="text-lg font-semibold text-[#1F5A37] mt-1">{item.fibre} fibre</div>
                      <div className="text-xs text-[#52635A] mt-0.5">{item.fv} produce</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {currentLesson.chartType === 'macro-energy' && (
              <div className="bg-white border border-[#DCE7DF] rounded-xl p-6 space-y-3">
                <h3 className="font-display text-base font-semibold text-[#15201B]">
                  Energy Provided per Gram (kcal)
                </h3>
                {[
                  { label: 'Fat', kcal: 9, pct: 90, color: 'bg-[#1F5A37]' },
                  { label: 'Alcohol (not a nutrient)', kcal: 7, pct: 70, color: 'bg-[#A6D6B7]' },
                  { label: 'Carbohydrate', kcal: 4, pct: 40, color: 'bg-[#2E7D4F]' },
                  { label: 'Protein', kcal: 4, pct: 40, color: 'bg-[#4AA36D]' },
                ].map((bar) => (
                  <div key={bar.label} className="grid grid-cols-12 items-center gap-3 text-xs">
                    <div className="col-span-4 font-medium text-[#15201B]">{bar.label}</div>
                    <div className="col-span-6 h-5 bg-[#ECF2EE] rounded-md overflow-hidden">
                      <div className={`h-full ${bar.color}`} style={{ width: `${bar.pct}%` }} />
                    </div>
                    <div className="col-span-2 font-mono tabular-nums font-semibold text-right">
                      {bar.kcal} kcal/g
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Personal Study Notes */}
            <div className="bg-white border border-[#DCE7DF] rounded-xl overflow-hidden no-print">
              <button
                type="button"
                onClick={() => setNotesOpen((prev) => !prev)}
                className="w-full px-5 py-3.5 flex items-center justify-between text-xs font-semibold text-[#1F5A37] hover:bg-[#F3F9F5] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <NotebookPen className="w-4 h-4" />
                  <span>My Study Notes (Saved on this device)</span>
                </span>
                <span>{notesOpen ? 'Hide' : studyNotes.trim() ? 'Open Notes' : 'Add Notes'}</span>
              </button>
              {notesOpen && (
                <div className="p-4 pt-0 border-t border-[#ECF2EE]">
                  <textarea
                    rows={4}
                    value={studyNotes}
                    onChange={(e) => setStudyNotes(e.target.value)}
                    placeholder="Write down clinical pearls, calculations, or patient-care reminders from this lesson..."
                    className="w-full mt-3 px-3.5 py-2.5 border border-[#C8D8CD] rounded-xl text-sm focus:outline-2 focus:outline-[#2E7D4F]"
                  />
                </div>
              )}
            </div>

            {/* Lesson Actions Footer */}
            <div className="pt-6 border-t border-[#DCE7DF] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                {(stage.moduleIdx > 0 || stage.lessonIdx > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (stage.lessonIdx > 0) {
                        setStage({ type: 'lesson', moduleIdx: stage.moduleIdx, lessonIdx: stage.lessonIdx - 1 });
                      } else if (stage.moduleIdx > 0) {
                        const prevMod = course.modules[stage.moduleIdx - 1];
                        setStage({
                          type: 'lesson',
                          moduleIdx: stage.moduleIdx - 1,
                          lessonIdx: Math.max(0, prevMod.lessons.length - 1),
                        });
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#52635A] bg-white border border-[#DCE7DF] rounded-xl hover:text-[#15201B] hover:bg-[#F3F9F5] cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Previous</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => toggleLessonComplete(currentLesson.id)}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
                    completedSet.has(currentLesson.id)
                      ? 'bg-[#ECF6EF] text-[#1F5A37] border border-[#BBD4C3]'
                      : 'bg-[#2E7D4F] text-white hover:bg-[#1F5A37]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {completedSet.has(currentLesson.id) ? 'Lesson Completed' : 'Mark Lesson Complete'}
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (stage.lessonIdx + 1 < currentModule.lessons.length) {
                    setStage({ type: 'lesson', moduleIdx: stage.moduleIdx, lessonIdx: stage.lessonIdx + 1 });
                  } else if (currentModule.quiz.length > 0) {
                    setStage({ type: 'quiz', moduleIdx: stage.moduleIdx });
                  } else if (stage.moduleIdx + 1 < course.modules.length) {
                    setStage({ type: 'lesson', moduleIdx: stage.moduleIdx + 1, lessonIdx: 0 });
                  } else {
                    setStage({ type: 'final' });
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#1F5A37] bg-white border border-[#DCE7DF] rounded-xl hover:bg-[#F3F9F5] cursor-pointer"
              >
                <span>Next Step</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}

        {/* Module Knowledge Check Quiz */}
        {stage.type === 'quiz' && currentModule && (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold text-[#2E7D4F] mb-1">{currentModule.title}</p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#15201B]">
                Module Knowledge Check
              </h1>
              <p className="text-sm text-[#52635A] mt-1">
                Answer all questions and submit to see detailed clinical explanations.
              </p>
            </div>

            <div className="space-y-4">
              {currentModule.quiz.map((q, qIdx) => {
                const isSubmitted = quizSubmitted[currentModule.id];
                const chosen = quizAnswers[q.id];
                const isCorrect = chosen === q.correctIndex;

                return (
                  <div
                    key={q.id}
                    className={`p-5 rounded-xl border ${
                      isSubmitted
                        ? isCorrect
                          ? 'bg-[#F1FAF4] border-[#86D3A1]'
                          : 'bg-[#FFF6F5] border-[#F1A9A2]'
                        : 'bg-white border-[#DCE7DF]'
                    }`}
                  >
                    <p className="font-semibold text-sm text-[#15201B] mb-3">
                      {qIdx + 1}. {q.prompt}
                    </p>
                    <div className="space-y-2">
                      {q.options.map((opt, oIdx) => (
                        <label
                          key={oIdx}
                          className="flex items-center gap-2.5 text-sm text-[#15201B] cursor-pointer"
                        >
                          <input
                            type="radio"
                            name={q.id}
                            checked={chosen === oIdx}
                            onChange={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                            className="accent-[#2E7D4F]"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                    {isSubmitted && (
                      <div className="mt-3 pt-3 border-t border-[#DCE7DF] text-xs flex items-start gap-2">
                        {isCorrect ? (
                          <CheckCircle2 className="w-4 h-4 text-[#1F5A37] shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-[#B42318] shrink-0 mt-0.5" />
                        )}
                        <div>
                          <span className="font-semibold">
                            {isCorrect ? 'Correct: ' : `Correct answer: ${q.options[q.correctIndex]} — `}
                          </span>
                          <span className="text-[#52635A]">{q.explanation}</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleQuizSubmit(currentModule.id, currentModule.quiz)}
                className="px-5 py-2.5 bg-[#2E7D4F] text-white text-sm font-semibold rounded-xl hover:bg-[#1F5A37] cursor-pointer"
              >
                Submit Knowledge Check
              </button>

              <button
                type="button"
                onClick={() => {
                  if (stage.moduleIdx + 1 < course.modules.length) {
                    setStage({ type: 'lesson', moduleIdx: stage.moduleIdx + 1, lessonIdx: 0 });
                  } else {
                    setStage({ type: 'final' });
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold bg-white border border-[#DCE7DF] text-[#1F5A37] rounded-xl hover:bg-[#F3F9F5] cursor-pointer"
              >
                <span>
                  {stage.moduleIdx + 1 < course.modules.length ? 'Next Module' : 'Go to Final Assessment'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Final Assessment */}
        {stage.type === 'final' && (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold text-[#2E7D4F] mb-1">Course Completion Exam</p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#15201B]">
                Final Assessment
              </h1>
              <p className="text-sm text-[#52635A] mt-1">
                Pass mark: <span className="font-mono font-semibold text-[#15201B]">70%</span>. Passing unlocks your
                verified Dr. Nutrition Certificate of Completion.
              </p>
            </div>

            {finalResultScore !== null && (
              <div
                className={`p-5 rounded-xl border ${
                  finalResultScore >= 70
                    ? 'bg-[#ECF6EF] border-[#BBD4C3] text-[#1F5A37]'
                    : 'bg-[#FEF3C7] border-[#F5D98A] text-[#7A4A05]'
                }`}
              >
                <div className="font-mono text-lg font-semibold tabular-nums">
                  Recorded Score: {finalResultScore}% ({finalResultScore >= 70 ? 'PASSED' : 'REVIEW & RETAKE'})
                </div>
                {issuedCertCode && (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-mono">Certificate Code: {issuedCertCode}</span>
                    <button
                      type="button"
                      onClick={() => setStage({ type: 'certificate' })}
                      className="px-4 py-1.5 bg-[#2E7D4F] text-white text-xs font-semibold rounded-lg hover:bg-[#1F5A37] cursor-pointer"
                    >
                      View &amp; Print Certificate
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-4">
              {finalQuestions.map((q, idx) => {
                const chosen = finalAnswers[q.id];
                const isCorrect = chosen === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className={`p-5 rounded-xl border ${
                      finalSubmitted
                        ? isCorrect
                          ? 'bg-[#F1FAF4] border-[#86D3A1]'
                          : 'bg-[#FFF6F5] border-[#F1A9A2]'
                        : 'bg-white border-[#DCE7DF]'
                    }`}
                  >
                    <p className="font-semibold text-sm text-[#15201B] mb-3">
                      {idx + 1}. {q.prompt}
                    </p>
                    <div className="space-y-2">
                      {q.options.map((opt, oIdx) => (
                        <label key={oIdx} className="flex items-center gap-2.5 text-sm text-[#15201B] cursor-pointer">
                          <input
                            type="radio"
                            name={`final-${q.id}`}
                            checked={chosen === oIdx}
                            onChange={() => setFinalAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                            className="accent-[#2E7D4F]"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                    {finalSubmitted && (
                      <p className="mt-3 pt-2 border-t border-[#DCE7DF] text-xs text-[#52635A]">
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* CPD Reflection Box (Slide 119) */}
            <div className="bg-white border border-[#DCE7DF] rounded-xl p-5 space-y-3">
              <h2 className="font-display text-base font-semibold text-[#15201B]">
                CPD Reflection Notes (Optional)
              </h2>
              <input
                type="text"
                value={reflection1}
                onChange={(e) => setReflection1(e.target.value)}
                placeholder="What did you learn that was new to you?"
                className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm"
              />
              <input
                type="text"
                value={reflection2}
                onChange={(e) => setReflection2(e.target.value)}
                placeholder="How will you apply it in your study, work, or daily life?"
                className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm"
              />
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={handleFinalSubmit}
              className="px-6 py-3 bg-[#2E7D4F] text-white text-sm font-semibold rounded-xl hover:bg-[#1F5A37] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Grading & Issuing Certificate...' : 'Submit Final Assessment'}
            </button>
          </div>
        )}

        {/* Printable Certificate of Completion (Slide 125) */}
        {stage.type === 'certificate' && issuedCertCode && (
          <div className="space-y-5">
            <div className="flex items-center justify-between no-print">
              <h1 className="font-display text-2xl font-semibold text-[#15201B]">
                Certificate of Completion
              </h1>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#2E7D4F] text-white text-xs font-semibold rounded-xl hover:bg-[#1F5A37] cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print / Save as PDF</span>
              </button>
            </div>

            <div className="print-only-certificate bg-white border-4 border-[#2E7D4F] rounded-2xl p-8 sm:p-12 text-center shadow-sm relative">
              <div className="border border-[#A6D6B7] rounded-xl p-6 sm:p-10 space-y-5">
                <img
                  src={LOGO_URL}
                  alt="Dr Nutrition"
                  referrerPolicy="no-referrer"
                  className="w-24 h-24 mx-auto object-contain rounded-xl"
                />
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#2E7D4F]">
                  Certificate of Completion
                </h2>
                <p className="text-sm text-[#52635A]">This certifies that</p>
                <div className="font-display text-2xl sm:text-3xl font-semibold text-[#15201B] border-b border-[#15201B]/30 pb-2 max-w-md mx-auto">
                  {userProfile.displayName}
                </div>
                <p className="text-sm sm:text-base text-[#15201B] max-w-lg mx-auto leading-relaxed">
                  has completed <strong>{course.title}</strong> and passed the final assessment ({finalResultScore ?? 100}%).
                  <br />
                  Learning time: {course.duration} ({course.cpdHours} CPD hours structured learning)
                </p>
                <p className="text-xs italic text-[#52635A]">
                  Certificate of completion issued by Dr. Nutrition Academy. Not professional licensure.
                </p>

                <div className="pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#52635A] font-mono">
                  <div>Date: {new Date().toLocaleDateString()}</div>
                  <div>Verification ID: {issuedCertCode}</div>
                  <div className="font-sans font-semibold text-[#15201B]">Dr. Nutrition</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
