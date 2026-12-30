// DEMO-ONLY credential hashing (salted SHA-256 via Web Crypto).
// Real deployments use Supabase Auth (bcrypt/argon2 on the server). See ARCHITECTURE ADR-06.
const SALT = 'ppdk-demo-salt:'

export async function hashSecret(secret) {
  const bytes = new TextEncoder().encode(SALT + secret)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
