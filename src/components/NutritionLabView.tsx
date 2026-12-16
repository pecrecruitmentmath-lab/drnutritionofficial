import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Droplets,
  RotateCcw,
} from 'lucide-react';

const OIL_FATTY_ACIDS = [
  { name: 'Olive oil', sat: 14, mufa: 75, pufa: 11 },
  { name: 'Canola (rapeseed) oil', sat: 7, mufa: 64, pufa: 29 },
  { name: 'Sunflower oil', sat: 11, mufa: 20, pufa: 69 },
  { name: 'Soybean oil', sat: 16, mufa: 24, pufa: 60 },
  { name: 'Palm oil', sat: 52, mufa: 39, pufa: 10 },
  { name: 'Butter', sat: 68, mufa: 28, pufa: 4 },
  { name: 'Ghee', sat: 66, mufa: 30, pufa: 4 },
  { name: 'Coconut oil', sat: 91, mufa: 7, pufa: 2 },
];

type LabTab = 'macros' | 'energy' | 'swaps';
type SwapGoal = 'All' | 'Diabetes' | 'Heart' | 'Weight' | 'Gut';

const FOOD_SWAPS: {
  goal: Exclude<SwapGoal, 'All'>;
  usual: string;
  swap: string;
  benefit: string;
}[] = [
  {
    goal: 'Diabetes',
    usual: 'Sweetened tea, soda, or packaged fruit juice (250 mL)',
    swap: 'Unsweetened green tea, lemon-mint water, or plain salted lassi',
    benefit: 'Removes 22–30 g free sugars per serving and eliminates rapid postprandial glucose spikes.',
  },
  {
    goal: 'Diabetes',
    usual: 'Large serving of refined white rice or white naan alone',
    swap: 'Half-plate non-starchy vegetables + 1–2 whole-wheat chapati or brown rice + dal',
    benefit: 'Adds soluble fibre and plant protein to blunt glycaemic excursion and boost satiety.',
  },
  {
    goal: 'Heart',
    usual: 'Cooking with unmeasured ghee, butter, or palm oil',
    swap: 'Measured extra-virgin olive oil or canola oil (1–2 tsp per meal)',
    benefit: 'Lowers saturated fat from >50% to 7–14% while raising heart-protective MUFA and PUFA.',
  },
  {
    goal: 'Heart',
    usual: 'Packaged salty namkeen, chips, or processed meats',
    swap: 'Unsalted roasted chana, mixed nuts (30 g), or fresh fruit with yoghurt',
    benefit: 'Cuts hidden sodium and trans/saturated fats while increasing dietary potassium and fibre.',
  },
  {
    goal: 'Weight',
    usual: 'Skipping breakfast protein (only sweet biscuits + tea)',
    swap: '2 boiled eggs or 1 cup plain Greek yoghurt + oats + berries or vegetable omelette + roti',
    benefit: 'Delivers 20–25 g protein early in the day to reduce mid-day cravings and preserve lean mass.',
  },
  {
    goal: 'Gut',
    usual: 'Low-fibre refined snacks with minimal produce',
    swap: 'Lentil soup, soaked chia seeds in yoghurt, and 2 cups seasonal salads daily',
    benefit: 'Steadily increases naturally occurring prebiotic fibre toward the WHO >=25 g/day target.',
  },
];

