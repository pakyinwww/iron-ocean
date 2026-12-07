/**
 * Pacific-Centered Global World Map (2800 x 1100)
 * Longitude mapping: 0° (Prime Meridian / London) ≈ x=240, 180° (Mid-Pacific) ≈ x=1640,
 * 360°/0° wraps back at x=2800 (Atlantic seam between Americas and Europe/Africa).
 */
export const WORLD_MAP_W = 2800;
export const WORLD_MAP_H = 1100;

export const LANDMASSES: Array<{ name: string; pts: Array<[number, number]> }> = [
  // --- EUROPE & SCANDINAVIA (x: 150..560) ---
  {
    name: 'UK_IRELAND',
    pts: [
      [185, 165],
      [220, 155],
      [232, 225],
      [190, 232],
    ],
  },
  {
    name: 'SCANDINAVIA',
    pts: [
      [255, 70],
      [350, 65],
      [375, 155],
      [325, 185],
      [270, 160],
    ],
  },
  {
    name: 'EUROPE',
    pts: [
      [165, 290],
      [235, 245],
      [315, 200],
      [410, 180],
      [540, 170],
      [560, 295],
      [485, 315],
      [425, 340],
      [370, 325],
      [315, 355],
      [285, 310],
      [215, 330],
      [162, 335],
    ],
  },

  // --- AFRICA (x: 130..570, y: 360..895) ---
  {
    name: 'AFRICA',
    pts: [
      [165, 375],
      [285, 365],
      [375, 385],
      [460, 395],
      [505, 475],
      [565, 535],
      [525, 650],
      [475, 790],
      [405, 890],
      [345, 880],
      [310, 740],
      [275, 620],
      [175, 585],
      [125, 505],
      [135, 420],
    ],
  },
  {
    name: 'MADAGASCAR',
    pts: [
      [542, 725],
      [570, 735],
      [558, 810],
      [530, 800],
    ],
  },

  // --- ARABIA, INDIA & EURASIA (x: 495..1240) ---
  {
    name: 'ARABIA',
    pts: [
      [490, 390],
      [580, 375],
      [645, 445],
      [600, 510],
      [520, 485],
    ],
  },
  {
    name: 'ASIA_MAIN',
    pts: [
      [540, 110],
      [1180, 95],
      [1390, 120],
      [1425, 195],
      [1300, 240],
      [1255, 310],
      [1220, 360],
      [1180, 440],
      [1135, 510],
      [1080, 555],
      [1035, 620],
      [1010, 600],
      [985, 520],
      [915, 505],
      [855, 595],
      [805, 595],
      [740, 485],
      [655, 445],
      [575, 375],
      [555, 295],
    ],
  },

  // --- JAPAN, TAIWAN, PHILIPPINES, INDONESIA ---
  {
    name: 'JAPAN',
    pts: [
      [1275, 355],
      [1315, 315],
      [1385, 275],
      [1425, 215],
      [1450, 235],
      [1405, 310],
      [1330, 345],
      [1290, 375],
    ],
  },
  {
    name: 'TAIWAN',
    pts: [
      [1195, 470],
      [1215, 475],
      [1210, 515],
      [1192, 508],
    ],
  },
  {
    name: 'PHILIPPINES',
    pts: [
      [1215, 545],
      [1248, 555],
      [1262, 620],
      [1235, 650],
      [1208, 610],
    ],
  },
  {
    name: 'BORNEO',
    pts: [
      [1140, 665],
      [1210, 660],
      [1225, 725],
      [1165, 740],
      [1130, 710],
    ],
  },
  {
    name: 'SUMATRA_JAVA',
    pts: [
      [995, 680],
      [1080, 735],
      [1215, 765],
      [1205, 785],
      [1065, 765],
      [975, 705],
    ],
  },
  {
    name: 'NEW_GUINEA',
    pts: [
      [1345, 700],
      [1435, 715],
      [1495, 755],
      [1465, 778],
      [1380, 745],
      [1335, 725],
    ],
  },
  {
    name: 'AUSTRALIA',
    pts: [
      [1215, 815],
      [1365, 800],
      [1490, 825],
      [1545, 925],
      [1480, 995],
      [1335, 975],
      [1210, 945],
    ],
  },
  {
    name: 'NEW_ZEALAND',
    pts: [
      [1635, 935],
      [1665, 945],
      [1645, 1020],
      [1615, 1010],
    ],
  },

  // --- NORTH & SOUTH AMERICA (x: 1980..2720) ---
  {
    name: 'NORTH_AMERICA',
    pts: [
      [1950, 95],
      [2520, 80],
      [2640, 155],
      [2600, 275],
      [2540, 365],
      [2475, 435],
      [2420, 490],
      [2375, 575],
      [2345, 560],
      [2260, 465],
      [2190, 360],
      [2160, 240],
      [2050, 175],
    ],
  },
  {
    name: 'SOUTH_AMERICA',
    pts: [
      [2390, 585],
      [2515, 595],
      [2655, 685],
      [2680, 775],
      [2590, 895],
      [2510, 1020],
      [2465, 1010],
      [2435, 845],
      [2395, 705],
    ],
  },
];

function pointInPolygon(x: number, y: number, pts: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0];
    const yi = pts[i][1];
    const xj = pts[j][0];
    const yj = pts[j][1];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 0.0001) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isPointOnLand(x: number, y: number): boolean {
  for (const land of LANDMASSES) {
    if (pointInPolygon(x, y, land.pts)) return true;
  }
  return false;
}
