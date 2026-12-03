import { useMemo } from 'react';

type DayMode = 'normal' | 'rainy' | 'festival';

interface ForecastGraphProps {
  dayMode: DayMode;
  calibrated: boolean;
  guestSubmitted: boolean;
  /** Same values the Step 3 metrics use, so the highlighted day always matches the numbers above */
  baselineKg: number;
  pordeeKg: number;
}

// 7-day illustrative week: Day 3 rain (-22%), Day 6 Yi Peng (+42%)
const WEEK: { label: string; factor: number; event?: string }[] = [
  { label: 'D1', factor: 1.0 },
  { label: 'D2', factor: 1.0, event: 'วันปกติ' },
  { label: 'D3', factor: 0.78, event: 'ฝนตก -22%' },
  { label: 'D4', factor: 1.0 },
  { label: 'D5', factor: 1.0 },
  { label: 'D6', factor: 1.42, event: 'ยี่เป็ง +42%' },
  { label: 'D7', factor: 1.0 },
];

const MODE_DAY: Record<DayMode, number> = { normal: 1, rainy: 2, festival: 5 };

const W = 560;
const H = 176;
const PAD = { l: 34, r: 14, t: 26, b: 34 };
const Y_MIN = 10;
const Y_MAX = 50;

const x = (i: number) => PAD.l + (i * (W - PAD.l - PAD.r)) / (WEEK.length - 1);
const y = (kg: number) => PAD.t + (1 - (kg - Y_MIN) / (Y_MAX - Y_MIN)) * (H - PAD.t - PAD.b);

export function ForecastGraph({ dayMode, calibrated, guestSubmitted, baselineKg, pordeeKg }: ForecastGraphProps) {
  const active = MODE_DAY[dayMode];

  const { trad, forecast } = useMemo(() => {
    // Traditional: prep a fixed amount "just in case"; only festival days get a bigger fixed batch
    const tradKg = WEEK.map((d) => (d.factor > 1 ? Math.round(32 * d.factor * 10) / 10 : 32));
    // PorDee rule-based forecast; days after "today" use the 10:30 leftover calibration once logged
    const fc = WEEK.map((d, i) => {
      const cal = calibrated && i > active ? 0.93 : 1;
      return Math.max(14, Math.round((22.6 * d.factor * cal - (guestSubmitted ? 0.4 : 0)) * 10) / 10);
    });
    tradKg[active] = baselineKg;
    fc[active] = pordeeKg;
    return { trad: tradKg, forecast: fc };
  }, [active, calibrated, guestSubmitted, baselineKg, pordeeKg]);

  const tradPath = trad.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ');
  const fcPath = forecast.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ');
  const gapPath =
    trad.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ') +
    ' ' +
    forecast
      .map((v, i) => [i, v] as const)
      .reverse()
      .map(([i, v]) => `L${x(i)},${y(v)}`)
      .join(' ') +
    ' Z';

  return (
    <div className="forecast-card">
      <div className="forecast-head">
        <span className="forecast-title">พยากรณ์การเตรียมอาหาร 7 วัน</span>
        <span className="forecast-badge">Rule-Based Forecast (Phase 1) → Trained ML (Phase 2) · ประมาณการ (ยังไม่ได้วัดจริง)</span>
      </div>

      <div className="dark-bar-head forecast-values">
        <span>สมมติฐานเตรียมอาหารเดิม {baselineKg} kg</span>
        <span className="num" style={{ color: '#58cc02' }}>
          Rule-Based scenario {pordeeKg} kg
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="forecast-svg" role="img" aria-label="กราฟเปรียบเทียบการเตรียมอาหารแบบเดิมกับ PorDee 7 วัน (ประมาณการ)">
        {[10, 30, 50].map((kg) => (
          <g key={kg}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(kg)} y2={y(kg)} className="fg-grid" />
            <text x={PAD.l - 6} y={y(kg) + 4} className="fg-axis" textAnchor="end">
              {kg}
            </text>
          </g>
        ))}

        <path d={gapPath} className="fg-gap" />
        <path d={tradPath} className="fg-trad" />
        <path d={fcPath} className="fg-fc" key={`${dayMode}-${calibrated}`} />

        {WEEK.map((d, i) => (
          <text key={d.label} x={x(i)} y={H - 6} className={`fg-axis ${i === active ? 'on' : ''}`} textAnchor="middle">
            {d.label}
          </text>
        ))}

        {/* event pins */}
        {WEEK.map((d, i) =>
          d.event ? (
            <g key={d.event} className={`fg-pin ${i === active ? 'on' : ''} ${d.factor > 1 ? 'gold' : ''}`}>
              {d.factor < 1 ? (
                // dip day: label sits under the curve so it never collides with the top pins
                <text x={x(i)} y={y(forecast[i]) + 18} textAnchor="middle">
                  {d.event}
                </text>
              ) : (
                <>
                  <line x1={x(i)} x2={x(i)} y1={PAD.t - 6} y2={y(forecast[i])} />
                  <text x={x(i)} y={PAD.t - 10} textAnchor="middle">
                    {d.event}
                  </text>
                </>
              )}
            </g>
          ) : null
        )}
        {calibrated && (
          <g className="fg-pin on cal">
            <text x={x(WEEK.length - 1)} y={y(forecast[WEEK.length - 1]) + 22} textAnchor="end">
              ปรับจากของเหลือ 10:30
            </text>
          </g>
        )}

        {forecast.map((v, i) => (
          <circle key={i} cx={x(i)} cy={y(v)} r={i === active ? 6 : 3.2} className={`fg-dot ${i === active ? 'on' : ''}`} />
        ))}
      </svg>

      <div className="forecast-legend">
        <span>
          <i className="lg-trad" /> เตรียมแบบเดิม (เผื่อไว้ก่อน)
        </span>
        <span>
          <i className="lg-fc" /> PorDee Forecast
        </span>
        <span>
          <i className="lg-gap" /> อาหารที่ไม่ต้องเตรียมเกิน / Over-Prep Avoided
        </span>
      </div>
    </div>
  );
}
