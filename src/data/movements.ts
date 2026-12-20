import type { MovementId, MovementMeta } from '../types';

export const MOVEMENTS: MovementMeta[] = [
  {
    id: 'berjalan',
    name: 'Berjalan',
    shortDesc: 'Melangkah santai ke depan, tangan diayun bergantian.',
    tip: 'Satu kaki selalu menempel tanah dan pandangan lurus ke depan.',
    speechText:
      'Berjalan. Melangkah santai ke depan dengan tangan diayun bergantian. Satu kaki selalu menempel tanah.',
    accentHex: '#0284c7',
    badgeText: '1',
    stepsPerCycle: 2,
    baseTravelSpeed: 2.0,
    propLabel: 'Jejak Langkah',
  },
  {
    id: 'berlari',
    name: 'Berlari',
    shortDesc: 'Melangkah cepat, badan sedikit condong ke depan.',
    tip: 'Lutut diangkat lebih tinggi dan siku ditekuk saat mengayun.',
    speechText:
      'Berlari. Melangkah cepat dengan badan sedikit condong ke depan dan siku ditekuk.',
    accentHex: '#dc3f3f',
    badgeText: '2',
    stepsPerCycle: 2,
    baseTravelSpeed: 4.5,
    propLabel: 'Lintasan Kerucut',
  },
  {
    id: 'melompat',
    name: 'Melompat',
    shortDesc: 'Tolakan dua kaki bersamaan melewati rintangan.',
    tip: 'Tekuk lutut saat menolak dan mendarat agar tidak mudah jatuh.',
    speechText:
      'Melompat. Tolakan dua kaki bersamaan melewati rintangan. Tekuk lutut saat mendarat.',
    accentHex: '#d97706',
    badgeText: '3',
    stepsPerCycle: 1,
    baseTravelSpeed: 2.4,
    propLabel: 'Gawang Busa',
  },
  {
    id: 'meloncat',
    name: 'Meloncat',
    shortDesc: 'Tolakan dan mendarat dengan satu kaki (berjingkat).',
    tip: 'Rentangkan kedua tangan ke samping untuk menjaga keseimbangan.',
    speechText:
      'Meloncat atau berjingkat. Menolak dan mendarat dengan satu kaki sambil menjaga keseimbangan.',
    accentHex: '#7c3aed',
    badgeText: '4',
    stepsPerCycle: 1,
    baseTravelSpeed: 1.9,
    propLabel: 'Batu Engklek',
  },
  {
    id: 'berjinjit',
    name: 'Berjinjit',
    shortDesc: 'Berjalan perlahan menggunakan ujung jari kaki.',
    tip: 'Angkat tumit tinggi dan jaga tubuh tetap tegak seimbang.',
    speechText:
      'Berjinjit. Berjalan pelan menggunakan ujung kaki dengan tumit terangkat tinggi.',
    accentHex: '#059669',
    badgeText: '5',
    stepsPerCycle: 2,
    baseTravelSpeed: 1.25,
    propLabel: 'Pita Keseimbangan',
  },
  {
    id: 'merangkak',
    name: 'Merangkak',
    shortDesc: 'Berpindah tempat dengan tangan dan lutut di matras.',
    tip: 'Gerakkan tangan kiri dan lutut kanan secara bersamaan.',
    speechText:
      'Merangkak. Berpindah tempat menggunakan tangan dan lutut melewati terowongan pelangi.',
    accentHex: '#db2777',
    badgeText: '6',
    stepsPerCycle: 2,
    baseTravelSpeed: 1.15,
    propLabel: 'Terowongan Pelangi',
  },
];

export const MOVEMENT_MAP: Record<MovementId, MovementMeta> = MOVEMENTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<MovementId, MovementMeta>,
);

export const SPEED_OPTIONS = [
  { value: 0.5, label: '0.5×' },
  { value: 1.0, label: '1×' },
  { value: 1.5, label: '1.5×' },
] as const;
