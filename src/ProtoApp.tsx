import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Award, Calendar, Check, ChefHat, Coffee, Gift, Heart, LineChart, Minus, Plus, ShieldCheck, Sparkles, Ticket, UserRound } from 'lucide-react';
import { ForecastGraph } from './components/ForecastGraph';

/*
 * PorDee MVP prototype (not the pitch walkthrough).
 * Matches Prototype Profile §C/§D: 3 pages by role — Guest · Kitchen & Housekeeping · Management.
 * One shared state: guest choices flow into the kitchen forecast. All numbers: ประมาณการ · ยังไม่ได้วัดจริง.
 */

type Role = 'guest' | 'kitchen' | 'manager';
type GuestStep = 'amenities' | 'breakfast' | 'checkout' | 'rewards' | 'profile';
type Day = 1 | 2 | 3;
type DayMode = 'normal' | 'rainy' | 'festival';
type HotelSize = 30 | 45 | 80;

const AMENITIES = [
  { id: 'toothbrush', title: 'แปรงสีฟัน & ยาสีฟัน', value: 15, base: 13 },
  { id: 'slippers', title: 'รองเท้าแตะใช้ครั้งเดียว', value: 20, base: 17 },
  { id: 'showercap', title: 'หมวกคลุมผม & คอตตอนบัด', value: 10, base: 8 },
  { id: 'bottle', title: 'ขวดน้ำพลาสติก', value: 15, base: 18 },
] as const;

const DISHES = [
  { id: 'khao-soi', title: 'ข้าวซอยไก่', img: '/food/khao-soi.jpg', share: 0.3 },
  { id: 'eggs', title: 'ไข่กระทะ & ครัวซองต์', img: '/food/pan-eggs.jpg', share: 0.3 },
  { id: 'fruit', title: 'ผลไม้โยเกิร์ต', img: '/food/fruit-yogurt.jpg', share: 0.25 },
  { id: 'coffee', title: 'กาแฟอย่างเดียว', img: '/food/drip-coffee.jpg', share: 0.15 },
] as const;

const MODES: Record<DayMode, { label: string; factor: number }> = {
  normal: { label: 'วันปกติ', factor: 1 },
  rainy: { label: 'วันฝนตก (-22%)', factor: 0.78 },
  festival: { label: 'ยี่เป็ง (+42%)', factor: 1.42 },
};

const GROWTH: Record<0 | Day, string> = {
  0: 'รออาหาร (ยังไม่โต)',
  1: 'ลูกช้างพอดี (ขั้น 1)',
  2: 'ช้างน้อยลายล้านนา (ขั้น 2)',
  3: 'โตเต็มวัย (ขั้น 3)',
};

const EXPIRING = [
  { id: 'straw', item: 'สตรอว์เบอร์รีสะเมิง 2.4 kg', left: 'เหลือ 20 ชม.', menu: 'พาร์เฟต์โยเกิร์ตสด' },
  { id: 'milk', item: 'นมสด 3 ลิตร', left: 'เหลือ 30 ชม.', menu: 'แพนเค้กนมสด' },
];

const SMALL_REWARDS = [
  { id: 'coffee', title: 'กาแฟดริปเชียงใหม่ฟรี 1 แก้ว', sub: 'ร้านกาแฟชุมชน · ตัวอย่างประมาณการ', cost: 100, icon: Coffee },
  { id: 'craft', title: 'คูปองขนม / คราฟต์ชุมชนเชียงใหม่', sub: 'ร้านค้าท้องถิ่น · ตัวอย่างประมาณการ', cost: 150, icon: Gift },
] as const;

const ELEPHANT_KEYCHAIN_COST = 250;
const BASE_CARRYOVER_POINTS = 100; // From previous stay in demo profile

const MAX_ROOM_QTY = 2; // Room 204 = 2 guests
const STORE = 'pordee-mvp-v3';
const thb = (n: number) => `฿${Math.round(n).toLocaleString('en-US')}`;

type AmenityId = (typeof AMENITIES)[number]['id'];

interface State {
  role: Role;
  step: GuestStep;
  /** Grab-style quantity needed by Room 204 (0..2; default 2 = hotel standard, reducing = opt-out) */
  needQty: Record<AmenityId, number>;
  meals: Partial<Record<Day, string>>;
  day: Day;
  submitted: boolean;
  redeemedIds: string[];
  keepRaising: boolean;
  mode: DayMode;
  approved: string[];
  leftover: string;
  calibrated: boolean;
  size: HotelSize;
}

