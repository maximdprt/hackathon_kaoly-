import 'server-only'
import postgres from 'postgres'
const shared=globalThis as typeof globalThis & {brevane?: ReturnType<typeof postgres>}
// Le pool de sessions sature lorsque Vercel démarre plusieurs instances.
const connection=new URL(process.env.DATABASE_URL!)
if(connection.hostname.endsWith('.pooler.supabase.com'))connection.port='6543'
export const sql=shared.brevane??=postgres(connection.href,{max:3,max_pipeline:1,prepare:false,idle_timeout:15,connect_timeout:6})