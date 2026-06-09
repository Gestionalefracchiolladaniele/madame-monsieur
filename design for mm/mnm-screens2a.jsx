// mnm-screens2a.jsx — Auth + Home + HomePostGen
// Load with: <script type="text/babel" src="mnm-screens2a.jsx"></script>

// ── Auth ──────────────────────────────────────────────────────────
function ScreenAuth() {
  const [pressed, setPressed] = React.useState(false);
  const T = MNM_TOKENS;

  return (
    <div style={{
      width: '100%', height: '100%',
      ...combinedBgStyle,
      display: 'flex', flexDirection: 'column',
      alignItems: 'center',
      position: 'relative', overflow: 'hidden',
    }}>
      <Notch />
      <div style={{ height: 88 }} />

      {/* Logo area */}
      <div style={{ textAlign: 'center', padding: '0 32px' }}>
        <div style={{
          fontFamily: 'Playfair Display, serif', fontStyle: 'italic',
          fontSize: 34, color: T.textPrimary,
          textShadow: `0 0 40px rgba(234,200,74,0.2)`,
        }}>
          Madame <span style={{ color: T.gold }}>&amp;</span> Monsieur
        </div>
        <div style={{
          fontFamily: 'Inter, sans-serif', fontSize: 10,
          color: T.textSecondary, letterSpacing: 3,
          textTransform: 'uppercase', marginTop: 10,
        }}>AI Beauty &amp; Style</div>
      </div>

      <div style={{ marginTop: 28, width: '100%', padding: '0 28px' }}>
        <GoldDivider />
      </div>

      {/* Center G button */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: 20,
      }}>
        {/* G button */}
        <button
          onMouseDown={() => setPressed(true)}
          onMouseUp={() => setPressed(false)}
          onMouseLeave={() => setPressed(false)}
          style={{
            width: 148, height: 148, borderRadius: '50%',
            background: 'rgba(10,8,24,0.60)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: `1.5px solid rgba(234,200,74,0.40)`,
            cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: pressed
              ? `0 0 20px rgba(234,200,74,0.2)`
              : `0 0 56px rgba(232,77,216,0.35), 0 0 56px rgba(34,193,245,0.25), inset 0 1px 0 rgba(255,255,255,0.08)`,
            transition: 'all 0.18s ease',
            transform: pressed ? 'scale(0.93)' : 'scale(1)',
            position: 'relative', overflow: 'hidden',
          }}>
          <svg width="90" height="102" viewBox="0 0 90 102" style={{ overflow: 'visible' }}>
            <defs>
              <linearGradient id="gLetterGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%"   stopColor="#E84DD8" />
                <stop offset="45%"  stopColor="#A96CF5" />
                <stop offset="100%" stopColor="#22C1F5" />
              </linearGradient>
            </defs>
            <text
              x="4" y="92"
              fontFamily="Playfair Display, serif"
              fontStyle="italic"
              fontWeight="700"
              fontSize="96"
              fill="url(#gLetterGrad)"
              style={{ filter: 'drop-shadow(0 0 16px rgba(232,77,216,0.55))' }}
            >G</text>
          </svg>
        </button>

        {/* Label */}
        <div style={{
          fontFamily: 'Inter, sans-serif', fontSize: 13,
          color: T.textSecondary, letterSpacing: 0.5, textAlign: 'center',
        }}>
          Accedi con Google
        </div>

        {/* Dot indicators */}
        <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
          {[0, 1, 2].map(i => (
            <div key={i} style={{
              width: i === 1 ? 18 : 6, height: 6, borderRadius: 3,
              background: i === 1 ? T.gold : 'rgba(234,200,74,0.25)',
              transition: 'all 0.3s ease',
            }} />
          ))}
        </div>
      </div>

      {/* Bottom note */}
      <div style={{ paddingBottom: 48, textAlign: 'center', padding: '0 40px 48px' }}>
        <p style={{
          margin: 0, fontFamily: 'Inter, sans-serif',
          fontSize: 11, color: T.textSecondary,
          lineHeight: 1.6,
        }}>
          Accedendo accetti i nostri{' '}
          <span style={{ color: T.gold }}>Termini di servizio</span>
          {' '}e la{' '}
          <span style={{ color: T.gold }}>Privacy Policy</span>
        </p>
      </div>
    </div>
  );
}

