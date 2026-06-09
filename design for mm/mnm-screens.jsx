// Madame & Monsieur — Onboarding Screens v6
// Gradient text titles, glass card, pulsing avatar, role colors
// Load with: <script type="text/babel" src="mnm-screens.jsx"></script>

// ── Screen background helper ──────────────────────────────────────
function roleBgStyle(role) {
  const rb = ROLE_BG[role];
  return {
    background: rb.bg,
    backgroundImage: rb.gradient + ', ' + [
      'radial-gradient(1px 1px at 20% 30%, rgba(234,200,74,0.35) 0%, transparent 100%)',
      'radial-gradient(1px 1px at 75% 15%, rgba(255,255,255,0.2) 0%, transparent 100%)',
      'radial-gradient(1px 1px at 55% 70%, rgba(234,200,74,0.2) 0%, transparent 100%)',
    ].join(', '),
  };
}

// ── Glass card ────────────────────────────────────────────────────
function GlassCard({ children, role, style }) {
  const rgb = role === 'madame' ? '232,77,216' : '34,193,245';
  return (
    <div style={{
      margin: '16px 16px 32px',
      flex: 1,
      background: 'rgba(10,8,24,0.52)',
      backdropFilter: 'blur(22px)',
      WebkitBackdropFilter: 'blur(22px)',
      borderRadius: 28,
      border: `1px solid rgba(${rgb},0.22)`,
      display: 'flex', flexDirection: 'column',
      padding: '24px 22px',
      gap: 16,
      overflow: 'hidden',
      boxShadow: `inset 0 1px 0 rgba(255,255,255,0.06)`,
      ...style,
    }}>
      {children}
    </div>
  );
}

