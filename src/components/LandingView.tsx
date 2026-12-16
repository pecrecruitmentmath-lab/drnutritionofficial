import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  FileText,
  FlaskConical,
  HeartPulse,
  Mail,
} from 'lucide-react';
import type { AppView, Course, SupportSettings } from '../types';
import { formatWhatsAppUrl } from '../lib/academyService';
import { LOGO_URL } from './Navbar';

interface LandingViewProps {
  courses: Course[];
  supportSettings?: SupportSettings;
  onNavigate: (view: AppView) => void;
  onSelectCourse: (course: Course) => void;
}

const NUTRITION_PROCESS_STEPS = [
  {
    step: '01',
    title: 'Ingestion',
    detail: 'Food enters the digestive tract; shaped by culture, cost, and access.',
  },
  {
    step: '02',
    title: 'Digestion',
    detail: 'Enzymes break starch, protein, and triglycerides into absorbable units.',
  },
  {
    step: '03',
    title: 'Absorption',
    detail: 'Glucose, amino acids, micronutrients, and lipids enter blood or lymph.',
  },
  {
    step: '04',
    title: 'Transport',
    detail: 'Nutrients circulate via plasma proteins and lipoproteins to target cells.',
  },
  {
    step: '05',
    title: 'Metabolism',
    detail: 'Converted into ATP energy, glycogen stores, enzymes, and structural tissue.',
  },
  {
    step: '06',
    title: 'Excretion',
    detail: 'Unabsorbed fibre and metabolic byproducts are safely cleared.',
  },
];

const HERO_PRESETS = [
  {
    id: 'who',
    label: 'WHO Standard',
    subtitle: '2,000 kcal model · General adult',
    metrics: [
      { value: '<10%', label: 'Free Sugars' },
      { value: '≥25g', label: 'Daily Fibre' },
      { value: '≤1%', label: 'Trans Fat' },
    ],
    ringSplit: { carbs: 55, protein: 18, fat: 27 },
  },
  {
    id: 'diabetes',
    label: 'Diabetes Care',
    subtitle: 'Glycaemic & soluble fibre focus',
    metrics: [
      { value: '15g', label: '1 Carb Exchange' },
      { value: '≥28g', label: 'Soluble Fibre' },
      { value: '<2g', label: 'Na / day' },
    ],
    ringSplit: { carbs: 45, protein: 22, fat: 33 },
  },
  {
    id: 'obesity',
    label: 'Weight & Satiety',
    subtitle: 'Lean-mass protection focus',
    metrics: [
      { value: '1.2g/kg', label: 'Protein Target' },
      { value: '≥30g', label: 'Daily Fibre' },
      { value: '<5%', label: 'Free Sugars' },
    ],
    ringSplit: { carbs: 42, protein: 28, fat: 30 },
  },
];

const ACADEMY_FAQS = [
  {
    q: 'Who are Dr Nutrition Academy courses designed for?',
    a: 'Courses are structured for nutrition and dietetics students, health coaches, wellness practitioners, and motivated learners seeking guideline-backed clinical nutrition knowledge—starting with our free Introduction to Nutrition CPD foundation course.',
  },
  {
    q: 'How do certificates and CPD hours work?',
    a: 'Complete the module lessons and pass the Final Assessment with 70% or higher to unlock your printable Certificate of Completion with a unique verification ID that can be checked anytime in the Client Portal.',
  },
  {
    q: 'How do paid course enrollments get activated?',
    a: 'After selecting a clinical course (such as Nutrition in Diabetes or Nutrition in Obesity & Weight Management) and submitting your payment method or transfer reference, our team verifies your order and unlocks access with an instant alert on your profile.',
  },
  {
    q: 'Do these courses replace personalised medical nutrition therapy?',
    a: 'No. All courses provide structured nutrition education aligned with WHO, NIH, and National Academies references and teach clear clinical red flags for referring patients to physicians or registered dietitians.',
  },
];

