import type { ApiResponse } from '../types';

function encodeSvgDataUrl(svg: string): string {
  const utf8 = encodeURIComponent(svg).replace(/%([0-9A-F]{2})/g, (_, p1) =>
    String.fromCharCode(parseInt(p1, 16))
  );
  return `data:image/svg+xml;base64,${btoa(utf8)}`;
}

// 2 rows x 3 cols (600x400) crisp vector sprite sheet for Café & Ordering
const CAFE_SPRITE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
  <rect width="600" height="400" fill="#ffffff"/>
  <!-- 1,1: Espresso / Café -->
  <g transform="translate(0,0)">
    <rect x="16" y="16" width="168" height="168" rx="28" fill="#fef3c7"/>
    <ellipse cx="96" cy="140" rx="46" ry="12" fill="#d97706" opacity="0.25"/>
    <path d="M58 84h68v34a28 28 0 0 1-28 28H86a28 28 0 0 1-28-28V84z" fill="#78350f"/>
    <path d="M126 92h12a14 14 0 0 1 0 28h-12" fill="none" stroke="#78350f" stroke-width="8" stroke-linecap="round"/>
    <path d="M78 68c0-8 8-8 8-16M96 68c0-8 8-8 8-16M114 68c0-8 8-8 8-16" fill="none" stroke="#b45309" stroke-width="5" stroke-linecap="round"/>
  </g>
  <!-- 1,2: Croissant -->
  <g transform="translate(200,0)">
    <rect x="16" y="16" width="168" height="168" rx="28" fill="#ffedd5"/>
    <path d="M46 126c10-38 42-56 76-48 22 5 36 22 34 44-16 8-34 8-54 4-22-4-40 4-56 0z" fill="#ea580c"/>
    <path d="M74 84c6 12 10 26 8 40M106 78c4 14 4 28 0 42M134 92c-2 10-6 20-12 28" fill="none" stroke="#fed7aa" stroke-width="5" stroke-linecap="round"/>
  </g>
  <!-- 1,3: Prendre un verre (Wine/Drink) -->
  <g transform="translate(400,0)">
    <rect x="16" y="16" width="168" height="168" rx="28" fill="#fce7f3"/>
    <path d="M72 52h56l-6 42a22 22 0 0 1-44 0l-6-42z" fill="#be123c"/>
    <path d="M75 68h50l-3 24a20 20 0 0 1-44 0l-3-24z" fill="#e11d48"/>
    <line x1="100" y1="114" x2="100" y2="148" stroke="#881337" stroke-width="7" stroke-linecap="round"/>
    <line x1="78" y1="148" x2="122" y2="148" stroke="#881337" stroke-width="7" stroke-linecap="round"/>
  </g>
  <!-- 2,1: L'addition (Bill) -->
  <g transform="translate(0,200)">
    <rect x="16" y="16" width="168" height="168" rx="28" fill="#dcfce7"/>
    <rect x="60" y="46" width="80" height="108" rx="10" fill="#ffffff" stroke="#15803d" stroke-width="6"/>
    <line x1="76" y1="74" x2="124" y2="74" stroke="#16a34a" stroke-width="6" stroke-linecap="round"/>
    <line x1="76" y1="96" x2="116" y2="96" stroke="#86efac" stroke-width="6" stroke-linecap="round"/>
    <line x1="76" y1="118" x2="124" y2="118" stroke="#15803d" stroke-width="6" stroke-linecap="round"/>
    <text x="100" y="145" text-anchor="middle" fill="#15803d" font-size="22" font-weight="800" font-family="sans-serif">€</text>
  </g>
  <!-- 2,2: En terrasse (Sunny table) -->
  <g transform="translate(200,200)">
    <rect x="16" y="16" width="168" height="168" rx="28" fill="#e0f2fe"/>
    <circle cx="140" cy="60" r="18" fill="#f59e0b"/>
    <path d="M52 104h96" stroke="#0284c7" stroke-width="10" stroke-linecap="round"/>
    <line x1="100" y1="104" x2="100" y2="150" stroke="#0369a1" stroke-width="8" stroke-linecap="round"/>
    <line x1="74" y1="150" x2="126" y2="150" stroke="#0369a1" stroke-width="8" stroke-linecap="round"/>
    <path d="M54 88c14-26 78-26 92 0z" fill="#38bdf8"/>
  </g>
  <!-- 2,3: C'est la cerise sur le gâteau (Cherry on cake) -->
  <g transform="translate(400,200)">
    <rect x="16" y="16" width="168" height="168" rx="28" fill="#f3e8ff"/>
    <rect x="56" y="100" width="88" height="46" rx="10" fill="#a855f7"/>
    <path d="M56 108c10-10 22 10 30 0s20 10 28 0 20 10 30 0v-8H56z" fill="#f5d0fe"/>
    <circle cx="100" cy="82" r="14" fill="#dc2626"/>
    <path d="M100 68c4-14 14-18 22-16" fill="none" stroke="#16a34a" stroke-width="5" stroke-linecap="round"/>
  </g>