// ── Step 0: Role Selection ────────────────────────────────────────
function ScreenStep0() {
  const [chosen, setChosen] = React.useState(null);
  const T = MNM_TOKENS;

  return (
    <div style={{
      width: '100%', height: '100%',
      ...combinedBgStyle,
      display: 'flex', flexDirection: 'column',
      position: 'relative', overflow: 'hidden',
    }}>
      <Notch />
      <div style={{
        position: 'absolute', top: '38%', left: '50%',
        transform: 'translate(-50%,-50%)',
        width: 340, height: 340, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(234,200,74,0.07) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      <div style={{ height: 52 }} />

      <div style={{ padding: '20px 32px 0', textAlign: 'center' }}>
        <MNMLogo size={26} center />
        <div style={{
          fontFamily: 'Inter, sans-serif', fontSize: 10, letterSpacing: 3,
          textTransform: 'uppercase', color: T.textSecondary, marginTop: 8,
        }}>Scegli il tuo universo</div>
      </div>

      <div style={{ marginTop: 20 }}><GoldDivider /></div>

      <div style={{ flex: 1, display: 'flex', padding: '22px 24px 0', gap: 12 }}>

        {/* MADAME card */}
        <button
          onClick={() => setChosen(chosen === 'madame' ? null : 'madame')}
          style={{
            flex: 1, borderRadius: 24,
            border: chosen === 'madame' ? `2px solid ${T.gold}` : `1.5px solid rgba(234,200,74,0.28)`,
            background: chosen === 'madame' ? 'rgba(232,77,216,0.22)' : 'rgba(232,77,216,0.08)',
            cursor: 'pointer',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            gap: 18, padding: '28px 14px',
            position: 'relative', overflow: 'hidden',
            transition: 'all 0.4s cubic-bezier(0.4,0,0.2,1)',
            boxShadow: chosen === 'madame'
              ? `0 0 48px rgba(232,77,216,0.50), 0 0 16px rgba(232,77,216,0.25)`
              : '0 0 12px rgba(232,77,216,0.1)',
          }}>
          <div style={{
            position: 'absolute', top: 0, left: 0, right: 0, height: 3,
            background: T.madame.gradient, borderRadius: '24px 24px 0 0',
            boxShadow: chosen === 'madame' ? `0 0 14px ${T.madame.glowStrong}` : 'none',
            transition: 'box-shadow 0.4s ease',
          }} />
          <div style={{
            width: 68, height: 68, borderRadius: '50%',
            background: chosen === 'madame' ? T.madame.gradient : 'rgba(232,77,216,0.16)',
            border: `1.5px solid ${chosen === 'madame' ? 'rgba(234,200,74,0.7)' : 'rgba(232,77,216,0.40)'}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 30, color: '#fff',
            transition: 'all 0.4s ease',
            boxShadow: chosen === 'madame' ? `0 0 28px ${T.madame.glowStrong}` : 'none',
          }}>♀</div>
          <div style={{
            fontFamily: 'Playfair Display, serif', fontWeight: 700, fontSize: 22, letterSpacing: 5,
            color: chosen === 'madame' ? T.textPrimary : T.textSecondary, transition: 'color 0.3s',
          }}>MADAME</div>
          <div style={{
            fontFamily: 'Inter, sans-serif', fontSize: 11, lineHeight: 1.6,
            color: T.textSecondary, textAlign: 'center', letterSpacing: 0.3,
          }}>Il tuo stile,{'\n'}reinventato</div>
          {chosen === 'madame' && (
            <div style={{
              width: 30, height: 30, borderRadius: '50%', background: T.gold,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 14, color: '#0D0A1E', fontWeight: 700,
              animation: 'popIn 0.3s ease', boxShadow: `0 0 16px ${T.goldGlow}`,
            }}>✓</div>
          )}
        </button>

        {/* MONSIEUR card */}
        <button
          onClick={() => setChosen(chosen === 'monsieur' ? null : 'monsieur')}
          style={{
            flex: 1, borderRadius: 24,
            border: chosen === 'monsieur' ? `2px solid ${T.gold}` : `1.5px solid rgba(234,200,74,0.28)`,
            background: chosen === 'monsieur' ? 'rgba(34,193,245,0.22)' : 'rgba(34,193,245,0.08)',
            cursor: 'pointer',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            gap: 18, padding: '28px 14px',
            position: 'relative', overflow: 'hidden',
            transition: 'all 0.4s cubic-bezier(0.4,0,0.2,1)',
            boxShadow: chosen === 'monsieur'
              ? `0 0 48px rgba(34,193,245,0.50), 0 0 16px rgba(34,193,245,0.25)`
              : '0 0 12px rgba(34,193,245,0.1)',
          }}>
          <div style={{
            position: 'absolute', top: 0, left: 0, right: 0, height: 3,
            background: T.monsieur.gradient, borderRadius: '24px 24px 0 0',
            boxShadow: chosen === 'monsieur' ? `0 0 14px ${T.monsieur.glowStrong}` : 'none',
            transition: 'box-shadow 0.4s ease',
          }} />
          <div style={{
            width: 68, height: 68, borderRadius: '50%',
            background: chosen === 'monsieur' ? T.monsieur.gradient : 'rgba(34,193,245,0.16)',
            border: `1.5px solid ${chosen === 'monsieur' ? 'rgba(234,200,74,0.7)' : 'rgba(34,193,245,0.40)'}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 30, color: '#fff',
            transition: 'all 0.4s ease',
            boxShadow: chosen === 'monsieur' ? `0 0 28px ${T.monsieur.glowStrong}` : 'none',
          }}>♂</div>
          <div style={{
            fontFamily: 'Playfair Display, serif', fontWeight: 700, fontSize: 22, letterSpacing: 5,
            color: chosen === 'monsieur' ? T.textPrimary : T.textSecondary, transition: 'color 0.3s',
          }}>MONSIEUR</div>
          <div style={{
            fontFamily: 'Inter, sans-serif', fontSize: 11, lineHeight: 1.6,
            color: T.textSecondary, textAlign: 'center', letterSpacing: 0.3,
          }}>Il tuo stile,{'\n'}reinventato</div>
          {chosen === 'monsieur' && (
            <div style={{
              width: 30, height: 30, borderRadius: '50%', background: MNM_TOKENS.gold,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 14, color: '#0D0A1E', fontWeight: 700,
              animation: 'popIn 0.3s ease', boxShadow: `0 0 16px ${MNM_TOKENS.goldGlow}`,
            }}>✓</div>
          )}
        </button>
      </div>

      <div style={{ padding: '20px 28px 40px' }}>
        {chosen ? (
          <GoldButton gradient={MNM_TOKENS[chosen].btnGradient}>
            Entra come {chosen === 'madame' ? 'Madame' : 'Monsieur'} →
          </GoldButton>
        ) : (
          <div style={{ height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <div style={{ width: 4, height: 4, borderRadius: '50%', background: MNM_TOKENS.gold, opacity: 0.5 }} />
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: MNM_TOKENS.textSecondary, letterSpacing: 0.5 }}>
              Tocca una card per scegliere
            </span>
            <div style={{ width: 4, height: 4, borderRadius: '50%', background: MNM_TOKENS.gold, opacity: 0.5 }} />
          </div>
        )}
      </div>
    </div>
  );
}

// ── Step 1 ────────────────────────────────────────────────────────
function ScreenStep1({ role }) {
  const T = MNM_TOKENS;
  const tok = T[role];
  const rgb = role === 'madame' ? '232,77,216' : '34,193,245';
  const [name, setName] = React.useState('');
  const [focused, setFocused] = React.useState(false);

  return (
    <div style={{
      width: '100%', height: '100%',
      ...roleBgStyle(role),
      display: 'flex', flexDirection: 'column',
      position: 'relative', overflow: 'hidden',
    }}>
      <Notch />
      <div style={{ height: 52 }} />

      <div style={{ padding: '16px 28px 0' }}>
        <StepBadge step={1} total={4} />
      </div>
      <div style={{ padding: '12px 28px 0' }}>
        <MNMProgressBar step={1} total={4} role={role} />
      </div>

      <GlassCard role={role}>
        <SectionLabel role={role} sub="Cominciamo con un volto al tuo profilo">
          Il tuo profilo
        </SectionLabel>
        <GoldDivider />

        <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 4 }}>
          <AvatarSlot size={108} role={role} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          <label style={{
            fontFamily: 'Inter, sans-serif', fontSize: 10,
            color: tok.accent, letterSpacing: 2.5, textTransform: 'uppercase', fontWeight: 600,
          }}>Il tuo nome</label>
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="Es. Sofia, Marco..."
            style={{
              width: '100%', height: 50, borderRadius: 14,
              border: focused ? `1.5px solid ${tok.accent}` : `1.5px solid rgba(${rgb},0.30)`,
              background: 'rgba(255,255,255,0.05)',
              color: T.textPrimary,
              fontFamily: 'Inter, sans-serif', fontSize: 16,
              padding: '0 18px', outline: 'none', boxSizing: 'border-box',
              boxShadow: focused ? `0 0 0 3px rgba(${rgb},0.25)` : 'none',
              transition: 'all 0.22s ease',
            }}
          />
        </div>

        <div style={{
          padding: '11px 14px', borderRadius: 12,
          border: `1px solid rgba(${rgb},0.18)`,
          background: `rgba(${rgb},0.07)`,
        }}>
          <p style={{ margin: 0, fontFamily: 'Inter, sans-serif', fontSize: 12, color: T.textSecondary, lineHeight: 1.6 }}>
            ✦ La foto aiuta la nostra AI a personalizzare ogni trasformazione sul tuo viso reale.
          </p>
        </div>

        <div style={{ flex: 1 }} />
        <GoldButton gradient={tok.btnGradient}>Continua →</GoldButton>
      </GlassCard>
    </div>
  );
}

