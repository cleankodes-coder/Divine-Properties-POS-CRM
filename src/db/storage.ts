import { CRMDatabase } from '../types/crm';
import { createV2AccountingState, upgradeSettingsToV2 } from './accountingSeed';
import { createSeedDatabase } from './seed';

const DB_NAME = 'DivinePropertiesCRM';
const DB_VERSION = 1;
const STORE_NAME = 'state';
const KEY = 'crm_database_v1';
const LS_FALLBACK_KEY = 'divine_properties_crm_backup_v1';

export function migrateDatabaseToV2(existing: CRMDatabase): { db: CRMDatabase; migrated: boolean } {
  if (
    existing.version >= 2 &&
    Array.isArray(existing.ledgerAccounts) &&
    Array.isArray(existing.parties) &&
    Array.isArray(existing.vouchers) &&
    Array.isArray(existing.propertyFinancials) &&
    existing.settings?.introMode &&
    existing.settings?.motionPreset
  ) {
    return { db: existing, migrated: false };
  }

  const v2Accounting = createV2AccountingState(existing);
  const migratedDb: CRMDatabase = {
    ...existing,
    version: 2,
    settings: upgradeSettingsToV2(existing.settings || {}),
    ledgerAccounts:
      Array.isArray(existing.ledgerAccounts) && existing.ledgerAccounts.length > 0
        ? existing.ledgerAccounts
        : v2Accounting.ledgerAccounts,
    parties:
      Array.isArray(existing.parties) && existing.parties.length > 0
        ? existing.parties
        : v2Accounting.parties,
    vouchers:
      Array.isArray(existing.vouchers) && existing.vouchers.length > 0
        ? existing.vouchers
        : v2Accounting.vouchers,
    recurringExpenses:
      Array.isArray(existing.recurringExpenses) && existing.recurringExpenses.length > 0
        ? existing.recurringExpenses
        : v2Accounting.recurringExpenses,
    dailyClosings:
      Array.isArray(existing.dailyClosings) && existing.dailyClosings.length > 0
        ? existing.dailyClosings
        : v2Accounting.dailyClosings,
    propertyFinancials:
      Array.isArray(existing.propertyFinancials) && existing.propertyFinancials.length > 0
        ? existing.propertyFinancials
        : v2Accounting.propertyFinancials,
    installmentSchedules:
      Array.isArray(existing.installmentSchedules) && existing.installmentSchedules.length > 0
        ? existing.installmentSchedules
        : v2Accounting.installmentSchedules,
  };

  return { db: migratedDb, migrated: true };
}

function openIDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadDatabase(): Promise<CRMDatabase> {
  try {
    const db = await openIDB();
    const existing = await new Promise<CRMDatabase | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(KEY);
      req.onsuccess = () => resolve(req.result as CRMDatabase | undefined);
      req.onerror = () => reject(req.error);
    });
    if (existing && existing.seeded) {
      const { db: migratedDb, migrated } = migrateDatabaseToV2(existing);
      if (migrated) {
        await saveDatabase(migratedDb);
      }
      return migratedDb;
    }
  } catch {
    // Fallback to localStorage if IndexedDB blocked
    try {
      const raw = localStorage.getItem(LS_FALLBACK_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CRMDatabase;
        if (parsed && parsed.seeded) {
          const { db: migratedDb, migrated } = migrateDatabaseToV2(parsed);
          if (migrated) {
            await saveDatabase(migratedDb);
          }
          return migratedDb;
        }
      }
    } catch {
      // ignore
    }
  }

  const fresh = createSeedDatabase();
  await saveDatabase(fresh);
  return fresh;
}

export async function saveDatabase(data: CRMDatabase): Promise<void> {
  try {
    const db = await openIDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(data, KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback to localStorage
  }

  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors on fallback
  }
}

export async function resetDatabaseToSeed(): Promise<CRMDatabase> {
  const fresh = createSeedDatabase();
  await saveDatabase(fresh);
  return fresh;
}
