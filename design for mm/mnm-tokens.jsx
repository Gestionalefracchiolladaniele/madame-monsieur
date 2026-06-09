// Madame & Monsieur — Design Tokens + Shared Components v2
// Load with: <script type="text/babel" src="mnm-tokens.jsx"></script>

const MNM_TOKENS = {
  bg: '#0D0A1E',
  surface: '#13112C',
  glass: 'rgba(255,255,255,0.07)',
  gold: '#EAC84A',
  goldGlow: 'rgba(234,200,74,0.45)',
  goldBorder: 'rgba(234,200,74,0.68)',
  goldTint: 'rgba(234,200,74,0.16)',
  textPrimary: '#F2ECFF',
  textSecondary: '#9B8FC8',

  madame: {
    accent: '#E84DD8',
    accent2: '#A96CF5',
    gradient: 'linear-gradient(135deg, #E84DD8 0%, #A96CF5 100%)',
    glow: 'rgba(232,77,216,0.22)',
    glowStrong: 'rgba(232,77,216,0.55)',
    btnGradient: 'linear-gradient(135deg, #E84DD8 0%, #A96CF5 100%)',
  },
  monsieur: {
    accent: '#22C1F5',
    accent2: '#3D7AEE',
    gradient: 'linear-gradient(135deg, #22C1F5 0%, #3D7AEE 100%)',
    glow: 'rgba(34,193,245,0.22)',
    glowStrong: 'rgba(34,193,245,0.55)',
    btnGradient: 'linear-gradient(135deg, #22C1F5 0%, #3D7AEE 100%)',
  },
};

// ── Role background gradients (step 1-4) ────────────────────────
// Gradiente a tutto schermo da angoli opposti, molto più saturo
const ROLE_BG = {
  madame: {
    bg: '#0E0820',
    gradient: [
      'radial-gradient(ellipse 85% 55% at 5% 0%, rgba(232,77,216,0.38) 0%, transparent 100%)',
      'radial-gradient(ellipse 75% 65% at 95% 100%, rgba(169,108,245,0.32) 0%, transparent 100%)',
      'radial-gradient(ellipse 50% 40% at 50% 50%, rgba(13,10,30,0.6) 0%, transparent 100%)',
    ].join(', '),
  },
  monsieur: {
    bg: '#080D1E',
    gradient: [
      'radial-gradient(ellipse 85% 55% at 95% 0%, rgba(34,193,245,0.36) 0%, transparent 100%)',
      'radial-gradient(ellipse 75% 65% at 5% 100%, rgba(61,122,238,0.30) 0%, transparent 100%)',
      'radial-gradient(ellipse 50% 40% at 50% 50%, rgba(8,13,30,0.6) 0%, transparent 100%)',
    ].join(', '),
  },
};

// ── Combined bg (Step0 + Auth) — tutti e 4 i colori degli angoli ──
const combinedBgStyle = {
  background: '#0A0818',
  backgroundImage: [
    // Madame: rosa top-left
    'radial-gradient(ellipse 85% 60% at 0% 0%, rgba(232,77,216,0.42) 0%, transparent 65%)',
    // Monsieur: cyan top-right
    'radial-gradient(ellipse 85% 60% at 100% 0%, rgba(34,193,245,0.36) 0%, transparent 65%)',
    // Monsieur: navy bottom-left
    'radial-gradient(ellipse 75% 55% at 0% 100%, rgba(61,122,238,0.32) 0%, transparent 65%)',
    // Madame: viola bottom-right
    'radial-gradient(ellipse 75% 55% at 100% 100%, rgba(169,108,245,0.38) 0%, transparent 65%)',
    // Star dust
    'radial-gradient(1px 1px at 25% 35%, rgba(234,200,74,0.45) 0%, transparent 100%)',
    'radial-gradient(1px 1px at 75% 20%, rgba(255,255,255,0.25) 0%, transparent 100%)',
    'radial-gradient(1px 1px at 50% 65%, rgba(234,200,74,0.25) 0%, transparent 100%)',
    'radial-gradient(1px 1px at 80% 80%, rgba(255,255,255,0.2) 0%, transparent 100%)',
  ].join(', '),
};
function OrnamentalCornerSVG({ color }) {
  const g = color || MNM_TOKENS.gold;
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
      {/* Outer L */}
      <path d="M 4 44 L 4 4 L 44 4" stroke={g} strokeWidth="1.6" strokeLinecap="round"/>
      {/* Inner L */}
      <path d="M 12 36 L 12 12 L 36 12" stroke={g} strokeWidth="0.8" strokeLinecap="round" opacity="0.5"/>
      {/* Corner dot + halo */}
      <circle cx="4" cy="4" r="3" fill={g}/>
      <circle cx="4" cy="4" r="5.5" fill="none" stroke={g} strokeWidth="0.6" opacity="0.35"/>
      {/* End dots */}
      <circle cx="4" cy="38" r="1.4" fill={g} opacity="0.7"/>
      <circle cx="38" cy="4" r="1.4" fill={g} opacity="0.7"/>
    </svg>
  );
}