// ── Step 2 ────────────────────────────────────────────────────────
function ScreenStep2({ role }) {
  const T = MNM_TOKENS;
  const tok = T[role];
  const rgb = role === 'madame' ? '232,77,216' : '34,193,245';
  const allChips = ['Capelli', 'Makeup', 'Outfit', 'Skincare', 'Colore', 'Tatuaggi', 'Occhiali', 'Tutto'];
  const [selected, setSelected] = React.useState(new Set());

  const toggle = (c) => {
    const s = new Set(selected);
    if (c === 'Tutto') { s.clear(); s.add('Tutto'); }
    else { s.delete('Tutto'); s.has(c) ? s.delete(c) : s.add(c); }
    setSelected(s);
  };

  return (
    <div style={{
      width: '100%', height: '100%',
      ...roleBgStyle(role),
      display: 'flex', flexDirection: 'column',
      position: 'relative', overflow: 'hidden',
    }}>
      <Notch />
      <div style={{ height: 52 }} />
      <div style={{ padding: '16px 28px 0' }}><StepBadge step={2} total={4} /></div>
      <div style={{ padding: '12px 28px 0' }}><MNMProgressBar step={2} total={4} role={role} /></div>

      <GlassCard role={role}>
        <SectionLabel role={role} sub="Seleziona tutto ciò che vuoi esplorare">
          Cosa vuoi trasformare?
        </SectionLabel>
        <GoldDivider />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
          {allChips.map(c => (
            <button
              key={c}
              onClick={() => toggle(c)}
              style={{
                padding: '8px 16px', borderRadius: 50,
                border: selected.has(c) ? `1.5px solid ${tok.accent}` : `1.5px solid rgba(${rgb},0.28)`,
                background: selected.has(c) ? `rgba(${rgb},0.28)` : `rgba(${rgb},0.08)`,
                color: selected.has(c) ? T.textPrimary : T.textSecondary,
                fontFamily: 'Inter, sans-serif',
                fontSize: 13, fontWeight: selected.has(c) ? 600 : 400,
                cursor: 'pointer', letterSpacing: 0.3,
                boxShadow: selected.has(c) ? `0 0 14px rgba(${rgb},0.40)` : 'none',
                transition: 'all 0.2s ease', whiteSpace: 'nowrap',
              }}>
              {c}
            </button>
          ))}
        </div>

        {selected.size > 0 && (
          <div style={{
            padding: '10px 14px', borderRadius: 12,
            background: `rgba(${rgb},0.14)`,
            border: `1px solid rgba(${rgb},0.35)`,
          }}>
            <p style={{ margin: 0, fontFamily: 'Inter, sans-serif', fontSize: 13, color: tok.accent }}>
              {selected.size === 1 && selected.has('Tutto')
                ? '✦ Esploreremo tutto insieme!'
                : `✦ ${selected.size} ${selected.size === 1 ? 'area selezionata' : 'aree selezionate'}`}
            </p>
          </div>
        )}

        <div style={{ flex: 1 }} />
        <GoldButton gradient={tok.btnGradient}>Continua →</GoldButton>
      </GlassCard>
    </div>
  );
}

