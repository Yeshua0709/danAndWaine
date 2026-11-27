import { useEffect, useMemo, useState } from "react";

/* Pastel watercolor beach, drawn as vector shapes (resolution independent, no images/GIFs).
   Layer 1 (static SVG) = painted scene. Layer 2 (animated SVG) = waves, foam, clouds, grass. */

const rng = (seed) => {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

// Repeating wave line: translate by one period for a seamless loop
const wv = (per, y, amp, len) => {
  let d = `M${-2 * per},${y}`;
  for (let x = -2 * per; x < len; x += per) d += ` q${per / 4},${-amp} ${per / 2},0 t${per / 2},0`;
  return d;
};

const SHORE = "M0,408 C200,396 500,410 700,420 C1000,440 1300,500 1600,522";
const SEA = "M0,226 L1600,214 L1600,522 C1300,500 1000,440 700,420 C500,410 200,396 0,408 Z";
const SAND = `${SHORE} V1000 H0 Z`;
const WET = `${SHORE} V556 C1300,534 1000,474 700,454 C500,444 200,432 0,444 Z`;

const CRESTS = [
  [230, 340, 520, 16], [840, 372, 360, 13], [1150, 352, 300, 11],
  [520, 300, 250, 9], [1300, 425, 260, 12], [110, 300, 220, 8],
];
const crestD = (x, y, len, h) =>
  `M${x},${y} Q${x + len * 0.25},${y - h} ${x + len * 0.5},${y - h * 0.4} Q${x + len * 0.75},${y - h * 1.2} ${x + len},${y} Q${x + len * 0.75},${y + h * 0.5} ${x + len * 0.5},${y + h * 0.3} Q${x + len * 0.25},${y + h * 0.6} ${x},${y}Z`;

const BLADE_COLS = ["#8E9A6C", "#A3AC7E", "#7A8860", "#B8B68A", "#9AA377"];

function buildScene() {
  const r = rng(21);

  const stalks = [];
  const addStalks = (n, x0, x1, y0, y1, h0, h1) => {
    for (let i = 0; i < n; i++) {
      const bx = x0 + r() * (x1 - x0);
      const by = y0 + r() * (y1 - y0);
      const h = h0 + r() * (h1 - h0);
      const lean = (r() - 0.45) * 80;
      const cx = bx + lean * 0.15, cy = by - h * 0.6;
      const tx = bx + lean, ty = by - h;
      stalks.push({
        bx, by, tx, ty,
        d: `M${bx},${by} Q${cx},${cy} ${tx},${ty}`,
        rot: (Math.atan2(tx - cx, -(ty - cy)) * 180) / Math.PI,
        a: (0.8 + r() * 1.6).toFixed(2),
        dur: (4.5 + r() * 3).toFixed(1),
        delay: (-r() * 6).toFixed(1),
      });
    }
  };
  addStalks(9, 10, 300, 600, 650, 220, 350);
  addStalks(24, 1040, 1590, 840, 900, 220, 560);
  addStalks(6, 700, 1000, 860, 940, 80, 140);

  const blades = [];
  const addBlades = (n, cx, w, hmax, by) => {
    for (let i = 0; i < n; i++) {
      const bx = cx + (r() - 0.5) * w;
      const y = by + r() * 40;
      const h = hmax * (0.4 + r() * 0.6);
      const tx = bx + (r() - 0.4) * h * 0.6;
      const ty = y - h;
      const wd = 3 + r() * 4;
      blades.push({
        d: `M${bx - wd},${y} Q${bx + (tx - bx) * 0.15},${y - h * 0.55} ${tx},${ty} Q${bx + (tx - bx) * 0.35 + wd},${y - h * 0.5} ${bx + wd},${y}Z`,
        bx, y,
        fill: BLADE_COLS[(r() * BLADE_COLS.length) | 0],
        a: (0.8 + r() * 1.8).toFixed(2),
        dur: (4 + r() * 3).toFixed(1),
        delay: (-r() * 5).toFixed(1),
      });
    }
  };
  addBlades(26, 150, 300, 200, 640);
  addBlades(10, 410, 120, 110, 720);
  addBlades(9, 830, 170, 90, 880);
  addBlades(40, 1300, 560, 200, 880);
  addBlades(14, 1520, 160, 260, 860);

  const sparkles = Array.from({ length: 18 }, () => {
    const x = 60 + r() * 1480;
    return { x, y: 250 + r() * 130, w: 12 + r() * 18, delay: (-r() * 4).toFixed(2) };
  });

  const posts = Array.from({ length: 11 }, (_, i) => {
    const x = 14 + i * 40, top = 560 + i * 20, bottom = 810 + i * 10.5, w = 22 - i * 0.5;
    return { x, top, bottom, w, tilt: ((i * 37) % 9) - 4 };
  });
  const wire = (off) =>
    posts.reduce((d, p, i) => {
      const y = p.top + off;
      if (!i) return `M${p.x},${y}`;
      const q = posts[i - 1];
      return `${d} Q${(q.x + p.x) / 2},${(q.top + off + y) / 2 + 12} ${p.x},${y}`;
    }, "");

  return { stalks, blades, sparkles, posts, wires: [wire(70), wire(112)] };
}

function useViewport() {
  const get = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [v, setV] = useState(() => (typeof window !== "undefined" ? get() : { w: 1600, h: 1000 }));
  useEffect(() => {
    const f = () => setV(get());
    window.addEventListener("resize", f);
    window.addEventListener("orientationchange", f);
    return () => {
      window.removeEventListener("resize", f);
      window.removeEventListener("orientationchange", f);
    };
  }, []);
  return v;
}

const PUFFS = [[0, 0, 95, 38], [-78, 12, 64, 28], [80, 10, 72, 30], [28, -20, 58, 30], [-30, -14, 52, 26]];
function Cloud({ x, y, s = 1, dur, delay, op = 0.95 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g style={{ animation: `drift ${dur}s ease-in-out ${delay}s infinite alternate` }}>
        <ellipse cx="4" cy="24" rx="120" ry="20" fill="url(#bk-cloudShade)" />
        {PUFFS.map(([cx, cy, rx, ry], i) => (
          <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} fill="url(#bk-cloud)" opacity={op} />
        ))}
      </g>
    </g>
  );
}

