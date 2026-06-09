// mnm-screens2b.jsx — Analisi + Storico + Impostazioni
// Load with: <script type="text/babel" src="mnm-screens2b.jsx"></script>

// ── Analisi ───────────────────────────────────────────────────────
function ScreenAnalisi({ role }) {
  const T = MNM_TOKENS;
  const tok = T[role];
  const rgb = role === 'madame' ? '232,77,216' : '34,193,245';

  const cards = [
    { icon: '🎨', title: 'Armocromia', status: 'completata', detail: 'Stagione Estate' },
    { icon: '✨', title: 'Glow Up Guide', status: 'completata', detail: '12 consigli attivi' },
    { icon: '🧬', title: 'Body Type', status: 'incompleta', detail: 'Completa il profilo' },
    { icon: '🌿', title: 'Skincare', status: 'incompleta', detail: 'Aggiungi la routine' },
  ];

  return (
    <div style={{
      width: '100%', height: '100%',
      ...roleBgStyle(role),
      display: 'flex', flexDirection: 'column',
      position: 'relative', overflow: 'hidden',
    }}>
      <Notch />
      <div style={{ height: 52 }} />

      {/* Header */}
      <div style={{ padding: '16px 24px 0' }}>
        <h1 style={{
          margin: 0,
          fontFamily: 'Playfair Display, serif', fontStyle: 'italic',
          fontSize: 24, fontWeight: 700,
          background: `linear-gradient(135deg, #fff 20%, ${tok.accent} 100%)`,
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
        }}>La tua consulenza AI</h1>
        <p style={{
          margin: '4px 0 0', fontFamily: 'Inter, sans-serif',
          fontSize: 12, color: T.textSecondary,
        }}>Analisi aggiornata oggi</p>
      </div>

      {/* Score ring centered */}
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 12 }}>
        <ScoreRing score={74} role={role} />
      </div>

      {/* 2×2 cards */}
      <div style={{
        flex: 1,
        margin: '12px 16px 0',
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 10,
      }}>
        {cards.map((c, i) => (
          <div key={i} style={{
            borderRadius: 18,
            border: c.status === 'completata'
              ? `1.5px solid ${T.gold}`
              : `1.5px solid rgba(${rgb},0.25)`,
            background: c.status === 'completata'
              ? `rgba(${rgb},0.14)`
              : `rgba(${rgb},0.06)`,
            backdropFilter: 'blur(12px)',
            padding: '14px 14px',
            display: 'flex', flexDirection: 'column', gap: 6,
            boxShadow: c.status === 'completata'
              ? `0 0 18px rgba(${rgb},0.28)`
              : 'none',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <span style={{ fontSize: 22 }}>{c.icon}</span>
              {c.status === 'completata' && (
                <div style={{
                  background: T.gold, borderRadius: 20,
                  padding: '2px 7px',
                  fontFamily: 'Inter, sans-serif', fontSize: 8,
                  fontWeight: 700, color: '#0D0A1E', letterSpacing: 0.5,
                }}>✓ OK</div>
              )}
            </div>
            <div style={{
              fontFamily: 'Playfair Display, serif', fontStyle: 'italic',
              fontSize: 14, color: T.textPrimary, fontWeight: 600,
            }}>{c.title}</div>
            <div style={{
              fontFamily: 'Inter, sans-serif', fontSize: 10,
              color: c.status === 'completata' ? T.gold : T.textSecondary,
            }}>{c.detail}</div>
          </div>
        ))}
      </div>

      <div style={{ height: 90 }} />
      <TabBar role={role} activeTab="analisi" />
    </div>
  );
}

