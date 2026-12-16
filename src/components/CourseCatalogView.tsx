import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Bookmark, BookOpen, Clock, Search } from 'lucide-react';
import type { Course, Enrollment } from '../types';

interface CourseCatalogViewProps {
  courses: Course[];
  enrollments: Enrollment[];
  onSelectCourse: (course: Course) => void;
  onStartCourse: (course: Course) => void;
}

type SortMode = 'featured' | 'free' | 'price-asc' | 'cpd-desc';
const SAVED_STORAGE_KEY = 'drn_saved_course_ids_v1';

export function CourseCatalogView({
  courses,
  enrollments,
  onSelectCourse,
  onStartCourse,
}: CourseCatalogViewProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedLevel, setSelectedLevel] = useState('All');
  const [sortMode, setSortMode] = useState<SortMode>('featured');
  const [savedOnly, setSavedOnly] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // ignore storage failures
    }
  }, [savedIds]);

  const toggleSaved = (courseId: string) => {
    setSavedIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    courses.forEach((c) => set.add(c.category));
    return Array.from(set);
  }, [courses]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = courses.filter((c) => {
      const matchesQuery =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q);
      const matchesCat = selectedCategory === 'All' || c.category === selectedCategory;
      const matchesLevel = selectedLevel === 'All' || c.level === selectedLevel;
      const matchesSaved = !savedOnly || savedIds.includes(c.id);
      return matchesQuery && matchesCat && matchesLevel && matchesSaved;
    });

    return [...list].sort((a, b) => {
      if (sortMode === 'free') {
        if (a.price === 0 && b.price > 0) return -1;
        if (b.price === 0 && a.price > 0) return 1;
        return a.price - b.price;
      }
      if (sortMode === 'price-asc') return a.price - b.price;
      if (sortMode === 'cpd-desc') return (b.cpdHours || 0) - (a.cpdHours || 0);
      if (a.featured && !b.featured) return -1;
      if (!a.featured && b.featured) return 1;
      return 0;
    });
  }, [courses, search, selectedCategory, selectedLevel, savedOnly, savedIds, sortMode]);

  const enrollmentByCourse = useMemo(() => {
    const map = new Map<string, Enrollment>();
    enrollments.forEach((e) => map.set(e.courseId, e));
    return map;
  }, [enrollments]);

  return (
    <div className="bg-[#FAFDFB] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DCE7DF] pb-6 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#2E7D4F] mb-1.5">Dr Nutrition Curriculum</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#15201B]">
              Course Library
            </h1>
            <p className="text-sm text-[#52635A] mt-2 max-w-2xl">
              Explore our foundational CPD nutrition curriculum and disease-specific clinical courses.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-[#52635A]">
            Showing {filtered.length} of {courses.length} courses
          </div>
        </div>

        {/* Search, Sort & Filter Controls */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-8">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#52635A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search courses by condition, topic, or nutrient..."
              aria-label="Search courses"
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#C8D8CD] rounded-xl text-sm focus:outline-2 focus:outline-[#2E7D4F]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter by category"
              className="px-3.5 py-2.5 bg-white border border-[#C8D8CD] rounded-xl text-sm text-[#15201B] focus:outline-2 focus:outline-[#2E7D4F]"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>

            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              aria-label="Sort courses"
              className="px-3.5 py-2.5 bg-white border border-[#C8D8CD] rounded-xl text-sm text-[#15201B] focus:outline-2 focus:outline-[#2E7D4F]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="free">Sort: Free First</option>
              <option value="price-asc">Sort: Price Low to High</option>
              <option value="cpd-desc">Sort: Most CPD Hours</option>
            </select>

            <div className="flex items-center gap-1 p-1 bg-[#ECF6EF] rounded-xl border border-[#DCE7DF]">
              {['All', 'Foundation', 'Intermediate', 'Advanced'].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSelectedLevel(lvl)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedLevel === lvl
                      ? 'bg-white text-[#1F5A37] shadow-sm'
                      : 'text-[#52635A] hover:text-[#15201B]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSavedOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                savedOnly
                  ? 'bg-[#2E7D4F] text-white border-[#2E7D4F]'
                  : 'bg-white text-[#1F5A37] border-[#C8D8CD] hover:bg-[#F3F9F5]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Saved ({savedIds.length})</span>
            </button>
          </div>
        </div>

        {/* Course Grid */}
        {filtered.length === 0 ? (
          <div className="bg-white border border-[#DCE7DF] rounded-2xl p-12 text-center">
            <BookOpen className="w-8 h-8 text-[#52635A] mx-auto mb-3" />
            <h2 className="font-display text-xl font-semibold text-[#15201B]">No matching courses</h2>
            <p className="text-sm text-[#52635A] mt-1 mb-4">
              Try adjusting your search query or clearing the active filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedCategory('All');
                setSelectedLevel('All');
                setSavedOnly(false);
              }}
              className="px-4 py-2 text-xs font-semibold bg-[#2E7D4F] text-white rounded-lg hover:bg-[#1F5A37] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((course, idx) => {
              const enrollment = enrollmentByCourse.get(course.id);
              const isActive = enrollment?.status === 'active';
              const isPending = enrollment?.status === 'pending';
              const isSaved = savedIds.includes(course.id);

              return (
                <motion.article
                  key={course.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.24) }}
                  className="bg-white border border-[#DCE7DF] rounded-2xl p-6 flex flex-col justify-between hover:border-[#2E7D4F]/60 hover:-translate-y-0.5 transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-xs font-medium text-[#52635A] truncate">
                        {course.category} · {course.level}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleSaved(course.id)}
                          aria-label={isSaved ? `Remove ${course.title} from saved` : `Save ${course.title}`}
                          className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                            isSaved
                              ? 'bg-[#ECF6EF] border-[#BBD4C3] text-[#1F5A37]'
                              : 'border-transparent text-[#8CA095] hover:text-[#1F5A37] hover:bg-[#F3F9F5]'
                          }`}
                        >
                          <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                        </button>
                        <span className="text-xl" aria-hidden="true">
                          {course.icon}
                        </span>
                      </div>
                    </div>

                    <h2 className="font-display text-xl font-semibold text-[#15201B] mb-2">
                      {course.title}
                    </h2>
                    <p className="text-sm text-[#52635A] leading-relaxed mb-4">{course.summary}</p>
                  </div>

                  <div className="pt-4 border-t border-[#ECF2EE] space-y-3">
                    {isActive && (
                      <div className="space-y-1">
                        <div className="h-1.5 w-full bg-[#ECF2EE] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#2E7D4F]"
                            style={{ width: `${enrollment.progressPercent}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-xs text-[#52635A] font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#2E7D4F]" />
                        {course.duration}
                      </span>
                      <span>
                        {course.modules.length} {course.modules.length === 1 ? 'module' : 'modules'} ·{' '}
                        {course.cpdHours} CPD hrs
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div className="font-mono text-base font-semibold text-[#15201B] tabular-nums">
                        {course.price === 0 ? 'Free' : `${course.currency} ${course.price.toFixed(2)}`}
                      </div>

                      {isActive ? (
                        <button
                          type="button"
                          onClick={() => onStartCourse(course)}
                          className="px-4 py-2 text-xs font-semibold bg-[#2E7D4F] text-white rounded-lg hover:bg-[#1F5A37] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Continue ({enrollment.progressPercent}%)
                        </button>
                      ) : isPending ? (
                        <button
                          type="button"
                          onClick={() => onSelectCourse(course)}
                          className="px-4 py-2 text-xs font-semibold bg-[#FEF3C7] text-[#92400E] rounded-lg hover:bg-[#FDE68A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Pending Approval
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectCourse(course)}
                          className="px-4 py-2 text-xs font-semibold bg-[#ECF6EF] text-[#1F5A37] rounded-lg hover:bg-[#2E7D4F] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          View &amp; Enroll
                        </button>
                      )}
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
