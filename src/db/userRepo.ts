import type { UserProfile } from '@/types/models';
import { getDatabase } from './database';

interface LocalUserRow {
  uid: string;
  email: string;
  display_name: string;
  password_hash: string;
  salt: string;
  bio: string;
  goal_minutes_per_day: number;
  created_at: string;
  updated_at: string;
}

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function rotr(value: number, bits: number): number {
  return (value >>> bits) | (value << (32 - bits));
}

function sha256Hex(input: string): string {
  const bytes: number[] = [];
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else {
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    }
  }

  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) {
    bytes.push(0);
  }
  const hi = Math.floor(bitLen / 0x100000000);
  const lo = bitLen >>> 0;
  bytes.push(
    (hi >>> 24) & 0xff,
    (hi >>> 16) & 0xff,
    (hi >>> 8) & 0xff,
    hi & 0xff,
    (lo >>> 24) & 0xff,
    (lo >>> 16) & 0xff,
    (lo >>> 8) & 0xff,
    lo & 0xff
  );

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Array<number>(64).fill(0);

  for (let offset = 0; offset < bytes.length; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      const idx = offset + i * 4;
      w[i] =
        ((bytes[idx] << 24) |
          (bytes[idx + 1] << 16) |
          (bytes[idx + 2] << 8) |
          bytes[idx + 3]) >>>
        0;
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((val) => val.toString(16).padStart(8, '0'))
    .join('');
}

function hashPassword(password: string, salt: string): string {
  let hash = `${salt}:${password}`;
  for (let round = 0; round < 32; round += 1) {
    hash = sha256Hex(`${salt}:${hash}:${round}`);
  }
  return hash;
}

function generateSalt(): string {
  const partA = Date.now().toString(16);
  const partB = Math.floor(Math.random() * 0xffffffff).toString(16);
  const partC = Math.floor(Math.random() * 0xffffffff).toString(16);
  return `${partA}${partB}${partC}`;
}

function mapLocalUserRow(row: LocalUserRow): UserProfile {
  return {
    uid: row.uid,
    email: row.email,
    displayName: row.display_name,
    bio: row.bio,
    goalMinutesPerDay: row.goal_minutes_per_day,
    isOfflineDemo: true,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function registerLocalUser(
  displayName: string,
  email: string,
  password: string
): Promise<UserProfile> {
  const db = await getDatabase();
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await db.getFirstAsync<{ uid: string }>(
    'SELECT uid FROM local_users WHERE email = ?',
    [normalizedEmail]
  );
  if (existing) {
    throw new Error('An account with this email already exists.');
  }

  const now = new Date().toISOString();
  const salt = generateSalt();
  const passwordHash = hashPassword(password, salt);
  const uid = `offline-user-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const bio = 'Focused learner building new skills every day.';

  await db.runAsync(
    `INSERT INTO local_users (
      uid, email, display_name, password_hash, salt, bio,
      goal_minutes_per_day, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 30, ?, ?)`,
    [uid, normalizedEmail, displayName.trim(), passwordHash, salt, bio, now, now]
  );

  return {
    uid,
    email: normalizedEmail,
    displayName: displayName.trim(),
    bio,
    goalMinutesPerDay: 30,
    isOfflineDemo: true,
    createdAt: now,
    updatedAt: now,
  };
}

export async function authenticateLocalUser(
  email: string,
  password: string
): Promise<UserProfile> {
  const db = await getDatabase();
  const normalizedEmail = email.trim().toLowerCase();

  const row = await db.getFirstAsync<LocalUserRow>(
    'SELECT * FROM local_users WHERE email = ?',
    [normalizedEmail]
  );

  if (!row) {
    throw new Error('No account found with this email address. Please register first.');
  }

  const expectedHash = hashPassword(password, row.salt);
  if (expectedHash !== row.password_hash) {
    throw new Error('Incorrect password. Please try again.');
  }

  return mapLocalUserRow(row);
}

export async function updateLocalUserProfile(
  uid: string,
  updates: { displayName: string; bio: string; goalMinutesPerDay: number }
): Promise<void> {
  const db = await getDatabase();
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE local_users
     SET display_name = ?, bio = ?, goal_minutes_per_day = ?, updated_at = ?
     WHERE uid = ?`,
    [updates.displayName.trim(), updates.bio.trim(), updates.goalMinutesPerDay, now, uid]
  );
}
