// Stylized vintage nautical landmass polygons (1600x900 map coordinates)
export const LANDMASSES: Array<{ name: string; pts: Array<[number, number]> }> = [
  // East Asia / China / Korea
  {
    name: 'ASIA',
    pts: [
      [0, 0],
      [250, 0],
      [235, 115],
      [210, 185],
      [185, 225],
      [195, 290],
      [175, 390],
      [140, 465],
      [95, 535],
      [90, 615],
      [125, 650],
      [70, 695],
      [0, 680],
    ],
  },
  // Japan Archipelago
  {
    name: 'JAPAN',
    pts: [
      [230, 275],
      [265, 240],
      [325, 215],
      [395, 195],
      [415, 145],
      [445, 130],
      [430, 200],
      [385, 242],
      [310, 255],
      [255, 295],
    ],
  },
  // Taiwan
  {
    name: 'TAIWAN',
    pts: [
      [205, 400],
      [225, 405],
      [222, 445],
      [204, 438],
    ],
  },
  // Philippines
  {
    name: 'PHILIPPINES',
    pts: [
      [220, 485],
      [252, 495],
      [268, 560],
      [245, 595],
      [215, 560],
    ],
  },
  // Borneo / Indonesia
  {
    name: 'BORNEO',
    pts: [
      [175, 635],
      [245, 630],
      [260, 690],
      [205, 710],
      [165, 685],
    ],
  },
  // Sumatra / Java
  {
    name: 'JAVA',
    pts: [
      [55, 705],
      [135, 735],
      [245, 745],
      [235, 765],
      [115, 755],
      [40, 725],
    ],
  },
  // New Guinea
  {
    name: 'NEW_GUINEA',
    pts: [
      [380, 668],
      [460, 685],
      [525, 725],
      [495, 748],
      [420, 715],
      [372, 692],
    ],
  },
  // Australia
  {
    name: 'AUSTRALIA',
    pts: [
      [320, 795],
      [445, 775],
      [530, 790],
      [625, 835],
      [615, 900],
      [300, 900],
    ],
  },
  // North America / US West Coast
  {
    name: 'USA',
    pts: [
      [1420, 0],
      [1600, 0],
      [1600, 560],
      [1520, 430],
      [1475, 325],
      [1455, 240],
      [1435, 130],
      [1390, 60],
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
