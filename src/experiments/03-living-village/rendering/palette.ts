export const villagePalettes = {
  meadow: {
    label: 'Sunlit valley', sky: '#e4eee5', sun: '#ffebc6', water: '#4b9b90',
    dry: '#d3cf93', wet: '#9fb676', stone: '#ded0b1', shore: '#d1c197',
    canopy: '#93ac65', grass: '#b5b979', shrub: '#8c9e60', flower: '#e5b282', roof: '#bd6748',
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