// ── Home ──────────────────────────────────────────────────────────
function ScreenHome({ role }) {
  const T = MNM_TOKENS;
  const tok = T[role];
  const rgb = role === 'madame' ? '232,77,216' : '34,193,245';
  const [activeCategory, setActiveCategory] = React.useState(0);
  const categories = ['Capelli & Viso', 'Makeup & Pelle', 'Stile & Outfit', 'Body Art'];
  const presets = ['Naturale', 'Smoky', 'Bold', 'Editoriale', 'Estate'];

  return (
    <div style={{
      width: '100%', height: '100%',
      ...roleBgStyle(role),
      display: 'flex', flexDirection: 'column',
      position: 'relative', overflow: 'hidden',
    }}>
      <Notch />

      {/* Floating header */}
      <div style={{
        position: 'absolute', top: 44, left: 0, right: 0,
        padding: '12px 20px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        zIndex: 10,
      }}>
        <div style={{
          fontFamily: 'Playfair Display, serif', fontStyle: 'italic',
          fontSize: 17, color: T.textPrimary,
        }}>M <span style={{ color: T.gold }}>&amp;</span> M</div>
        <div style={{
          width: 36, height: 36, borderRadius: '50%',
          border: `1.5px solid ${T.gold}`,
          background: `rgba(${rgb},0.2)`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 16,
        }}>👤</div>
      </div>

      {/* Photo area — full bleed top */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 420 }}>
        <ImagePlaceholder
          width="100%" height="100%"
          label="La tua foto" role={role}
          style={{ borderRadius: 0, border: 'none' }}
        />
        {/* Gradient overlay fading to bg */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0, height: 120,
          background: `linear-gradient(to bottom, transparent, ${ROLE_BG[role].bg})`,
        }} />
      </div>

      {/* Bottom glass card */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        top: 390,
        background: 'rgba(10,8,24,0.72)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderTop: `1px solid rgba(${rgb},0.2)`,
        borderRadius: '28px 28px 0 0',
        padding: '18px 18px 90px',
        display: 'flex', flexDirection: 'column', gap: 14,
        zIndex: 5,
      }}>
        {/* Category scroll */}
        <div style={{ display: 'flex', gap: 8, overflowX: 'hidden' }}>
          {categories.map((c, i) => (
            <button key={i} onClick={() => setActiveCategory(i)} style={{
              padding: '8px 14px', borderRadius: 50, flexShrink: 0,
              border: activeCategory === i ? `1.5px solid ${tok.accent}` : `1.5px solid rgba(${rgb},0.25)`,
              background: activeCategory === i ? `rgba(${rgb},0.25)` : `rgba(${rgb},0.07)`,
              color: activeCategory === i ? T.textPrimary : T.textSecondary,
              fontFamily: 'Inter, sans-serif', fontSize: 12,
              fontWeight: activeCategory === i ? 600 : 400,
              cursor: 'pointer', transition: 'all 0.2s',
              boxShadow: activeCategory === i ? `0 0 12px rgba(${rgb},0.35)` : 'none',
            }}>{c}</button>
          ))}
        </div>

        {/* Presets */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: T.textSecondary, letterSpacing: 1, textTransform: 'uppercase' }}>I tuoi preset</span>
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, color: T.gold }}>✦ Per te</span>
          </div>
          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
            {presets.map((p, i) => (
              <button key={i} style={{
                padding: '7px 14px', borderRadius: 50,
                border: `1px solid rgba(${rgb},0.28)`,
                background: i === 0 ? `rgba(${rgb},0.22)` : 'transparent',
                color: i === 0 ? T.textPrimary : T.textSecondary,
                fontFamily: 'Inter, sans-serif', fontSize: 12,
                cursor: 'pointer',
              }}>{p}</button>
            ))}
          </div>
        </div>

        {/* Text input */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          background: 'rgba(255,255,255,0.05)',
          border: `1px solid rgba(${rgb},0.22)`,
          borderRadius: 14, padding: '0 14px', height: 46,
        }}>
          <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: T.textSecondary, flex: 1 }}>
            Descrivi il look che vuoi...
          </span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M12 2a3 3 0 00-3 3v7a3 3 0 006 0V5a3 3 0 00-3-3z" stroke={T.textSecondary} strokeWidth="1.8"/>
            <path d="M19 10v2a7 7 0 01-14 0v-2M12 19v3M9 22h6" stroke={T.textSecondary} strokeWidth="1.8" strokeLinecap="round"/>
          </svg>
        </div>

        {/* GENERA button */}
        <GoldButton gradient={tok.btnGradient}>GENERA ✦</GoldButton>
      </div>

      <TabBar role={role} activeTab="home" />
    </div>
  );
}

