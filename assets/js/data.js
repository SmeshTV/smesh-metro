/* SMESH METRO - network topology.
 * This file holds structure only: which station belongs to which line, the line
 * colours, the drawing coordinates and the outbound links. All readable text
 * lives in /locales/{kk,ru,en}.json so that content and presentation stay apart.
 *
 * The coordinates are points inside the map viewBox (see MAP_VIEW). Rows are
 * 140 px apart: 120 courses, 290 education and experience, 460 projects,
 * 630 life and future.
 */

export const MAP_VIEW = { w: 1400, h: 700 };

export const LINES = [
  {
    id: 'L1',
    color: '#e2453c',
    colorDark: '#ff6a5e',
    page: 'education.html',
    stations: [
      { id: 'L1-01', x: 140, y: 290, icon: 'building', kind: 'school' },
      { id: 'L1-02', x: 300, y: 290, icon: 'book', kind: 'school' },
      { id: 'L1-03', x: 460, y: 290, icon: 'graduation', kind: 'school' },
      { id: 'L1-04', x: 620, y: 290, icon: 'university', kind: 'hub', transfers: ['L2', 'L3', 'L4', 'L5', 'L6'] }
    ]
  },
  {
    id: 'L2',
    color: '#1f6feb',
    colorDark: '#63a4ff',
    page: 'courses.html',
    stations: [
      { id: 'L2-01', x: 140, y: 120, icon: 'code', kind: 'group', state: 'done' },
      { id: 'L2-02', x: 300, y: 120, icon: 'server', kind: 'group', state: 'done' },
      { id: 'L2-03', x: 460, y: 120, icon: 'sigma', kind: 'group', state: 'done' },
      { id: 'L2-04', x: 620, y: 120, icon: 'speech', kind: 'group', state: 'done' },
      { id: 'L2-05', x: 780, y: 120, icon: 'globe', kind: 'group', state: 'done' },
      { id: 'L2-06', x: 940, y: 120, icon: 'spark', kind: 'group', state: 'now' }
    ]
  },
  {
    id: 'L3',
    color: '#12a05a',
    colorDark: '#3ddc97',
    page: 'projects.html',
    stations: [
      { id: 'L3-01', x: 140, y: 460, icon: 'calendar', kind: 'project', state: 'now', repo: null, stack: ['JavaScript', 'Vite', 'Supabase', 'Firebase', 'Netlify'] },
      { id: 'L3-02', x: 300, y: 460, icon: 'quiz', kind: 'project', state: 'now', repo: null, stack: ['React', 'TypeScript', 'Supabase', 'TipTap'] },
      { id: 'L3-03', x: 460, y: 460, icon: 'shield', kind: 'project', state: 'now', repo: 'https://github.com/SmeshTV/scam-or-legit', stack: ['Reddit Devvit', 'React', 'TypeScript'] },
      { id: 'L3-04', x: 620, y: 460, icon: 'wallet', kind: 'project', state: 'now', repo: 'https://github.com/SmeshTV/bis-family-budget', transfers: ['L1'], stack: ['React', 'TypeScript', 'Supabase', 'Netlify'] },
      { id: 'L3-05', x: 780, y: 460, icon: 'campus', kind: 'project', state: 'now', repo: 'https://github.com/SmeshTV/practice13-smart-campus-team-workflow', stack: ['React', 'Vite', 'TypeScript'] },
      { id: 'L3-06', x: 940, y: 460, icon: 'chart', kind: 'project', state: 'done', repo: null, stack: ['Python', 'pandas', 'CatBoost', 'SHAP'] },
      { id: 'L3-07', x: 1100, y: 460, icon: 'chat', kind: 'project', state: 'pause', repo: 'https://github.com/SmeshTV/kbtu-underground', stack: ['Realtime chat', 'TypeScript'] },
      { id: 'L3-08', x: 1260, y: 460, icon: 'folder', kind: 'project', state: 'done', repo: null, stack: ['Python', 'Java'] }
    ]
  },
  {
    id: 'L4',
    color: '#e08a1e',
    colorDark: '#ffc164',
    page: 'experience.html',
    stations: [
      { id: 'L4-01', x: 780, y: 290, icon: 'hammer', kind: 'experience' },
      { id: 'L4-02', x: 940, y: 290, icon: 'trophy', kind: 'experience' },
      { id: 'L4-03', x: 1100, y: 290, icon: 'flag', kind: 'experience' },
      { id: 'L4-04', x: 1100, y: 120, icon: 'telescope', kind: 'experience' }
    ]
  },
  {
    id: 'L5',
    color: '#7b52d8',
    colorDark: '#b58cff',
    page: 'life.html',
    stations: [
      { id: 'L5-01', x: 460, y: 630, icon: 'discord', kind: 'life' },
      { id: 'L5-02', x: 620, y: 630, icon: 'walk', kind: 'life' }
    ]
  },
  {
    id: 'L6',
    color: '#6b7684',
    colorDark: '#a3b0c0',
    page: 'future.html',
    building: true,
    stations: [
      { id: 'L6-01', x: 780, y: 630, icon: 'rocket', kind: 'future' },
      { id: 'L6-02', x: 940, y: 630, icon: 'crane', kind: 'future', ghost: true }
    ]
  }
];

/* Vertical transfer walkways drawn under the lines on the map. */
export const WALKWAYS = [
  { x: 620, y1: 120, y2: 460 },
  { x: 1100, y1: 120, y2: 460 }
];

export const LANGS = [
  { code: 'kk', label: 'Қазақша', short: 'KZ' },
  { code: 'ru', label: 'Русский', short: 'RU' },
  { code: 'en', label: 'English', short: 'EN' }
];

export function lineById(id) {
  return LINES.find((l) => l.id === id) || null;
}

export function stationById(id) {
  for (const line of LINES) {
    const s = line.stations.find((x) => x.id === id);
    if (s) return { line, station: s };
  }
  return null;
}

export function stationIndex(line, id) {
  return line.stations.findIndex((s) => s.id === id);
}