// ── Step 3 ────────────────────────────────────────────────────────
function ScreenStep3({ role }) {
  const T = MNM_TOKENS;
  const tok = T[role];
  const rgb = role === 'madame' ? '232,77,216' : '34,193,245';
  const styles3 = [
    { icon: '🌿', label: 'Naturale & Minimal' },
    { icon: '⚡', label: 'Bold & Statement' },
    { icon: '👑', label: 'Classico & Elegante' },
    { icon: '🏙️', label: 'Streetwear & Urban' },
  ];
  const [sel, setSel] = React.useState(null);

  return (
    <div style={{
      width: '100%', height: '100%',
      ...roleBgStyle(role),
      display: 'flex', flexDirection: 'column',
      position: 'relative', overflow: 'hidden',
    }}>
      <Notch />
      <div style={{ height: 52 }} />
      <div style={{ padding: '16px 28px 0' }}><StepBadge step={3} total={4} /></div>
      <div style={{ padding: '12px 28px 0' }}><MNMProgressBar step={3} total={4} role={role} /></div>

      <GlassCard role={role}>
        <SectionLabel role={role} sub="Scegli quello che ti rappresenta di più">
          Come descrivi il tuo stile?
        </SectionLabel>
        <GoldDivider />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9 }}>
          {styles3.map((s, i) => (
            <button
              key={i}
              onClick={() => setSel(i === sel ? null : i)}
              style={{
                flex: '1 1 calc(50% - 6px)', minHeight: 84,
                borderRadius: 18,
                border: sel === i ? `1.5px solid ${tok.accent}` : `1.5px solid rgba(${rgb},0.25)`,
                background: sel === i ? `rgba(${rgb},0.26)` : `rgba(${rgb},0.08)`,
                color: T.textPrimary, cursor: 'pointer',
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                gap: 6, padding: '14px 10px',
                boxShadow: sel === i ? `0 0 24px rgba(${rgb},0.42)` : 'none',
                transition: 'all 0.22s ease', position: 'relative',
              }}>
              {sel === i && (
                <div style={{
                  position: 'absolute', top: 7, right: 9,
                  width: 15, height: 15, borderRadius: '50%',
                  background: tok.accent,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 8, color: '#fff', fontWeight: 700,
                }}>✓</div>
              )}
              <span style={{ fontSize: 24 }}>{s.icon}</span>
              <span style={{
                fontFamily: 'Inter, sans-serif', fontSize: 11,
                fontWeight: sel === i ? 600 : 400, textAlign: 'center',
                color: sel === i ? T.textPrimary : T.textSecondary,
              }}>{s.label}</span>
            </button>
          ))}
          <button
            onClick={() => setSel(sel === 99 ? null : 99)}
            style={{
              flex: '0 0 100%', minHeight: 60, borderRadius: 18,
              border: sel === 99 ? `1.5px solid ${tok.accent}` : `1.5px solid rgba(${rgb},0.25)`,
              background: sel === 99 ? `rgba(${rgb},0.26)` : `rgba(${rgb},0.08)`,
              color: T.textPrimary, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              boxShadow: sel === 99 ? `0 0 24px rgba(${rgb},0.42)` : 'none',
              transition: 'all 0.22s ease',
            }}>
            <span style={{ fontSize: 18 }}>✦</span>
            <span style={{
              fontFamily: 'Inter, sans-serif', fontSize: 14,
              fontWeight: sel === 99 ? 600 : 400,
              color: sel === 99 ? T.textPrimary : T.textSecondary,
            }}>Aiutami a scoprirlo</span>
          </button>
        </div>

        <div style={{ flex: 1 }} />
        <GoldButton gradient={tok.btnGradient}>Continua →</GoldButton>
      </GlassCard>
    </div>
  );
}