export function NutritionLabView() {
  const [activeTab, setActiveTab] = useState<LabTab>('macros');

  // Tab 1: Macro & WHO calculator state
  const [carbs, setCarbs] = useState(240);
  const [protein, setProtein] = useState(75);
  const [fat, setFat] = useState(60);
  const [freeSugars, setFreeSugars] = useState(35);
  const [satFat, setSatFat] = useState(18);
  const [fibre, setFibre] = useState(28);
  const [bodyWeight, setBodyWeight] = useState(65);

  const [pesProblem, setPesProblem] = useState('Inadequate fibre intake');
  const [pesEtiology, setPesEtiology] = useState('limited availability of whole grains and vegetables');
  const [pesSigns, setPesSigns] = useState('reported intake of one vegetable serving daily');

  // Tab 2: BMR, BMI, TDEE & Hydration state
  const [sex, setSex] = useState<'female' | 'male'>('female');
  const [age, setAge] = useState(30);
  const [heightCm, setHeightCm] = useState(165);
  const [weightKg, setWeightKg] = useState(65);
  const [activityFactor, setActivityFactor] = useState(1.375);

  // Tab 3: Food Swaps filter
  const [swapGoal, setSwapGoal] = useState<SwapGoal>('All');

  const carbKcal = carbs * 4;
  const proteinKcal = protein * 4;
  const fatKcal = fat * 9;
  const totalKcal = Math.max(1, carbKcal + proteinKcal + fatKcal);
  const totalKj = carbs * 17 + protein * 17 + fat * 37;

  const sugarPct = (freeSugars * 4 * 100) / totalKcal;
  const totalFatPct = (fatKcal * 100) / totalKcal;
  const satFatPct = (satFat * 9 * 100) / totalKcal;
  const proteinRda = Math.round(bodyWeight * 0.8 * 10) / 10;

  // Energy & BMI calculations
  const heightM = Math.max(0.5, heightCm / 100);
  const bmi = weightKg / (heightM * heightM);
  const bmiLabel =
    bmi < 18.5
      ? 'Underweight (<18.5)'
      : bmi < 25
      ? 'Normal Range (18.5–24.9)'
      : bmi < 30
      ? 'Overweight (25.0–29.9)'
      : 'Obesity Class (>=30.0)';

  const bmr = Math.round(
    10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161)
  );
  const tdee = Math.round(bmr * activityFactor);
  const modestDeficit = Math.max(1200, tdee - 450);
  const fluidMin = Math.round(weightKg * 30);
  const fluidMax = Math.round(weightKg * 35);

  const filteredSwaps = useMemo(
    () => (swapGoal === 'All' ? FOOD_SWAPS : FOOD_SWAPS.filter((s) => s.goal === swapGoal)),
    [swapGoal]
  );

  const applyPreset = (preset: 'who' | 'diabetes' | 'satiety') => {
    if (preset === 'who') {
      setCarbs(260);
      setProtein(75);
      setFat(60);
      setFreeSugars(25);
      setSatFat(18);
      setFibre(28);
    } else if (preset === 'diabetes') {
      setCarbs(190);
      setProtein(90);
      setFat(65);
      setFreeSugars(15);
      setSatFat(15);
      setFibre(32);
    } else {
      setCarbs(180);
      setProtein(110);
      setFat(55);
      setFreeSugars(15);
      setSatFat(14);
      setFibre(30);
    }
  };

  const applyTdeeToMacros = (targetKcal: number) => {
    const nextProtein = Math.round(weightKg * 1.1);
    const nextFat = Math.round((targetKcal * 0.28) / 9);
    const remainingKcal = Math.max(200, targetKcal - nextProtein * 4 - nextFat * 9);
    const nextCarbs = Math.round(remainingKcal / 4);
    setProtein(nextProtein);
    setFat(nextFat);
    setCarbs(nextCarbs);
    setBodyWeight(weightKg);
    setActiveTab('macros');
  };

  const resetDefaults = () => {
    setCarbs(240);
    setProtein(75);
    setFat(60);
    setFreeSugars(35);
    setSatFat(18);
    setFibre(28);
    setBodyWeight(65);
  };

  return (
    <div className="bg-[#FAFDFB] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DCE7DF] pb-6">
          <div>
            <p className="text-xs font-semibold text-[#2E7D4F] mb-1.5">Interactive Clinical Simulation Lab</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#15201B]">
              Nutrition Lab &amp; Clinical Calculators
            </h1>
          </div>
          {activeTab === 'macros' && (
            <button
              type="button"
              onClick={resetDefaults}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#1F5A37] bg-white border border-[#DCE7DF] rounded-xl hover:bg-[#ECF6EF] transition-colors cursor-pointer self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Baseline</span>
            </button>
          )}
        </div>

        {/* Interactive Tool Selector */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#ECF6EF] border border-[#DCE7DF] rounded-xl w-fit">
          {(
            [
              { id: 'macros', label: 'Macro & WHO Limits Lab' },
              { id: 'energy', label: 'BMI, BMR & Hydration Estimator' },
              { id: 'swaps', label: 'Clinical Food Swap Guide' },
            ] as { id: LabTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === t.id ? 'bg-white text-[#1F5A37] shadow-sm' : 'text-[#52635A] hover:text-[#15201B]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1: MACRO & WHO LAB */}
        {activeTab === 'macros' && (
          <div className="space-y-8">
            <div className="grid lg:grid-cols-12 gap-8 items-start">
              {/* Control Deck */}
              <div className="lg:col-span-5 bg-white border border-[#DCE7DF] rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-semibold text-[#15201B]">
                    Daily Intake &amp; Body Weight
                  </h2>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyPreset('who')}
                      className="px-2.5 py-1 text-[11px] font-semibold bg-[#ECF6EF] text-[#1F5A37] rounded-md hover:bg-[#DCEFE2] cursor-pointer"
                    >
                      WHO
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset('diabetes')}
                      className="px-2.5 py-1 text-[11px] font-semibold bg-[#ECF6EF] text-[#1F5A37] rounded-md hover:bg-[#DCEFE2] cursor-pointer"
                    >
                      Diabetes
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset('satiety')}
                      className="px-2.5 py-1 text-[11px] font-semibold bg-[#ECF6EF] text-[#1F5A37] rounded-md hover:bg-[#DCEFE2] cursor-pointer"
                    >
                      Satiety
                    </button>
                  </div>
                </div>

                {[
                  { label: 'Carbohydrate', val: carbs, set: setCarbs, min: 0, max: 450, unit: 'g' },
                  { label: 'Protein', val: protein, set: setProtein, min: 0, max: 220, unit: 'g' },
                  { label: 'Total Fat', val: fat, set: setFat, min: 0, max: 160, unit: 'g' },
                  { label: 'Free Sugars (subset of carbs)', val: freeSugars, set: setFreeSugars, min: 0, max: 140, unit: 'g' },
                  { label: 'Saturated Fat (subset of fat)', val: satFat, set: setSatFat, min: 0, max: 80, unit: 'g' },
                  { label: 'Naturally Occurring Fibre', val: fibre, set: setFibre, min: 0, max: 60, unit: 'g' },
                  { label: 'Adult Body Weight (for RDA)', val: bodyWeight, set: setBodyWeight, min: 40, max: 140, unit: 'kg' },
                ].map((item) => (
                  <label key={item.label} className="block space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-[#15201B]">{item.label}</span>
                      <span className="font-mono tabular-nums text-[#1F5A37] font-semibold">
                        {item.val} {item.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={item.min}
                      max={item.max}
                      value={item.val}
                      onChange={(e) => item.set(Number(e.target.value))}
                      className="w-full accent-[#2E7D4F] cursor-pointer"
                    />
                  </label>
                ))}
              </div>

              {/* Interactive Stage */}
              <div className="lg:col-span-7 space-y-6">
                <div className="bg-white border border-[#DCE7DF] rounded-2xl p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-4 pb-5 border-b border-[#ECF2EE]">
                    <div>
                      <span className="text-xs font-medium text-[#52635A]">Total Calculated Food Energy</span>
                      <div className="font-mono text-3xl sm:text-4xl font-semibold text-[#15201B] tabular-nums mt-1">
                        {totalKcal.toLocaleString()} kcal{' '}
                        <span className="text-base font-normal text-[#52635A]">
                          ({totalKj.toLocaleString()} kJ)
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-[#52635A]">Adult Protein RDA (0.8 g/kg)</span>
                      <div className="font-mono text-lg font-semibold text-[#2E7D4F] tabular-nums">
                        {proteinRda} g/day
                      </div>
                    </div>
                  </div>

                  {/* Energy Distribution Bar */}
                  <div className="mt-5">
                    <div className="text-xs font-medium text-[#52635A] mb-2">
                      Macronutrient Energy Split (4 / 4 / 9 kcal per gram)
                    </div>
                    <div className="h-4 w-full rounded-full overflow-hidden flex bg-[#ECF2EE]">
                      <motion.div
                        className="bg-[#2E7D4F] h-full"
                        style={{ width: `${(carbKcal / totalKcal) * 100}%` }}
                        transition={{ duration: 0.2 }}
                      />
                      <motion.div
                        className="bg-[#56B87A] h-full"
                        style={{ width: `${(proteinKcal / totalKcal) * 100}%` }}
                        transition={{ duration: 0.2 }}
                      />
                      <motion.div
                        className="bg-[#143322] h-full"
                        style={{ width: `${(fatKcal / totalKcal) * 100}%` }}
                        transition={{ duration: 0.2 }}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-3 mt-3 text-xs font-mono tabular-nums">
                      <div>
                        <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#2E7D4F] mr-1.5" />
                        Carbs: {carbKcal} kcal ({Math.round((carbKcal / totalKcal) * 100)}%)
                      </div>
                      <div>
                        <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#56B87A] mr-1.5" />
                        Protein: {proteinKcal} kcal ({Math.round((proteinKcal / totalKcal) * 100)}%)
                      </div>
                      <div>
                        <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#143322] mr-1.5" />
                        Fat: {fatKcal} kcal ({Math.round((fatKcal / totalKcal) * 100)}%)
                      </div>
                    </div>
                  </div>

                  {/* Dual-coded WHO Threshold Cards */}
                  <div className="grid sm:grid-cols-2 gap-4 mt-6">
                    <div className="p-4 rounded-xl border border-[#DCE7DF] bg-[#F8FBF9]">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold text-[#15201B]">Free Sugars (&lt;10% WHO)</span>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            sugarPct <= 10 ? 'text-[#1F5A37]' : 'text-[#B42318]'
                          }`}
                        >
                          {sugarPct <= 10 ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          )}
                          {sugarPct <= 5 ? 'OPTIMAL (<5%)' : sugarPct <= 10 ? 'WITHIN LIMIT' : 'ABOVE LIMIT'}
                        </span>
                      </div>
                      <div className="font-mono text-xl font-semibold tabular-nums text-[#15201B]">
                        {sugarPct.toFixed(1)}% of energy
                      </div>
                      <p className="text-xs text-[#52635A] mt-1">
                        WHO target: &lt;10% (&le;{Math.round((totalKcal * 0.1) / 4)} g) · &lt;5% optimal
                      </p>
                    </div>

                    <div className="p-4 rounded-xl border border-[#DCE7DF] bg-[#F8FBF9]">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold text-[#15201B]">Saturated Fat (&le;10% WHO)</span>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            satFatPct <= 10 ? 'text-[#1F5A37]' : 'text-[#B42318]'
                          }`}
                        >
                          {satFatPct <= 10 ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          )}
                          {satFatPct <= 10 ? 'WITHIN LIMIT' : 'ABOVE LIMIT'}
                        </span>
                      </div>
                      <div className="font-mono text-xl font-semibold tabular-nums text-[#15201B]">
                        {satFatPct.toFixed(1)}% of energy
                      </div>
                      <p className="text-xs text-[#52635A] mt-1">
                        Total fat is {totalFatPct.toFixed(1)}% (WHO adult limit &le;30%)
                      </p>
                    </div>

                    <div className="p-4 rounded-xl border border-[#DCE7DF] bg-[#F8FBF9]">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold text-[#15201B]">Dietary Fibre (&ge;25 g)</span>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            fibre >= 25 ? 'text-[#1F5A37]' : 'text-[#B45309]'
                          }`}
                        >
                          {fibre >= 25 ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          )}
                          {fibre >= 25 ? 'TARGET MET' : 'BELOW TARGET'}
                        </span>
                      </div>
                      <div className="font-mono text-xl font-semibold tabular-nums text-[#15201B]">
                        {fibre} g / day
                      </div>
                      <p className="text-xs text-[#52635A] mt-1">WHO recommends &ge;25 g/day for ages 10+</p>
                    </div>

                    <div className="p-4 rounded-xl border border-[#DCE7DF] bg-[#F8FBF9]">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold text-[#15201B]">Protein vs Adult RDA</span>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            protein >= proteinRda ? 'text-[#1F5A37]' : 'text-[#B45309]'
                          }`}
                        >
                          {protein >= proteinRda ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          )}
                          {protein >= proteinRda ? 'MEETS RDA' : 'BELOW RDA'}
                        </span>
                      </div>
                      <div className="font-mono text-xl font-semibold tabular-nums text-[#15201B]">
                        {protein} g vs {proteinRda} g
                      </div>
                      <p className="text-xs text-[#52635A] mt-1">Calculated at 0.8 g/kg for {bodyWeight} kg</p>
                    </div>
                  </div>
                </div>

                {/* PES Statement Builder */}
                <div className="bg-white border border-[#DCE7DF] rounded-2xl p-6 space-y-4">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#15201B]">
                      Module 5: Interactive PES Statement Composer
                    </h2>
                    <p className="text-xs text-[#52635A] mt-0.5">
                      Practice linking a nutrition Problem (P) to its Etiology (E) and Signs/Symptoms (S). Educational
                      exercise only—not a medical diagnosis.
                    </p>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <label className="text-xs font-medium text-[#15201B] space-y-1">
                      <span>P — Problem</span>
                      <input
                        type="text"
                        value={pesProblem}
                        onChange={(e) => setPesProblem(e.target.value)}
                        className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm focus:outline-2 focus:outline-[#2E7D4F]"
                      />
                    </label>
                    <label className="text-xs font-medium text-[#15201B] space-y-1">
                      <span>E — Related to (Etiology)</span>
                      <input
                        type="text"
                        value={pesEtiology}
                        onChange={(e) => setPesEtiology(e.target.value)}
                        className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm focus:outline-2 focus:outline-[#2E7D4F]"
                      />
                    </label>
                    <label className="text-xs font-medium text-[#15201B] space-y-1">
                      <span>S — As evidenced by (Signs)</span>
                      <input
                        type="text"
                        value={pesSigns}
                        onChange={(e) => setPesSigns(e.target.value)}
                        className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm focus:outline-2 focus:outline-[#2E7D4F]"
                      />
                    </label>
                  </div>
                  <div className="bg-[#ECF6EF] border border-[#C8E0CF] rounded-xl p-4 text-sm text-[#15201B]">
                    <span className="font-semibold text-[#1F5A37]">Draft PES Statement: </span>
                    “{pesProblem || '...'} <span className="font-semibold">related to</span> {pesEtiology || '...'}{' '}
                    <span className="font-semibold">as evidenced by</span> {pesSigns || '...'}.”
                  </div>
                </div>
              </div>
            </div>

            {/* Fatty Acid Composition Chart */}
            <div className="bg-white border border-[#DCE7DF] rounded-2xl p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#15201B]">
                    Fatty Acid Mix of Common Fats &amp; Oils (% of Fatty Acids)
                  </h2>
                  <p className="text-xs text-[#52635A] mt-1">
                    Approximate values rounded from USDA FoodData Central (Module 3).
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-[#15201B]" /> Saturated
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-[#2E7D4F]" /> Monounsaturated
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-[#A6D6B7]" /> Polyunsaturated
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                {OIL_FATTY_ACIDS.map((oil) => (
                  <div key={oil.name} className="grid sm:grid-cols-12 items-center gap-3">
                    <div className="sm:col-span-3 text-sm font-medium text-[#15201B]">{oil.name}</div>
                    <div className="sm:col-span-9 h-7 rounded-lg overflow-hidden flex text-[11px] font-mono tabular-nums font-semibold">
                      <div
                        className="bg-[#15201B] text-white flex items-center justify-center"
                        style={{ width: `${oil.sat}%` }}
                      >
                        {oil.sat >= 10 ? `${oil.sat}%` : ''}
                      </div>
                      <div
                        className="bg-[#2E7D4F] text-white flex items-center justify-center"
                        style={{ width: `${oil.mufa}%` }}
                      >
                        {oil.mufa >= 10 ? `${oil.mufa}%` : ''}
                      </div>
                      <div
                        className="bg-[#A6D6B7] text-[#15201B] flex items-center justify-center"
                        style={{ width: `${oil.pufa}%` }}
                      >
                        {oil.pufa >= 10 ? `${oil.pufa}%` : ''}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: BMI, BMR, TDEE & HYDRATION ESTIMATOR */}
        {activeTab === 'energy' && (
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 bg-white border border-[#DCE7DF] rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#15201B]">
                Anthropometry &amp; Activity Inputs
              </h2>

              <div className="grid grid-cols-2 gap-2 p-1 bg-[#ECF6EF] rounded-xl border border-[#DCE7DF]">
                {(['female', 'male'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSex(s)}
                    className={`py-2 text-xs font-semibold rounded-lg capitalize cursor-pointer ${
                      sex === s ? 'bg-white text-[#1F5A37] shadow-sm' : 'text-[#52635A]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-3">
                <label className="text-xs font-semibold text-[#15201B] space-y-1">
                  <span>Age (yrs)</span>
                  <input
                    type="number"
                    min={15}
                    max={95}
                    value={age}
                    onChange={(e) => setAge(Math.max(15, Number(e.target.value)))}
                    className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm font-mono tabular-nums"
                  />
                </label>
                <label className="text-xs font-semibold text-[#15201B] space-y-1">
                  <span>Height (cm)</span>
                  <input
                    type="number"
                    min={120}
                    max={220}
                    value={heightCm}
                    onChange={(e) => setHeightCm(Math.max(120, Number(e.target.value)))}
                    className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm font-mono tabular-nums"
                  />
                </label>
                <label className="text-xs font-semibold text-[#15201B] space-y-1">
                  <span>Weight (kg)</span>
                  <input
                    type="number"
                    min={35}
                    max={200}
                    value={weightKg}
                    onChange={(e) => setWeightKg(Math.max(35, Number(e.target.value)))}
                    className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm font-mono tabular-nums"
                  />
                </label>
              </div>

              <label className="block text-xs font-semibold text-[#15201B] space-y-1.5">
                <span>Daily Physical Activity Level</span>
                <select
                  value={activityFactor}
                  onChange={(e) => setActivityFactor(Number(e.target.value))}
                  className="w-full px-3 py-2.5 border border-[#C8D8CD] rounded-xl text-sm bg-white"
                >
                  <option value={1.2}>Sedentary (desk work, little exercise · 1.2)</option>
                  <option value={1.375}>Lightly Active (1–3 days/week · 1.375)</option>
                  <option value={1.55}>Moderately Active (3–5 days/week · 1.55)</option>
                  <option value={1.725}>Very Active (6–7 days/week · 1.725)</option>
                </select>
              </label>

              <p className="text-[11px] text-[#52635A] leading-relaxed">
                Uses the Mifflin-St Jeor equation for resting metabolic rate. Remember from Module 1: BMI and predictive
                equations are screening tools and must always be interpreted alongside clinical context.
              </p>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="bg-white border border-[#DCE7DF] rounded-2xl p-5">
                  <div className="text-xs text-[#52635A]">Body Mass Index (BMI)</div>
                  <div className="font-mono text-3xl font-semibold text-[#15201B] tabular-nums mt-1">
                    {bmi.toFixed(1)} <span className="text-sm font-normal text-[#52635A]">kg/m²</span>
                  </div>
                  <div className="text-xs font-semibold text-[#1F5A37] mt-1">{bmiLabel}</div>
                </div>

                <div className="bg-white border border-[#DCE7DF] rounded-2xl p-5">
                  <div className="flex items-center gap-1.5 text-xs text-[#52635A]">
                    <Droplets className="w-3.5 h-3.5 text-[#2E7D4F]" />
                    <span>Daily Fluid Estimate (30–35 mL/kg)</span>
                  </div>
                  <div className="font-mono text-3xl font-semibold text-[#15201B] tabular-nums mt-1">
                    {(fluidMin / 1000).toFixed(1)}–{(fluidMax / 1000).toFixed(1)} L
                  </div>
                  <div className="text-xs text-[#52635A] mt-1 font-mono tabular-nums">
                    {fluidMin.toLocaleString()}–{fluidMax.toLocaleString()} mL/day
                  </div>
                </div>

                <div className="bg-white border border-[#DCE7DF] rounded-2xl p-5">
                  <div className="text-xs text-[#52635A]">Basal Metabolic Rate (BMR)</div>
                  <div className="font-mono text-2xl font-semibold text-[#15201B] tabular-nums mt-1">
                    {bmr.toLocaleString()} kcal/day
                  </div>
                  <div className="text-xs text-[#52635A] mt-1">Resting energy at complete rest</div>
                </div>

                <div className="bg-[#ECF6EF] border border-[#BBD4C3] rounded-2xl p-5">
                  <div className="text-xs font-semibold text-[#1F5A37]">Maintenance Energy (TDEE)</div>
                  <div className="font-mono text-2xl font-semibold text-[#15201B] tabular-nums mt-1">
                    {tdee.toLocaleString()} kcal/day
                  </div>
                  <div className="text-xs text-[#1F5A37] mt-1 font-mono tabular-nums">
                    Modest weight-loss guide: ~{modestDeficit.toLocaleString()} kcal/day
                  </div>
                </div>
              </div>

              <div className="bg-white border border-[#DCE7DF] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#15201B]">
                    Send Estimated Targets to Macro Lab
                  </h3>
                  <p className="text-xs text-[#52635A] mt-0.5">
                    Auto-populate protein, fat, and carbohydrate grams based on your selected energy target.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => applyTdeeToMacros(tdee)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2E7D4F] text-white text-xs font-semibold rounded-xl hover:bg-[#1F5A37] cursor-pointer"
                  >
                    <span>Apply Maintenance ({tdee} kcal)</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTdeeToMacros(modestDeficit)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#ECF6EF] text-[#1F5A37] text-xs font-semibold rounded-xl hover:bg-[#DCEFE2] cursor-pointer"
                  >
                    <span>Apply Modest Deficit ({modestDeficit} kcal)</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CLINICAL FOOD SWAP GUIDE */}
        {activeTab === 'swaps' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-[#52635A] max-w-2xl">
                Practical, culturally familiar everyday swaps supporting WHO healthy-diet principles across clinical
                tracks.
              </p>
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#ECF6EF] border border-[#DCE7DF] rounded-xl">
                {(['All', 'Diabetes', 'Heart', 'Weight', 'Gut'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setSwapGoal(g)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                      swapGoal === g ? 'bg-white text-[#1F5A37] shadow-sm' : 'text-[#52635A] hover:text-[#15201B]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              {filteredSwaps.map((item, idx) => (
                <div key={idx} className="bg-white border border-[#DCE7DF] rounded-2xl p-6 space-y-3">
                  <div className="text-xs font-semibold text-[#2E7D4F]">{item.goal} Clinical Focus</div>
                  <div className="grid sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-[#FFF6F5] border border-[#F5D3CF]">
                      <div className="font-semibold text-[#B42318] mb-1">Instead of</div>
                      <div className="text-[#15201B] leading-relaxed">{item.usual}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#ECF6EF] border border-[#BBD4C3]">
                      <div className="font-semibold text-[#1F5A37] mb-1">Try swapping to</div>
                      <div className="text-[#15201B] leading-relaxed">{item.swap}</div>
                    </div>
                  </div>
                  <p className="text-xs text-[#52635A] leading-relaxed">{item.benefit}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
