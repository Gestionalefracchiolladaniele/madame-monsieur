// mnm-icons.jsx — Icons, TabBar, ImagePlaceholder, ScoreRing
// Load with: <script type="text/babel" src="mnm-icons.jsx"></script>

// ── SVG Icons ─────────────────────────────────────────────────────
const Icons = {
  home: (color, size = 22) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M3 10.5L12 3l9 7.5V21a1 1 0 01-1 1H5a1 1 0 01-1-1V10.5z" stroke={color} strokeWidth="1.8" strokeLinejoin="round"/>
      <path d="M9 22V13h6v9" stroke={color} strokeWidth="1.8" strokeLinejoin="round"/>
    </svg>
  ),
  analisi: (color, size = 22) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M12 2l2.09 6.43H21l-5.47 3.97 2.09 6.43L12 14.86l-5.62 4.08 2.09-6.43L3 8.43h6.91L12 2z" stroke={color} strokeWidth="1.7" strokeLinejoin="round"/>
    </svg>
  ),
  storico: (color, size = 22) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <rect x="3" y="3" width="7.5" height="7.5" rx="1.5" stroke={color} strokeWidth="1.8"/>
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" stroke={color} strokeWidth="1.8"/>
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" stroke={color} strokeWidth="1.8"/>
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" stroke={color} strokeWidth="1.8"/>
    </svg>
  ),
  impostazioni: (color, size = 22) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="3" stroke={color} strokeWidth="1.8"/>
      <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" stroke={color} strokeWidth="1.8"/>
    </svg>
  ),
};

// ── Tab Bar ───────────────────────────────────────────────────────
function TabBar({ role, activeTab }) {
  const T = MNM_TOKENS;
  const tok = T[role] || T.madame;
  const rgb = role === 'madame' ? '232,77,216' : '34,193,245';
  const tabs = [
    { id: 'home', label: 'Home' },
    { id: 'analisi', label: 'Analisi' },
    { id: 'storico', label: 'Storico' },
    { id: 'impostazioni', label: 'Info' },
  ];
  return (
    <div style={{
      position: 'absolute', bottom: 16, left: 16, right: 16,
      height: 64,
      background: 'rgba(10,8,28,0.82)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      borderRadius: 28,
      border: `1px solid rgba(234,200,74,0.22)`,
      display: 'flex', alignItems: 'center',
      padding: '0 6px',
      zIndex: 200,
      boxShadow: '0 4px 24px rgba(0,0,0,0.45)',
    }}>
      {tabs.map(tab => {
        const active = activeTab === tab.id;
        return (
          <div key={tab.id} style={{
            flex: 1, height: '100%',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            gap: 3, position: 'relative',
          }}>
            {active && (
              <div style={{
                position: 'absolute', inset: '8px 4px',
                background: `rgba(${rgb},0.22)`,
                borderRadius: 16,
                border: `1px solid rgba(${rgb},0.35)`,
              }} />
            )}
            <div style={{ position: 'relative', zIndex: 1 }}>
              {Icons[tab.id](active ? tok.accent : T.textSecondary, 20)}
            </div>
            {active && (
              <span style={{
                fontFamily: 'Inter, sans-serif', fontSize: 9,
                color: tok.accent, fontWeight: 600,
                letterSpacing: 0.5, position: 'relative', zIndex: 1,
              }}>{tab.label}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Image Placeholder ─────────────────────────────────────────────
function ImagePlaceholder({ width, height, label, role, style }) {
  const T = MNM_TOKENS;
  const rgb = role === 'madame' ? '232,77,216' : role === 'monsieur' ? '34,193,245' : '234,200,74';
  return (
    <div style={{
      width, height,
      background: `rgba(${rgb},0.08)`,
      border: `1.5px solid rgba(${rgb},0.25)`,
      borderRadius: 16,
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      gap: 8, overflow: 'hidden',
      position: 'relative',
      ...style,
    }}>
      <div style={{
        position: 'absolute', inset: 0,
        background: `radial-gradient(ellipse at center, rgba(${rgb},0.12) 0%, transparent 70%)`,
      }} />
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" style={{ opacity: 0.4 }}>
        <rect x="3" y="3" width="18" height="18" rx="4" stroke={`rgba(${rgb},1)`} strokeWidth="1.5"/>
        <circle cx="8.5" cy="8.5" r="1.5" stroke={`rgba(${rgb},1)`} strokeWidth="1.5"/>
        <path d="M3 16l5-5 4 4 3-3 6 6" stroke={`rgba(${rgb},1)`} strokeWidth="1.5" strokeLinejoin="round"/>
      </svg>
      {label && (
        <span style={{
          fontFamily: 'Inter, sans-serif', fontSize: 10,
          color: `rgba(${rgb},0.6)`, letterSpacing: 1,
          textTransform: 'uppercase', position: 'relative',
        }}>{label}</span>
      )}
    </div>
  );
}

// ── Score Ring ────────────────────────────────────────────────────
function ScoreRing({ score, role }) {
  const [displayed, setDisplayed] = React.useState(0);
  const T = MNM_TOKENS;
  const tok = T[role];
  const r = 80;
  const circ = 2 * Math.PI * r;
  const filled = (displayed / 100) * circ;

  React.useEffect(() => {
    let n = 0;
    const iv = setInterval(() => {
      n += 2;
      if (n >= score) { setDisplayed(score); clearInterval(iv); }
      else setDisplayed(n);
    }, 18);
    return () => clearInterval(iv);
  }, [score]);

  return (
    <div style={{ position: 'relative', width: 200, height: 200 }}>
      <svg width="200" height="200" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="100" cy="100" r={r} fill="none"
          stroke="rgba(255,255,255,0.07)" strokeWidth="10"/>
        <circle cx="100" cy="100" r={r} fill="none"
          stroke={T.gold} strokeWidth="10"
          strokeDasharray={`${filled} ${circ - filled}`}
          strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 10px ${T.goldGlow})` }}/>
      </svg>
      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <div style={{
          fontFamily: 'Playfair Display, serif',
          fontSize: 52, fontWeight: 700,
          background: `linear-gradient(135deg, #fff 0%, ${tok.accent} 100%)`,
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          lineHeight: 1,
        }}>{displayed}</div>
        <div style={{
          fontFamily: 'Inter, sans-serif',
          fontSize: 9, color: T.gold,
          letterSpacing: 2, textTransform: 'uppercase', marginTop: 4,
        }}>Glow Up Score</div>
      </div>
    </div>
  );
}

Object.assign(window, { Icons, TabBar, ImagePlaceholder, ScoreRing });
