import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Coffee,
  Gift,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Tag,
} from 'lucide-react';
import { ElephantMascot } from './components/ElephantMascot';

type Step = 1 | 2 | 3 | 4;
type PhoneTab = 'amenities' | 'daily-food';
type StayDay = 1 | 2 | 3;
type DayMode = 'normal' | 'rainy' | 'festival';
type HotelSize = 30 | 45 | 80;

const AMENITY_ITEMS = [
  { id: 'toothbrush', title: 'งดแปรงสีฟัน & ยาสีฟัน', sub: 'Bring your own', discount: 15 },
  { id: 'slippers', title: 'งดรองเท้าแตะใช้ครั้งเดียว', sub: 'No disposable slippers', discount: 20 },
  { id: 'showercap', title: 'งดหมวกคลุมผม & คอตตอนบัด', sub: 'Skip plastic kit', discount: 10 },
  { id: 'bottle', title: 'ใช้ขวดแก้วเติมน้ำแทนพลาสติก', sub: 'Refillable glass bottle', discount: 15 },
] as const;

const BREAKFAST_OPTIONS = [
  {
    id: 'khao-soi',
    title: 'ข้าวซอยไก่เชียงใหม่',
    sub: 'Northern Khao Soi',
    tag: 'Made-to-Order',
    category: 'main',
    image: '/food/khao-soi.jpg',
  },
  {
    id: 'eggs',
    title: 'ไข่กระทะ & ครัวซองต์',
    sub: 'Pan Eggs & Croissant',
    tag: 'ทำสดจานต่อจาน',
    category: 'main',
    image: '/food/pan-eggs.jpg',
  },
  {
    id: 'fruit',
    title: 'ผลไม้เชียงใหม่โยเกิร์ต',
    sub: 'Seasonal Fruit Bowl',
    tag: 'ผลไม้สะเมิงสด',
    category: 'light',
    image: '/food/fruit-yogurt.jpg',
  },
  {
    id: 'skip',
    title: 'กาแฟอย่างเดียว (งดบุฟเฟต์)',
    sub: 'Chiang Mai Coffee Only',
    tag: 'Zero Buffet',
    category: 'light',
    image: '/food/drip-coffee.jpg',
  },
] as const;

const ELEPHANT_FOODS = [
  { id: 'banana', title: 'กล้วยสะเมิง', xp: 45 },
  { id: 'sugarcane', title: 'อ้อยเชียงใหม่', xp: 60 },
  { id: 'watermelon', title: 'แตงโมเหนือ', xp: 75 },
] as const;

const LOCAL_REWARDS = [
  {
    id: 'keychain',
    title: 'พวงกุญแจช้างไม้แกะสลักเชียงใหม่ (Final)',
    sub: 'Hand-Carved Local Woodcraft · Zero Plastic Souvenir',
    costPoints: 200,
    isFinal: true,
    icon: Award,
  },
  {
    id: 'coffee',
    title: 'กาแฟดริปเชียงใหม่ฟรี 1 แก้ว',
    sub: 'Local Chiang Mai Café · ~฿20 COGS',
    costPoints: 100,
    isFinal: false,
    icon: Coffee,
  },
  {
    id: 'direct',
    title: 'ส่วนลดจองตรงรอบหน้า 10%',
    sub: 'Direct Repeat Stay · Lower OTA Fee',
    costPoints: 160,
    isFinal: false,
    icon: Gift,
  },
] as const;

const DAY_MODES: Record<DayMode, { label: string; factor: number }> = {
  normal: { label: 'วันปกติ', factor: 1.0 },
  rainy: { label: 'วันฝนตก (-22%)', factor: 0.78 },
  festival: { label: 'ยี่เป็ง (+42%)', factor: 1.42 },
};

