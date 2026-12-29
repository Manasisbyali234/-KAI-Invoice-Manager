import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import defaultLogo from './logoData';

// Everything lives on this computer only: AsyncStorage maps to the browser's local storage on the
// desktop build and to the phone's private app storage on a phone. Nothing is ever sent anywhere.
const DATA_KEY = 'kai:data:v1';
const AUTH_KEY = 'kai:auth:v1';

const SAMPLE_ITEMS_63 = [
  [1, '63mm HDPE Pipe With Quick Coupled', 30, 540],
  [2, '63mm HDPE Foot Batten Assembly', 5, 314],
  [3, 'GI Riser Pipe 3/4" Dia X 75cm Long', 5, 110],
  [4, 'Sprinkler Nozzle IS 12232 Part I ,Brass', 5, 367],
  [7, '63mm Quick Coupled HDPE end cap', 2, 78],
  [5, '63mm Quick Coupled HDPE Bend', 1, 182],
  [6, '63mm Quick Coupled HDPE PCN', 1, 178],
  [8, '63mm Quick Coupled HDPE Tee', 1, 223],
];

const SAMPLE_ITEMS = [
  [1, '75mm HDPE Pipe With Quick Coupled', 30, 615],
  [2, '75mm HDPE Foot Batten Assembly', 5, 337],
  [3, 'GI Riser Pipe 3/4" Dia X 75cm Long', 5, 110],
  [4, 'Sprinkler Nozzle IS 12232 Part I ,Brass', 5, 367],
  [7, '75mm Quick Coupled HDPE end cap', 2, 95],
  [5, '75mm Quick Coupled HDPE Bend', 1, 244],
  [6, '75mm Quick Coupled HDPE PCN', 1, 231],
  [8, '75mm Quick Coupled HDPE Tee', 1, 262],
];

export const freshData = () => ({
  co: {
    name: 'KARIBASAVESHWAR AGRI INDIA PVT LTD',
    a1: 'W-69 WOMENS PARK KIADB',
    a2: 'GAMANGATTI INDUSTRIAL AREA HUBLI',
    contact: '7022362698/8792980700',
    email: 'karibsaveshwaragriindiapvtltd@gmail.com',
    gst: '29AALCK1905E1ZL',
    signFor: 'KAI PVT LTD',
    bankName: 'KARIBASAVESHWAR AGRI INDIA PVT LTD',
    acct: '74300200002360',
    bank: 'BANK OF BARODA , MSME HUBLI BRANCH',
    ifsc: 'BARB0VJMDHA (FIFTH LETTER IS ZERO)',
    logo: defaultLogo,
  },
  num: { prefix: 'KAI -', inv: 720, dc: 147 },
  gst: 2.5,
  def: { to1: 'ASSISTANT DIRECTOR OF AGRICULTURE', to2: 'HALIYALA', rsk: 'RSK', dest: 'SAMBRANI', ref: 'SC', nf: '1' },
  kits: [
    {
      id: 'kit-75',
      name: '1 HA - 75MM SPRINKLER PIPE SET',
      hsn: '39172110',
      size: '75mm',
      items: SAMPLE_ITEMS.map((i) => ({ sn: String(i[0]), desc: i[1], qty: String(i[2]), rate: String(i[3]) })),
    },
    {
      id: 'kit-63',
      name: '1 HA - 63MM SPRINKLER PIPE SET',
      hsn: '39172110',
      size: '63mm',
      items: SAMPLE_ITEMS_63.map((i) => ({ sn: String(i[0]), desc: i[1], qty: String(i[2]), rate: String(i[3]) })),
    },
  ],
  snaps: {}, // kit snapshots used by past invoices, so reprints never change
  hist: [],
  savedFarmerRecords: [], // saved drafts (no invoice number yet)
});

export async function loadData() {
  try {
    const raw = await AsyncStorage.getItem(DATA_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && d.co && d.kits) {
        const merged = { ...freshData(), ...d };
        const fullItems75 = SAMPLE_ITEMS.map((i) => ({ sn: String(i[0]), desc: i[1], qty: String(i[2]), rate: String(i[3]) }));
        const fullItems63 = SAMPLE_ITEMS_63.map((i) => ({ sn: String(i[0]), desc: i[1], qty: String(i[2]), rate: String(i[3]) }));
        if (!merged.kits.find((k) => k.id === 'kit-63')) {
          merged.kits.push({ id: 'kit-63', name: '1 HA - 63MM SPRINKLER PIPE SET', hsn: '39172110', size: '63mm', items: fullItems63 });
        }
        merged.kits = merged.kits.map((k) =>
          k.id === 'kit-75' ? { ...k, hsn: '39172110', items: fullItems75 } :
          k.id === 'kit-63' ? { ...k, hsn: '39172110', items: fullItems63 } : k
        );
        return merged;
      }
    }
  } catch (e) {}
  return freshData();
}

export async function saveData(d) {
  await AsyncStorage.setItem(DATA_KEY, JSON.stringify(d));
}

export async function loadAuth() {
  try {
    const raw = await AsyncStorage.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}
export const saveAuth = (a) => AsyncStorage.setItem(AUTH_KEY, JSON.stringify(a));
export async function wipeAll() {
  await AsyncStorage.removeItem(DATA_KEY);
  await AsyncStorage.removeItem(AUTH_KEY);
}

// Rough size of what is stored, for the Settings screen (browser storage is limited to a few MB).
export const approxBytes = (d) => {
  try {
    return JSON.stringify(d).length;
  } catch (e) {
    return 0;
  }
};
export const STORAGE_LIMIT_BYTES = Platform.OS === 'web' ? 5 * 1024 * 1024 : 50 * 1024 * 1024;