// ── Ornamental Frame (4 corners) ────────────────────────────────
function OrnamentalFrame({ topOffset = 50, bottomOffset = 20, color }) {
  const base = { position: 'absolute', pointerEvents: 'none', zIndex: 50 };
  return (
    <>
      <div style={{ ...base, top: topOffset, left: 12 }}>
        <OrnamentalCornerSVG color={color} />
      </div>
      <div style={{ ...base, top: topOffset, right: 12, transform: 'scaleX(-1)' }}>
        <OrnamentalCornerSVG color={color} />
      </div>
      <div style={{ ...base, bottom: bottomOffset, left: 12, transform: 'scaleY(-1)' }}>
        <OrnamentalCornerSVG color={color} />
      </div>
      <div style={{ ...base, bottom: bottomOffset, right: 12, transform: 'scale(-1,-1)' }}>
        <OrnamentalCornerSVG color={color} />
      </div>
    </>
  );
}

// ── Gold Diamond Divider ─────────────────────────────────────────
function GoldDivider() {
  const g = MNM_TOKENS.gold;
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '0 32px', opacity: 0.75,
    }}>
      <div style={{
        flex: 1, height: 1,
        background: `linear-gradient(to right, transparent, ${g})`,
      }} />
      <svg width="10" height="10" viewBox="0 0 10 10">
        <rect x="0" y="4.3" width="10" height="1.4" fill={g} transform="rotate(45 5 5)"/>
        <rect x="0" y="4.3" width="10" height="1.4" fill={g} transform="rotate(-45 5 5)"/>
      </svg>
      <div style={{
        flex: 1, height: 1,
        background: `linear-gradient(to left, transparent, ${g})`,
      }} />
    </div>
  );
}

// ── Screen BG texture ────────────────────────────────────────────
const screenBgStyle = {
  backgroundImage: 'radial-gradient(rgba(234,200,74,0.045) 1px, transparent 1px)',
  backgroundSize: '28px 28px',
};

// ── Phone Notch ──────────────────────────────────────────────────
function Notch() {
  return (
    <div style={{
      position: 'absolute', top: 0, left: '50%',
      transform: 'translateX(-50%)',
      width: 126, height: 34,
      background: '#000',
      borderRadius: '0 0 20px 20px',
      zIndex: 100,
    }} />
  );
}

// ── Progress Bar ─────────────────────────────────────────────────
function MNMProgressBar({ step, total = 4, role }) {
  const T = MNM_TOKENS;
  return (
    <div style={{ display: 'flex', gap: 7, padding: '0 32px' }}>
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} style={{
          flex: 1, height: 3, borderRadius: 2,
          background: i < step
            ? T.gold
            : 'rgba(255,255,255,0.13)',
          boxShadow: i < step
            ? `0 0 10px ${T.goldGlow}, 0 0 3px ${T.gold}`
            : 'none',
          transition: 'all 0.4s ease',
          position: 'relative',
          overflow: 'hidden',
        }}>
          {i < step && (
            <div style={{
              position: 'absolute', inset: 0,
              background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)',
              animation: 'shimmer 2s ease infinite',
            }} />
          )}
        </div>
      ))}
    </div>
  );
}

