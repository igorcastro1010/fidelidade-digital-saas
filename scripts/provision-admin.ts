import { randomUUID } from "node:crypto";
import type { Pool } from "pg";

export async function provisionFirstAdmin(pool: Pool, id: string, email: string) {
  if (!id || !email || /(?:[.]demo|[.]test)$/i.test(email)) throw Error();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(734102)");
    const result = await client.query(`UPDATE public."user" SET role='superadmin', updated_at=now()
      WHERE id=$1 AND email=$2 AND email_verified AND role='user'
      AND NOT EXISTS (SELECT FROM public."user" WHERE role='superadmin')
      RETURNING id`, [id, email]);
    if (result.rowCount !== 1) throw Error();
    await client.query('DELETE FROM public."session" WHERE user_id=$1', [id]);
    await client.query(`INSERT INTO public.audit_logs(id, action, entity_type, entity_id)
      VALUES ($1, 'platform.first_admin', 'user', $2)`, [randomUUID(), id]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