export default function App() {
  const [step, setStep] = useState<Step>(1);

  // Step 1: Split Pre-Stay (Amenities -> Instant Discount) + In-Stay (Day-by-Day Food -> Feed Elephant)
  const [phoneTab, setPhoneTab] = useState<PhoneTab>('amenities');
  const [skippedAmenities, setSkippedAmenities] = useState<string[]>([
    'toothbrush',
    'slippers',
    'bottle',
  ]);
  const [activeDay, setActiveDay] = useState<StayDay>(1);
  const [foodCategory, setFoodCategory] = useState<'all' | 'main' | 'light'>('all');
  const [dailyMeals, setDailyMeals] = useState<Record<StayDay, Record<string, number>>>({
    1: { 'khao-soi': 1, fruit: 1 },
    2: { eggs: 1, fruit: 1 },
    3: { skip: 1 },
  });
  const [guestSubmitted, setGuestSubmitted] = useState<boolean>(false);

  // Step 2: Nong PorDee Elephant Companion (Daily Streak -> Wooden Elephant Keychain)
  const [stayDayStreak, setStayDayStreak] = useState<number>(2);
  const [elephantXp, setElephantXp] = useState<number>(85);
  const [elephantPoints, setElephantPoints] = useState<number>(140);
  const [feedTokens, setFeedTokens] = useState<number>(2);
  const [happy, setHappy] = useState<boolean>(false);
  const [lastXp, setLastXp] = useState<number | null>(null);
  const [redeemedId, setRedeemedId] = useState<string | null>(null);

  // Step 3: Hotel Kitchen & LINE
  const [dayMode, setDayMode] = useState<DayMode>('festival');
  const [chefApproved, setChefApproved] = useState<boolean>(false);
  const [leftoverKg, setLeftoverKg] = useState<string>('1.6');
  const [calibrated, setCalibrated] = useState<boolean>(false);

  // Step 4: Business Model & 14-Day Pilot
  const [hotelSize, setHotelSize] = useState<HotelSize>(45);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') setStep((s) => (s < 4 ? ((s + 1) as Step) : s));
      if (e.key === 'ArrowLeft') setStep((s) => (s > 1 ? ((s - 1) as Step) : s));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const instantAmenityDiscount = useMemo(() => {
    return AMENITY_ITEMS.filter((item) => skippedAmenities.includes(item.id)).reduce(
      (sum, item) => sum + item.discount,
      0
    );
  }, [skippedAmenities]);

  const elephantLevel: 1 | 2 | 3 = elephantXp >= 200 ? 3 : elephantXp >= 100 ? 2 : 1;
  const levelLabel =
    elephantLevel === 1
      ? 'Lv.1 ลูกช้างพอดี'
      : elephantLevel === 2
        ? 'Lv.2 ช้างน้อยลายล้านนา'
        : 'Lv.3 โตเต็มวัย · ปลดล็อกพวงกุญแจช้างไม้!';

  function toggleAmenity(id: string) {
    setSkippedAmenities((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function adjustDailyDish(id: string, delta: number) {
    setDailyMeals((prev) => {
      const current = { ...prev[activeDay] };
      if (id === 'skip' && delta > 0) {
        return { ...prev, [activeDay]: { skip: 1 } };
      }
      if (id !== 'skip' && delta > 0) {
        delete current.skip;
      }
      const nextQty = Math.max(0, Math.min(3, (current[id] ?? 0) + delta));
      if (nextQty === 0) {
        delete current[id];
      } else {
        current[id] = nextQty;
      }
      return { ...prev, [activeDay]: current };
    });
  }

  function handleConfirmAmenities() {
    setPhoneTab('daily-food');
  }

  function handleConfirmDailyFood() {
    setGuestSubmitted(true);
    setFeedTokens((t) => Math.max(t, 2));
    setElephantPoints((p) => p + 35);
    setStep(2);
  }

  function handleFeed(xpGain: number) {
    if (feedTokens <= 0) return;
    setFeedTokens((t) => t - 1);
    setElephantXp((x) => Math.min(220, x + xpGain));
    setElephantPoints((p) => p + xpGain);
    setLastXp(xpGain);
    setHappy(true);
    window.setTimeout(() => setHappy(false), 850);
  }

  function handleSimulateNextDay() {
    setStayDayStreak((d) => d + 1);
    setFeedTokens((t) => t + 2);
    setElephantXp((x) => Math.min(220, x + 70));
    setElephantPoints((p) => p + 70);
    setLastXp(70);
    setHappy(true);
    window.setTimeout(() => setHappy(false), 850);
  }

  function handleRedeem(id: string, cost: number) {
    if (elephantPoints < cost) return;
    setElephantPoints((p) => p - cost);
    setRedeemedId(id);
  }

  function handleResetDemo() {
    setStep(1);
    setPhoneTab('amenities');
    setSkippedAmenities(['toothbrush', 'slippers', 'bottle']);
    setActiveDay(1);
    setFoodCategory('all');
    setDailyMeals({ 1: { 'khao-soi': 1, fruit: 1 }, 2: { eggs: 1, fruit: 1 }, 3: { skip: 1 } });
    setGuestSubmitted(false);
    setStayDayStreak(2);
    setElephantXp(85);
    setElephantPoints(140);
    setFeedTokens(2);
    setRedeemedId(null);
    setDayMode('festival');
    setChefApproved(false);
    setLeftoverKg('1.6');
    setCalibrated(false);
    setHotelSize(45);
  }

  const kitchenMetrics = useMemo(() => {
    const f = DAY_MODES[dayMode].factor;
    const cal = calibrated ? 0.93 : 1.0;
    const guestBonus = guestSubmitted ? 1 : 0;
    const skipBonus = (dailyMeals[activeDay].skip ?? 0) > 0 ? 0.6 : 0;
    const baselinePrepKg = Math.round(32 * f * 10) / 10;
    const pordeePrepKg = Math.max(
      14,
      Math.round((22.6 * f * cal - guestBonus * 0.4 - skipBonus) * 10) / 10
    );
    const avoidedPrepKg = Math.max(0, Math.round((baselinePrepKg - pordeePrepKg) * 10) / 10);
    const plasticBaseline = 180;
    const plasticSkipped = 56 + skippedAmenities.length * 2;
    const estDailyThb = Math.round(avoidedPrepKg * 135 + plasticSkipped * 13);

    return {
      baselinePrepKg,
      pordeePrepKg,
      avoidedPrepKg,
      plasticBaseline,
      plasticSkipped,
      estDailyThb,
    };
  }, [dayMode, calibrated, guestSubmitted, dailyMeals, activeDay, skippedAmenities]);

  const businessMetrics = useMemo(() => {
    const scale = hotelSize / 45;
    const annualPrepTons = (2.7 * scale).toFixed(1);
    const monthlySavingsThb = Math.round(24500 * scale);
    const localRewardPoolThb = Math.round(4500 * scale);
    const saasFeeThb = hotelSize === 30 ? 690 : hotelSize === 45 ? 990 : 1490;
    const netScenarioThb = monthlySavingsThb - localRewardPoolThb - saasFeeThb;
    return { annualPrepTons, monthlySavingsThb, localRewardPoolThb, saasFeeThb, netScenarioThb };
  }, [hotelSize]);

  const isDark = step === 3;
  const activeDishMap = dailyMeals[activeDay];
  const activeDishCount = Object.values(activeDishMap).reduce((sum, n) => sum + n, 0);
  const visibleBreakfasts =
    foodCategory === 'all'
      ? BREAKFAST_OPTIONS
      : BREAKFAST_OPTIONS.filter((b) => b.category === foodCategory);

  return (
    <div className={`pitch-shell ${isDark ? 'is-dark' : ''}`}>
      <header className="pitch-header">
        <div className="brand">
          <div className="brand-avatar">
            <img src="/mascot/nong-pordee-baby.png" alt="น้องพอดี" />
          </div>
          <div>
            <h1 className="brand-name">พอดี · PorDee Hotel</h1>
            <p className="brand-meta">Team 007 — Nexus · Track C03</p>
          </div>
        </div>

        <nav className="stepper" aria-label="Pitch Steps">
          {(
            [
              [1, 'Amenities & อาหารรายวัน'],
              [2, 'เลี้ยงน้องพอดี & ช้างไม้'],
              [3, 'ครัว & LINE OA'],
              [4, 'C03 & 14-Day Pilot'],
            ] as const
          ).map(([num, label]) => (
            <button
              key={num}
              type="button"
              className={`step-btn ${step === num ? 'active' : ''}`}
              onClick={() => setStep(num)}
            >
              <span className="step-num">{num}</span>
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="stage">
        {/* ==================== STEP 1: PRE-BOOKING AMENITIES + DAY-BY-DAY FOOD ==================== */}
        {step === 1 && (
          <div className="split-hero">
            <div>
              <h2 className="hero-h2">
                ก่อนจองติ๊กงดของใช้
                <br />
                เข้าพักเลือกอาหารวันต่อวัน
              </h2>
              <p className="hero-sub">
                ออกแบบตามพฤติกรรมแขกจริง — <strong>ก่อนเข้าพัก</strong> ติ๊กงดพลาสติกรับส่วนลดทันที ·{' '}
                <strong>ระหว่างเข้าพัก (พักหลายคืน)</strong> ค่อยแตะเลือกอาหารเช้าวันต่อวัน ป้อนน้องพอดีทุกคืน
              </p>

              <div className="fact-strip">
                <div className="fact-big num">66.89%</div>
                <p className="fact-quote">
                  <strong>ขยะอาหาร (38.76%) + พลาสติก (28.13%)</strong> คือขยะหลักของโรงแรมเชียงใหม่
                  <br />
                  “Zero Waste should start from data and better decisions — not from the waste bin.”
                </p>
              </div>

              <div className="chip-row">
                <span className="soft-chip">ติ๊ก Amenities = ส่วนลดทันที</span>
                <span className="soft-chip">เลือกอาหารรายวัน (Long-Stay Friendly)</span>
                <span className="soft-chip">ไม่ต้องโหลดแอป</span>
              </div>
            </div>

            <div className="duo-phone">
              <div className="duo-phone-body">
                {/* 2-Phase Switcher inside Phone */}
                <div className="phone-tab-bar">
                  <button
                    type="button"
                    className={`phone-tab ${phoneTab === 'amenities' ? 'active' : ''}`}
                    onClick={() => setPhoneTab('amenities')}
                  >
                    1. ก่อนเข้าพัก (Amenities)
                  </button>
                  <button
                    type="button"
                    className={`phone-tab ${phoneTab === 'daily-food' ? 'active' : ''}`}
                    onClick={() => setPhoneTab('daily-food')}
                  >
                    2. อาหารวันต่อวัน (In-Stay)
                  </button>
                </div>

                {phoneTab === 'amenities' ? (
                  <>
                    <div className="mascot-bubble-row">
                      <img
                        className="mascot-mini"
                        src="/mascot/nong-pordee-baby.png"
                        alt="น้องพอดีทักทาย"
                      />
                      <div className="speech-bubble">
                        งดของใช้พลาสติกในห้องพักไหมครับ?
                        <small>ติ๊กงดของที่ไม่ใช้ รับส่วนลดค่าห้อง / เครื่องดื่มทันที!</small>
                      </div>
                    </div>

                    <div className="amenity-list">
                      {AMENITY_ITEMS.map((item) => {
                        const checked = skippedAmenities.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            className={`duo-tile amenity-row ${checked ? 'active' : ''}`}
                            onClick={() => toggleAmenity(item.id)}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                              <div>
                                <div className="tile-title">{item.title}</div>
                                <div className="tile-sub">{item.sub}</div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span className="discount-tag num">-฿{item.discount}</span>
                                <CheckCircle2 size={20} color={checked ? '#46a302' : '#c7bfb0'} />
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="instant-discount-bar">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800 }}>
                        <Tag size={17} />
                        ส่วนลดทันทีจากการติ๊ก Amenities
                      </div>
                      <div className="num" style={{ fontSize: 20, fontWeight: 900 }}>
                        -฿{instantAmenityDiscount}
                      </div>
                    </div>

                    <button
                      type="button"
                      className="duo-btn green"
                      style={{ width: '100%' }}
                      onClick={handleConfirmAmenities}
                    >
                      รับส่วนลด ฿{instantAmenityDiscount} &amp; ดูเลือกอาหารวันต่อวัน
                      <ArrowRight size={18} />
                    </button>
                  </>
                ) : (
                  <>
                    <div className="mascot-bubble-row">
                      <img
                        className="mascot-mini"
                        src="/mascot/nong-pordee-happy.png"
                        alt="น้องพอดีพร้อมทาน"
                      />
                      <div className="speech-bubble">
                        พรุ่งนี้เช้า (วันที่ {activeDay}) ทานอะไรดีครับ?
                        <small>เลือกวันต่อวันสำหรับแขกพักหลายคืน · สะสมสตรีคเลี้ยงน้องช้าง!</small>
                      </div>
                    </div>

                    {/* Day-by-Day Long Stay Switcher + KhaiDee Category Filter */}
                    <div className="day-pill-row">
                      {([1, 2, 3] as StayDay[]).map((d) => (
                        <button
                          key={d}
                          type="button"
                          className={`day-pill ${activeDay === d ? 'active' : ''}`}
                          onClick={() => setActiveDay(d)}
                        >
                          Day {d}
                        </button>
                      ))}
                    </div>

                    <div className="kd-cats">
                      {(
                        [
                          ['all', 'ทั้งหมด'],
                          ['main', 'จานหลักทำสด'],
                          ['light', 'เบาๆ & กาแฟ'],
                        ] as const
                      ).map(([cat, label]) => (
                        <button
                          key={cat}
                          type="button"
                          className={`kd-cat ${foodCategory === cat ? 'active' : ''}`}
                          onClick={() => setFoodCategory(cat)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    {/* KhaiDee-Style Photo Food Grid */}
                    <div className="kd-grid">
                      {visibleBreakfasts.map((opt) => {
                        const qty = activeDishMap[opt.id] ?? 0;
                        return (
                          <div
                            key={opt.id}
                            className={`kd-tile ${qty > 0 ? 'active' : ''}`}
                          >
                            <div
                              className="kd-art"
                              onClick={() => adjustDailyDish(opt.id, 1)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') adjustDailyDish(opt.id, 1);
                              }}
                            >
                              <img src={opt.image} alt={opt.title} />
                              {qty > 0 && <span className="kd-badge num">{qty}</span>}
                            </div>
                            <div className="kd-body">
                              <div className="kd-th">{opt.title}</div>
                              <div className="kd-en">{opt.sub}</div>
                              <div className="kd-foot">
                                <span className="kd-tag">{opt.tag}</span>
                                {qty > 0 ? (
                                  <div className="kd-stepper">
                                    <button
                                      type="button"
                                      className="kd-step-btn"
                                      aria-label={`ลด ${opt.title}`}
                                      onClick={() => adjustDailyDish(opt.id, -1)}
                                    >
                                      −
                                    </button>
                                    <span className="num" style={{ fontSize: 12, fontWeight: 800 }}>
                                      {qty}
                                    </span>
                                    <button
                                      type="button"
                                      className="kd-step-btn plus"
                                      aria-label={`เพิ่ม ${opt.title}`}
                                      onClick={() => adjustDailyDish(opt.id, 1)}
                                    >
                                      +
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    className="kd-add"
                                    aria-label={`เลือก ${opt.title}`}
                                    onClick={() => adjustDailyDish(opt.id, 1)}
                                  >
                                    +
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* KhaiDee-Style Sticky Summary Tray Bar */}
                    <div className="kd-bar">
                      <div>
                        <div className="kd-bar-meta">Day {activeDay} · ข้าวเช้าพอดีอิ่ม</div>
                        <div className="kd-bar-count num">
                          {activeDishCount > 0 ? `${activeDishCount} เมนูที่เลือก` : 'ยังไม่ได้เลือกเมนู'}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="duo-btn green"
                        style={{ padding: '10px 14px', fontSize: 13.5 }}
                        disabled={activeDishCount === 0}
                        onClick={handleConfirmDailyFood}
                      >
                        ส่งครัว &amp; ป้อนช้าง
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== STEP 2: NONG PORDEE ELEPHANT & WOODEN KEYCHAIN ==================== */}
        {step === 2 && (
          <div className="split-balanced">
            <div className="mascot-column">
              <h2 className="hero-h2" style={{ textAlign: 'center', marginBottom: 10 }}>
                เลี้ยง “น้องพอดี” รายวัน &amp; ข้ามทริป
              </h2>

              <div className="mascot-meta-row">
                <span className="level-badge">{levelLabel}</span>
                <span className="trip-badge num">
                  สตรีควันที่ {stayDayStreak} · อาหารเหลือ {feedTokens} ชุด
                </span>
              </div>

              <ElephantMascot level={elephantLevel} happy={happy} lastXp={lastXp} />

              <div className="xp-wrap">
                <div className="xp-head">
                  <span>เลี้ยงโตเต็มวัย -&gt; รับพวงกุญแจช้างไม้เชียงใหม่</span>
                  <span className="num">{elephantXp} / 200 XP</span>
                </div>
                <div className="xp-track">
                  <div
                    className="xp-fill"
                    style={{ width: `${Math.min(100, (elephantXp / 200) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="treat-row">
                {ELEPHANT_FOODS.map((food) => (
                  <button
                    key={food.id}
                    type="button"
                    className="duo-tile"
                    disabled={feedTokens <= 0}
                    onClick={() => handleFeed(food.xp)}
                  >
                    <div className="tile-title" style={{ fontSize: 13.5 }}>{food.title}</div>
                    <div className="tile-sub num">+{food.xp} XP</div>
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                <button type="button" className="duo-btn gold" onClick={handleSimulateNextDay}>
                  <Sparkles size={16} />
                  จำลองวันถัดไป / ทริปหน้า (+70 XP)
                </button>
                <button type="button" className="duo-btn emerald" onClick={() => setStep(3)}>
                  ดูใบสั่งครัวโรงแรม
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 18 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 28, fontWeight: 800, lineHeight: 1.2 }}>
                    สะสมแต้มช้าง ปลดล็อก
                    <br />
                    <span style={{ color: 'var(--emerald)' }}>พวงกุญแจช้างไม้แกะสลักเชียงใหม่</span>
                  </h3>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)' }}>แต้มช้างของคุณ</div>
                  <div className="num" style={{ fontSize: 30, fontWeight: 900, color: 'var(--emerald)', lineHeight: 1.1 }}>
                    {elephantPoints} pts
                  </div>
                </div>
              </div>

              <div className="reward-stack">
                {LOCAL_REWARDS.map((item) => {
                  const Icon = item.icon;
                  const canAfford = elephantPoints >= item.costPoints;
                  const isRedeemed = redeemedId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`reward-row ${isRedeemed ? 'redeemed' : ''} ${item.isFinal ? 'is-final-reward' : ''}`}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
                        <div className={`reward-icon ${item.isFinal ? 'gold-icon' : ''}`}>
                          <Icon size={20} />
                        </div>
                        <div>
                          <div className="tile-title">{item.title}</div>
                          <div className="tile-sub">{item.sub}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className={`duo-btn ${isRedeemed ? 'green' : item.isFinal ? 'gold' : 'emerald'}`}
                        style={{ padding: '9px 15px', fontSize: 13.5, whiteSpace: 'nowrap' }}
                        disabled={!canAfford && !isRedeemed}
                        onClick={() => handleRedeem(item.id, item.costPoints)}
                      >
                        {isRedeemed ? 'แลกแล้ว ✓' : `${item.costPoints} pts`}
                      </button>
                    </div>
                  );
                })}
              </div>

              <p style={{ margin: '14px 0 0', fontSize: 12.5, fontWeight: 600, color: 'var(--muted)', lineHeight: 1.55 }}>
                <strong>Zero-Plastic Local Souvenir:</strong> น้องช้างในจอโตเต็มวัย → รับพวงกุญแจช้างไม้แกะสลักจากช่างฝีมือชุมชนเชียงใหม่
                (Illustrative Partner Concept · งบควบคุมเพดานอยู่ในเงินที่โรงแรมประหยัดได้จริง)
              </p>
            </div>
          </div>
        )}

        {/* ==================== STEP 3: DARK FOREST EDITORIAL OPERATIONS ==================== */}
        {step === 3 && (
          <div>
            <div className="dark-top-bar">
              <div>
                <h2 className="hero-h2" style={{ marginBottom: 6 }}>
                  เตรียมอาหารและห้องพักแบบ “พอดี”
                </h2>
                <div style={{ fontSize: 14.5, color: 'var(--dark-muted)', fontWeight: 600 }}>
                  รวมข้อมูลอาหารวันต่อวัน + ลิสต์งด Amenities · 45-Room Chiang Mai Scenario (POS Optional)
                </div>
              </div>

              <div className="mode-row">
                {(Object.keys(DAY_MODES) as DayMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`step-btn ${dayMode === m ? 'active' : ''}`}
                    onClick={() => setDayMode(m)}
                  >
                    {DAY_MODES[m].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="split-balanced" style={{ alignItems: 'start' }}>
              <div>
                <div className="sculpt-stats">
                  <div>
                    <div className="sculpt-val lime num">-{kitchenMetrics.avoidedPrepKg} kg</div>
                    <div className="sculpt-lbl">ลดเตรียมอาหารเกิน / เช้า</div>
                  </div>
                  <div>
                    <div className="sculpt-val lime num">-{kitchenMetrics.plasticSkipped} ชิ้น</div>
                    <div className="sculpt-lbl">งดพลาสติกห้องพัก</div>
                  </div>
                  <div>
                    <div className="sculpt-val gold num">฿{kitchenMetrics.estDailyThb.toLocaleString()}</div>
                    <div className="sculpt-lbl">ประหยัดประมาณการ / วัน</div>
                  </div>
                </div>

                <div className="dark-bar-block">
                  <div className="dark-bar-head">
                    <span>เดิมกะเอา {kitchenMetrics.baselinePrepKg} kg</span>
                    <span className="num" style={{ color: '#58cc02' }}>
                      พอดีแนะนำ {kitchenMetrics.pordeePrepKg} kg
                    </span>
                  </div>
                  <div className="dark-bar-track">
                    <div
                      className="dark-bar-fill green"
                      style={{ width: `${(kitchenMetrics.pordeePrepKg / kitchenMetrics.baselinePrepKg) * 100}%` }}
                    />
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--dark-muted)', marginTop: 6 }}>
                    อัปเดตตามเมนูวันต่อวันของแขกพักยาว + เมนูความต้องการต่ำสลับเป็น Made-to-Order อัตโนมัติ
                  </div>
                </div>

                <div className="dark-bar-block" style={{ marginBottom: 0 }}>
                  <div className="dark-bar-head">
                    <span>พลาสติกห้องพัก {kitchenMetrics.plasticBaseline} ชิ้น</span>
                    <span className="num" style={{ color: '#ffc800' }}>
                      จัดจริง {kitchenMetrics.plasticBaseline - kitchenMetrics.plasticSkipped} ชิ้น
                    </span>
                  </div>
                  <div className="dark-bar-track">
                    <div
                      className="dark-bar-fill gold"
                      style={{
                        width: `${((kitchenMetrics.plasticBaseline - kitchenMetrics.plasticSkipped) / kitchenMetrics.plasticBaseline) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="line-sheet">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span className="line-pill">LINE OA · 06:00 AM</span>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--muted)' }}>
                      ไม่ต้องลงแอปใหม่
                    </span>
                  </div>
                  <div style={{ fontSize: 15.5, fontWeight: 700, lineHeight: 1.55 }}>
                    เช้านี้ ({DAY_MODES[dayMode].label}) เตรียมอาหาร{' '}
                    <span style={{ color: 'var(--emerald)' }}>{kitchenMetrics.pordeePrepKg} kg</span> · งดพลาสติก{' '}
                    <span style={{ color: 'var(--emerald)' }}>{kitchenMetrics.plasticSkipped} ชิ้น</span>
                  </div>
                  {calibrated && (
                    <div style={{ marginTop: 8, fontSize: 13, fontWeight: 700, color: '#46a302' }}>
                      ✓ อัปเดต Calibration จากของเหลือ {leftoverKg} kg แล้ว (-7% buffer)
                    </div>
                  )}
                </div>

                <div className="dark-panel">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <div style={{ fontSize: 15, fontWeight: 800, color: '#ffc800' }}>
                      แจ้งเตือนของใกล้หมดอายุ (เหลือ 20 ชม.)
                    </div>
                    <span style={{ fontSize: 12, color: 'var(--dark-muted)', fontWeight: 700 }}>Sample Stock</span>
                  </div>
                  <div style={{ fontSize: 14, color: '#dce7e1', marginBottom: 12 }}>
                    สตรอว์เบอร์รีสะเมิง 2.4 kg → แนะนำเมนูพิเศษ: พาร์เฟต์โยเกิร์ตสด
                  </div>
                  <button
                    type="button"
                    className={`duo-btn ${chefApproved ? 'green' : 'gold'}`}
                    style={{ padding: '9px 16px', fontSize: 13.5 }}
                    onClick={() => setChefApproved((v) => !v)}
                  >
                    <ShieldCheck size={16} />
                    {chefApproved
                      ? 'Chef Food-Safety Approved ✓'
                      : 'Human Food-Safety Gate: หัวหน้าครัวกดอนุมัติเสิร์ฟ'}
                  </button>
                </div>

                <div className="dark-panel" style={{ marginBottom: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontSize: 14.5, fontWeight: 800 }}>10:30 AM Chef Leftover Log (20 วิ)</div>
                      <div style={{ fontSize: 12.5, color: 'var(--dark-muted)' }}>กรอกน้ำหนักของเหลือเพื่อปรับสูตรพรุ่งนี้</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="20"
                        className="dark-input num"
                        value={leftoverKg}
                        onChange={(e) => setLeftoverKg(e.target.value)}
                        aria-label="Actual leftover kg"
                      />
                      <span style={{ fontSize: 14, fontWeight: 700 }}>kg</span>
                      <button
                        type="button"
                        className="duo-btn green"
                        style={{ padding: '9px 14px', fontSize: 13.5 }}
                        onClick={() => setCalibrated(true)}
                      >
                        ปรับพรุ่งนี้
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== STEP 4: C03 ROI & 14-DAY PILOT ==================== */}
        {step === 4 && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 20, flexWrap: 'wrap' }}>
              <div>
                <h2 className="hero-h2" style={{ marginBottom: 8 }}>
                  โรงแรมประหยัด · ชุมชนช้างไม้เชียงใหม่ได้รายได้
                </h2>
                <p className="hero-sub" style={{ marginBottom: 0 }}>
                  ไม่การันตีตัวเลขล่วงหน้า — พิสูจน์จริงด้วย <strong>14-Day Free Weighed-Bin Pilot</strong> ก่อนเริ่มเก็บ SaaS
                </p>
              </div>

              <div className="mode-row">
                {([30, 45, 80] as HotelSize[]).map((size) => (
                  <button
                    key={size}
                    type="button"
                    className={`step-btn ${hotelSize === size ? 'active' : ''}`}
                    onClick={() => setHotelSize(size)}
                  >
                    บูทีค {size} ห้อง
                  </button>
                ))}
              </div>
            </div>

            <div className="roi-band">
              <div className="roi-cell">
                <div className="roi-kicker">Hotel Net Scenario Benefit</div>
                <div className="roi-num num">+฿{businessMetrics.netScenarioThb.toLocaleString()}/ด.</div>
                <p className="roi-desc">
                  ประหยัดอาหาร+พลาสติก ~฿{businessMetrics.monthlySavingsThb.toLocaleString()} หักงบส่วนลด+ช้างไม้ชุมชน (฿
                  {businessMetrics.localRewardPoolThb.toLocaleString()}) และค่า SaaS (฿
                  {businessMetrics.saasFeeThb.toLocaleString()})
                </p>
              </div>

              <div className="roi-cell">
                <div className="roi-kicker">Local Woodcraft &amp; Discount Pool</div>
                <div className="roi-num amber num">฿{businessMetrics.localRewardPoolThb.toLocaleString()}/ด.</div>
                <p className="roi-desc">
                  ส่วนลดตอนติ๊ก Amenities + งบสั่งทำพวงกุญแจช้างไม้แกะสลักชุมชนเชียงใหม่ ควบคุมเพดานอยู่ในเงินที่ประหยัดได้จริง
                </p>
              </div>

              <div className="roi-cell">
                <div className="roi-kicker">Waste Prep Avoided (Scenario)</div>
                <div className="roi-num num">~{businessMetrics.annualPrepTons} ตัน/ปี</div>
                <p className="roi-desc">
                  ต่อ 1 โรงแรม · หากขยายได้ 10 โรงแรมบูทีคเชียงใหม่ = ลดการเตรียมอาหารเกิน ~
                  {(Number(businessMetrics.annualPrepTons) * 10).toFixed(0)} ตัน/ปี
                </p>
              </div>
            </div>

            <div className="roadmap-row">
              <div className="phase-step">
                <div className="phase-tag">Phase 1 · เดือน 1–3</div>
                <h4 className="phase-title">14-Day Free Weighed-Bin Pilot</h4>
                <p className="phase-desc">
                  ทดลองฟรี 14 วันกับโรงแรมบูทีคเชียงใหม่ 5 แห่ง ชั่งน้ำหนักขยะอาหารสัปดาห์ที่ 1 เทียบสัปดาห์ที่ 2 เพื่อยืนยันผลจริง
                </p>
              </div>

              <div className="phase-step mid">
                <div className="phase-tag">Phase 2 · เดือน 4–9</div>
                <h4 className="phase-title">Trained ML + PMS / OTA Widget</h4>
                <p className="phase-desc">
                  นำข้อมูลขยะจริงจาก Pilot เทรน Predictive ML เชื่อม Hotel PMS / Agoda / Traveloka และกลุ่มช่างแกะสลักชุมชน
                </p>
              </div>

              <div className="phase-step far">
                <div className="phase-tag">Phase 3 · ปีที่ 2+</div>
                <h4 className="phase-title">Thailand &amp; ASEAN Tourism-Zero</h4>
                <p className="phase-desc">
                  ขยายโมเดลมาสคอตและงานคราฟต์ไม้ประจำจังหวัดสู่เมืองท่องเที่ยวหลัก (ภูเก็ต สมุย หลวงพระบาง)
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="pitch-footer">
        <div className="footer-note">
          กดปุ่มลูกศร ← / → เพื่อสลับหน้า · Rule-Based Prototype &amp; Scenario Model (Validated via 14-Day Pilot)
        </div>
        <div className="nav-arrows">
          <button
            type="button"
            className={`duo-btn ${isDark ? 'dark-ghost' : ''}`}
            style={{ padding: '8px 14px', fontSize: 13 }}
            onClick={handleResetDemo}
          >
            <RotateCcw size={14} />
            Reset
          </button>
          <button
            type="button"
            className={`duo-btn ${isDark ? 'dark-ghost' : ''}`}
            style={{ padding: '8px 14px', fontSize: 13 }}
            disabled={step === 1}
            onClick={() => setStep((s) => (s > 1 ? ((s - 1) as Step) : s))}
          >
            <ArrowLeft size={14} />
            ก่อนหน้า
          </button>
          <button
            type="button"
            className={`duo-btn ${isDark ? 'green' : 'emerald'}`}
            style={{ padding: '8px 16px', fontSize: 13 }}
            disabled={step === 4}
            onClick={() => setStep((s) => (s < 4 ? ((s + 1) as Step) : s))}
          >
            ถัดไป
            <ArrowRight size={14} />
          </button>
        </div>
      </footer>
    </div>
  );
}