// ── Gold Pill Button ─────────────────────────────────────────────
function GoldButton({ children, gradient, onClick, style }) {
  const [hov, setHov] = React.useState(false);
  const T = MNM_TOKENS;
  return (
    <button
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      onClick={onClick}
      style={{
        width: '100%', height: 60, borderRadius: 50,
        border: 'none',
        background: gradient || T.gold,
        color: gradient ? '#fff' : '#0D0A1E',
        fontFamily: 'Playfair Display, serif',
        fontWeight: 700, fontSize: 16, letterSpacing: 1.5,
        cursor: 'pointer',
        boxShadow: hov
          ? `0 0 40px ${T.goldGlow}, 0 8px 28px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.2)`
          : `0 0 20px ${T.goldGlow}, 0 4px 16px rgba(0,0,0,0.3)`,
        transition: 'all 0.3s ease',
        transform: hov ? 'translateY(-2px)' : 'none',
        position: 'relative', overflow: 'hidden',
        ...style,
      }}>
      {/* Shimmer overlay */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.15) 50%, transparent 100%)',
        animation: 'shimmer 3s ease infinite',
        borderRadius: 'inherit',
      }} />
      <span style={{ position: 'relative', zIndex: 1 }}>{children}</span>
    </button>
  );
}

// ── Chip ─────────────────────────────────────────────────────────
function MNMChip({ label, selected, role, onToggle }) {
  const T = MNM_TOKENS;
  const tok = T[role];
  return (
    <button
      onClick={onToggle}
      style={{
        padding: '10px 20px', borderRadius: 50,
        border: selected
          ? `2px solid ${T.gold}`
          : `1.5px solid rgba(234,200,74,0.28)`,
        background: selected
          ? (role === 'madame'
              ? 'rgba(204,42,181,0.25)'
              : 'rgba(10,153,220,0.25)')
          : 'transparent',
        color: selected ? T.textPrimary : T.textSecondary,
        fontFamily: 'Inter, sans-serif',
        fontSize: 14, fontWeight: selected ? 600 : 400,
        cursor: 'pointer', letterSpacing: 0.5,
        boxShadow: selected
          ? `0 0 18px ${tok.glowStrong}, inset 0 0 10px ${tok.glow}`
          : 'none',
        transition: 'all 0.25s ease',
        whiteSpace: 'nowrap',
      }}>
      {label}
    </button>
  );
}

// ── Style Card ───────────────────────────────────────────────────
function StyleCard({ icon, label, selected, role, onToggle, fullWidth }) {
  const T = MNM_TOKENS;
  const tok = T[role];
  return (
    <button
      onClick={onToggle}
      style={{
        flex: fullWidth ? '0 0 100%' : '1 1 calc(50% - 8px)',
        minHeight: 90, borderRadius: 20,
        border: selected
          ? `2px solid ${T.gold}`
          : `1.5px solid ${T.goldBorder}`,
        background: selected
          ? (role === 'madame'
              ? 'rgba(204,42,181,0.22)'
              : 'rgba(10,153,220,0.22)')
          : T.glass,
        backdropFilter: 'blur(12px)',
        color: T.textPrimary, cursor: 'pointer',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        gap: 8, padding: '16px 12px',
        boxShadow: selected
          ? `0 0 28px ${tok.glowStrong}`
          : `0 0 8px ${T.goldGlow}`,
        transition: 'all 0.25s ease',
        position: 'relative', overflow: 'hidden',
      }}>
      {selected && (
        <div style={{
          position: 'absolute', top: 8, right: 10,
          width: 18, height: 18, borderRadius: '50%',
          background: T.gold,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 10, color: '#0D0A1E', fontWeight: 700,
        }}>✓</div>
      )}
      <span style={{ fontSize: 28 }}>{icon}</span>
      <span style={{
        fontFamily: 'Inter, sans-serif',
        fontSize: fullWidth ? 14 : 12,
        fontWeight: selected ? 600 : 400,
        textAlign: 'center',
        color: selected ? T.textPrimary : T.textSecondary,
      }}>{label}</span>
    </button>
  );
}

// ── Radio Item ───────────────────────────────────────────────────
function RadioItem({ label, selected, onSelect }) {
  const T = MNM_TOKENS;
  return (
    <button
      onClick={onSelect}
      style={{
        width: '100%',
        display: 'flex', alignItems: 'center', gap: 16,
        padding: '18px 20px', borderRadius: 16,
        border: selected
          ? `1.5px solid ${T.gold}`
          : `1.5px solid rgba(234,200,74,0.18)`,
        background: selected
          ? `rgba(234,200,74,0.08)`
          : 'rgba(255,255,255,0.02)',
        cursor: 'pointer',
        transition: 'all 0.25s ease',
        boxShadow: selected
          ? `0 0 20px ${T.goldGlow}, inset 0 0 12px rgba(234,200,74,0.05)`
          : 'none',
      }}>
      <div style={{
        width: 22, height: 22, borderRadius: '50%',
        border: selected
          ? `2px solid ${T.gold}`
          : `2px solid rgba(234,200,74,0.35)`,
        background: selected ? T.gold : 'transparent',
        boxShadow: selected ? `0 0 12px ${T.goldGlow}` : 'none',
        flexShrink: 0,
        transition: 'all 0.25s ease',
      }} />
      <span style={{
        fontFamily: 'Inter, sans-serif', fontSize: 15,
        color: selected ? T.textPrimary : T.textSecondary,
        fontWeight: selected ? 500 : 400,
        textAlign: 'left',
      }}>{label}</span>
    </button>
  );
}

