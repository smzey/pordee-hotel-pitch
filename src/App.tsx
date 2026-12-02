import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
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

  // Step 2: Simple Elephant Growth by Food-Selection Days + Wooden Keychain at Checkout
  const [checkedDays, setCheckedDays] = useState<1 | 2 | 3>(2);
  const [elephantBounce, setElephantBounce] = useState<boolean>(false);
  const [keychainClaimed, setKeychainClaimed] = useState<boolean>(false);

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
    setCheckedDays((d) => (d < 3 ? ((d + 1) as 1 | 2 | 3) : 3));
    setElephantBounce(true);
    window.setTimeout(() => setElephantBounce(false), 750);
    setStep(2);
  }

  function handleSelectGrowthDay(day: 1 | 2 | 3) {
    setCheckedDays(day);
    setElephantBounce(true);
    window.setTimeout(() => setElephantBounce(false), 750);
  }

  function handleResetDemo() {
    setStep(1);
    setPhoneTab('amenities');
    setSkippedAmenities(['toothbrush', 'slippers', 'bottle']);
    setActiveDay(1);
    setFoodCategory('all');
    setDailyMeals({ 1: { 'khao-soi': 1, fruit: 1 }, 2: { eggs: 1, fruit: 1 }, 3: { skip: 1 } });
    setGuestSubmitted(false);
    setCheckedDays(2);
    setKeychainClaimed(false);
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
              [1, 1, 'Amenities & อาหารรายวัน'],
              [2, 2, 'เลี้ยงน้องพอดี'],
              [3, 3, 'ครัว & LINE OA'],
              [4, 4, 'C03 & 14-Day Pilot'],
            ] as const
          ).map(([stepValue, displayNumber, label]) => (
            <button
              key={stepValue}
              type="button"
              className={`step-btn ${step === stepValue ? 'active' : ''}`}
              onClick={() => setStep(stepValue)}
            >
              <span className="step-num">{displayNumber}</span>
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
                ออกแบบเพื่อทดสอบตัวเลือกก่อนเข้าพักและการวางแผนครัว — <strong>ก่อนเข้าพัก</strong> เลือกงดพลาสติก · มูลค่าส่วนลดเป็นตัวอย่าง ·{' '}
                <strong>ระหว่างเข้าพัก (พักหลายคืน)</strong> ค่อยแตะเลือกอาหารเช้าวันต่อวัน เพื่อช่วยครัววางแผน
              </p>

              <div className="fact-strip">
                <div className="fact-big num">66.89%</div>
                <p className="fact-quote">
                  <strong>ข้อมูลสัดส่วนขยะมูลฝอยเทศบาล:</strong> ขยะอาหาร (38.76%) + พลาสติก (28.13%)
                  <span style={{ display: 'block', marginTop: 4, fontSize: 12.5, fontWeight: 700, color: 'var(--muted)' }}>
                    ที่มา: กรมควบคุมมลพิษ / CMU Zero-Waste Day 1 Session 2 (ไม่ใช่ข้อมูลเฉพาะโรงแรมหรือผลวัดของ PorDee)
                  </span>
                  <span style={{ display: 'block', marginTop: 4 }}>
                    “Zero Waste should not start from the waste bin. It should start from data and better decisions.”
                  </span>
                </p>
              </div>

              <div className="chip-row">
                <span className="soft-chip">ติ๊กงดของใช้ → ส่วนลดตัวอย่าง (ประมาณการ)</span>
                <span className="soft-chip">เลือกอาหารรายวัน (พักหลายคืน)</span>
                <span className="soft-chip">ไม่ต้องโหลดแอป</span>
              </div>
              <p className="hero-sub" style={{ marginTop: 14, marginBottom: 0, fontSize: 13 }}>
                เลือกอาหารรายวันช่วยเลี้ยง “น้องพอดี” โตขึ้นตามจำนวนวัน และปลดล็อกพวงกุญแจช้างไม้ตอนเช็กเอาต์
              </p>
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
                        เลือกงดของที่ไม่ใช้ · มูลค่าส่วนลดเป็นตัวอย่าง ยังไม่มีเงื่อนไขโรงแรมยืนยัน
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
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 13.5 }}>
                        <Tag size={16} />
                        ประมาณการส่วนลดงดของใช้ (ตัวอย่าง)
                      </div>
                      <div className="num" style={{ fontSize: 19, fontWeight: 900, whiteSpace: 'nowrap' }}>
                        -฿{instantAmenityDiscount}
                      </div>
                    </div>

                    <button
                      type="button"
                      className="duo-btn green"
                      style={{ width: '100%', fontSize: 14, padding: '11px 16px' }}
                      onClick={handleConfirmAmenities}
                    >
                      ดูส่วนลดตัวอย่าง ฿{instantAmenityDiscount} &amp; เลือกอาหารรายวัน
                      <ArrowRight size={17} />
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
                        <small>การเลือกอาหารเป็นข้อมูลประกอบการวางแผนครัว ไม่ใช่ผลวัดขยะ</small>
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
                        ส่งเมนู &amp; เลี้ยงน้องช้าง
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== STEP 2: SIMPLE ELEPHANT GROWTH BY DAYS + WOODEN KEYCHAIN ==================== */}
        {step === 2 && (
          <div className="split-balanced">
            <div className="mascot-column">
              <h2 className="hero-h2" style={{ textAlign: 'center', marginBottom: 10 }}>
                น้องพอดีโตตามวันที่เลือกอาหาร
              </h2>

              <div className="mascot-meta-row">
                <span className="level-badge">
                  {checkedDays === 1
                    ? 'วันที่ 1 · ลูกช้างพอดี'
                    : checkedDays === 2
                      ? 'วันที่ 2 · ช้างน้อยลายล้านนา'
                      : 'วันที่ 3 · โตเต็มวัย พร้อมรับพวงกุญแจไม้!'}
                </span>
              </div>

              <ElephantMascot
                level={checkedDays}
                happy={elephantBounce || checkedDays >= 2}
                lastXp={null}
              />

              <div className="xp-wrap">
                <div className="xp-head">
                  <span>จำนวนวันที่แขกช่วยบอกเมนูอาหารเช้าล่วงหน้า</span>
                  <span className="num">{checkedDays} / 3 วัน</span>
                </div>
                <div className="xp-track">
                  <div
                    className="xp-fill"
                    style={{ width: `${(checkedDays / 3) * 100}%` }}
                  />
                </div>
              </div>

              <div className="day-pill-row" style={{ width: '100%', maxWidth: 460, marginBottom: 16 }}>
                {([1, 2, 3] as const).map((day) => (
                  <button
                    key={day}
                    type="button"
                    className={`day-pill ${checkedDays === day ? 'active' : ''}`}
                    onClick={() => handleSelectGrowthDay(day)}
                  >
                    วันที่ {day}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                  type="button"
                  className="duo-btn gold"
                  onClick={() => handleSelectGrowthDay(checkedDays < 3 ? ((checkedDays + 1) as 1 | 2 | 3) : 1)}
                >
                  <Sparkles size={16} />
                  {checkedDays < 3 ? `จำลองเลือกอาหารวันที่ ${checkedDays + 1}` : 'ดูใหม่ตั้งแต่วันที่ 1'}
                </button>
                <button type="button" className="duo-btn emerald" onClick={() => setStep(3)}>
                  ดูผลที่ครัวโรงแรม
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>

            <div>
              <h3 style={{ margin: '0 0 8px', fontSize: 30, fontWeight: 800, lineHeight: 1.2 }}>
                เลี้ยงน้องพอดีโตเต็มวัย
                <br />
                <span style={{ color: 'var(--emerald)' }}>รับพวงกุญแจช้างไม้ตอนเช็กเอาต์</span>
              </h3>
              <p className="hero-sub" style={{ marginBottom: 20, fontSize: 15.5 }}>
                ทุกคืนที่แขกแตะเลือกอาหารเช้าวันถัดไป ลูกช้างจะโตขึ้นทีละขั้น — เมื่อครบ 3 วัน รับของที่ระลึกช้างไม้แกะสลักจากชุมชนเชียงใหม่ที่ฟรอนต์ตอนเช็กเอาต์
              </p>

              <div className={`reward-row ${checkedDays >= 3 ? 'is-final-reward' : ''} ${keychainClaimed ? 'redeemed' : ''}`}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div className="reward-icon gold-icon">
                    <Award size={22} />
                  </div>
                  <div>
                    <div className="tile-title">พวงกุญแจช้างไม้แกะสลักเชียงใหม่ (รับตอนเช็กเอาต์)</div>
                    <div className="tile-sub">งานคราฟต์ไม้ชุมชนท้องถิ่น · ปลอดพลาสติก 100%</div>
                  </div>
                </div>
                <button
                  type="button"
                  className={`duo-btn ${keychainClaimed ? 'green' : 'gold'}`}
                  style={{ padding: '9px 15px', fontSize: 13.5, whiteSpace: 'nowrap' }}
                  disabled={checkedDays < 3 && !keychainClaimed}
                  onClick={() => setKeychainClaimed(true)}
                >
                  {keychainClaimed
                    ? 'รับสิทธิ์แล้ว ✓'
                    : checkedDays >= 3
                      ? 'รับตอนเช็กเอาต์'
                      : `อีก ${3 - checkedDays} วัน`}
                </button>
              </div>

              <div className="chip-row" style={{ marginTop: 16 }}>
                <span className="soft-chip">วัน 1: ลูกช้างพอดี</span>
                <span className="soft-chip">วัน 2: ผ้าคลุมลายล้านนา</span>
                <span className="soft-chip">วัน 3: รับพวงกุญแจไม้ตอนเช็กเอาต์</span>
              </div>

              <p style={{ margin: '14px 0 0', fontSize: 12.5, fontWeight: 600, color: 'var(--muted)', lineHeight: 1.55 }}>
                แนวคิดของรางวัลตัวอย่าง (ยังไม่ได้ยืนยันคู่ค้าชุมชนจริง) · น้องพอดีช่วยสร้างแรงจูงใจให้แขกเลือกอาหารต่อเนื่องรายวัน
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
                  รวมข้อมูลอาหารวันต่อวัน + ลิสต์งดของใช้ห้องพัก · ตัวอย่างโรงแรมเชียงใหม่ 45 ห้อง (ประมาณการ · ยังไม่ได้วัดจริง)
                </div>
                <div
                  role="status"
                  style={{
                    marginTop: 12,
                    padding: '10px 14px',
                    borderRadius: 12,
                    background: '#3b310d',
                    border: '1px solid #a88722',
                    color: '#fff0a8',
                    fontSize: 13,
                    fontWeight: 800,
                  }}
                >
                  ประมาณการจำลอง — ยังไม่ได้วัดจริงหรือชั่งน้ำหนักจริง
                  <span style={{ display: 'block', marginTop: 3, fontWeight: 600 }}>
                    {guestSubmitted ? 'อัปเดตตามเมนูที่แขกเพิ่งกดส่งในหน้าก่อนหน้า' : 'แสดงค่าตัวอย่างจำลอง (ยังไม่ได้ส่งฟอร์มแขก)'}
                  </span>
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
                    <div className="sculpt-lbl">อาหารที่ไม่ต้องเตรียมเกิน (ประมาณการ)</div>
                  </div>
                  <div>
                    <div className="sculpt-val lime num">-{kitchenMetrics.plasticSkipped} ชิ้น</div>
                    <div className="sculpt-lbl">Amenities marked for opt-out (Scenario)</div>
                  </div>
                  <div>
                    <div className="sculpt-val gold num">฿{kitchenMetrics.estDailyThb.toLocaleString()}</div>
                    <div className="sculpt-lbl">Scenario Cost Estimate / day</div>
                  </div>
                </div>

                <div className="dark-bar-block">
                  <div className="dark-bar-head">
                    <span>สมมติฐานเตรียมอาหารเดิม {kitchenMetrics.baselinePrepKg} kg</span>
                    <span className="num" style={{ color: '#58cc02' }}>
                      Rule-Based scenario {kitchenMetrics.pordeePrepKg} kg
                    </span>
                  </div>
                  <div className="dark-bar-track">
                    <div
                      className="dark-bar-fill green"
                      style={{ width: `${(kitchenMetrics.pordeePrepKg / kitchenMetrics.baselinePrepKg) * 100}%` }}
                    />
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--dark-muted)', marginTop: 6 }}>
                    ประมาณการจากเมนูที่เลือกและกฎตัวอย่าง · ครัวตรวจสอบก่อนตัดสินใจ
                  </div>
                </div>

                <div className="dark-bar-block" style={{ marginBottom: 0 }}>
                  <div className="dark-bar-head">
                    <span>สมมติฐานชุด Amenities {kitchenMetrics.plasticBaseline} ชิ้น</span>
                    <span className="num" style={{ color: '#ffc800' }}>
                      Scenario หลัง opt-out {kitchenMetrics.plasticBaseline - kitchenMetrics.plasticSkipped} ชิ้น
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
                    <span className="line-pill">LINE OA Mock · 06:00 AM · Not connected</span>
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
                      ✓ อัปเดตกฎ Calibration สำหรับพรุ่งนี้แล้ว (ค่าเดโม {leftoverKg} kg)
                    </div>
                  )}
                </div>

                <div className="dark-panel">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <div style={{ fontSize: 15, fontWeight: 800, color: '#ffc800' }}>
                      แจ้งเตือนของใกล้หมดอายุ (เหลือ 20 ชม.)
                    </div>
                    <span style={{ fontSize: 12, color: 'var(--dark-muted)', fontWeight: 700 }}>Sample Inventory Mockup</span>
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
                  ผลตอบแทนประมาณการ · รางวัลชุมชนยังเป็นแนวคิด
                </h2>
                <p className="hero-sub" style={{ marginBottom: 0 }}>
                  ตัวเลขประมาณการ (ยังไม่ได้วัดจริง) · เสนอ<strong>ทดลองฟรี 14 วัน (14-Day Free Weighed-Bin Pilot)</strong> ก่อนกำหนดค่าบริการ SaaS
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
                <div className="roi-kicker">ผลประโยชน์สุทธิโรงแรม (ประมาณการ · ยังไม่ได้วัดจริง)</div>
                <div className="roi-num num">+฿{businessMetrics.netScenarioThb.toLocaleString()}/ด.</div>
                <p className="roi-desc">
                  สมมติฐานอาหาร+พลาสติก ~฿{businessMetrics.monthlySavingsThb.toLocaleString()} หักงบรางวัลจำลอง (฿
                  {businessMetrics.localRewardPoolThb.toLocaleString()}) และค่า SaaS (฿
                  {businessMetrics.saasFeeThb.toLocaleString()})
                </p>
              </div>

              <div className="roi-cell">
                <div className="roi-kicker">งบรางวัลชุมชนตัวอย่าง (ประมาณการ)</div>
                <div className="roi-num amber num">฿{businessMetrics.localRewardPoolThb.toLocaleString()}/ด.</div>
                <p className="roi-desc">
                  ตัวอย่างงบรางวัลจำลองเท่านั้น · ยังไม่มีคู่ค้าชุมชน เงินกองทุน หรือการจ่ายเงินจริงยืนยัน
                </p>
              </div>

              <div className="roi-cell">
                <div className="roi-kicker">อาหารที่ไม่ต้องเตรียมเกิน (ประมาณการ)</div>
                <div className="roi-num num">~{businessMetrics.annualPrepTons} ตัน/ปี</div>
                <p className="roi-desc">
                  ประมาณการต่อ 1 โรงแรม; ตัวอย่าง 10 โรงแรมเป็นเพียงภาพขยายผล ยังไม่ได้วัดจริงหรือมีคู่ค้าลงนาม
                </p>
              </div>
            </div>

            <div className="roadmap-row">
              <div className="phase-step">
                <div className="phase-tag">Phase 1 · เดือน 1–3</div>
                <h4 className="phase-title">14-Day Free Weighed-Bin Pilot</h4>
                <p className="phase-desc">
                  ข้อเสนอทดลองฟรี 14 วัน · เป้าหมาย 5–10 โรงแรมเชียงใหม่ ยังไม่มีโรงแรมยืนยัน · ชั่งน้ำหนักขยะเปรียบเทียบสัปดาห์ที่ 1 และ 2 เป็นสัญญาณเบื้องต้น
                </p>
              </div>

              <div className="phase-step mid">
                <div className="phase-tag">Phase 2 · เดือน 4–9</div>
                <h4 className="phase-title">Phase 2 · ML / PMS (Proposed)</h4>
                <p className="phase-desc">
                  ทดลอง ML จากข้อมูล 14 วันเฉพาะเมื่อข้อมูลที่ได้รับอนุญาตเพียงพอและตรวจสอบแบบ holdout; PMS และพันธมิตรยังไม่ยืนยัน
                </p>
              </div>

              <div className="phase-step far">
                <div className="phase-tag">Phase 3 · ปีที่ 2+</div>
                <h4 className="phase-title">ขยายผลสู่เมืองท่องเที่ยวอื่น</h4>
                <p className="phase-desc">
                  ขยายผ่านเครือข่ายสมาคมโรงแรมไทย พร้อมโมเดลมาสคอตและงานคราฟต์ไม้ของชุมชนในแต่ละพื้นที่
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="pitch-footer">
        <div className="footer-note">
          กดปุ่มลูกศร ← / → เพื่อสลับหน้า · ต้นแบบจำลองการทำงาน · ประมาณการ (ยังไม่ได้วัดจริง) · ทดลองฟรี 14 วันเป็นแผนที่เสนอ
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
