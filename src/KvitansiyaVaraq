/* =====================================================================
   KvitansiyaVaraq — chek varag'ining YAGONA ko'rinishi.
   Ikki joyda ishlatiladi:
     1) Kvitansiya.jsx   — yangi chek yozish va chop etish
     2) ChekRoyxati.jsx  — ro'yxatdagi chekni PDF qilib yuklab olish
   Chek dizaynini faqat shu faylda va kvitansiya.css da o'zgartiring —
   chop etilgan chek ham, yuklab olingan PDF ham birga o'zgaradi.
   ===================================================================== */
import React from 'react';
import { QRCodeSVG } from 'qrcode.react';          // npm i qrcode.react
import './kvitansiya.css';
import logo from './assets/risola-logo.png';      // logotip shu yerda bo'lishi kerak

export const KASSIRLAR = {
  Baxtiyor: 'Atamirzayev Baxtiyor',
  Abdugani: 'Qahharov Abdugani',
  Bositxon: 'Saydullayev Bositxon',
};

const MONTHS = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"];

/* ---------- yordamchi funksiyalar ---------- */
export const pad = n => String(n).padStart(2, '0');
export const digits = s => String(s ?? '').replace(/\D/g, '');
export const groupInt = s => String(s).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
export const parseUzs = s => Number(digits(s)) || 0;
export const fmtDec = n => {
  const [i, d] = Number(n).toFixed(2).split('.');
  return `${groupInt(i)}.${d}`;
};
// "2026-12-01" yoki "2026-12-01T00:00:00.000Z" → "01.12.2026"
export const formatSana = s => (s ? String(s).slice(0, 10).split('-').reverse().join('.') : '');

