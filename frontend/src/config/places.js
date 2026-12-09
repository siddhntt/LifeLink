// City-centre points so people can search without sharing their location.
export const CITIES = [
  { key: 'raipur', label: 'Raipur', latitude: 21.249, longitude: 81.631 },
  { key: 'naya-raipur', label: 'Naya Raipur', latitude: 21.16, longitude: 81.79 },
  { key: 'durg', label: 'Durg-Bhilai', latitude: 21.19, longitude: 81.285 },
  { key: 'bilaspur', label: 'Bilaspur', latitude: 22.08, longitude: 82.14 },
  { key: 'korba', label: 'Korba', latitude: 22.36, longitude: 82.75 },
  { key: 'rajnandgaon', label: 'Rajnandgaon', latitude: 21.1, longitude: 81.03 },
  { key: 'jagdalpur', label: 'Jagdalpur', latitude: 19.07, longitude: 82.02 },
  { key: 'ambikapur', label: 'Ambikapur', latitude: 23.12, longitude: 83.2 },
];

export const cityByKey = (key) => CITIES.find((c) => c.key === key) || null;
