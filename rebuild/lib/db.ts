import 'server-only'
import postgres from 'postgres'

// Lecture côté serveur uniquement (pooler Supabase en mode transaction : pas de requêtes préparées).
const g = globalThis as unknown as {__sql?: ReturnType<typeof postgres>}
export const sql = g.__sql ?? postgres(process.env.DATABASE_URL as string, {prepare: false, max: 10, idle_timeout: 20, connect_timeout: 15})
if (process.env.NODE_ENV !== 'production') g.__sql = sql