const DEFAULT_NEED: Record<AmenityId, number> = {
  toothbrush: 0,
  slippers: 1,
  showercap: 2,
  bottle: 0,
};

const INITIAL: State = {
  role: 'guest',
  step: 'amenities',
  needQty: DEFAULT_NEED,
  meals: {},
  day: 1,
  submitted: false,
  redeemedIds: [],
  keepRaising: false,
  mode: 'festival',
  approved: [],
  leftover: '1.6',
  calibrated: false,
  size: 45,
};

function load(): State {
  try {
    const raw = localStorage.getItem(STORE);
    if (!raw) return INITIAL;
    const parsed = JSON.parse(raw);
    return {
      ...INITIAL,
      ...parsed,
      needQty: { ...DEFAULT_NEED, ...(parsed.needQty ?? {}) },
    };
  } catch {
    return INITIAL;
  }
}

export default function ProtoApp() {
  const [s, setS] = useState<State>(load);
  const set = (patch: Partial<State>) => setS((p) => ({ ...p, ...patch }));

  useEffect(() => {
    localStorage.setItem(STORE, JSON.stringify(s));
  }, [s]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [s.role, s.step]);

  // ---------- derived numbers (same rule-based model as the pitch app) ----------
  const skippedByAmenity = (id: AmenityId) => Math.max(0, MAX_ROOM_QTY - (s.needQty[id] ?? MAX_ROOM_QTY));
  const totalRoomSkipped = AMENITIES.reduce((sum, a) => sum + skippedByAmenity(a.id), 0);
  const voucher = AMENITIES.reduce(
    (sum, a) => sum + Math.round((skippedByAmenity(a.id) / MAX_ROOM_QTY) * a.value),
    0
  );
  const daysPicked = ([1, 2, 3] as Day[]).filter((d) => s.meals[d]).length;
  const growth = daysPicked as 0 | Day;
  const earnedTripPoints = daysPicked * 50;
  const spentPoints = s.redeemedIds.reduce((sum, id) => {
    if (id === 'wooden-elephant') return sum + ELEPHANT_KEYCHAIN_COST;
    const found = SMALL_REWARDS.find((r) => r.id === id);
    return sum + (found?.cost ?? 0);
  }, 0);
  const availablePoints = Math.max(0, BASE_CARRYOVER_POINTS + earnedTripPoints - spentPoints);
  const hasRedeemedElephant = s.redeemedIds.includes('wooden-elephant');

  const redeemReward = (id: string, cost: number) => {
    if (s.redeemedIds.includes(id) || availablePoints < cost) return;
    set({ redeemedIds: [...s.redeemedIds, id], keepRaising: false });
  };

  const chooseKeepRaising = () => {
    set({ keepRaising: true });
  };

  const kitchen = useMemo(() => {
    const f = MODES[s.mode].factor;
    const cal = s.calibrated ? 0.93 : 1;
    const baselineKg = Math.round(32 * f * 10) / 10;
    const prepKg = Math.max(14, Math.round((22.6 * f * cal - (s.submitted ? 0.4 : 0)) * 10) / 10);
    const avoidedKg = Math.max(0, Math.round((baselineKg - prepKg) * 10) / 10);
    const covers = Math.round(60 * f);
    const plates = DISHES.map((d) => ({ ...d, n: Math.round(covers * d.share) + (s.submitted && s.meals[1] === d.id ? 1 : 0) }));
    const kits = AMENITIES.map((a) => {
      const roomSkip = s.submitted ? Math.max(0, MAX_ROOM_QTY - (s.needQty[a.id] ?? MAX_ROOM_QTY)) : 0;
      const skip = a.base + roomSkip;
      return { ...a, skip, place: 45 - skip };
    });
    const skippedItems = 56 + (s.submitted ? totalRoomSkipped : 0);
    const dailyThb = Math.round(avoidedKg * 135 + skippedItems * 13);
    return { baselineKg, prepKg, avoidedKg, covers, plates, kits, skippedItems, dailyThb };
  }, [s.mode, s.calibrated, s.submitted, s.needQty, s.meals, totalRoomSkipped]);

  const biz = useMemo(() => {
    const k = s.size / 45;
    const saving = Math.round(24500 * k);
    const reward = Math.round(4500 * k);
    const saas = s.size === 30 ? 690 : s.size === 45 ? 990 : 1490;
    return { saving, reward, saas, net: saving - reward - saas, tons: (2.7 * k).toFixed(1) };
  }, [s.size]);

  // ---------- guest actions ----------
  const stepAmenityQty = (id: AmenityId, delta: number) =>
    setS((p) => {
      const curr = p.needQty[id] ?? MAX_ROOM_QTY;
      const next = Math.max(0, Math.min(MAX_ROOM_QTY, curr + delta));
      return { ...p, needQty: { ...p.needQty, [id]: next } };
    });

  const setAllAmenities = (qty: number) =>
    set({
      needQty: { toothbrush: qty, slippers: qty, showercap: qty, bottle: qty },
    });

  const pickDish = (id: string) => {
    setS((p) => {
      const meals = { ...p.meals };
      if (meals[p.day] === id) {
        delete meals[p.day];
        return { ...p, meals };
      }
      meals[p.day] = id;
      const next = ([1, 2, 3] as Day[]).find((d) => !meals[d]);
      return { ...p, meals, day: next ?? p.day };
    });
  };

  const sendToKitchen = () => set({ submitted: true, step: 'checkout' });

  const reset = () => {
    localStorage.removeItem(STORE);
    setS(INITIAL);
  };

  return (
    <div className={`p-shell ${s.role === 'kitchen' ? 'is-dark' : ''}`}>
      <header className="p-top">
        <div className="p-brand">
          <img src="/mascot/nong-pordee-happy.png" alt="" />
          <div>
            <b>พอดี · PorDee</b>
            <span>Smart Zero-Waste Hotel Platform</span>
          </div>
        </div>
        <nav className="p-roles" aria-label="เลือกหน้า">
          {(
            [
              ['guest', 'แขก', UserRound],
              ['kitchen', 'ครัว & แม่บ้าน', ChefHat],
              ['manager', 'ผู้บริหาร', LineChart],
            ] as const
          ).map(([r, label, Icon]) => (
            <button key={r} type="button" className={s.role === r ? 'on' : ''} onClick={() => set({ role: r })}>
              <Icon size={17} /> {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="p-main" key={s.role + s.step}>
        {/* ======================= GUEST ======================= */}
        {s.role === 'guest' && (
          <section className="p-guest">
            <div className="p-phone">
              <div className="p-phone-bar">
                <div className="p-progress">
                  {(['amenities', 'breakfast', 'checkout', 'rewards'] as const).map((st, i) => (
                    <span
                      key={st}
                      className={
                        s.step === 'profile'
                          ? 'done'
                          : st === s.step
                            ? 'on'
                            : ['amenities', 'breakfast', 'checkout', 'rewards'].indexOf(s.step) > i
                              ? 'done'
                              : ''
                      }
                    />
                  ))}
                </div>
                <button
                  type="button"
                  className={`p-profile-pill ${s.step === 'profile' ? 'on' : ''}`}
                  onClick={() => set({ step: s.step === 'profile' ? 'amenities' : 'profile' })}
                >
                  <UserRound size={14} />
                  {s.step === 'profile' ? 'กลับหน้าหลัก' : 'โปรไฟล์'}
                </button>
              </div>

              {s.step === 'amenities' && (
                <>
                  <p className="p-eyebrow">ก่อนเข้าพัก · ห้อง 204 · 2 ท่าน · 3 คืน</p>
                  <h1>เลือกจำนวนของใช้ที่ต้องการ</h1>
                  <p className="p-muted">ปกติห้องจัดให้อย่างละ 2 ชุด · กด − เพื่อลดชิ้นที่ไม่ใช้และรับส่วนลด</p>

                  <div className="p-quick-row">
                    <button
                      type="button"
                      className={totalRoomSkipped === AMENITIES.length * MAX_ROOM_QTY ? 'on' : ''}
                      onClick={() => setAllAmenities(0)}
                    >
                      งดรับทั้งหมด (0 ชุด)
                    </button>
                    <button
                      type="button"
                      className={totalRoomSkipped === 0 ? 'on' : ''}
                      onClick={() => setAllAmenities(MAX_ROOM_QTY)}
                    >
                      รับครบมาตรฐาน (2 ชุด)
                    </button>
                  </div>

                  <div className="p-list">
                    {AMENITIES.map((a) => {
                      const need = s.needQty[a.id] ?? MAX_ROOM_QTY;
                      const skipped = MAX_ROOM_QTY - need;
                      const itemCredit = Math.round((skipped / MAX_ROOM_QTY) * a.value);
                      return (
                        <div key={a.id} className={`p-row p-qty-row ${skipped > 0 ? 'on' : ''}`}>
                          <div className="p-row-info">
                            <span>{a.title}</span>
                            <small className={skipped > 0 ? 'saved' : ''}>
                              {skipped === 0
                                ? `รับครบมาตรฐาน ${MAX_ROOM_QTY} ชุด`
                                : need === 0
                                  ? `งดรับทั้ง ${MAX_ROOM_QTY} ชุด · ลด ${thb(itemCredit)}`
                                  : `รับ ${need} · งดรับ ${skipped} ชุด · ลด ${thb(itemCredit)}`}
                            </small>
                          </div>
                          <div className={`p-grab-qty ${skipped > 0 ? 'saved' : ''}`} role="group" aria-label={`จำนวน ${a.title}`}>
                            <button
                              type="button"
                              className="p-qbtn"
                              disabled={need <= 0}
                              aria-label={`ลดจำนวน ${a.title}`}
                              onClick={() => stepAmenityQty(a.id, -1)}
                            >
                              <Minus size={14} strokeWidth={3} />
                            </button>
                            <b className="num">{need}</b>
                            <button
                              type="button"
                              className="p-qbtn plus"
                              disabled={need >= MAX_ROOM_QTY}
                              aria-label={`เพิ่มจำนวน ${a.title}`}
                              onClick={() => stepAmenityQty(a.id, 1)}
                            >
                              <Plus size={14} strokeWidth={3} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="p-voucher">
                    <div>
                      ส่วนลดเข้าพักครั้งถัดไป
                      <small>งดรับ {totalRoomSkipped} / {AMENITIES.length * MAX_ROOM_QTY} ชิ้น · ตัวอย่างประมาณการ</small>
                    </div>
                    <b className="num">{thb(voucher)}</b>
                  </div>
                  <button type="button" className="p-cta" onClick={() => set({ step: 'breakfast' })}>
                    ต่อไป: เลือกอาหารเช้า <ArrowRight size={18} />
                  </button>
                </>
              )}

              {s.step === 'breakfast' && (
                <>
                  <p className="p-eyebrow">ระหว่างเข้าพัก · เลือกทีละวัน</p>
                  <h1>พรุ่งนี้เช้าทานอะไรดี?</h1>
                  <div className="p-elephant-strip">
                    <img
                      src={growth >= 2 ? '/mascot/nong-pordee-happy.png' : '/mascot/nong-pordee-baby.png'}
                      alt=""
                      className={`g${growth}`}
                    />
                    <div>
                      <b>น้องพอดี · {GROWTH[growth]}</b>
                      <div className="p-bar">
                        <i style={{ width: `${(daysPicked / 3) * 100}%` }} />
                      </div>
                      <small>
                        {daysPicked === 0
                          ? 'ยังไม่เลือกอาหาร · ไม่ติ๊กอาหารช้างจะไม่โต'
                          : `เลือกอาหารแล้ว ${daysPicked}/3 วัน · ทุกวันที่เลือกช่วยเลี้ยงช้าง`}
                      </small>
                    </div>
                  </div>
                  <div className="p-days">
                    {([1, 2, 3] as Day[]).map((d) => (
                      <button key={d} type="button" className={`${d === s.day ? 'on' : ''} ${s.meals[d] ? 'done' : ''}`} onClick={() => set({ day: d })}>
                        {s.meals[d] && <Check size={14} strokeWidth={3} />} Day {d}
                      </button>
                    ))}
                  </div>
                  <div className="p-foods">
                    {DISHES.map((d) => (
                      <button key={d.id} type="button" className={`p-food ${s.meals[s.day] === d.id ? 'on' : ''}`} onClick={() => pickDish(d.id)}>
                        <img src={d.img} alt="" />
                        <span>{d.title}</span>
                      </button>
                    ))}
                  </div>
                  <button type="button" className="p-cta" disabled={daysPicked === 0} onClick={sendToKitchen}>
                    ส่งให้ครัว <ArrowRight size={18} />
                  </button>
                  <button type="button" className="p-link" onClick={() => set({ step: 'amenities' })}>
                    ← กลับไปแก้ของใช้
                  </button>
                </>
              )}

              {s.step === 'checkout' && (
                <>
                  <p className="p-eyebrow">ส่งให้ครัวแล้ว ✓</p>
                  <h1>{daysPicked === 3 ? 'น้องพอดีโตเต็มวัยแล้ว!' : `น้องพอดี · ${GROWTH[growth]}`}</h1>
                  <div className="p-mascot">
                    <img
                      src={growth >= 2 ? '/mascot/nong-pordee-happy.png' : '/mascot/nong-pordee-baby.png'}
                      alt="น้องพอดี"
                      className={`g${growth}`}
                    />
                  </div>
                  <div className="p-summary">
                    <div>
                      <span>อาหารเช้าที่เลือก</span>
                      <b>{daysPicked}/3 วัน</b>
                    </div>
                    <div>
                      <span>งดของใช้</span>
                      <b className="num">{totalRoomSkipped} ชิ้น</b>
                    </div>
                    <div>
                      <span>ส่วนลดครั้งถัดไป</span>
                      <b className="num">{thb(voucher)}</b>
                    </div>
                  </div>
                  <div className={`p-reward ${daysPicked === 3 ? 'on' : ''}`}>
                    <Sparkles size={22} />
                    <div>
                      {daysPicked === 3 ? 'เช็กเอาต์รับพวงกุญแจช้างไม้' : `อีก ${3 - daysPicked} วัน รับพวงกุญแจช้างไม้`}
                      <small>จากเศษไม้ของชุมชน · แนวคิดของรางวัลตัวอย่าง (ยังไม่ได้ยืนยันคู่ค้าจริง)</small>
                    </div>
                  </div>
                  <button type="button" className="p-cta" onClick={() => set({ step: 'rewards' })}>
                    จัดการแต้ม: แลกรางวัล / เลี้ยงช้างต่อ <ArrowRight size={18} />
                  </button>
                  <button type="button" className="p-link" onClick={() => set({ role: 'kitchen' })}>
                    ข้ามไปดูฝั่งครัว &amp; แม่บ้าน →
                  </button>
                </>
              )}

              {s.step === 'rewards' && (
                <>
                  <p className="p-eyebrow">จัดการแต้มน้องพอดี · ตัวอย่างในเดโม</p>
                  <h1>ใช้แต้มแลก หรือเลี้ยงต่อ?</h1>

                  <div className="p-pts-banner">
                    <div>
                      <span>แต้มสะสมของคุณ</span>
                      <small>ทริปก่อน {BASE_CARRYOVER_POINTS} + ทริปนี้ +{earnedTripPoints} แต้ม</small>
                    </div>
                    <b className="num">{availablePoints} แต้ม</b>
                  </div>

                  {/* Option 1: Small local rewards */}
                  <div className="p-prof-section">1. ใช้แต้มบางส่วนแลกรางวัลท้องถิ่น</div>
                  <div className="p-redeem-list">
                    {SMALL_REWARDS.map((r) => {
                      const Icon = r.icon;
                      const done = s.redeemedIds.includes(r.id);
                      const can = availablePoints >= r.cost && !done;
                      return (
                        <div key={r.id} className={`p-redeem-row ${done ? 'done' : ''}`}>
                          <div className="p-redeem-left">
                            <Icon size={18} />
                            <div>
                              <b>{r.title}</b>
                              <small>{r.sub}</small>
                            </div>
                          </div>
                          <button
                            type="button"
                            className={`p-redeem-btn ${done ? 'done' : ''}`}
                            disabled={!can && !done}
                            onClick={() => redeemReward(r.id, r.cost)}
                          >
                            {done ? 'แลกแล้ว ✓' : `${r.cost} แต้ม`}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Option 2: Spend all points for Wooden Elephant Keychain */}
                  <div className="p-prof-section">2. ใช้แต้มทั้งหมดแลกพวงกุญแจช้างไม้</div>
                  <div className={`p-choice-card gold ${hasRedeemedElephant ? 'done' : ''}`}>
                    <div className="p-redeem-left">
                      <Award size={22} />
                      <div>
                        <b>พวงกุญแจช้างไม้แกะสลักเชียงใหม่</b>
                        <small>
                          {hasRedeemedElephant
                            ? 'แลกแล้ว ✓ รับของที่ระลึกที่ฟรอนต์ตอนเช็กเอาต์'
                            : 'ใช้ 250 แต้มแลกรับตอนเช็กเอาต์ · งานไม้ชุมชนปลอดพลาสติก'}
                        </small>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`p-redeem-btn gold ${hasRedeemedElephant ? 'done' : ''}`}
                      disabled={!hasRedeemedElephant && availablePoints < ELEPHANT_KEYCHAIN_COST}
                      onClick={() => redeemReward('wooden-elephant', ELEPHANT_KEYCHAIN_COST)}
                    >
                      {hasRedeemedElephant
                        ? 'แลกแล้ว ✓'
                        : availablePoints >= ELEPHANT_KEYCHAIN_COST
                          ? `แลก ${ELEPHANT_KEYCHAIN_COST} แต้ม`
                          : `ขาด ${ELEPHANT_KEYCHAIN_COST - availablePoints} แต้ม`}
                    </button>
                  </div>

                  {/* Option 3: Keep raising Nong PorDee next trip */}
                  <div className="p-prof-section">3. หรือเก็บแต้มไว้เลี้ยงน้องช้างต่อ</div>
                  <button
                    type="button"
                    className={`p-choice-card keep ${s.keepRaising ? 'done' : ''}`}
                    onClick={chooseKeepRaising}
                  >
                    <div className="p-redeem-left">
                      <Heart size={20} />
                      <div>
                        <b>{s.keepRaising ? 'เก็บแต้มเลี้ยงน้องพอดีต่อทริปหน้าแล้ว ✓' : 'เก็บแต้มทั้งหมดไว้เลี้ยงน้องพอดีต่อ'}</b>
                        <small>แต้ม {availablePoints} แต้มจะอยู่ต่อในโปรไฟล์ เพื่อเลี้ยงน้องช้างข้ามทริป</small>
                      </div>
                    </div>
                  </button>

                  <p className="p-muted" style={{ fontSize: 11.5, marginTop: 10 }}>
                    แนวคิดระบบแต้มและรางวัลตัวอย่าง (ยังไม่ได้ยืนยันคู่ค้าหรือการส่งมอบจริง)
                  </p>

                  <button type="button" className="p-cta" onClick={() => set({ role: 'kitchen' })}>
                    ดูฝั่งครัว &amp; แม่บ้าน <ArrowRight size={18} />
                  </button>
                  <button type="button" className="p-link" onClick={() => set({ step: 'profile' })}>
                    ดูแต้มและคูปองในโปรไฟล์ →
                  </button>
                </>
              )}

              {s.step === 'profile' && (
                <>
                  <div className="p-prof-head">
                    <div className="p-avatar">
                      <img
                        src={growth >= 2 ? '/mascot/nong-pordee-happy.png' : '/mascot/nong-pordee-baby.png'}
                        alt="โปรไฟล์แขก"
                        className={growth === 0 ? 'g0' : ''}
                      />
                    </div>
                    <div>
                      <p className="p-eyebrow" style={{ marginBottom: 2 }}>PorDee Member · ทริปที่ 2</p>
                      <h1 style={{ fontSize: 23 }}>คุณภานุ · ห้อง 204</h1>
                      <p className="p-muted" style={{ marginTop: 2, fontSize: 12.5 }}>
                        เชื่อมต่อ LINE OA · ข้อมูลตัวอย่างในเดโม
                      </p>
                    </div>
                  </div>

                  <div className="p-prof-stats">
                    <div>
                      <b className="num">{totalRoomSkipped + 6} ชิ้น</b>
                      <span>งดพลาสติกสะสม</span>
                    </div>
                    <div>
                      <b className="num">{availablePoints}</b>
                      <span>แต้มน้องพอดี</span>
                    </div>
                    <div>
                      <b className="num">{thb(voucher)}</b>
                      <span>ส่วนลดรอใช้</span>
                    </div>
                  </div>

                  <div className="p-elephant-strip" style={{ marginTop: 14 }}>
                    <img
                      src={growth >= 2 ? '/mascot/nong-pordee-happy.png' : '/mascot/nong-pordee-baby.png'}
                      alt="น้องพอดี"
                      className={`g${growth}`}
                    />
                    <div style={{ flex: 1 }}>
                      <b>น้องพอดีของฉัน · {GROWTH[growth]}</b>
                      <div className="p-bar">
                        <i style={{ width: `${(daysPicked / 3) * 100}%` }} />
                      </div>
                      <small>
                        {daysPicked === 0
                          ? 'ยังไม่เลือกอาหารในทริปนี้ (ช้างยังไม่โต)'
                          : `ทริปนี้เลือกอาหารแล้ว ${daysPicked}/3 วัน`}
                      </small>
                    </div>
                  </div>

                  <div className="p-prof-section">คูปองและของรางวัลของฉัน</div>
                  <div className="p-wallet">
                    <div className="p-wallet-card">
                      <Ticket size={18} />
                      <div>
                        <b>ส่วนลดเข้าพักครั้งถัดไป {thb(voucher)}</b>
                        <small>จากการงดของใช้ห้อง 204 ({totalRoomSkipped} ชิ้น) · ตัวอย่างประมาณการ</small>
                      </div>
                    </div>
                    <div className={`p-wallet-card ${daysPicked === 3 ? 'gold' : ''}`}>
                      <Award size={18} />
                      <div>
                        <b>พวงกุญแจช้างไม้แกะสลักเชียงใหม่</b>
                        <small>
                          {daysPicked === 3
                            ? 'พร้อมรับที่ฟรอนต์ตอนเช็กเอาต์ ✓ (แนวคิดตัวอย่าง)'
                            : `เลือกอาหารเพิ่มอีก ${3 - daysPicked} วันเพื่อปลดล็อก (แนวคิดตัวอย่าง)`}
                        </small>
                      </div>
                    </div>
                  </div>

                  <div className="p-prof-section">ประวัติการเข้าพัก (ตัวอย่าง)</div>
                  <div className="p-history">
                    <div>
                      <Calendar size={15} />
                      <div>
                        <b>Lanna Boutique Chiang Mai (ทริปนี้)</b>
                        <small>ห้อง 204 · งดของใช้ {totalRoomSkipped} ชิ้น · อาหาร {daysPicked}/3 วัน</small>
                      </div>
                    </div>
                    <div>
                      <Calendar size={15} />
                      <div>
                        <b>Nimman Heritage Hotel · พ.ย. 2026</b>
                        <small>2 คืน · งดของใช้ 6 ชิ้น · บอกเมนูครบ 2/2 วัน</small>
                      </div>
                    </div>
                  </div>

                  <button type="button" className="p-cta" onClick={() => set({ step: 'rewards' })}>
                    แลกแต้ม ({availablePoints}) / เลี้ยงน้องต่อ <ArrowRight size={17} />
                  </button>
                  <button type="button" className="p-link" onClick={() => set({ step: 'amenities' })}>
                    <ArrowLeft size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                    กลับไปจัดการทริปนี้
                  </button>
                </>
              )}
            </div>
          </section>
        )}

        {/* ======================= KITCHEN & HOUSEKEEPING ======================= */}
        {s.role === 'kitchen' && (
          <section className="p-dash">
            <div className="p-dash-head">
              <div>
                <p className="p-eyebrow">ครัว & แม่บ้าน · พรุ่งนี้เช้า</p>
                <h1>เตรียมแค่ “พอดี”</h1>
                <p className="p-muted">โรงแรมตัวอย่าง 45 ห้อง · ประมาณการ (ยังไม่ได้วัดจริง){s.submitted ? ' · รวมตัวเลือกของแขกห้อง 204 แล้ว' : ''}</p>
              </div>
              <div className="p-seg" role="group" aria-label="สถานการณ์">
                {(Object.keys(MODES) as DayMode[]).map((m) => (
                  <button key={m} type="button" className={s.mode === m ? 'on' : ''} onClick={() => set({ mode: m })}>
                    {MODES[m].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-grid2">
              <div className="p-card">
                <div className="p-card-h">อาหารเช้า</div>
                <div className="p-kpi">
                  <b className="num">{kitchen.prepKg} kg</b>
                  <span>
                    แทน <s>{kitchen.baselineKg} kg</s> · ลด {kitchen.avoidedKg} kg
                  </span>
                </div>
                <div className="p-plates">
                  {kitchen.plates.map((p) => (
                    <div key={p.id}>
                      <img src={p.img} alt="" />
                      <span>{p.title}</span>
                      <b className="num">{p.n}</b>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-card">
                <div className="p-card-h">แม่บ้าน · ของใช้ในห้อง</div>
                <div className="p-kpi">
                  <b className="num">-{kitchen.skippedItems} ชิ้น</b>
                  <span>จาก 180 ชิ้น (45 ห้อง × 4)</span>
                </div>
                <table className="p-table">
                  <tbody>
                    {kitchen.kits.map((k) => (
                      <tr key={k.id}>
                        <td>{k.title}</td>
                        <td className="num">วาง {k.place}</td>
                        <td className="num muted">งด {k.skip}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-card">
              <ForecastGraph dayMode={s.mode} calibrated={s.calibrated} guestSubmitted={s.submitted} baselineKg={kitchen.baselineKg} pordeeKg={kitchen.prepKg} />
            </div>

            <div className="p-grid3">
              <div className="p-card p-line">
                <span className="p-line-tag">LINE OA · 06:00 (จำลอง)</span>
                <p>
                  เช้านี้ · {MODES[s.mode].label} · เตรียมอาหาร <b>{kitchen.prepKg} kg</b> · งดพลาสติก <b>{kitchen.skippedItems} ชิ้น</b>
                </p>
              </div>

              <div className="p-card">
                <div className="p-card-h">วัตถุดิบใกล้หมดอายุ</div>
                {EXPIRING.map((e) => {
                  const ok = s.approved.includes(e.id);
                  return (
                    <div key={e.id} className="p-exp">
                      <div>
                        <b>{e.item}</b> <span className="warn">{e.left}</span>
                        <small>แนะนำเมนู: {e.menu}</small>
                      </div>
                      <button type="button" className={ok ? 'ok' : ''} onClick={() => set({ approved: ok ? s.approved.filter((x) => x !== e.id) : [...s.approved, e.id] })}>
                        <ShieldCheck size={16} /> {ok ? 'เชฟอนุมัติแล้ว' : 'เชฟอนุมัติ'}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="p-card">
                <div className="p-card-h">บันทึกของเหลือ 10:30 (20 วิ)</div>
                <div className="p-log">
                  <input type="number" step="0.1" min="0" value={s.leftover} onChange={(e) => set({ leftover: e.target.value, calibrated: false })} aria-label="ของเหลือ (kg)" />
                  <span>kg</span>
                  <button type="button" onClick={() => set({ calibrated: true })}>
                    {s.calibrated ? 'ปรับแล้ว ✓' : 'ปรับพรุ่งนี้'}
                  </button>
                </div>
                <small className="p-muted">ระบบใช้ของเหลือจริงปรับประมาณการวันถัดไป</small>
              </div>
            </div>

            <button type="button" className="p-cta p-cta-wide" onClick={() => set({ role: 'manager' })}>
              ดูผลต่อโรงแรม (ผู้บริหาร) <ArrowRight size={18} />
            </button>
          </section>
        )}

        {/* ======================= MANAGEMENT ======================= */}
        {s.role === 'manager' && (
          <section className="p-dash">
            <div className="p-dash-head">
              <div>
                <p className="p-eyebrow">ผู้บริหาร · ต่อเดือน</p>
                <h1>ผลตอบแทนประมาณการ</h1>
                <p className="p-muted">ประมาณการจากต้นแบบ · ยังไม่ได้วัดจริง · วัดจริงด้วยการชั่งขยะระหว่างทดลองใช้ 14 วัน</p>
              </div>
              <div className="p-seg" role="group" aria-label="ขนาดโรงแรม">
                {([30, 45, 80] as HotelSize[]).map((n) => (
                  <button key={n} type="button" className={s.size === n ? 'on' : ''} onClick={() => set({ size: n })}>
                    {n} ห้อง
                  </button>
                ))}
              </div>
            </div>

            <div className="p-roi">
              <div className="p-card p-net">
                <span>เหลือสุทธิ</span>
                <b className="num">+{thb(biz.net)}/ด.</b>
                <small>
                  ประหยัดค่าอาหาร+พลาสติก ~{thb(biz.saving)} − งบรางวัลชุมชน {thb(biz.reward)} − ค่าบริการ {thb(biz.saas)}
                </small>
              </div>
              <div className="p-card">
                <span>อาหารที่ไม่ต้องเตรียมเกิน</span>
                <b className="num">~{biz.tons} ตัน/ปี</b>
              </div>
              <div className="p-card">
                <span>ของใช้ครั้งเดียวทิ้งที่ลดได้</span>
                <b className="num">~60 ชิ้น/วัน</b>
              </div>
            </div>

            <div className="p-card">
              <div className="p-card-h">แผนขั้นถัดไป</div>
              <ol className="p-road">
                <li>
                  <b>เดือนที่ 1–3 · ทดลองใช้ฟรี 14 วัน</b>
                  <span>ชั่งน้ำหนักขยะจริงกับโรงแรม 5–10 แห่งในเชียงใหม่ · ยังไม่มีโรงแรมยืนยัน</span>
                </li>
                <li>
                  <b>เดือนที่ 4–9 · โมเดล ML + เชื่อมต่อ PMS</b>
                  <span>เฉพาะเมื่อข้อมูลที่ได้รับอนุญาตเพียงพอ · สอดคล้อง PDPA</span>
                </li>
                <li>
                  <b>ปีที่ 2+ · ขยายผลสู่เมืองท่องเที่ยวอื่น</b>
                  <span>ผ่านเครือข่ายสมาคมโรงแรมไทย พร้อมโมเดลมาสคอตและงานคราฟต์ไม้ของชุมชนในแต่ละพื้นที่</span>
                </li>
              </ol>
            </div>

            <button type="button" className="p-link p-reset" onClick={reset}>
              เริ่มเดโมใหม่
            </button>
          </section>
        )}
      </main>

      <footer className="p-foot">ต้นแบบ MVP · ข้อมูลจำลอง · ประมาณการ (ยังไม่ได้วัดจริง) · Team 007 — Nexus · C03</footer>
    </div>
  );
}
