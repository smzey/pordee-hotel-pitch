import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, ChefHat, LineChart, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import { ForecastGraph } from './components/ForecastGraph';

/*
 * PorDee MVP prototype (not the pitch walkthrough).
 * Matches Prototype Profile §C/§D: 3 pages by role — Guest · Kitchen & Housekeeping · Management.
 * One shared state: guest choices flow into the kitchen forecast. All numbers: ประมาณการ · ยังไม่ได้วัดจริง.
 */

type Role = 'guest' | 'kitchen' | 'manager';
type GuestStep = 'amenities' | 'breakfast' | 'checkout';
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

const GROWTH: Record<Day, string> = { 1: 'ลูกช้างพอดี', 2: 'ช้างน้อยลายล้านนา', 3: 'โตเต็มวัย' };

const EXPIRING = [
  { id: 'straw', item: 'สตรอว์เบอร์รีสะเมิง 2.4 kg', left: 'เหลือ 20 ชม.', menu: 'พาร์เฟต์โยเกิร์ตสด' },
  { id: 'milk', item: 'นมสด 3 ลิตร', left: 'เหลือ 30 ชม.', menu: 'แพนเค้กนมสด' },
];

const STORE = 'pordee-mvp-v1';
const thb = (n: number) => `฿${Math.round(n).toLocaleString('en-US')}`;

interface State {
  role: Role;
  step: GuestStep;
  skipped: string[];
  meals: Partial<Record<Day, string>>;
  day: Day;
  submitted: boolean;
  mode: DayMode;
  approved: string[];
  leftover: string;
  calibrated: boolean;
  size: HotelSize;
}

const INITIAL: State = {
  role: 'guest',
  step: 'amenities',
  skipped: [],
  meals: {},
  day: 1,
  submitted: false,
  mode: 'festival',
  approved: [],
  leftover: '1.6',
  calibrated: false,
  size: 45,
};

function load(): State {
  try {
    const raw = localStorage.getItem(STORE);
    return raw ? { ...INITIAL, ...JSON.parse(raw) } : INITIAL;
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
  const voucher = AMENITIES.filter((a) => s.skipped.includes(a.id)).reduce((t, a) => t + a.value, 0);
  const daysPicked = ([1, 2, 3] as Day[]).filter((d) => s.meals[d]).length;
  const growth = Math.max(1, daysPicked) as Day;

  const kitchen = useMemo(() => {
    const f = MODES[s.mode].factor;
    const cal = s.calibrated ? 0.93 : 1;
    const baselineKg = Math.round(32 * f * 10) / 10;
    const prepKg = Math.max(14, Math.round((22.6 * f * cal - (s.submitted ? 0.4 : 0)) * 10) / 10);
    const avoidedKg = Math.max(0, Math.round((baselineKg - prepKg) * 10) / 10);
    const covers = Math.round(60 * f);
    const plates = DISHES.map((d) => ({ ...d, n: Math.round(covers * d.share) + (s.submitted && s.meals[1] === d.id ? 1 : 0) }));
    const kits = AMENITIES.map((a) => {
      // room 204 = 2 guests → 2 kits per opted-out item (sums to skippedItems below)
      const skip = a.base + (s.submitted && s.skipped.includes(a.id) ? 2 : 0);
      return { ...a, skip, place: 45 - skip };
    });
    const skippedItems = 56 + (s.submitted ? s.skipped.length * 2 : 0);
    const dailyThb = Math.round(avoidedKg * 135 + skippedItems * 13);
    return { baselineKg, prepKg, avoidedKg, covers, plates, kits, skippedItems, dailyThb };
  }, [s.mode, s.calibrated, s.submitted, s.skipped, s.meals]);

  const biz = useMemo(() => {
    const k = s.size / 45;
    const saving = Math.round(24500 * k);
    const reward = Math.round(4500 * k);
    const saas = s.size === 30 ? 690 : s.size === 45 ? 990 : 1490;
    return { saving, reward, saas, net: saving - reward - saas, tons: (2.7 * k).toFixed(1) };
  }, [s.size]);

  // ---------- guest actions ----------
  const toggleAmenity = (id: string) =>
    set({ skipped: s.skipped.includes(id) ? s.skipped.filter((x) => x !== id) : [...s.skipped, id] });

  const pickDish = (id: string) => {
    const meals = { ...s.meals, [s.day]: id };
    const next = ([1, 2, 3] as Day[]).find((d) => !meals[d]);
    setS((p) => ({ ...p, meals, day: next ?? p.day }));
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
              <div className="p-progress">
                {(['amenities', 'breakfast', 'checkout'] as GuestStep[]).map((st, i) => (
                  <span key={st} className={st === s.step ? 'on' : (['amenities', 'breakfast', 'checkout'].indexOf(s.step) > i ? 'done' : '')} />
                ))}
              </div>

              {s.step === 'amenities' && (
                <>
                  <p className="p-eyebrow">ก่อนเข้าพัก · ห้อง 204 · 3 คืน</p>
                  <h1>งดของใช้ที่ไม่ต้องการ</h1>
                  <p className="p-muted">ลิงก์นี้มาจากอีเมลยืนยันการจอง · ไม่ต้องโหลดแอป</p>
                  <div className="p-list">
                    {AMENITIES.map((a) => {
                      const on = s.skipped.includes(a.id);
                      return (
                        <button key={a.id} type="button" className={`p-row ${on ? 'on' : ''}`} onClick={() => toggleAmenity(a.id)}>
                          <span>{a.title}</span>
                          <span className="p-check">{on && <Check size={16} strokeWidth={3} />}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="p-voucher">
                    <div>
                      ส่วนลดเข้าพักครั้งถัดไป
                      <small>ตัวอย่าง · ประมาณการ</small>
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
                    <img src={growth === 1 ? '/mascot/nong-pordee-baby.png' : '/mascot/nong-pordee-happy.png'} alt="" className={`g${growth}`} />
                    <div>
                      <b>น้องพอดี · {GROWTH[growth]}</b>
                      <div className="p-bar">
                        <i style={{ width: `${(daysPicked / 3) * 100}%` }} />
                      </div>
                      <small>เลือกอาหารแล้ว {daysPicked}/3 วัน · ทุกวันที่เลือกช่วยเลี้ยงช้าง</small>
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
                    <img src={growth === 1 ? '/mascot/nong-pordee-baby.png' : '/mascot/nong-pordee-happy.png'} alt="น้องพอดี" className={`g${growth}`} />
                  </div>
                  <div className="p-summary">
                    <div>
                      <span>อาหารเช้าที่เลือก</span>
                      <b>{daysPicked}/3 วัน</b>
                    </div>
                    <div>
                      <span>งดของใช้</span>
                      <b>{s.skipped.length} รายการ</b>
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
                  <button type="button" className="p-cta" onClick={() => set({ role: 'kitchen' })}>
                    ดูฝั่งครัว & แม่บ้าน <ArrowRight size={18} />
                  </button>
                  <button type="button" className="p-link" onClick={() => set({ step: 'breakfast' })}>
                    ← แก้อาหารเช้า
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
