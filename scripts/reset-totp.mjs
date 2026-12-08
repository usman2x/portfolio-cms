import { Client } from 'pg'

// Clears a user's authenticator app so they set up a new one at their next sign-in. Admins do
// this for other users from the user's page; this is for the only admin's lost phone, run on the
// server: npm run reset:totp -- someone@example.com --confirm
const DATABASE_URL = process.env.DATABASE_URL
const DB_SCHEMA = process.env.DB_SCHEMA || 'cms'
const email = process.argv.slice(2).find((arg) => !arg.startsWith('--'))?.trim().toLowerCase()
const confirmed = process.argv.includes('--confirm')

if (!DATABASE_URL) {
  console.error('DATABASE_URL is not set. Add it to .env and retry.')
  process.exit(1)
}
if (!email || !email.includes('@')) {
  console.error('Usage: npm run reset:totp -- someone@example.com --confirm')
  process.exit(1)
}
if (!/^[a-z_][a-z0-9_]*$/i.test(DB_SCHEMA)) {
  console.error(`Invalid DB_SCHEMA: ${DB_SCHEMA}`)
  process.exit(1)
}

const target = new URL(DATABASE_URL)
console.log(`Database: ${target.hostname}${target.pathname} (schema ${DB_SCHEMA})`)
if (!confirmed) {
  console.error(`Add --confirm to clear the authenticator of ${email} in this database.`)
  process.exit(1)
}

const client = new Client({ connectionString: DATABASE_URL })

try {
  await client.connect()
  await client.query('begin')
  const { rows } = await client.query(
    `update "${DB_SCHEMA}"."users" set "totp_secret" = null, "login_attempts" = 0, "lock_until" = null where lower("email") = $1 returning "id"`,
    [email],
  )
  if (rows.length === 0) {
    await client.query('rollback')
    console.error(`No user found for ${email}.`)
    process.exitCode = 1
  } else {
    // A lock from wrong codes would otherwise outlive the reset.
    await client.query(`delete from "${DB_SCHEMA}"."totp_attempts" where "id" = $1`, [String(rows[0].id)])
    await client.query('commit')
    console.log(`Authenticator cleared for ${email}. They set up a new one at their next sign-in.`)
  }
} catch (error) {
  await client.query('rollback').catch(() => {})
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
} finally {
  await client.end()
}