// ── Home Post-Generazione ─────────────────────────────────────────
function ScreenHomePostGen({ role }) {
  const T = MNM_TOKENS;
  const tok = T[role];
  const rgb = role === 'madame' ? '232,77,216' : '34,193,245';

  return (
    <div style={{
      width: '100%', height: '100%',
      background: '#0A0818',
      position: 'relative', overflow: 'hidden',
    }}>
      <Notch />

      {/* Score card */}
      <div style={{
        position: 'absolute', top: 52, left: 16, right: 16,
        background: 'rgba(10,8,24,0.78)',
        backdropFilter: 'blur(20px)',
        borderRadius: 16,
        border: `1px solid rgba(234,200,74,0.35)`,
        padding: '12px 16px',
        display: 'flex', alignItems: 'center', gap: 12,
        zIndex: 10,
        boxShadow: `0 0 20px rgba(234,200,74,0.12)`,
      }}>
        {/* Mini ring */}
        <svg width="40" height="40" style={{ transform: 'rotate(-90deg)', flexShrink: 0 }}>
          <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4"/>
          <circle cx="20" cy="20" r="16" fill="none" stroke={T.gold} strokeWidth="4"
            strokeDasharray="91 100" strokeLinecap="round"/>
        </svg>
        <div>
          <div style={{ fontFamily: 'Playfair Display, serif', fontSize: 13, color: T.textPrimary }}>
            Questo look si adatta al <span style={{ color: T.gold, fontWeight: 700 }}>92%</span> al tuo profilo
          </div>
          <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, color: T.textSecondary, marginTop: 2 }}>
            Basato sulla tua Armocromia e Tipologia
          </div>
        </div>
      </div>

      {/* Before / After split */}
      <div style={{ position: 'absolute', inset: 0, display: 'flex' }}>
        {/* Before */}
        <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
          <ImagePlaceholder width="100%" height="100%"
            label="Prima" role={null}
            style={{ borderRadius: 0, border: 'none', filter: 'saturate(0.5) brightness(0.85)' }} />
          <div style={{
            position: 'absolute', bottom: 100, left: 10,
            fontFamily: 'Inter, sans-serif', fontSize: 10,
            color: 'rgba(255,255,255,0.6)', letterSpacing: 2, textTransform: 'uppercase',
            background: 'rgba(0,0,0,0.4)', padding: '4px 10px', borderRadius: 20,
          }}>Prima</div>
        </div>
        {/* After */}
        <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
          <ImagePlaceholder width="100%" height="100%"
            label="Dopo" role={role}
            style={{ borderRadius: 0, border: 'none' }} />
          <div style={{
            position: 'absolute', bottom: 100, right: 10,
            fontFamily: 'Inter, sans-serif', fontSize: 10,
            color: tok.accent, letterSpacing: 2, textTransform: 'uppercase',
            background: `rgba(${rgb},0.25)`, padding: '4px 10px', borderRadius: 20,
            border: `1px solid rgba(${rgb},0.4)`,
          }}>Dopo</div>
        </div>
        {/* Gold handle */}
        <div style={{
          position: 'absolute', top: 0, bottom: 0,
          left: '50%', transform: 'translateX(-50%)',
          width: 2, background: T.gold,
          boxShadow: `0 0 16px ${T.goldGlow}, 0 0 4px ${T.gold}`,
          zIndex: 5,
        }}>
          <div style={{
            position: 'absolute', top: '50%', left: '50%',
            transform: 'translate(-50%,-50%)',
            width: 36, height: 36, borderRadius: '50%',
            background: T.gold,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: `0 0 20px ${T.goldGlow}`,
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M9 18l-6-6 6-6M15 6l6 6-6 6" stroke="#0D0A1E" strokeWidth="2.5" strokeLinecap="round"/>
            </svg>
          </div>
        </div>
      </div>

      {/* Bottom action pill */}
      <div style={{
        position: 'absolute', bottom: 90, left: 20, right: 20,
        background: 'rgba(10,8,24,0.82)',
        backdropFilter: 'blur(20px)',
        borderRadius: 20,
        border: `1px solid rgba(234,200,74,0.22)`,
        padding: '14px 16px',
        display: 'flex', justifyContent: 'space-around',
        zIndex: 10,
      }}>
        {[
          { icon: '💾', label: 'Salva' },
          { icon: '↗', label: 'Condividi' },
          { icon: '↺', label: 'Rigenera' },
          { icon: '✕', label: 'Elimina' },
        ].map(({ icon, label }) => (
          <button key={label} style={{
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', gap: 4,
            background: 'none', border: 'none', cursor: 'pointer',
          }}>
            <span style={{ fontSize: 18 }}>{icon}</span>
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, color: T.textSecondary }}>
              {label}
            </span>
          </button>
        ))}
      </div>

      <TabBar role={role} activeTab="home" />
    </div>
  );
}

Object.assign(window, { ScreenAuth, ScreenHome, ScreenHomePostGen });