// ── Storico ───────────────────────────────────────────────────────
function ScreenStorico({ role }) {
  const T = MNM_TOKENS;
  const tok = T[role];
  const rgb = role === 'madame' ? '232,77,216' : '34,193,245';

  const items = [
    { category: 'Capelli', date: '12 Mag', h: 160 },
    { category: 'Makeup', date: '10 Mag', h: 120 },
    { category: 'Outfit', date: '8 Mag', h: 140 },
    { category: 'Skincare', date: '5 Mag', h: 110 },
    { category: 'Colore', date: '2 Mag', h: 150 },
    { category: 'Capelli', date: '28 Apr', h: 125 },
  ];

  return (
    <div style={{
      width: '100%', height: '100%',
      ...roleBgStyle(role),
      display: 'flex', flexDirection: 'column',
      position: 'relative', overflow: 'hidden',
    }}>
      <Notch />
      <div style={{ height: 52 }} />

      {/* Header */}
      <div style={{ padding: '16px 24px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{
          margin: 0,
          fontFamily: 'Playfair Display, serif', fontStyle: 'italic',
          fontSize: 24, fontWeight: 700,
          background: `linear-gradient(135deg, #fff 20%, ${tok.accent} 100%)`,
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
        }}>Il tuo storico</h1>
        <span style={{
          fontFamily: 'Inter, sans-serif', fontSize: 11,
          color: T.gold, letterSpacing: 0.5,
        }}>6 look</span>
      </div>

      {/* Masonry grid via CSS columns */}
      <div style={{
        flex: 1,
        padding: '0 14px',
        overflowY: 'auto',
        columnCount: 2,
        columnGap: 10,
        paddingBottom: 90,
      }}>
        {items.map((item, i) => (
          <div key={i} style={{
            breakInside: 'avoid',
            marginBottom: 10,
            borderRadius: 16,
            border: `1.5px solid rgba(${rgb},0.3)`,
            overflow: 'hidden',
            position: 'relative',
            boxShadow: `0 0 12px rgba(${rgb},0.15)`,
          }}>
            <ImagePlaceholder
              width="100%"
              height={item.h}
              role={role}
              style={{ borderRadius: 0, border: 'none' }}
            />
            {/* Bottom overlay */}
            <div style={{
              position: 'absolute', bottom: 0, left: 0, right: 0,
              background: `linear-gradient(to top, rgba(10,8,24,0.9), transparent)`,
              padding: '20px 10px 10px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{
                  fontFamily: 'Inter, sans-serif', fontSize: 10,
                  color: tok.accent, fontWeight: 600,
                  background: `rgba(${rgb},0.2)`,
                  border: `1px solid rgba(${rgb},0.35)`,
                  padding: '2px 8px', borderRadius: 20,
                }}>{item.category}</span>
                <span style={{
                  fontFamily: 'Inter, sans-serif', fontSize: 9,
                  color: T.textSecondary,
                }}>{item.date}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <TabBar role={role} activeTab="storico" />
    </div>
  );
}

// ── Impostazioni ──────────────────────────────────────────────────
function ScreenImpostazioni({ role: initialRole }) {
  const [role, setRole] = React.useState(initialRole);
  const T = MNM_TOKENS;
  const tok = T[role];
  const rgb = role === 'madame' ? '232,77,216' : '34,193,245';

  const listItems = [
    { icon: '🌐', label: 'Lingua', value: 'Italiano' },
    { icon: '🔔', label: 'Notifiche', value: 'Attive' },
    { icon: '🔒', label: 'Privacy', value: '' },
    { icon: '💬', label: 'Contatti', value: '' },
  ];

  return (
    <div style={{
      width: '100%', height: '100%',
      ...roleBgStyle(role),
      display: 'flex', flexDirection: 'column',
      position: 'relative', overflow: 'hidden',
    }}>
      <Notch />
      <div style={{ height: 52 }} />

      <div style={{
        flex: 1, overflow: 'auto',
        display: 'flex', flexDirection: 'column',
        padding: '16px 20px 90px', gap: 16,
      }}>

        {/* Profile block */}
        <div style={{
          background: 'rgba(10,8,24,0.52)',
          backdropFilter: 'blur(20px)',
          borderRadius: 20,
          border: `1px solid rgba(${rgb},0.22)`,
          padding: '20px',
          display: 'flex', alignItems: 'center', gap: 16,
        }}>
          <div className="avatar-pulse" style={{
            '--rgb': rgb,
            width: 64, height: 64, borderRadius: '50%',
            border: `2px solid ${tok.accent}`,
            background: `rgba(${rgb},0.15)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 26,
          }}>👤</div>
          <div style={{ flex: 1 }}>
            <div style={{
              fontFamily: 'Playfair Display, serif',
              fontSize: 18, color: T.textPrimary, fontWeight: 600,
            }}>Sofia</div>
            <div style={{
              marginTop: 4,
              display: 'inline-block',
              background: T.gold,
              borderRadius: 20, padding: '2px 10px',
              fontFamily: 'Inter, sans-serif', fontSize: 10,
              fontWeight: 700, color: '#0D0A1E', letterSpacing: 0.5,
            }}>✦ PREMIUM</div>
          </div>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M9 18l6-6-6-6" stroke={T.textSecondary} strokeWidth="1.8" strokeLinecap="round"/>
          </svg>
        </div>

        {/* Madame ↔ Monsieur toggle */}
        <div style={{
          background: 'rgba(10,8,24,0.52)',
          backdropFilter: 'blur(20px)',
          borderRadius: 20,
          border: `1px solid rgba(234,200,74,0.22)`,
          padding: '16px 18px',
        }}>
          <div style={{
            fontFamily: 'Inter, sans-serif', fontSize: 10,
            color: T.textSecondary, letterSpacing: 2,
            textTransform: 'uppercase', marginBottom: 12,
          }}>Modalità attiva</div>
          <div style={{
            display: 'flex',
            background: 'rgba(0,0,0,0.3)',
            borderRadius: 50, padding: 3,
            border: `1px solid rgba(234,200,74,0.2)`,
          }}>
            {['madame', 'monsieur'].map(r => (
              <button key={r} onClick={() => setRole(r)} style={{
                flex: 1, height: 44, borderRadius: 50,
                border: 'none',
                background: role === r
                  ? (r === 'madame' ? T.madame.gradient : T.monsieur.gradient)
                  : 'transparent',
                color: '#fff',
                fontFamily: 'Playfair Display, serif',
                fontStyle: 'italic',
                fontSize: 14, fontWeight: 700,
                letterSpacing: 2,
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                boxShadow: role === r
                  ? (r === 'madame' ? `0 0 20px rgba(232,77,216,0.5)` : `0 0 20px rgba(34,193,245,0.5)`)
                  : 'none',
                opacity: role === r ? 1 : 0.45,
              }}>
                {r === 'madame' ? 'Madame' : 'Monsieur'}
              </button>
            ))}
          </div>
        </div>

        {/* List items */}
        <div style={{
          background: 'rgba(10,8,24,0.52)',
          backdropFilter: 'blur(20px)',
          borderRadius: 20,
          border: `1px solid rgba(${rgb},0.18)`,
          overflow: 'hidden',
        }}>
          {listItems.map((item, i) => (
            <div key={i} style={{
              padding: '16px 18px',
              display: 'flex', alignItems: 'center', gap: 12,
              borderBottom: i < listItems.length - 1 ? `1px solid rgba(255,255,255,0.05)` : 'none',
            }}>
              <span style={{ fontSize: 17 }}>{item.icon}</span>
              <span style={{ flex: 1, fontFamily: 'Inter, sans-serif', fontSize: 14, color: T.textPrimary }}>{item.label}</span>
              {item.value && (
                <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: T.textSecondary }}>{item.value}</span>
              )}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M9 18l6-6-6-6" stroke={T.textSecondary} strokeWidth="1.8" strokeLinecap="round"/>
              </svg>
            </div>
          ))}
        </div>

        {/* Logout */}
        <button style={{
          width: '100%', height: 50, borderRadius: 14,
          border: `1px solid rgba(239,68,68,0.3)`,
          background: 'rgba(239,68,68,0.07)',
          color: 'rgba(239,68,68,0.8)',
          fontFamily: 'Inter, sans-serif', fontSize: 14,
          cursor: 'pointer',
          transition: 'all 0.2s',
        }}>Esci dall'account</button>

      </div>

      <TabBar role={role} activeTab="impostazioni" />
    </div>
  );
}

Object.assign(window, { ScreenAnalisi, ScreenStorico, ScreenImpostazioni });
