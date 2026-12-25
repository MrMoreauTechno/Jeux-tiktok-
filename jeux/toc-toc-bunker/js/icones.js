// Icônes dessinées en SVG : utilisées telles quelles dans l'interface, et en image dans la scène.
const E = '#2b1d3a', g = d => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="96" height="96" fill="none" stroke="${E}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
const p = (d, f = 'none', x = '') => `<path d="${d}" fill="${f}" ${x}/>`, c = (x, y, r, f = 'none', z = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${z}/>`, N = 'stroke="none"';
export const ICONES = {
  eau: g(p('M24 5C33 17 38 23 38 30a14 13 0 0 1-28 0C10 23 15 17 24 5Z', '#4db8ec') + p('M17 30a7 7 0 0 0 6 7', 'none', 'stroke="#fff"')),
  ble: g(p('M24 45V16') + [[24, 9, 0], [16, 17, -30], [32, 17, 30], [16, 26, -30], [32, 26, 30], [16, 35, -30], [32, 35, 30]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="4.6" ry="7" fill="#f4c542" transform="rotate(${r} ${x} ${y})"/>`).join('')),
  pain: g(p('M6 26C6 14 16 11 24 11s18 3 18 15c0 6-3 11-6 11H12c-3 0-6-5-6-11Z', '#e59a4a') + p('M15 16l4 8M24 14l4 9M33 16l3 7', 'none', 'stroke="#fff0c9"')),
  ferraille: g(p('M8 20l10-12 14 4 8 14-6 14H14L5 32Z', '#9aa6b8') + p('M18 8l4 14-14-2M22 22l18 4M22 22l-8 18', 'none', 'stroke-width="2.4"')),
  lait: g(p('M17 5h14v8l5 9v21H12V22l5-9Z', '#f7fbff') + p('M12 27h24v9H12Z', '#6fb7ee')),
  outil: g(p('M33 6a11 11 0 0 0-12 14L6 35l7 7 15-15A11 11 0 0 0 42 15l-7 6-7-2-1-7Z', '#a9b6cc')),
  herbe: g(p('M24 44V22') + p('M24 26C8 26 6 14 7 8c12 0 18 6 17 18Z', '#6fbe58') + p('M24 32c0-12 8-17 18-16 0 10-6 17-18 16Z', '#93d873')),
  plat: g(p('M5 24h38c0 12-8 18-19 18S5 36 5 24Z', '#e8574f') + p('M9 24c2-7 8-9 15-9s13 2 15 9Z', '#f7b84b') + p('M17 9c-2-3 2-4 0-7M27 9c-2-3 2-4 0-7', 'none', 'stroke="#fff"')),
  tissu: g(p('M8 14l26-6 6 6v22l-26 6-6-6Z', '#c678c8') + p('M8 14l6 6 26-6M14 20v22', 'none') + p('M20 27l14-3M20 34l14-3', 'none', 'stroke="#ffe0f6"')),
  remede: g(p('M17 5h14v8c6 3 8 7 8 12v13a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5V25c0-5 2-9 8-12Z', '#f5fbff') + p('M24 21v14M17 28h14', 'none', 'stroke="#e2414f" stroke-width="5"')),
  batterie: g(p('M12 10h24v32H12Z', '#58c878') + p('M19 5h10v5H19Z', '#c9d2e0') + p('M26 15l-8 13h6l-2 9 8-13h-6Z', '#fff2a0', 'stroke-width="2"')),
  miel: g(p('M10 16h28l2 8c0 12-3 19-8 19H16c-5 0-8-7-8-19Z', '#f5a623') + p('M11 7h26v9H11Z', '#fff0c9') + p('M15 28q4 5 0 9', 'none', 'stroke="#fff3c0"')),
  gateau: g(p('M7 22h34v20H7Z', '#fff3e0') + p('M7 22c0-8 34-8 34 0v6q-4 6-8.5 0-4 6-8.5 0-4 6-8.5 0-4 6-8.5 0Z', '#ff8fb8') + c(24, 11, 5, '#e2303a')),
  relique: g(p('M15 8h18l-3 9c8 4 9 20 0 25H18c-9-5-8-21 0-25Z', '#5bb9ae') + p('M13 28h22M15 8h18', 'none', 'stroke="#ffd76a"') + p('M24 23l4 5-4 5-4-5Z', '#ffd76a', 'stroke-width="2"')),
  robot: g(p('M24 4v7', 'none') + c(24, 5, 2.5, '#ff6b6b') + p('M9 12h30v18H9Z', '#a9c4f5') + c(18, 21, 4, '#2de0d0') + c(30, 21, 4, '#2de0d0') + p('M14 30h20v12H14Z', '#7f9be0')),
  elixir: g(p('M19 5h10v11l10 19c2 5-1 8-5 8H14c-4 0-7-3-5-8l10-19Z', '#efe6ff') + p('M14 29h20l4 8c1 3-1 6-4 6H14c-3 0-5-3-4-6Z', '#a45cf0') + c(22, 36, 2.5, '#fff', N) + c(28, 33, 1.8, '#fff', N)),
  boulon: g(p('M24 4l17 10v20L24 44 7 34V14Z', '#ffc93c') + c(24, 24, 8, '#8a5a1a') + p('M13 17l11-6', 'none', 'stroke="#fff3c0"')),
  etoile: g(p('M24 4l6 13 14 2-10 10 3 14-13-7-13 7 3-14L4 19l14-2Z', '#b57bff') + p('M17 19l5-9', 'none', 'stroke="#f0e2ff"')),
  repas: g(c(24, 26, 16, '#fff7ea') + c(24, 26, 9, '#ffd9a0') + p('M5 8v10M43 8v32', 'none')),
  bouclier: g(p('M24 4l17 6v13c0 11-7 17-17 21C14 40 7 34 7 23V10Z', '#5f8fe0') + p('M24 10v27', 'none', 'stroke="#cfe0ff"')),
  coeur: g(p('M24 42C10 32 5 25 5 17a9.5 9.5 0 0 1 19-3 9.5 9.5 0 0 1 19 3c0 8-5 15-19 25Z', '#ff5f7e') + p('M12 16a4 4 0 0 1 4-4', 'none', 'stroke="#ffd4dd"')),
  gens: g(c(24, 15, 9, '#ffd9bd') + p('M7 43c0-12 7-17 17-17s17 5 17 17Z', '#ff9f5a')),
  radio: g(p('M6 18h36v24H6Z', '#ff9f5a') + p('M12 18L34 5', 'none') + c(17, 30, 7, '#fff0c9') + p('M29 25h8M29 31h8M29 36h5', 'none')),
  caisse: g(p('M6 16l18-9 18 9v18l-18 9-18-9Z', '#d99a5a') + p('M6 16l18 9 18-9M24 25v18', 'none')),
  plan: g(p('M7 9h34v30H7Z', '#4f7fd6') + p('M13 32V20h10v12h12V16', 'none', 'stroke="#fff"')),
  carnet: g(p('M10 5h28v38H10Z', '#e2606f') + p('M16 5v38', 'none') + p('M24 24c-6-5-4-9 0-7 4-2 6 2 0 7Z', '#fff', 'stroke-width="2"')),
  menu: g(p('M9 13h30M9 24h30M9 35h30', 'none', 'stroke="#fff" stroke-width="5"')),
  cloche: g(p('M10 34c4-4 3-9 3-14a11 11 0 0 1 22 0c0 5-1 10 3 14Z', '#ffc93c') + p('M19 38a5 5 0 0 0 10 0', '#d8912a') + c(24, 7, 3, '#ffc93c')),
  serrure: g(p('M10 21h28v22H10Z', '#a7a2b8') + p('M16 21v-6a8 8 0 0 1 16 0v6', 'none')),
};
const images = {};
export function image(nom) { // version bitmap, pour la scène
  if (images[nom]) return images[nom].width ? images[nom] : null;
  const t = images[nom] = document.createElement('canvas'); t.width = 0;
  const i = new Image(); i.onload = () => { t.width = t.height = 96; t.getContext('2d').drawImage(i, 0, 0, 96, 96); };
  i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ICONES[nom]); return null;
}
