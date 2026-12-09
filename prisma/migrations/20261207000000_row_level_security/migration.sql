-- Row Level Security: scope each row to its owner.
--
-- The application sets two transaction-local settings per query via the Prisma
-- client (lib/db.ts): `app.uid` (the authenticated user id) and `app.role`
-- ('customer' | 'admin' | 'service'). Policies below allow:
--   * owners to see/modify their own rows,
--   * admins and the trusted service layer to see/modify everything,
--   * anyone to insert (the application validates inserts at the app layer).

ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "User" FORCE ROW LEVEL SECURITY;

CREATE POLICY "User_select_own" ON "User" FOR SELECT
  USING (
    id = current_setting('app.uid', true)
    OR current_setting('app.role', true) IN ('admin', 'service')
  );

CREATE POLICY "User_insert" ON "User" FOR INSERT
  WITH CHECK (true);

CREATE POLICY "User_update_own" ON "User" FOR UPDATE
  USING (
    id = current_setting('app.uid', true)
    OR current_setting('app.role', true) IN ('admin', 'service')
  );

CREATE POLICY "User_delete_admin" ON "User" FOR DELETE
  USING (current_setting('app.role', true) IN ('admin', 'service'));

ALTER TABLE "Order" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Order" FORCE ROW LEVEL SECURITY;

CREATE POLICY "Order_select_own" ON "Order" FOR SELECT
  USING (
    "userId" = current_setting('app.uid', true)
    OR current_setting('app.role', true) IN ('admin', 'service')
  );

CREATE POLICY "Order_insert" ON "Order" FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Order_update_own" ON "Order" FOR UPDATE
  USING (
    "userId" = current_setting('app.uid', true)
    OR current_setting('app.role', true) IN ('admin', 'service')
  );

CREATE POLICY "Order_delete_admin" ON "Order" FOR DELETE
  USING (current_setting('app.role', true) IN ('admin', 'service'));

ALTER TABLE "Subscriber" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Subscriber" FORCE ROW LEVEL SECURITY;

CREATE POLICY "Subscriber_select_admin" ON "Subscriber" FOR SELECT
  USING (current_setting('app.role', true) IN ('admin', 'service'));

CREATE POLICY "Subscriber_insert" ON "Subscriber" FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Subscriber_delete_admin" ON "Subscriber" FOR DELETE
  USING (current_setting('app.role', true) IN ('admin', 'service'));
