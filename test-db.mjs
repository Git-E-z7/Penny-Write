import postgres from './node_modules/.pnpm/postgres@3.4.9/node_modules/postgres/src/index.js'

const sql = postgres('postgresql://postgres.sooosrbminqrmhldqrpx:01E-z85Y-to@aws-1-ap-northeast-1.pooler.supabase.com:6543/postgres', {
  ssl: 'require',
  connect_timeout: 10,
  idle_timeout: 5,
})

try {
  const result = await sql`SELECT 1 as n`
  console.log('CONNECTED OK:', JSON.stringify(result))
} catch (e) {
  console.error('CONNECTION ERROR:', e.message)
  if (e.code) console.error('Error code:', e.code)
} finally {
  await sql.end()
}