// ── Avatar Slot (pulsing glow) ───────────────────────────────────
function AvatarSlot({ size = 120, role }) {
  const T = MNM_TOKENS;
  const rgb = role === 'madame' ? '232,77,216' : role === 'monsieur' ? '34,193,245' : '234,200,74';
  const color = role === 'madame' ? T.madame.accent : role === 'monsieur' ? T.monsieur.accent : T.gold;
  return (
    <div
      className="avatar-pulse"
      style={{
        '--rgb': rgb,
        width: size, height: size, borderRadius: '50%',
        border: `2px solid ${color}`,
        background: T.surface,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        gap: 4, cursor: 'pointer',
        position: 'relative', overflow: 'hidden',
      }}>
      <div style={{
        position: 'absolute', inset: 0,
        background: `radial-gradient(circle at center, rgba(${rgb},0.10) 0%, transparent 70%)`,
      }} />
      <span style={{ fontSize: 30, color, position: 'relative' }}>+</span>
      <span style={{
        fontSize: 10, color: T.textSecondary,
        fontFamily: 'Inter, sans-serif', letterSpacing: 0.5,
        position: 'relative',
      }}>Foto</span>
    </div>
  );
}

// ── Section Label (gradient text when role provided) ─────────────
function SectionLabel({ children, sub, role }) {
  const T = MNM_TOKENS;
  const accentColor = role === 'madame' ? T.madame.accent : role === 'monsieur' ? T.monsieur.accent : null;
  const titleStyle = accentColor ? {
    background: `linear-gradient(135deg, #ffffff 20%, ${accentColor} 100%)`,
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  } : { color: T.textPrimary };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <h2 style={{
        margin: 0,
        fontFamily: 'Playfair Display, serif',
        fontStyle: 'italic', fontSize: 26,
        fontWeight: 700, lineHeight: 1.25,
        ...titleStyle,
      }}>{children}</h2>
      {sub && (
        <p style={{
          margin: 0,
          fontFamily: 'Inter, sans-serif',
          fontSize: 13, color: T.textSecondary,
          lineHeight: 1.5,
        }}>{sub}</p>
      )}
    </div>
  );
}

// ── Logo ─────────────────────────────────────────────────────────
function MNMLogo({ size = 20, center = false }) {
  const T = MNM_TOKENS;
  return (
    <div style={{
      fontFamily: 'Playfair Display, serif',
      fontStyle: 'italic', fontSize: size,
      color: T.textPrimary, letterSpacing: 0.5,
      textAlign: center ? 'center' : 'left',
      textShadow: `0 0 30px rgba(234,200,74,0.2)`,
    }}>
      Madame <span style={{ color: T.gold }}>& </span>Monsieur
    </div>
  );
}

// ── Step number badge ────────────────────────────────────────────
function StepBadge({ step, total }) {
  const T = MNM_TOKENS;
  return (
    <div style={{
      fontFamily: 'Inter, sans-serif',
      fontSize: 11, letterSpacing: 2,
      color: T.gold, textTransform: 'uppercase',
      opacity: 0.85,
    }}>
      {String(step).padStart(2, '0')} <span style={{ opacity: 0.4 }}>/ {String(total).padStart(2, '0')}</span>
    </div>
  );
}

Object.assign(window, {
  MNM_TOKENS,
  ROLE_BG,
  combinedBgStyle,
  OrnamentalCornerSVG,
  OrnamentalFrame,
  GoldDivider,
  screenBgStyle,
  Notch,
  MNMProgressBar,
  GoldButton,
  MNMChip,
  StyleCard,
  RadioItem,
  AvatarSlot,
  SectionLabel,
  MNMLogo,
  StepBadge,
});
