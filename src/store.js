import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { loadData, saveData, loadAuth, saveAuth, wipeAll, freshData } from './storage';
import { hashPassword, newSalt } from './security';
import { calcInvoice, todayISO } from './calc';
import { buildPrintPage } from './invoiceHtml';
import { printHtml } from './files';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const kitKey = (k) => JSON.stringify([k.name, k.hsn, k.size, k.items.map((i) => [i.sn, i.desc, i.qty, i.rate])]);
const hashStr = (s) => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
};

export function AppProvider({ children }) {
  const [data, setData] = useState(null);
  const [auth, setAuth] = useState(undefined); // undefined = loading, null = no account yet
  const [user, setUser] = useState(null); // signed-in user (kept in memory only)
  const [toast, setToast] = useState(null);
  const dataRef = useRef(null);
  const saveTimer = useRef(null);

  useEffect(() => {
    (async () => {
      const d = await loadData();
      dataRef.current = d;
      setData(d);
      setAuth(await loadAuth());
    })();
  }, []);

  const showToast = useCallback((msg, kind = 'ok') => {
    setToast({ msg, kind, id: Date.now() });
    setTimeout(() => setToast((t) => (t && Date.now() - t.id >= 3000 ? null : t)), 3100);
  }, []);

  // Every change is saved to this computer straight away.
  const update = useCallback(
    (fn) => {
      // Deep-copy the small settings parts; the long invoice list and kit snapshots are reused as they are,
      // so `fn` must replace `hist` / `snaps` (never change them in place).
      const cur = dataRef.current;
      const draft = JSON.parse(JSON.stringify({ ...cur, hist: undefined, snaps: undefined }));
      draft.hist = cur.hist;
      draft.snaps = cur.snaps;
      const next = fn(draft);
      dataRef.current = next;
      setData(next);
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        saveData(next).catch(() => showToast('Could not save. Browser storage may be full. Export a backup.', 'bad'));
      }, 250);
      return next;
    },
    [showToast]
  );

  // ----- accounts -----
  const createAccount = async (name, username, password) => {
    const salt = newSalt();
    const a = { name, username: username.trim().toLowerCase(), salt, hash: hashPassword(password, salt) };
    await saveAuth(a);
    setAuth(a);
    setUser({ name: a.name, username: a.username });
  };
  const login = (username, password) => {
    if (!auth) return false;
    if (username.trim().toLowerCase() !== auth.username) return false;
    if (hashPassword(password, auth.salt) !== auth.hash) return false;
    setUser({ name: auth.name, username: auth.username });
    return true;
  };
  const logout = () => setUser(null);
  const changePassword = async (oldPw, newPw) => {
    if (hashPassword(oldPw, auth.salt) !== auth.hash) return false;
    const salt = newSalt();
    const a = { ...auth, salt, hash: hashPassword(newPw, salt) };
    await saveAuth(a);
    setAuth(a);
    return true;
  };
  const resetEverything = async () => {
    await wipeAll();
    const d = freshData();
    dataRef.current = d;
    setData(d);
    setAuth(null);
    setUser(null);
  };

  // ----- invoices -----
  const blankRec = () => {
    const d = dataRef.current;
    return {
      farmer: '', fid: '', sanction: '', village: '', batch: '', kit: d.kits[0].name,
      eway: '', recipient: '', ...d.def, goi: '', gok: '', dA: todayISO(), dB: todayISO(), dC: todayISO(),
    };
  };
  const kitByName = (name) => {
    const d = dataRef.current;
    return d.kits.find((k) => k.name.toLowerCase() === String(name || '').trim().toLowerCase()) || d.kits[0];
  };

  // Gives each record its own invoice and challan number, in order, and stores it.
  // recs: array of rec objects, or array of { rec, manualInv } objects for manual invoice numbers.
  const createInvoices = (recs) => {
    const created = [];
    update((d) => {
      const newSnaps = { ...d.snaps };
      const newHist = [];
      recs.forEach((item) => {
        const rec = item && item.rec !== undefined ? item.rec : item;
        const manualInv = item && item.rec !== undefined ? item.manualInv : undefined;
        const kit = d.kits.find((k) => k.name.toLowerCase() === String(rec.kit || '').trim().toLowerCase()) || d.kits[0];
        const snapId = hashStr(kitKey(kit));
        if (!newSnaps[snapId]) newSnaps[snapId] = { name: kit.name, hsn: kit.hsn, size: kit.size, items: kit.items };
        const entry = {
          id: Date.now() + '-' + Math.random().toString(36).slice(2, 7),
          ts: new Date().toISOString(),
          rec: { ...rec, kit: kit.name },
          snap: snapId,
          gst: d.gst,
          inv: (manualInv && manualInv.trim()) ? manualInv.trim() : d.num.prefix + d.num.inv,
          dc: d.num.dc,
        };
        entry.net = calcInvoice(entry.rec, newSnaps[snapId], d.gst).net;
        if (!manualInv || !manualInv.trim()) d.num.inv += 1;
        d.num.dc += 1;
        newHist.unshift(entry);
        created.push(entry);
      });
      d.snaps = newSnaps;
      d.hist = [...newHist, ...d.hist];
      return d;
    });
    return created;
  };

  // ----- saved farmer records (drafts, no invoice number yet) -----
  const saveFarmerRecord = (rec, types, manualInv) => {
    const id = Date.now() + '-' + Math.random().toString(36).slice(2, 7);
    update((d) => {
      d.savedFarmerRecords = [{ id, rec, types, manualInv: manualInv || '', savedAt: new Date().toISOString() }, ...(d.savedFarmerRecords || [])];
      return d;
    });
    return id;
  };
  const updateFarmerRecord = (id, rec, types) => {
    update((d) => {
      d.savedFarmerRecords = (d.savedFarmerRecords || []).map((r) =>
        r.id === id ? { ...r, rec, types, updatedAt: new Date().toISOString() } : r
      );
      return d;
    });
  };
  const deleteFarmerRecord = (id) => {
    update((d) => { d.savedFarmerRecords = (d.savedFarmerRecords || []).filter((r) => r.id !== id); return d; });
  };

  const entryToPrintable = (e) => ({ rec: e.rec, kit: dataRef.current.snaps[e.snap], inv: e.inv, dc: e.dc, gst: e.gst });
  const printEntries = async (entries, types) => {
    const d = dataRef.current;
    const html = buildPrintPage(entries.map(entryToPrintable), types, d.co, d.gst);
    await printHtml(html);
  };

  const value = {
    data, auth, user, toast, update, showToast,
    createAccount, login, logout, changePassword, resetEverything,
    blankRec, kitByName, createInvoices, printEntries, entryToPrintable,
    saveFarmerRecord, updateFarmerRecord, deleteFarmerRecord,
    replaceAll: (d) => {
      dataRef.current = { ...freshData(), ...d };
      setData(dataRef.current);
      return saveData(dataRef.current);
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