// chekdagi sana-vaqt: "01.12.2026", "1-Dekabr 2026-yil", "14:05"
export const chekVaqti = (date = new Date()) => {
  const d = new Date(date);
  return {
    shortDate: `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`,
    longDate: `${d.getDate()}-${MONTHS[d.getMonth()]} ${d.getFullYear()}-yil`,
    timeNow: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
};

export const numberToWordsUzbek = numStr => {
  if (!parseUzs(numStr)) return '';
  const ones = ['', 'bir', 'ikki', 'uch', "to'rt", 'besh', 'olti', 'yetti', 'sakkiz', "to'qqiz"];
  const tens = ['', "o'n", 'yigirma', "o'ttiz", 'qirq', 'ellik', 'oltmish', 'yetmish', 'sakson', "to'qson"];
  const thousands = ['', 'ming', 'million', 'milliard'];
  const groups = digits(numStr).match(/\d{1,3}(?=(\d{3})*$)/g);
  if (!groups) return '';
  return groups.map((g, i) => {
    const n = parseInt(g, 10);
    if (n === 0) return '';
    const h = Math.floor(n / 100), t = Math.floor((n % 100) / 10), o = n % 10;
    return [h ? ones[h] + ' yuz' : '', t ? tens[t] : '', o ? ones[o] : '', thousands[groups.length - 1 - i]]
      .filter(Boolean).join(' ');
  }).filter(Boolean).join(' ').trim() + " so'm";
};

/* ---------- himoya foni (guilloche) — bank qog'ozidagi to'lqinli chiziqlar ---------- */
const GUILLOCHE = (() => {
  const W = 1000, H = 420, paths = [];
  const wave = (k, amp, freq, phase, base) => {
    let d = '';
    for (let x = 0; x <= W; x += 8) {
      const y = base + amp * Math.sin(x * freq + phase + k * 0.33) + (amp / 3) * Math.sin(x * freq * 2.7 + k);
      d += `${x === 0 ? 'M' : 'L'}${x},${y.toFixed(1)} `;
    }
    return d;
  };
  for (let k = 0; k < 22; k++) paths.push(wave(k, 26, 0.011, 0, 40 + k * 16));
  for (let k = 0; k < 22; k++) paths.push(wave(k, 22, 0.009, Math.PI, 30 + k * 17));
  // rozetka — to'lqinli konsentrik halqalar (300x300 maydonda)
  let r = '';
  const N = 720;
  for (let j = 0; j < 16; j++) {
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * Math.PI * 2;
      const rad = 34 + j * 7 + 9 * Math.sin(24 * t + j * 0.55);
      const x = 150 + rad * Math.cos(t), y = 150 + rad * Math.sin(t);
      r += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)} `;
    }
  }
  return { W, H, paths, rosette: r };
})();

function Guilloche({ rosette = false }) {
  return (
    <>
      <svg className="kv-guilloche" viewBox={`0 0 ${GUILLOCHE.W} ${GUILLOCHE.H}`} preserveAspectRatio="none" aria-hidden="true">
        {GUILLOCHE.paths.map((d, i) => <path key={i} d={d} />)}
      </svg>
      {rosette && (
        <svg className="kv-rosette" viewBox="0 0 300 300" aria-hidden="true">
          <path d={GUILLOCHE.rosette} />
        </svg>
      )}
    </>
  );
}

/* ==================================================================
   Props:
     form      — chek maydonlari (fullname, phonenumber, sana, summa, tartibraqam,
                 kvitansiyakod, kassir, qoshimchatolov, amountpeople, amountroom, dollar)
     vaqt      — chekVaqti() natijasi
     ofis      — Chek ID chiqsinmi
     saved     — false bo'lsa "NAMUNA" yozuvi chiqadi
     readOnly  — faqat ko'rsatish (ro'yxatdan yuklab olishda)
     onChange, onPhone — tahrirlash hodisalari (readOnly bo'lmaganda)
     kurs      — { rate, manba, sana } yoki null (faqat ekranda, xodimlar uchun)
     className — qo'shimcha klass
   Chop etish ko'rinishi (210 × 60 mm, qora-oq) uchun varaqni "kv-print" klassli
   element ichiga qo'ying (Kvitansiya'da bu <html>, ro'yxatda yashirin quti).
   ================================================================== */
const KvitansiyaVaraq = React.forwardRef(function KvitansiyaVaraq(
  { form, vaqt, ofis = false, saved = true, readOnly = false, onChange, onPhone, kurs = null, className = '' },
  ref
) {
  const { shortDate, longDate, timeNow } = vaqt;
  const inp = readOnly ? { readOnly: true } : { onChange };

  /* ----- chekda ko'rinadigan qiymatlar ----- */
  const kassirIsm = KASSIRLAR[form.kassir] || form.kassir || '';
  const chekId = form.kvitansiyakod || '—';
  const soz = numberToWordsUzbek(form.summa);
  const sumInWords = soz && soz[0].toUpperCase() + soz.slice(1);   // "Qirq besh million so'm"
  const summaPrint = form.summa ? `***${form.summa},00` : '***0,00';
  const dollarPrint = form.dollar ? `$ ${form.dollar}` : '$ 0.00';
  const micr = ofis
    ? `‖${form.tartibraqam}‖  :${shortDate.replace(/\./g, '')}:  ${form.kvitansiyakod || '0000000000'}‖`
    : `‖${form.tartibraqam}‖  :${shortDate.replace(/\./g, '')}:‖`;
  const qrText = [
    'RISOLA TRAVEL LUX MCHJ',
    `Kvitansiya No ${form.tartibraqam}`,
    ...(ofis ? [`Chek ID: ${form.kvitansiyakod}`] : []),
    `Sana: ${shortDate} ${timeNow}`,
    `Tolovchi: ${form.fullname}`,
    `Summa: ${digits(form.summa) || 0} UZS`,
    `Kassir: ${kassirIsm}`,          // dollar QR'ga kiritilmaydi — mijoz skanerlab ko'rmasin
  ].join('\n');

  return (
    <div ref={ref} className={`containerKvitansiya kv-sheet ${className}`.trim()}>
      {!saved && <div className="kv-draft" aria-hidden="true">NAMUNA · SAQLANMAGAN</div>}

      {/* ---------- TALON (kassada qoladi) ---------- */}
      <aside className="kv-talon">
        <Guilloche />
        <div className="kv-talon-org">RISOLA TRAVEL LUX</div>
        <div className="kv-talon-title">Kassa kirim orderi</div>

        <div className="kv-talon-row">
          <div><span className="kv-lbl">№</span> <b className="kv-red kv-mono">{form.tartibraqam}</b></div>
          <div className="kv-mono">{shortDate}</div>
        </div>

        {ofis && (
          <div className="kv-talon-id">
            <span className="kv-lbl">Chek ID</span>
            <b className="kv-mono">{chekId}</b>
          </div>
        )}

        <div className="kv-tf"><span className="kv-lbl">Kimdan qabul qilindi</span><div className="kv-tv">{form.fullname || ' '}</div></div>
        <div className="kv-tf"><span className="kv-lbl">Asos (to'lov maqsadi)</span><div className="kv-tv">Umra xizmati</div></div>
        <div className="kv-talon-2">
          <div className="kv-tf"><span className="kv-lbl">Uchish</span><div className="kv-tv">{formatSana(form.sana) || ' '}</div></div>
          <div className="kv-tf"><span className="kv-lbl">Kishi</span><div className="kv-tv">{form.amountpeople || ' '}</div></div>
        </div>

        <div className="kv-talon-sum">
          <span className="kv-lbl">Summa</span>
          <b className="kv-mono">{form.summa || '0'} so'm</b>
          <small className="kv-mono kv-staff-only">{dollarPrint}</small>
        </div>

        <div className="kv-tf kv-talon-sign"><span className="kv-lbl">Kassir</span><div className="kv-tv">{kassirIsm}</div></div>

        <div className="kv-talon-foot">Talon · kassada qoladi</div>
      </aside>

      {/* ---------- QIRQISH CHIZIG'I ---------- */}
      <div className="kv-cut" aria-hidden="true"><span>✂</span></div>

      {/* ---------- KVITANSIYA (to'lovchiga beriladi) ---------- */}
      <section className="kv-main">
        <Guilloche rosette />

        <header className="kv-head">
          <div className="kv-brand">
            <img src={logo} alt="Risola tourism" className="kv-logo" />
            <div>
              <div className="kv-org">"RISOLA TRAVEL LUX" MCHJ</div>
              <div className="kv-org-sub">Umra ziyorati xizmatlari</div>
            </div>
          </div>

          <div className="kv-ids">
            <div className="kv-doc">KVITANSIYA</div>
            <div className="kv-id-row">
              <div className="kv-no">
                <span>№</span>
                <b className="kv-mono">{form.tartibraqam}</b>
              </div>
              {ofis && (
                <label className="kv-chekid">
                  <span>CHEK ID</span>
                  <input
                    name="kvitansiyakod"
                    value={form.kvitansiyakod}
                    {...inp}
                    placeholder="Kiriting"
                    maxLength={24}
                    autoComplete="off"
                    autoFocus={!readOnly}
                    required
                  />
                </label>
              )}
            </div>
          </div>
        </header>

        <div className="kv-bar">
          <span className="kv-bar-title">Naqd pul qabul qilinganligi to'g'risida</span>
          <span>Sana: {shortDate} · {timeNow}</span>
        </div>
        <div className="kv-microprint" aria-hidden="true">
          {'RISOLATRAVELLUX·KVITANSIYA·'.repeat(30)}
        </div>

        <div className="kv-body">
          <div className="kv-fields">
            <div className="kv-row kv-r1">
              <label className="kv-f">
                <span className="kv-lbl">To'lovchi (F.I.Sh.)</span>
                <input name="fullname" value={form.fullname} {...inp} placeholder="Ism Familiya" required />
              </label>
              <label className="kv-f">
                <span className="kv-lbl">Telefon</span>
                <input name="phonenumber" value={form.phonenumber} {...(readOnly ? inp : { onChange: onPhone })} placeholder="90 123 45 67" maxLength={12} inputMode="tel" required />
              </label>
            </div>

            <div className="kv-row kv-r2">
              <label className="kv-f">
                <span className="kv-lbl">Yashash manzili</span>
                <input name="location" value={form.location} {...inp} placeholder="Qayerdan" required />
              </label>
              <label className="kv-f">
                <span className="kv-lbl">Uchish sanasi</span>
                <input name="sana" type="date" className="kv-only-screen" value={String(form.sana || '').slice(0, 10)} {...inp} required />
                <span className="kv-only-print kv-pv">{formatSana(form.sana)}</span>
              </label>
              <label className="kv-f">
                <span className="kv-lbl">Kishilar soni</span>
                <input name="amountpeople" value={form.amountpeople} {...inp} inputMode="numeric" placeholder="0" required />
              </label>
            </div>

            <div className="kv-row kv-r2">
              <div className="kv-f">
                <span className="kv-lbl">To'lov maqsadi</span>
                <div className="kv-pv kv-static">Umra xizmati</div>
              </div>
              <label className="kv-f">
                <span className="kv-lbl">Alohida xona</span>
                <input name="amountroom" value={form.amountroom} {...inp} inputMode="numeric" placeholder="—" />
              </label>
              <label className="kv-f">
                <span className="kv-lbl">Qo'shimcha to'lov</span>
                <input name="qoshimchatolov" value={form.qoshimchatolov} {...inp} inputMode="numeric" placeholder="—" />
              </label>
            </div>
          </div>

          <div className="kv-qr">
            <QRCodeSVG value={qrText} size={88} level="M" fgColor="#000000" bgColor="#ffffff" />
            <span>Skanerlang</span>
          </div>
        </div>

        {/* ---------- SUMMA: so'm ↔ dollar ---------- */}
        <div className="kv-amount">
          <div className="kv-amount-lbl">Summa</div>
          <div className="kv-amount-uzs">
            <input
              name="summa"
              className="kv-only-screen"
              value={form.summa}
              {...inp}
              placeholder="0"
              inputMode="numeric"
              required
            />
            <span className="kv-only-print">{summaPrint}</span>
            <em>SO'M</em>
          </div>
          {/* faqat xodimlar uchun: ekranda va bazada bor, mijoz chekida chiqmaydi */}
          <div className="kv-amount-usd kv-staff-only">
            <span className="kv-lbl">Dollarda <em className="kv-staff-tag">mijozga chiqmaydi</em></span>
            <div className="kv-usd-input">
              <i>$</i>
              <input
                name="dollar"
                value={form.dollar}
                {...inp}
                placeholder="0.00"
                inputMode="decimal"
                required
              />
            </div>
          </div>
        </div>
        <div className="kv-rate-line kv-staff-only">
          {kurs && kurs.rate
            ? <>Kurs: 1 USD = <b>{fmtDec(kurs.rate)}</b> so'm · {kurs.manba} · {kurs.sana}</>
            : <>Kurs: —</>}
        </div>

        <div className="kv-words">
          <span className="kv-lbl">So'z bilan:</span>
          <b>{sumInWords || ' '}</b>
        </div>

        {/* ---------- IMZOLAR ---------- */}
        <div className="kv-sign">
          <div className="kv-sign-col">
            <span className="kv-lbl">Qabul qildi (kassir)</span>
            <select name="kassir" className="kv-only-screen" value={form.kassir} disabled={readOnly} onChange={readOnly ? undefined : onChange} required>
              {Object.entries(KASSIRLAR).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
              {form.kassir && !KASSIRLAR[form.kassir] && <option value={form.kassir}>{form.kassir}</option>}
            </select>
            <span className="kv-only-print kv-pv">{kassirIsm}</span>
            <div className="kv-sign-line">imzo</div>
          </div>
          <div className="kv-sign-col">
            <span className="kv-lbl">To'lovchi</span>
            <span className="kv-pv">{form.fullname || ' '}</span>
            <div className="kv-sign-line">imzo</div>
          </div>
          <div className="kv-stamp">M.O.</div>
        </div>

        <footer className="kv-foot">
          <span className="kv-micr">{micr}</span>
          <span>To'lovchiga beriladi · {longDate}</span>
        </footer>
      </section>
    </div>
  );
});

export default KvitansiyaVaraq;
