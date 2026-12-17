// Firebase is used as a CRUD store for the `users` collection (no Firebase Auth).
// Configure via VITE_FIREBASE_* env vars. If Firebase is not configured, the app
// falls back to localStorage so the MVP still works for local demos.
//
// How login is protected without Firebase Auth:
//  - Passwords are never stored. Each user keeps a PBKDF2-SHA256 hash with its own
//    random salt (600,000 iterations, per OWASP guidance).
//  - Each user document's id is the SHA-256 of the lower-cased email, so login is a
//    single-document `get`. firestore.rules forbids listing the collection, so nobody
//    can download the user table.
//  - firestore.rules only lets an update change profile fields (name, company, role),
//    never the email or the password hash.
// Limit: without a server or Firebase Auth, Firestore cannot tell who is writing, so
// it is an MVP-level control. Before real employer data arrives, move these calls to
// server functions using the Firebase Admin SDK (or to Firebase Auth) — see README.

import { initializeApp, type FirebaseApp } from "firebase/app";
import {
  getFirestore,
  doc,
  getDoc,
  runTransaction,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  type Firestore,
} from "firebase/firestore";

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

let app: FirebaseApp | null = null;
let db: Firestore | null = null;

export const firebaseEnabled = Boolean(config.apiKey && config.projectId);

if (firebaseEnabled) {
  try {
    app = initializeApp(config as Record<string, string>);
    db = getFirestore(app);
  } catch (e) {
    console.warn("Firebase init failed, falling back to localStorage", e);
  }
}

// Analytics only works in the browser (this app also renders on the server),
// so load it lazily and only where the environment supports it.
if (app && config.measurementId && typeof window !== "undefined") {
  const firebaseApp = app;
  import("firebase/analytics")
    .then(async ({ getAnalytics, isSupported }) => {
      if (await isSupported()) getAnalytics(firebaseApp);
    })
    .catch((e) => console.warn("Firebase Analytics init failed", e));
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export const USER_ROLES = ["HR Manager", "Compliance Officer", "Senior Management", "Auditor"] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** What the app keeps in the session: never contains password material. */
export type SessionUser = {
  id: string;
  fullName: string;
  companyName: string;
  email: string;
  role: string;
};

export type NewUser = {
  fullName: string;
  companyName: string;
  email: string;
  password: string;
  role: string;
};

export type ProfileUpdate = Pick<SessionUser, "fullName" | "companyName" | "role">;

/** Shape of a document in the `users` collection. */
type UserRecord = Omit<SessionUser, "id"> & {
  passwordHash: string;
  passwordSalt: string;
  passwordIterations: number;
};

const COLLECTION = "users";
const PBKDF2_ITERATIONS = 600_000;
export const MIN_PASSWORD_LENGTH = 8;

// ---------------------------------------------------------------------------
// Hashing helpers (Web Crypto, available in all modern browsers)
// ---------------------------------------------------------------------------

const enc = new TextEncoder();

function toHex(buf: ArrayBuffer | Uint8Array): string {
  return Array.from(buf instanceof Uint8Array ? buf : new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Document id for a user: SHA-256 of the normalised email, in hex. */
async function userIdFor(email: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", enc.encode(normaliseEmail(email))));
}

async function hashPassword(password: string, saltHex: string, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: fromHex(saltHex), iterations },
    key,
    256,
  );
  return toHex(bits);
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function toSession(id: string, r: UserRecord): SessionUser {
  return { id, fullName: r.fullName, companyName: r.companyName, email: r.email, role: r.role };
}

// ---------------------------------------------------------------------------
// localStorage fallback (only used when Firebase is not configured)
// ---------------------------------------------------------------------------

const LS_KEY = "complibridge_users_v2";

function lsAll(): Record<string, UserRecord> {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || "{}");
  } catch {
    return {};
  }
}
function lsSave(all: Record<string, UserRecord>) {
  localStorage.setItem(LS_KEY, JSON.stringify(all));
}

async function readRecord(id: string): Promise<UserRecord | null> {
  if (db) {
    const snap = await getDoc(doc(db, COLLECTION, id));
    return snap.exists() ? (snap.data() as UserRecord) : null;
  }
  return lsAll()[id] ?? null;
}

// ---------------------------------------------------------------------------
// CRUD
// ---------------------------------------------------------------------------

function validateProfile(p: ProfileUpdate) {
  if (!p.fullName.trim()) throw new Error("Full name is required.");
  if (!p.companyName.trim()) throw new Error("Company name is required.");
  if (!(USER_ROLES as readonly string[]).includes(p.role)) throw new Error("Choose a valid role.");
}

/** Create: register a new user. */
export async function createUser(input: NewUser): Promise<SessionUser> {
  const email = normaliseEmail(input.email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
  if (input.password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  }
  const profile = { fullName: input.fullName.trim(), companyName: input.companyName.trim(), role: input.role };
  validateProfile(profile);

  const id = await userIdFor(email);
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  const record: UserRecord = {
    ...profile,
    email,
    passwordSalt: salt,
    passwordIterations: PBKDF2_ITERATIONS,
    passwordHash: await hashPassword(input.password, salt, PBKDF2_ITERATIONS),
  };

  if (db) {
    const ref = doc(db, COLLECTION, id);
    await runTransaction(db, async (tx) => {
      if ((await tx.get(ref)).exists()) throw new Error("An account with this email already exists.");
      tx.set(ref, { ...record, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    });
  } else {
    const all = lsAll();
    if (all[id]) throw new Error("An account with this email already exists.");
    all[id] = record;
    lsSave(all);
  }
  return toSession(id, record);
}

/** Read: check an email and password, returning the user on success. */
export async function loginUser(email: string, password: string): Promise<SessionUser> {
  const id = await userIdFor(email);
  const record = await readRecord(id);
  // Hash even when the user is missing, so response time doesn't reveal which emails exist.
  const salt = record?.passwordSalt ?? "00".repeat(16);
  const iterations = record?.passwordIterations ?? PBKDF2_ITERATIONS;
  const hash = await hashPassword(password, salt, iterations);
  if (!record || !safeEqual(hash, record.passwordHash)) throw new Error("Invalid email or password.");
  return toSession(id, record);
}

/** Read: fetch the current profile for a signed-in user. */
export async function getUser(id: string): Promise<SessionUser | null> {
  const record = await readRecord(id);
  return record ? toSession(id, record) : null;
}

/** Update: change name, company or role. Email and password cannot be changed here. */
export async function updateUserProfile(id: string, update: ProfileUpdate): Promise<SessionUser> {
  const profile = { fullName: update.fullName.trim(), companyName: update.companyName.trim(), role: update.role };
  validateProfile(profile);
  if (db) {
    await updateDoc(doc(db, COLLECTION, id), { ...profile, updatedAt: serverTimestamp() });
  } else {
    const all = lsAll();
    if (!all[id]) throw new Error("Account not found.");
    all[id] = { ...all[id], ...profile };
    lsSave(all);
  }
  const fresh = await getUser(id);
  if (!fresh) throw new Error("Account not found.");
  return fresh;
}

/** Delete: remove an account after the user re-enters their password. */
export async function deleteUser(email: string, password: string): Promise<void> {
  const { id } = await loginUser(email, password);
  if (db) {
    await deleteDoc(doc(db, COLLECTION, id));
  } else {
    const all = lsAll();
    delete all[id];
    lsSave(all);
  }
}
