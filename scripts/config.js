window.RF = { sub: [] };

// campus size in metres, heatmap cell size, heatmap grid size and max equipment per layout
RF.C = { CW: 320, CH: 220, CELL: 2.5, GW: 128, GH: 88, MAXEQ: 8 };

RF.CLASSES = ['Excellent', 'Good', 'Fair', 'Weak', 'No signal'];

// radio settings per technology, th is dBm thresholds, pl1 is loss at 1 m, n is path-loss exponent, wall and perM are building losses, part is indoor loss, mount and rxH are antenna heights
RF.TECH = {
  wifi: { full: 'Wi-Fi 6, 2.4 GHz', eq: 'Access point', short: 'AP', metric: 'RSSI', pwr: [10, 26], pwr0: 20, gain: 3, off: 0, n: 2.9, pl1: 40, wall: 5, perM: .3, part: .12, mount: 3, rxH: 1.5, th: [-55, -65, -72, -82], cost: 1350, rooftop: false, rayR: 90, ringR: 45 },
  lora: { full: 'LoRaWAN, AS923', eq: 'Gateway', short: 'GW', metric: 'RSSI', pwr: [8, 20], pwr0: 14, gain: 3, off: 0, n: 3.4, pl1: 31.7, wall: 9, perM: .4, part: .2, mount: 10, rxH: 1, th: [-100, -112, -123, -132], cost: 4800, rooftop: true, rayR: 260, ringR: 150 },
  cell: { full: 'LTE, 1800 MHz', eq: 'Base station', short: 'BS', metric: 'RSRP', pwr: [30, 46], pwr0: 43, gain: 15, off: -31, n: 3.1, pl1: 37.6, wall: 12, perM: .5, part: .25, mount: 25, rxH: 1.5, th: [-85, -95, -105, -115], cost: 95000, rooftop: true, rayR: 300, ringR: 200 }
};

// campus buildings, k: 'tank' marks the extra lossy water tank
RF.BUILDINGS = [
  { n: 'Library', x: 30, y: 30, w: 70, d: 40, h: 18 }, { n: 'Engineering Block', x: 130, y: 25, w: 90, d: 35, h: 24 },
  { n: 'Lecture Hall A', x: 240, y: 30, w: 55, d: 44, h: 14 }, { n: 'Admin Building', x: 30, y: 110, w: 50, d: 40, h: 16 },
  { n: 'Lab Complex', x: 110, y: 100, w: 60, d: 45, h: 20 }, { n: 'Cafeteria', x: 200, y: 115, w: 45, d: 30, h: 8 },
  { n: 'Hostel Block', x: 255, y: 130, w: 45, d: 60, h: 28 }, { n: 'Sports Hall', x: 90, y: 170, w: 70, d: 35, h: 12 },
  { n: 'Water Tank', x: 190, y: 175, w: 14, d: 14, h: 30, k: 'tank' }
];

// roads are drawn only, each is [x, y, width, height]
RF.ROADS = [[0, 76, 320, 16], [100, 0, 10, 220], [245, 92, 10, 128]];

// test points per technology, each is [name, x, y]
RF.POI = {
  wifi: [['Lecture Hall A, room 2', 265, 55], ['Library reading room', 65, 50], ['Engineering classroom', 175, 42], ['Lab Complex, lab 3', 140, 122], ['Cafeteria', 222, 130], ['Admin office', 55, 130], ['Hostel common room', 278, 160], ['Sports hall', 125, 188]],
  lora: [['Water tank level sensor', 197, 182], ['Soil moisture, field', 20, 190], ['Parking meter', 300, 208], ['Main gate counter', 10, 10], ['Drain level sensor', 160, 70], ['Hostel energy meter', 270, 170], ['Library bin sensor', 65, 80]],
  cell: [['Hostel (indoor)', 278, 160], ['Library (indoor)', 65, 50], ['Sports hall', 125, 188], ['Admin office', 55, 130], ['Main gate', 10, 110], ['Lecture Hall A', 265, 55], ['Cafeteria', 222, 130]]
};

// starting equipment for layout A and B of each technology, every unit begins at default power
RF.defaultLayouts = () => {
  const at = (t, pts) => pts.map(([x, y]) => ({ x, y, p: RF.TECH[t].pwr0 }));
  return {
    wifi: {
      A: at('wifi', [[65, 50], [175, 42], [140, 122]]),
      B: at('wifi', [[65, 50], [55, 130], [175, 42], [140, 122], [265, 55], [222, 130], [278, 160], [125, 188]])
    },
    lora: { A: at('lora', [[12, 12]]), B: at('lora', [[150, 88], [250, 170]]) },
    cell: { A: at('cell', [[305, 12]]), B: at('cell', [[160, 85], [60, 185]]) }
  };
};