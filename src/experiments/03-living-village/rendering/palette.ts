export const villagePalettes = {
  meadow: {
    label: 'Sunlit valley', sky: '#c6e5f6', sun: '#fff1d2', water: '#41aaa9',
    dry: '#d6d88b', wet: '#79b574', stone: '#ded0b1', shore: '#d1c197',
    canopy: '#609653', grass: '#9dc963', shrub: '#719d59', flower: '#ffb66d', roof: '#d56b42',
  },
  honey: {
    label: 'Honey light', sky: '#f2e6cb', sun: '#ffe6aa', water: '#59a5ab',
    dry: '#d1c884', wet: '#94a465', stone: '#c1af8e', shore: '#d3c197',
    canopy: '#9da951', grass: '#b5bb66', shrub: '#899b58', flower: '#e6ad7d', roof: '#a9675e',
  },
  dusk: {
    label: 'Lavender dusk', sky: '#d6d9e9', sun: '#f5ddec', water: '#71a5c5',
    dry: '#b0c197', wet: '#83a385', stone: '#a5a6b6', shore: '#b7bda8',
    canopy: '#809c79', grass: '#9eb995', shrub: '#71917c', flower: '#ebbcda', roof: '#9d829e',
  },
};

export type PaletteName = keyof typeof villagePalettes;
export type VillagePalette = (typeof villagePalettes)[PaletteName];