</svg>`;

// 2 rows x 3 cols (600x400) crisp vector sprite sheet for Daily Routines
const ROUTINES_SPRITE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
  <rect width="600" height="400" fill="#ffffff"/>
  <!-- 1,1: Se réveiller (Alarm Clock) -->
  <g transform="translate(0,0)">
    <rect x="16" y="16" width="168" height="168" rx="28" fill="#fee2e2"/>
    <circle cx="100" cy="106" r="42" fill="#ffffff" stroke="#ef4444" stroke-width="8"/>
    <line x1="100" y1="106" x2="100" y2="82" stroke="#1e293b" stroke-width="6" stroke-linecap="round"/>
    <line x1="100" y1="106" x2="120" y2="114" stroke="#ef4444" stroke-width="6" stroke-linecap="round"/>
    <path d="M62 64l16-12M138 64l-16-12" stroke="#ef4444" stroke-width="8" stroke-linecap="round"/>
  </g>
  <!-- 1,2: Prendre le métro (Train) -->
  <g transform="translate(200,0)">
    <rect x="16" y="16" width="168" height="168" rx="28" fill="#dbeafe"/>
    <rect x="58" y="48" width="84" height="86" rx="16" fill="#2563eb"/>
    <rect x="70" y="62" width="60" height="34" rx="8" fill="#bfdbfe"/>
    <circle cx="76" cy="116" r="7" fill="#fde047"/>
    <circle cx="124" cy="116" r="7" fill="#fde047"/>
    <path d="M72 136l-10 18M128 136l10 18" stroke="#1e40af" stroke-width="7" stroke-linecap="round"/>
  </g>
  <!-- 1,3: Faire les courses (Shopping bag) -->
  <g transform="translate(400,0)">
    <rect x="16" y="16" width="168" height="168" rx="28" fill="#d1fae5"/>
    <rect x="60" y="76" width="80" height="74" rx="12" fill="#10b981"/>
    <path d="M78 76V64a22 22 0 0 1 44 0v12" fill="none" stroke="#047857" stroke-width="8" stroke-linecap="round"/>
    <circle cx="84" cy="106" r="6" fill="#ecfdf5"/>
    <circle cx="116" cy="106" r="6" fill="#ecfdf5"/>
  </g>
  <!-- 2,1: Avoir la flemme (Couch / Lazy) -->
  <g transform="translate(0,200)">
    <rect x="16" y="16" width="168" height="168" rx="28" fill="#ede9fe"/>
    <rect x="50" y="96" width="100" height="36" rx="12" fill="#7c3aed"/>
    <rect x="62" y="74" width="76" height="28" rx="10" fill="#a78bfa"/>
    <text x="128" y="64" fill="#6d28d9" font-size="22" font-weight="800" font-family="sans-serif">Zzz</text>
  </g>
  <!-- 2,2: Se promener (Park walk) -->
  <g transform="translate(200,200)">
    <rect x="16" y="16" width="168" height="168" rx="28" fill="#ecfccb"/>
    <circle cx="100" cy="78" r="32" fill="#65a30d"/>
    <rect x="93" y="104" width="14" height="44" rx="5" fill="#78350f"/>
    <path d="M52 148h96" stroke="#84cc16" stroke-width="8" stroke-linecap="round"/>
  </g>
  <!-- 2,3: Petit à petit l'oiseau fait son nid (Bird & Nest) -->
  <g transform="translate(400,200)">
    <rect x="16" y="16" width="168" height="168" rx="28" fill="#fef9c3"/>
    <path d="M56 120c8 24 80 24 88 0z" fill="#b45309"/>
    <circle cx="96" cy="96" r="22" fill="#0ea5e9"/>
    <polygon points="116,92 134,98 116,104" fill="#f97316"/>
    <circle cx="104" cy="90" r="4" fill="#0f172a"/>
  </g>
</svg>`;