// ── Step 4 ────────────────────────────────────────────────────────
function ScreenStep4({ role }) {
  const T = MNM_TOKENS;
  const tok = T[role];
  const rgb = role === 'madame' ? '232,77,216' : '34,193,245';
  const goals = [
    'Cambiare look radicalmente',
    'Sperimentare prima di farlo',
    'Trovare il mio stile',
    'Creare contenuti per i social',
  ];
  const [sel, setSel] = React.useState(null);

  return (
    <div style={{
      width: '100%', height: '100%',
      ...roleBgStyle(role),
      display: 'flex', flexDirection: 'column',
      position: 'relative', overflow: 'hidden',
    }}>
      <Notch />
      <div style={{ height: 52 }} />
      <div style={{ padding: '16px 28px 0' }}><StepBadge step={4} total={4} /></div>
      <div style={{ padding: '12px 28px 0' }}><MNMProgressBar step={4} total={4} role={role} /></div>

      <GlassCard role={role}>
        <SectionLabel role={role} sub="Personalizzeremo tutto attorno al tuo obiettivo">
          Cosa vuoi ottenere?
        </SectionLabel>
        <GoldDivider />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {goals.map((g, i) => (
            <button
              key={i}
              onClick={() => setSel(i === sel ? null : i)}
              style={{
                width: '100%',
                display: 'flex', alignItems: 'center', gap: 13,
                padding: '14px 16px', borderRadius: 14,
                border: sel === i ? `1.5px solid ${tok.accent}` : `1.5px solid rgba(${rgb},0.20)`,
                background: sel === i ? `rgba(${rgb},0.22)` : `rgba(${rgb},0.07)`,
                cursor: 'pointer', transition: 'all 0.22s ease',
                boxShadow: sel === i ? `0 0 18px rgba(${rgb},0.35)` : 'none',
              }}>
              <div style={{
                width: 19, height: 19, borderRadius: '50%', flexShrink: 0,
                border: sel === i ? `2px solid ${tok.accent}` : `2px solid rgba(${rgb},0.38)`,
                background: sel === i ? tok.accent : 'transparent',
                transition: 'all 0.22s ease',
              }} />
              <span style={{
                fontFamily: 'Inter, sans-serif', fontSize: 14,
                color: sel === i ? T.textPrimary : T.textSecondary,
                fontWeight: sel === i ? 500 : 400, textAlign: 'left',
              }}>{g}</span>
            </button>
          ))}
        </div>

        <div style={{ flex: 1 }} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <GoldDivider />
          <button style={{
            width: '100%', height: 62, borderRadius: 50, border: 'none',
            background: T.gold, color: '#0D0A1E',
            fontFamily: 'Playfair Display, serif',
            fontWeight: 700, fontSize: 17, letterSpacing: 1.8,
            cursor: 'pointer',
            boxShadow: `0 0 40px ${T.goldGlow}, 0 0 80px rgba(234,200,74,0.15), 0 8px 24px rgba(0,0,0,0.4)`,
            position: 'relative', overflow: 'hidden',
          }}>
            <div style={{
              position: 'absolute', inset: 0,
              background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
              animation: 'shimmer 2.5s ease infinite',
            }} />
            <span style={{ position: 'relative', zIndex: 1 }}>INIZIA IL TUO GLOW UP ✦</span>
          </button>
          <p style={{
            margin: 0, textAlign: 'center',
            fontFamily: 'Inter, sans-serif', fontSize: 10,
            color: T.textSecondary, letterSpacing: 1.5, textTransform: 'uppercase',
          }}>Gratis · Nessuna carta richiesta</p>
        </div>
      </GlassCard>
    </div>
  );
}

Object.assign(window, {
  ScreenStep0, ScreenStep1, ScreenStep2, ScreenStep3, ScreenStep4,
  GlassCard, roleBgStyle,
});