const sway = (o) => ({
  transformOrigin: `${o.bx}px ${o.by ?? o.y}px`,
  "--a": `${o.a}deg`,
  animation: `sway ${o.dur}s ease-in-out ${o.delay}s infinite alternate`,
});

export default function Backdrop() {
  const sc = useMemo(buildScene, []);
  const vp = useViewport();

  /* Landscape: the original 1600x1000 painting, filling the screen.
     Portrait (phones): the SAME wide scene fits the full width; the sky and sea are
     stretched a little, the beach is extended, and the fence/grass sit at the bottom. */
  const portrait = vp.h > vp.w;
  const H = portrait ? Math.max(1000, Math.round((1600 * vp.h) / vp.w / 100) * 100) : 1000;
  const K = portrait ? 1.5 : 1; // vertical stretch of sea + sand
  const sTop = portrait ? Math.max(0, Math.round(0.24 * H - 215)) : 0; // how far the horizon moves down
  const fg = H - 1000; // how far the foreground (dunes, fence, grass) moves down
  const yb = (H - sTop - 215 * (1 - K)) / K; // bottom of the screen in sea/sand coordinates
  const seaT = `translate(0 ${sTop + 215 * (1 - K)}) scale(1 ${K})`;
  const sandP = `${SHORE} V${Math.ceil(yb) + 40} H0 Z`;
  const vb = `0 0 1600 ${H}`;
  const span = yb - 408;

  const extras = portrait
    ? [0.2, 0.4, 0.6, 0.8].map((f, i) => ({
        cx: [420, 1150, 600, 1050][i], cy: 408 + span * f,
        rx: [320, 360, 300, 340][i], ry: [55, 70, 60, 65][i],
        fill: ["#F9EFDB", "#E7C89B", "#F6E8CE", "#E9CBA2"][i], op: [0.6, 0.35, 0.55, 0.4][i],
      }))
    : [];
  const prints = portrait
    ? Array.from({ length: 10 }, (_, i) => ({ x: 940 - i * 36 + (i % 2 ? 16 : -16), y: 408 + span * 0.28 + i * span * 0.045 }))
    : [];

  return (
    <div className="beach" aria-hidden="true">
      {/* ---------- painted scene (static) ---------- */}
      <svg viewBox={vb} preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="bk-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FAF7F1" /><stop offset="1" stopColor="#F1F0EA" /></linearGradient>
          <linearGradient id="bk-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9DBCD0" /><stop offset=".35" stopColor="#A9C7D8" /><stop offset=".75" stopColor="#9CC0D2" /><stop offset="1" stopColor="#C9E0E6" /></linearGradient>
          <linearGradient id="bk-sand" gradientUnits="userSpaceOnUse" x1="0" y1="408" x2="0" y2={yb}><stop offset="0" stopColor="#F4E6CC" /><stop offset="1" stopColor="#EBD3AB" /></linearGradient>
          <filter id="bk-wob" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".008 .012" numOctaves="3" seed="6" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="12" xChannelSelector="R" yChannelSelector="G" /></filter>
          <filter id="bk-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" /></filter>
          <filter id="bk-paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="3" /><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .42 0 0 0 0 .3 .9 0 0 0 -.34" /></filter>
          <linearGradient id="bk-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F3F1EA" stopOpacity="0" /><stop offset="1" stopColor="#F3F1EA" stopOpacity=".85" /></linearGradient>
          <clipPath id="bk-seaClip"><path d={SEA} /></clipPath>
          <clipPath id="bk-sandClip"><path d={sandP} /></clipPath>
        </defs>

        <rect width="1600" height={250 + sTop} fill="url(#bk-sky)" />
        {portrait && (
          <g filter="url(#bk-blur)">
            <ellipse cx="500" cy={sTop * 0.3 + 30} rx="420" ry="22" fill="#D3E0E8" opacity=".55" />
            <ellipse cx="1150" cy={sTop * 0.6} rx="480" ry="22" fill="#F4E4D0" opacity=".6" />
            <ellipse cx="300" cy={sTop * 0.8} rx="360" ry="20" fill="#D3E0E8" opacity=".5" />
          </g>
        )}

        <g transform={`translate(0 ${sTop})`}>
          <g filter="url(#bk-blur)">
            <ellipse cx="420" cy="60" rx="420" ry="20" fill="#D3E0E8" opacity=".6" />
            <ellipse cx="1150" cy="120" rx="520" ry="24" fill="#D3E0E8" opacity=".55" />
            <ellipse cx="780" cy="28" rx="320" ry="14" fill="#F4E4D0" opacity=".7" />
            <ellipse cx="1350" cy="40" rx="260" ry="14" fill="#F4E4D0" opacity=".6" />
          </g>
          <g filter="url(#bk-wob)">
            <path d="M780,218 C860,192 940,152 1010,130 C1050,116 1090,100 1120,98 C1160,106 1200,130 1250,152 C1330,182 1420,202 1500,218Z" fill="#AFC096" />
            <path d="M1120,98 C1160,106 1200,130 1250,152 C1330,182 1420,202 1500,218 L1150,218 C1150,170 1135,125 1120,98Z" fill="#8FA276" opacity=".6" />
            <path d="M1098,108 C1108,100 1116,98 1120,98 C1130,102 1140,112 1146,120 C1136,116 1130,124 1120,118 C1110,126 1102,116 1092,122 C1094,116 1096,112 1098,108Z" fill="#F8F9FB" opacity=".92" />
            <path d="M200,218 C290,192 380,132 450,94 C480,76 505,64 530,62 C560,74 590,98 640,132 C720,182 800,202 880,218Z" fill="#94A67B" />
            <path d="M530,62 C560,74 590,98 640,132 C720,182 800,202 880,218 L600,218 C590,172 560,112 530,62Z" fill="#778962" opacity=".55" />
            <path d="M505,66 C515,62 525,60 530,62 C540,68 552,80 560,90 C548,86 540,94 530,86 C520,96 510,86 500,94 C500,82 502,72 505,66Z" fill="#F8F9FB" opacity=".92" />
          </g>
          <rect x="150" y="150" width="1400" height="72" fill="url(#bk-haze)" />
          <g filter="url(#bk-wob)">
            <path d="M0,224 C120,206 260,200 420,206 C600,210 800,214 1000,212 C1300,210 1500,212 1600,213 V232 H0Z" fill="#A6AD94" />
            <path d="M0,226 C400,222 800,226 1000,226 L1000,240 C600,244 200,240 0,244Z" fill="#EFE5D0" />
          </g>
        </g>

        <g transform={seaT}>
          <g filter="url(#bk-wob)"><path d={SEA} fill="url(#bk-sea)" /></g>
          <g clipPath="url(#bk-seaClip)" filter="url(#bk-blur)">
            <rect x="0" y="212" width="1600" height="26" fill="#7DA2BE" opacity=".55" />
            <ellipse cx="500" cy="300" rx="320" ry="30" fill="#6F9DB8" opacity=".3" />
            <ellipse cx="1150" cy="290" rx="380" ry="34" fill="#6F9DB8" opacity=".3" />
            <ellipse cx="800" cy="360" rx="300" ry="24" fill="#8FC6CF" opacity=".4" />
            <ellipse cx="1350" cy="430" rx="240" ry="26" fill="#8FC6CF" opacity=".35" />
          </g>

          <g filter="url(#bk-wob)"><path d={sandP} fill="url(#bk-sand)" /></g>
          <g clipPath="url(#bk-sandClip)" filter="url(#bk-blur)">
            <ellipse cx="700" cy="620" rx="380" ry="70" fill="#F9EFDB" opacity=".7" />
            <ellipse cx="300" cy="520" rx="260" ry="50" fill="#E9CBA2" opacity=".45" />
            <ellipse cx="1000" cy="780" rx="320" ry="80" fill="#E7C89B" opacity=".4" />
            <ellipse cx="1350" cy="600" rx="260" ry="50" fill="#F6E8CE" opacity=".6" />
            {extras.map((e, i) => <ellipse key={i} cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} fill={e.fill} opacity={e.op} />)}
          </g>
          <path d={WET} fill="#EADBCB" opacity=".75" />
          <g fill="#C7954C" opacity=".3">
            {prints.map((f, i) => <ellipse key={i} cx={f.x} cy={f.y} rx="12" ry="5" transform={`rotate(-65 ${f.x} ${f.y})`} />)}
          </g>
        </g>

        <g transform={`translate(0 ${fg})`}>
          <g filter="url(#bk-wob)">
            <path d="M0,610 C100,585 230,615 330,670 C420,720 520,780 600,880 L640,1000 L0,1000Z" fill="#E6CDA4" />
            <path d="M900,1000 C960,940 1100,880 1260,870 C1400,862 1500,830 1600,790 V1000Z" fill="#E4C99F" />
          </g>
          <g fill="#FBF3E3" opacity=".55"><ellipse cx="180" cy="730" rx="150" ry="22" /><ellipse cx="1250" cy="920" rx="220" ry="26" /><ellipse cx="900" cy="965" rx="160" ry="18" /></g>
          <g>
            {sc.wires.map((d, i) => <path key={i} d={d} fill="none" stroke="#4A4640" strokeWidth="1.6" opacity=".7" />)}
            {sc.posts.map((p, i) => (
              <g key={i} transform={`rotate(${p.tilt} ${p.x + p.w / 2} ${p.bottom})`}>
                <path d={`M${p.x},${p.top + 5} L${p.x + p.w / 2},${p.top} L${p.x + p.w},${p.top + 6} V${p.bottom} H${p.x}Z`} fill="#9B9185" />
                <rect x={p.x + p.w - 5} y={p.top + 6} width="5" height={p.bottom - p.top - 6} fill="#B8AFA3" />
              </g>
            ))}
          </g>
        </g>
        <rect width="1600" height={H} filter="url(#bk-paper)" opacity=".5" style={{ mixBlendMode: "multiply" }} />
      </svg>

      {/* ---------- motion layer ---------- */}
      <svg viewBox={vb} preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="bk-cloud"><stop offset="0" stopColor="#fff" stopOpacity="1" /><stop offset=".55" stopColor="#fff" stopOpacity=".9" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
          <radialGradient id="bk-cloudShade"><stop offset="0" stopColor="#B9C6D4" stopOpacity=".55" /><stop offset="1" stopColor="#B9C6D4" stopOpacity="0" /></radialGradient>
          <clipPath id="bk-seaClip2"><path d={SEA} /></clipPath>
        </defs>

        <g transform={`translate(0 ${sTop})`}>
          <Cloud x={330} y={70} s={1.1} dur={46} delay={0} />
          <Cloud x={650} y={96} s={0.9} dur={58} delay={-14} />
          <Cloud x={1240} y={66} s={1.2} dur={52} delay={-22} />
          <Cloud x={1020} y={150} s={0.7} dur={64} delay={-30} op={0.8} />
          <Cloud x={110} y={150} s={0.6} dur={56} delay={-8} op={0.8} />
        </g>
        {portrait && (
          <>
            <Cloud x={900} y={sTop * 0.35} s={1.3} dur={55} delay={-8} />
            <Cloud x={350} y={sTop * 0.65} s={1.1} dur={48} delay={-20} />
            <Cloud x={1330} y={sTop * 0.12} s={1.0} dur={60} delay={-35} />
          </>
        )}

        <g transform={seaT}>
          <g clipPath="url(#bk-seaClip2)">
            {Array.from({ length: 10 }, (_, i) => {
              const y = 246 + i * 15, d = wv(260, y, 4, 2000);
              return (
                <g key={i}>
                  {i % 2 === 0 && <path d={`${d} V${y + 16} H-520Z`} fill="#6D9AB6" opacity=".09" style={{ "--p": "-260px", animation: `run ${46 + i * 3}s linear infinite` }} />}
                  <path d={d} fill="none" stroke="#fff" strokeWidth="1.8" strokeOpacity={0.3 - i * 0.012} style={{ "--p": "-260px", animation: `run ${40 + i * 3}s linear infinite` }} />
                </g>
              );
            })}
            {CRESTS.map(([x, y, len, h], i) => {
              const st = { animation: `crest ${7 + i * 1.3}s ease-in-out ${-i * 1.7}s infinite`, transformBox: "fill-box", transformOrigin: "center" };
              return (
                <g key={i}>
                  <path d={crestD(x + 10, y + 9, len * 0.9, h * 0.8)} fill="#5F93B1" opacity=".38" style={st} />
                  <path d={crestD(x, y, len, h)} fill="#fff" style={st} />
                </g>
              );
            })}
            {sc.sparkles.map((sp, i) => (
              <line key={i} x1={sp.x} y1={sp.y} x2={sp.x + sp.w} y2={sp.y} stroke="#fff" strokeWidth="2" strokeLinecap="round" style={{ opacity: 0, animation: `tw 3.8s ease-in-out ${sp.delay}s infinite` }} />
            ))}
          </g>

          <g style={{ animation: "bob2 7s ease-in-out infinite alternate" }}>
            <path d={SHORE} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeOpacity=".85" strokeDasharray="120 26 60 40" style={{ animation: "dash 14s linear infinite" }} />
            <path d={SHORE} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeOpacity=".6" strokeDasharray="40 60" transform="translate(0,-9)" style={{ animation: "dash 20s linear infinite reverse" }} />
          </g>
          {[0, 1, 2].map((i) => (
            <path key={i} d={SHORE} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeDasharray="200 90 80 120" style={{ animation: `wash 6.5s ease-out ${-i * 2.2}s infinite` }} />
          ))}
        </g>

        <g transform={`translate(0 ${fg})`}>
          {sc.stalks.map((st, i) => (
            <g key={i} style={sway(st)}>
              <path d={st.d} fill="none" stroke="#C4AB72" strokeWidth="3" strokeLinecap="round" />
              <ellipse cx={st.tx} cy={st.ty} rx="4.5" ry="17" fill="#D8BC78" transform={`rotate(${st.rot} ${st.tx} ${st.ty})`} />
            </g>
          ))}
          {sc.blades.map((b, i) => (
            <path key={i} d={b.d} fill={b.fill} fillOpacity=".92" style={sway(b)} />
          ))}
        </g>
      </svg>
    </div>
  );
}