const DEMO_DAILY_GAME_HTML = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Café Blitz — Daily OTA Game</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Inter', sans-serif;
      background: #090a0f;
      color: #f8fafc;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      padding: 20px 16px 28px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 18px;
    }
    .badge {
      background: rgba(99, 102, 241, 0.18);
      color: #a5b4fc;
      border: 1px solid rgba(99, 102, 241, 0.35);
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    .progress { font-size: 14px; font-weight: 700; color: #94a3b8; }
    .card {
      background: #13151d;
      border: 1px solid #242836;
      border-radius: 24px;
      padding: 24px 20px;
      text-align: center;
      margin-bottom: 18px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
    }
    .sprite-box {
      width: 96px;
      height: 96px;
      border-radius: 20px;
      background-color: #ffffff;
      box-shadow: 0 8px 24px rgba(0,0,0,0.35);
      background-repeat: no-repeat;
    }
    .prompt-label { font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; font-weight: 700; }
    .french { font-size: 26px; font-weight: 800; color: #ffffff; line-height: 1.2; }
    .topic { font-size: 13px; color: #818cf8; font-weight: 600; }
    .options { display: grid; grid-template-columns: 1fr; gap: 10px; margin-top: auto; }
    button.opt {
      min-height: 58px;
      border-radius: 16px;
      border: 1px solid #262a38;
      background: #161923;
      color: #f1f5f9;
      font-size: 16px;
      font-weight: 600;
      padding: 12px 16px;
      cursor: pointer;
      transition: transform 0.12s ease, background 0.15s ease, border-color 0.15s ease;
    }
    button.opt:active { transform: scale(0.98); }
    button.opt.correct { background: rgba(16, 185, 129, 0.22); border-color: #10b981; color: #6ee7b7; }
    button.opt.wrong { background: rgba(244, 63, 94, 0.22); border-color: #f43f5e; color: #fda4af; }
    .done {
      margin: auto;
      text-align: center;
      display: flex;
      flex-direction: column;
      gap: 12px;
      align-items: center;
    }
    .done h2 { font-size: 28px; font-weight: 800; }
    .done p { color: #94a3b8; font-size: 15px; }
  </style>
</head>
<body>
  <div id="app" style="display:flex;flex-direction:column;flex:1;">
    <div class="done">
      <div class="badge">Daily OTA Mini-Game</div>
      <h2>Waiting for vocabulary...</h2>
      <p>Connecting via postMessage bridge</p>
    </div>
  </div>
  <script>
    let items = [];
    let sprites = {};
    let index = 0;
    let correct = 0;
    let struggled = new Set();
    let completed = new Set();
    let locked = false;

    function parseSpriteStyle(item) {
      const url = sprites[item.Sprite_Sheet];
      if (!url || !item.Sprite_Coords) return '';
      const [dims, pos] = item.Sprite_Coords.split(':');
      const [rows, cols] = dims.split('x').map(Number);
      const [r, c] = pos.split(',').map(Number);
      const bgSize = (cols * 100) + '% ' + (rows * 100) + '%';
      const xPos = cols > 1 ? ((c - 1) / (cols - 1)) * 100 : 0;
      const yPos = rows > 1 ? ((r - 1) / (rows - 1)) * 100 : 0;
      return 'background-image:url("' + url + '");background-size:' + bgSize + ';background-position:' + xPos + '% ' + yPos + '%;';
    }

    function shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    function render() {
      const root = document.getElementById('app');
      if (index >= items.length) {
        const accuracy = items.length ? Math.round((correct / items.length) * 100) : 100;
        root.innerHTML =
          '<div class="done">' +
            '<div class="badge">Daily Complete</div>' +
            '<h2>' + accuracy + '% Accuracy</h2>' +
            '<p>Synced ' + completed.size + ' expressions back to French Arcade.</p>' +
          '</div>';
        window.parent.postMessage({
          type: 'GAME_COMPLETE',
          gameName: 'Daily Blitz (Demo OTA)',
          accuracy,
          struggledIds: Array.from(struggled),
          completedIds: Array.from(completed)
        }, '*');
        return;
      }

      const current = items[index];
      const distractors = shuffle(items.filter(x => x.ID !== current.ID)).slice(0, 3);
      const choices = shuffle([current, ...distractors]);
      locked = false;

      root.innerHTML =
        '<div class="header">' +
          '<span class="badge">Daily OTA Blitz</span>' +
          '<span class="progress">' + (index + 1) + ' / ' + items.length + '</span>' +
        '</div>' +
        '<div class="card">' +
          '<div class="sprite-box" style="' + parseSpriteStyle(current) + '"></div>' +
          '<div class="prompt-label">Translate to English</div>' +
          '<div class="french">' + current.French + '</div>' +
          '<div class="topic">' + current.Topic + '</div>' +
        '</div>' +
        '<div class="options">' +
          choices.map((c, idx) =>
            '<button class="opt" data-id="' + c.ID + '" id="opt-' + idx + '">' + c.English + '</button>'
          ).join('') +
        '</div>';

      document.querySelectorAll('button.opt').forEach(btn => {
        btn.addEventListener('click', () => {
          if (locked) return;
          locked = true;
          const picked = btn.getAttribute('data-id');
          completed.add(current.ID);
          if (picked === current.ID) {
            correct++;
            btn.classList.add('correct');
          } else {
            struggled.add(current.ID);
            btn.classList.add('wrong');
            const rightBtn = document.querySelector('button.opt[data-id="' + current.ID + '"]');
            if (rightBtn) rightBtn.classList.add('correct');
          }
          setTimeout(() => {
            index++;
            render();
          }, 700);
        });
      });
    }

    window.addEventListener('message', (ev) => {
      const data = ev.data;
      if (!data || data.type !== 'INIT_DATA') return;
      sprites = data.sprites || {};
      const pool = [...(data.queueNew || []), ...(data.queueReview || [])];
      items = shuffle(pool).slice(0, 6);
      index = 0;
      correct = 0;
      struggled = new Set();
      completed = new Set();
      render();
    });
  </script>
</body>
</html>`;

export const MOCK_API_RESPONSE: ApiResponse = {
  dashboard: [
    { Metric: 'Current_Level', Value: 'A2' },
    { Metric: 'Daily_Streak', Value: 12 },
    { Metric: 'Active_Topic', Value: 'Café & Daily Routines' },
    { Metric: 'Words_Mastered', Value: 48 },
    { Metric: 'Today_Goal', Value: 10 },
  ],
  queueNew: [
    {
      ID: 'FR-001',
      Type: 'Word',
      Topic: 'Café & Ordering',
      French: 'un café serré',
      English: 'a strong espresso',
      Sprite_Sheet: 'cafe_pack.png',
      Sprite_Coords: '2x3:1,1',
      Example_FR: 'Je vais prendre un café serré pour bien démarrer la journée.',
      Notes: 'Literally a "tight" coffee — uses less water for a richer espresso.',
      Date_Added: '2026-12-06',
      SRS_Box: 0,
      Next_Review: '2026-12-06',
      Miss_Count: 0,
    },
    {
      ID: 'FR-002',
      Type: 'Word',
      Topic: 'Café & Ordering',
      French: 'un croissant',
      English: 'a croissant',
      Sprite_Sheet: 'cafe_pack.png',
      Sprite_Coords: '2x3:1,2',
      Example_FR: 'Le matin, elle achète toujours un croissant chaud à la boulangerie.',
      Notes: 'Ask for "un croissant au beurre" for the flaky all-butter version.',
      Date_Added: '2026-12-06',
      SRS_Box: 0,
      Next_Review: '2026-12-06',
      Miss_Count: 0,
    },
    {
      ID: 'FR-003',
      Type: 'Phrase',
      Topic: 'Café & Ordering',
      French: 'prendre un verre',
      English: 'to grab a drink',
      Sprite_Sheet: 'cafe_pack.png',
      Sprite_Coords: '2x3:1,3',
      Example_FR: 'On va prendre un verre après le travail ce soir ?',
      Notes: 'The go-to casual invitation for drinks with friends in France.',
      Date_Added: '2026-12-06',
      SRS_Box: 0,
      Next_Review: '2026-12-06',
      Miss_Count: 0,
    },
    {
      ID: 'FR-004',
      Type: 'Phrase',
      Topic: 'Café & Ordering',
      French: "l'addition, s'il vous plaît",
      English: 'the bill, please',
      Sprite_Sheet: 'cafe_pack.png',
      Sprite_Coords: '2x3:2,1',
      Example_FR: "Excusez-moi, nous aimerions l'addition, s'il vous plaît.",
      Notes: 'Waiters in France rarely bring the check until you ask for it.',
      Date_Added: '2026-12-06',
      SRS_Box: 0,
      Next_Review: '2026-12-06',
      Miss_Count: 0,
    },
    {
      ID: 'FR-005',
      Type: 'Phrase',
      Topic: 'Café & Ordering',
      French: 's’installer en terrasse',
      English: 'to sit on the patio',
      Sprite_Sheet: 'cafe_pack.png',
      Sprite_Coords: '2x3:2,2',
      Example_FR: 'Il fait beau aujourd’hui, on peut s’installer en terrasse.',
      Notes: 'Reflexive verb "s’installer" means to settle in or take a seat.',
      Date_Added: '2026-12-06',
      SRS_Box: 0,
      Next_Review: '2026-12-06',
      Miss_Count: 0,
    },
    {
      ID: 'FR-006',
      Type: 'Saying',
      Topic: 'Café & Ordering',
      French: 'la cerise sur le gâteau',
      English: 'the icing on the cake',
      Sprite_Sheet: 'cafe_pack.png',
      Sprite_Coords: '2x3:2,3',
      Example_FR: 'Le soleil pendant tout le week-end, c’est la cerise sur le gâteau.',
      Notes: 'Literally "the cherry on the cake".',
      Date_Added: '2026-12-06',
      SRS_Box: 0,
      Next_Review: '2026-12-06',
      Miss_Count: 0,
    },
  ],
  queueReview: [
    {
      ID: 'FR-007',
      Type: 'Word',
      Topic: 'Daily Routines',
      French: 'se réveiller',
      English: 'to wake up',
      Sprite_Sheet: 'routines_pack.png',
      Sprite_Coords: '2x3:1,1',
      Example_FR: 'Je dois se réveiller tôt demain, enfin je dois me réveiller à six heures.',
      Notes: 'Reflexive verb: je me réveille, tu te réveilles.',
      Date_Added: '2026-11-28',
      SRS_Box: 1,
      Next_Review: '2026-12-06',
      Miss_Count: 1,
    },
    {
      ID: 'FR-008',
      Type: 'Phrase',
      Topic: 'Daily Routines',
      French: 'prendre le métro',
      English: 'to take the subway',
      Sprite_Sheet: 'routines_pack.png',
      Sprite_Coords: '2x3:1,2',
      Example_FR: 'Chaque matin, je dois prendre le métro pour aller au bureau.',
      Notes: 'Use "prendre" for public transit (le bus, le train, le métro).',
      Date_Added: '2026-11-25',
      SRS_Box: 2,
      Next_Review: '2026-12-06',
      Miss_Count: 0,
    },
    {
      ID: 'FR-009',
      Type: 'Phrase',
      Topic: 'Daily Routines',
      French: 'faire les courses',
      English: 'to do grocery shopping',
      Sprite_Sheet: 'routines_pack.png',
      Sprite_Coords: '2x3:1,3',
      Example_FR: 'Samedi matin, nous allons faire les courses au marché.',
      Notes: 'Distinct from "faire du shopping" (clothes/leisure shopping).',
      Date_Added: '2026-11-22',
      SRS_Box: 2,
      Next_Review: '2026-12-06',
      Miss_Count: 0,
    },
    {
      ID: 'FR-010',
      Type: 'Phrase',
      Topic: 'Daily Routines',
      French: 'avoir la flemme',
      English: 'to feel too lazy',
      Sprite_Sheet: 'routines_pack.png',
      Sprite_Coords: '2x3:2,1',
      Example_FR: 'Ce soir, je commence à avoir la flemme de cuisiner.',
      Notes: 'Very common everyday French expression ("J’ai la flemme !").',
      Date_Added: '2026-11-20',
      SRS_Box: 1,
      Next_Review: '2026-12-06',
      Miss_Count: 2,
    },
    {
      ID: 'FR-011',
      Type: 'Word',
      Topic: 'Daily Routines',
      French: 'se promener',
      English: 'to go for a walk',
      Sprite_Sheet: 'routines_pack.png',
      Sprite_Coords: '2x3:2,2',
      Example_FR: 'Le dimanche, ils aiment se promener dans le parc.',
      Notes: 'Stem-changing verb: je me promène (grave accent on the first e).',
      Date_Added: '2026-11-18',
      SRS_Box: 3,
      Next_Review: '2026-12-06',
      Miss_Count: 0,
    },
    {
      ID: 'FR-012',
      Type: 'Saying',
      Topic: 'Daily Routines',
      French: 'petit à petit',
      English: 'little by little',
      Sprite_Sheet: 'routines_pack.png',
      Sprite_Coords: '2x3:2,3',
      Example_FR: 'Ne t’inquiète pas, petit à petit, tu vas parler français couramment.',
      Notes: 'From the proverb "Petit à petit, l’oiseau fait son nid."',
      Date_Added: '2026-11-15',
      SRS_Box: 3,
      Next_Review: '2026-12-06',
      Miss_Count: 0,
    },
  ],
  srsConfig: [
    { SRS_Box: 0, Interval_Days: 0, Meaning: 'New (Unseen)' },
    { SRS_Box: 1, Interval_Days: 1, Meaning: 'Learning (1 day)' },
    { SRS_Box: 2, Interval_Days: 3, Meaning: 'Reinforcing (3 days)' },
    { SRS_Box: 3, Interval_Days: 7, Meaning: 'Familiar (1 week)' },
    { SRS_Box: 4, Interval_Days: 14, Meaning: 'Strong (2 weeks)' },
    { SRS_Box: 5, Interval_Days: 30, Meaning: 'Mastered (1 month)' },
    { SRS_Box: 6, Interval_Days: 90, Meaning: 'Long-term (3 months)' },
  ],
  sprites: {
    'cafe_pack.png': encodeSvgDataUrl(CAFE_SPRITE_SVG),
    'routines_pack.png': encodeSvgDataUrl(ROUTINES_SPRITE_SVG),
  },
  dailyGameName: '2026-12-06-demo.html',
  dailyGameHtml: DEMO_DAILY_GAME_HTML,
};