export function LandingView({ courses, supportSettings, onNavigate, onSelectCourse }: LandingViewProps) {
  const [activeProcessStep, setActiveProcessStep] = useState(0);
  const [activePresetIdx, setActivePresetIdx] = useState(0);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const featured = courses.filter((c) => c.featured).slice(0, 6);
  const foundationCourse = courses.find((c) => c.id === 'intro-to-nutrition-cpd') || courses[0];
  const activePreset = HERO_PRESETS[activePresetIdx];
  const whatsappUrl = supportSettings
    ? formatWhatsAppUrl(supportSettings.whatsappNumber, supportSettings.whatsappMessage)
    : null;

  return (
    <div className="bg-[#FAFDFB]">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#DCE7DF] bg-gradient-to-b from-[#ECF6EF] via-[#F5FAF6] to-[#FAFDFB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-14 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 flex flex-col justify-center"
            >
              <a
                href="https://www.instagram.com/drnutrition24"
                target="_blank"
                rel="noreferrer"
                className="text-xs font-semibold tracking-wide text-[#2E7D4F] hover:text-[#1F5A37] mb-3 w-fit"
              >
                Dr. Nutrition Clinical Academy · @drnutrition24
              </a>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-semibold tracking-tight text-[#15201B] leading-[1.1] headline-balance mb-5">
                Evidence-Based Nutrition. Practical Clinical Understanding.
              </h1>
              <p className="text-base sm:text-lg text-[#52635A] leading-relaxed max-w-2xl mb-8">
                Structured nutrition science courses built around WHO guidelines, NIH dietary references, and the
                Nutrition Care Process—designed for learners, health workers, and aspiring clinicians.
              </p>

              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onNavigate('courses')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#2E7D4F] text-white text-sm font-semibold rounded-xl hover:bg-[#1F5A37] transition-all cursor-pointer shadow-sm"
                >
                  <span>Explore Course Library</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('lab')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 bg-white text-[#1F5A37] text-sm font-semibold rounded-xl border border-[#BBD4C3] hover:bg-[#ECF6EF] transition-colors cursor-pointer"
                >
                  <Calculator className="w-4 h-4" />
                  <span>Open Macro &amp; WHO Lab</span>
                </button>
              </div>
            </motion.div>

            {/* Right Hero Interactive Showcase Card */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 flex"
            >
              <div className="w-full bg-white border border-[#DCE7DF] rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-4 pb-5 border-b border-[#ECF2EE]">
                    <img
                      src={LOGO_URL}
                      alt="Dr Nutrition official stethoscope and leaf logo"
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-[#DCE7DF] shrink-0"
                    />
                    <div>
                      <p className="text-xs font-medium text-[#2E7D4F]">Flagship CPD Foundation</p>
                      <h2 className="font-display text-xl font-semibold text-[#15201B] mt-0.5">
                        Introduction to Nutrition
                      </h2>
                      <p className="text-xs text-[#52635A] mt-1 font-mono tabular-nums">
                        5 modules · 3h 45m · Certificate included
                      </p>
                    </div>
                  </div>

                  {/* Interactive Clinical Preset Switcher */}
                  <div className="mt-5 mb-3 flex items-center gap-1 p-1 bg-[#ECF6EF] rounded-xl border border-[#DCE7DF]">
                    {HERO_PRESETS.map((preset, idx) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setActivePresetIdx(idx)}
                        className={`flex-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg transition-colors whitespace-nowrap truncate cursor-pointer ${
                          activePresetIdx === idx
                            ? 'bg-white text-[#1F5A37] shadow-sm'
                            : 'text-[#52635A] hover:text-[#15201B]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <motion.div
                    key={activePreset.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="mb-5 bg-[#F3F9F5] border border-[#DCE7DF] rounded-xl p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#1F5A37]">{activePreset.label} Targets</span>
                      <span className="text-[11px] font-mono tabular-nums text-[#52635A]">
                        {activePreset.subtitle}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5 text-center">
                      {activePreset.metrics.map((m) => (
                        <div key={m.label} className="bg-white rounded-lg p-2.5 border border-[#DCE7DF]">
                          <div className="font-mono text-base sm:text-lg font-semibold text-[#2E7D4F] tabular-nums">
                            {m.value}
                          </div>
                          <div className="text-[11px] text-[#52635A] mt-0.5">{m.label}</div>
                        </div>
                      ))}
                    </div>

                    {/* Macro Distribution Bar */}
                    <div>
                      <div className="h-2 rounded-full overflow-hidden flex bg-white border border-[#DCE7DF]">
                        <div
                          className="bg-[#2E7D4F]"
                          style={{ width: `${activePreset.ringSplit.carbs}%` }}
                        />
                        <div
                          className="bg-[#56B87A]"
                          style={{ width: `${activePreset.ringSplit.protein}%` }}
                        />
                        <div
                          className="bg-[#143322]"
                          style={{ width: `${activePreset.ringSplit.fat}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] font-mono tabular-nums text-[#52635A] mt-1.5">
                        <span>Carbs {activePreset.ringSplit.carbs}%</span>
                        <span>Protein {activePreset.ringSplit.protein}%</span>
                        <span>Fat {activePreset.ringSplit.fat}%</span>
                      </div>
                    </div>
                  </motion.div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <div className="text-xs text-[#52635A]">
                    <span className="font-semibold text-[#15201B]">Complimentary Access</span> · Pass mark 70%
                  </div>
                  {foundationCourse && (
                    <button
                      type="button"
                      onClick={() => onSelectCourse(foundationCourse)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2E7D4F] rounded-lg hover:bg-[#1F5A37] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>View Syllabus</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>

          {/* 4-column Quantitative Proof Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-10 pt-8 border-t border-[#D3E3D8]">
            <div>
              <div className="font-mono text-2xl font-semibold text-[#15201B] tabular-nums">5 Modules</div>
              <div className="text-xs text-[#52635A] mt-0.5">Structured CPD foundation curriculum</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-[#15201B] tabular-nums">225 Min</div>
              <div className="text-xs text-[#52635A] mt-0.5">Self-paced lessons, charts &amp; worked math</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-[#15201B] tabular-nums">
                {courses.length} Courses
              </div>
              <div className="text-xs text-[#52635A] mt-0.5">Disease-specific clinical nutrition tracks</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-[#15201B] tabular-nums">WHO &amp; NIH</div>
              <div className="text-xs text-[#52635A] mt-0.5">Guidelines &amp; USDA FoodData Central cited</div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive "From Food to Function" 6-Step Pipeline */}
      <section className="py-16 border-b border-[#DCE7DF] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold text-[#2E7D4F] mb-2">Module 1 Interactive Concept</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#15201B] headline-balance">
                From Food to Function: The Six-Step Nutrition Process
              </h2>
            </div>
            <p className="text-sm text-[#52635A] max-w-md">
              Select any physiological stage to inspect how dietary choices become cellular health.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
            {NUTRITION_PROCESS_STEPS.map((item, idx) => {
              const active = idx === activeProcessStep;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => setActiveProcessStep(idx)}
                  className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#2E7D4F] text-white border-[#2E7D4F] shadow-sm -translate-y-0.5'
                      : 'bg-[#F6FAF7] text-[#15201B] border-[#DCE7DF] hover:border-[#2E7D4F]/50'
                  }`}
                >
                  <div
                    className={`font-mono text-xs tabular-nums mb-1.5 ${
                      active ? 'text-[#CBE8D5]' : 'text-[#2E7D4F]'
                    }`}
                  >
                    {item.step}
                  </div>
                  <div className="font-semibold text-sm">{item.title}</div>
                </button>
              );
            })}
          </div>

          <motion.div
            key={activeProcessStep}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="bg-[#ECF6EF] border border-[#C8E0CF] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <div className="text-xs font-mono text-[#1F5A37] mb-1">
                Stage {NUTRITION_PROCESS_STEPS[activeProcessStep].step} ·{' '}
                {NUTRITION_PROCESS_STEPS[activeProcessStep].title}
              </div>
              <p className="text-sm sm:text-base text-[#15201B] font-medium">
                {NUTRITION_PROCESS_STEPS[activeProcessStep].detail}
              </p>
            </div>
            <button
              type="button"
              onClick={() => foundationCourse && onSelectCourse(foundationCourse)}
              className="px-4 py-2 bg-white text-[#1F5A37] border border-[#BBD4C3] rounded-lg text-xs font-semibold hover:bg-[#F3F9F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Study Full Module
            </button>
          </motion.div>
        </div>
      </section>

      {/* Featured Courses Section */}
      <section className="py-16 bg-[#FAFDFB] border-b border-[#DCE7DF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold text-[#2E7D4F] mb-2">Academy Curriculum</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#15201B] headline-balance">
                Featured Clinical &amp; Foundation Courses
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('courses')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2E7D4F] hover:text-[#1F5A37] cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Browse All {courses.length} Courses</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featured.map((course, idx) => (
              <motion.article
                key={course.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.04 }}
                className="bg-white border border-[#DCE7DF] rounded-2xl p-6 flex flex-col justify-between hover:border-[#2E7D4F]/60 hover:-translate-y-0.5 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-medium text-[#52635A] truncate">
                      {course.category} · {course.level}
                    </span>
                    <span className="text-xl shrink-0" aria-hidden="true">
                      {course.icon}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#15201B] mb-2">
                    {course.title}
                  </h3>
                  <p className="text-sm text-[#52635A] leading-relaxed mb-5 line-clamp-3">
                    {course.summary}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#ECF2EE] flex items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-base font-semibold text-[#15201B] tabular-nums">
                      {course.price === 0 ? 'Free Foundation' : `${course.currency} ${course.price.toFixed(2)}`}
                    </div>
                    <div className="text-xs text-[#52635A] font-mono tabular-nums">
                      {course.duration} · {course.cpdHours} CPD hrs
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectCourse(course)}
                    className="px-4 py-2 text-xs font-semibold bg-[#ECF6EF] text-[#1F5A37] rounded-lg hover:bg-[#2E7D4F] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open Course
                  </button>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities Asymmetric Bento Section */}
      <section className="py-16 bg-white border-b border-[#DCE7DF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold text-[#2E7D4F] mb-2">Clinical Standards</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#15201B] headline-balance">
              Built for Applied Nutrition Practice, Not Generic Summaries
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-[#F3F9F5] border border-[#DCE7DF] rounded-2xl p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 text-[#1F5A37] mb-3">
                  <FlaskConical className="w-5 h-5" />
                  <h3 className="font-display text-lg font-semibold text-[#15201B]">
                    01. Evidence-Cited Curriculum &amp; Interactive Labs
                  </h3>
                </div>
                <p className="text-sm text-[#52635A] leading-relaxed max-w-xl mb-6">
                  Every lesson pairs WHO fact sheets (2023–2026), National Academies DRIs, and USDA FoodData Central
                  tables with live calculation tools—free sugar thresholds, protein RDA, BMR &amp; hydration needs,
                  healthy staple swaps, and PES clinical statements.
                </p>
              </div>
              <div className="flex flex-wrap gap-4 text-xs font-medium text-[#1F5A37]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#2E7D4F]" />
                  Worked clinical math
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#2E7D4F]" />
                  Module knowledge checks
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#2E7D4F]" />
                  Red-flag referral boundaries
                </span>
              </div>
            </div>

            <div className="bg-white border border-[#DCE7DF] rounded-2xl p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 text-[#1F5A37] mb-3">
                  <Award className="w-5 h-5" />
                  <h3 className="font-display text-lg font-semibold text-[#15201B]">
                    02. Verified Certificates &amp; CPD Log
                  </h3>
                </div>
                <p className="text-sm text-[#52635A] leading-relaxed mb-5">
                  Pass the Final Assessment at 70% or higher to generate a printable, code-verifiable Dr. Nutrition
                  Certificate of Completion.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('portal')}
                className="text-xs font-semibold text-[#2E7D4F] hover:text-[#1F5A37] inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Open Client Portal &amp; Verifier</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="bg-white border border-[#DCE7DF] rounded-2xl p-7">
              <div className="flex items-center gap-2.5 text-[#1F5A37] mb-3">
                <ClipboardCheck className="w-5 h-5" />
                <h3 className="font-display text-lg font-semibold text-[#15201B]">
                  03. Client Profile &amp; Direct Alerts
                </h3>
              </div>
              <p className="text-sm text-[#52635A] leading-relaxed">
                Track course enrollments, payment approvals, and direct notifications from Dr. Nutrition mentors in your
                personal profile inbox.
              </p>
            </div>

            <div className="bg-white border border-[#DCE7DF] rounded-2xl p-7">
              <div className="flex items-center gap-2.5 text-[#1F5A37] mb-3">
                <BookOpen className="w-5 h-5" />
                <h3 className="font-display text-lg font-semibold text-[#15201B]">
                  04. Culturally Grounded Examples
                </h3>
              </div>
              <p className="text-sm text-[#52635A] leading-relaxed">
                Uses familiar everyday foods including roti, rice, dal, chickpeas, yoghurt, seasonal vegetables, and
                local fruits rather than one rigid menu.
              </p>
            </div>

            <div className="bg-[#143322] text-white rounded-2xl p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 text-[#9EE2B5] mb-3">
                  <HeartPulse className="w-5 h-5" />
                  <h3 className="font-display text-lg font-semibold text-white">
                    05. Scope &amp; Safety First
                  </h3>
                </div>
                <p className="text-sm text-[#D6E8DC] leading-relaxed mb-4">
                  Courses are for structured nutrition education and clearly define clinical red flags requiring medical
                  or registered dietitian referral.
                </p>
              </div>
              <a
                href="/assets/aistudio/Dr-Nutrition-Introduction-to-Nutrition-CPD-Ready_0eaec528.pdf"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9EE2B5] hover:text-white"
              >
                <FileText className="w-4 h-4" />
                <span>View CPD Foundation Slide Deck (PDF)</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive FAQ Section */}
      <section className="py-16 bg-[#FAFDFB] border-b border-[#DCE7DF]">
        <div className="max-w-4xl mx-auto px-4 sm:px-8">
          <div className="mb-8">
            <p className="text-xs font-semibold text-[#2E7D4F] mb-2">Common Questions</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#15201B] headline-balance">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {ACADEMY_FAQS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.q} className="bg-white border border-[#DCE7DF] rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#F5FAF6] transition-colors cursor-pointer"
                  >
                    <span className="font-semibold text-sm sm:text-base text-[#15201B]">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#2E7D4F] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pt-1 text-sm text-[#52635A] leading-relaxed border-t border-[#ECF2EE]">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quiet Clinical Footer */}
      <footer className="bg-[#112419] text-[#CBE0D2] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 grid md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <img
                src={LOGO_URL}
                alt="Dr Nutrition"
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-lg object-cover bg-white"
              />
              <span className="font-display text-lg font-semibold text-white">Dr Nutrition Academy</span>
            </div>
            <p className="text-xs text-[#9BB7A5] leading-relaxed max-w-sm">
              Evidence-based nutrition education citing WHO guidelines, National Academies DRIs, NIH Office of Dietary
              Supplements, and USDA FoodData Central.
            </p>
          </div>
          <div className="text-xs space-y-2">
            <div className="font-semibold text-white mb-2">Academy Navigation</div>
            <button type="button" onClick={() => onNavigate('courses')} className="block hover:text-white cursor-pointer">
              Course Library
            </button>
            <button type="button" onClick={() => onNavigate('lab')} className="block hover:text-white cursor-pointer">
              Interactive Nutrition Lab
            </button>
            <button type="button" onClick={() => onNavigate('portal')} className="block hover:text-white cursor-pointer">
              Client Portal &amp; Certificates
            </button>
          </div>
          <div className="text-xs space-y-2">
            <div className="font-semibold text-white mb-2">Contact &amp; Community</div>
            <div className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-[#9EE2B5]" />
              <a href="mailto:drnutrition24@gmail.com" className="hover:text-white">
                drnutrition24@gmail.com
              </a>
            </div>
            <div>
              Website:{' '}
              <a
                href="https://drnutritionofficial.com/"
                target="_blank"
                rel="noreferrer"
                className="text-[#9EE2B5] hover:text-white underline underline-offset-2"
              >
                drnutritionofficial.com
              </a>
            </div>
            <div>
              Instagram:{' '}
              <a
                href="https://www.instagram.com/drnutrition24"
                target="_blank"
                rel="noreferrer"
                className="text-[#9EE2B5] hover:text-white underline underline-offset-2"
              >
                @drnutrition24
              </a>
            </div>
            {whatsappUrl && (
              <div>
                WhatsApp:{' '}
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#9EE2B5] hover:text-white underline underline-offset-2"
                >
                  Chat on WhatsApp ({supportSettings?.whatsappNumber})
                </a>
              </div>
            )}
            <p className="text-[11px] text-[#84A390] pt-2">
              Educational use only. Does not constitute medical advice, diagnosis, or individualised medical nutrition
              therapy.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
