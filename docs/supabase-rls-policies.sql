-- ============================================================================
-- Kreiya Row Level Security (RLS) & Realtime Policies untuk Supabase PostgreSQL
-- Acuan: docs/adr-001-tahap-0.md & AGENTS.md
-- Jalankan di Supabase SQL Editor SETELAH `npm run db:migrate` selesai.
-- ============================================================================

-- 1. Aktifkan RLS pada seluruh tabel sensitif
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE artist_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE creator_payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE licenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE b2b_inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenge_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE pro_waitlist_entries ENABLE ROW LEVEL SECURITY;

-- Helper: memetakan auth.uid() Supabase Auth ke users.id Kreiya
CREATE OR REPLACE FUNCTION public.kreiya_current_user_id()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.users WHERE auth_user_id = auth.uid()::text LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.kreiya_is_curator_or_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE auth_user_id = auth.uid()::text
      AND role IN ('CURATOR', 'ADMIN')
  );
$$;

-- 2. Katalog Publik (categories, artist_profiles publik, services published)
CREATE POLICY "categories_public_read"
  ON categories FOR SELECT
  USING (true);

CREATE POLICY "artist_profiles_public_read"
  ON artist_profiles FOR SELECT
  USING (true);

CREATE POLICY "services_public_read"
  ON services FOR SELECT
  USING (is_published = true OR artist_id IN (
    SELECT id FROM artist_profiles WHERE user_id = public.kreiya_current_user_id()
  ));

-- 3. Users: pemilik baca/ubah profil sendiri, kurator/admin dapat membaca
CREATE POLICY "users_self_read"
  ON users FOR SELECT
  USING (id = public.kreiya_current_user_id() OR public.kreiya_is_curator_or_admin());

-- 4. Orders, Milestones, Licenses, Status History: hanya pembeli, kreator terkait, atau kurator/admin
CREATE POLICY "orders_participant_read"
  ON orders FOR SELECT
  USING (
    buyer_id = public.kreiya_current_user_id()
    OR artist_id IN (
      SELECT id FROM artist_profiles WHERE user_id = public.kreiya_current_user_id()
    )
    OR public.kreiya_is_curator_or_admin()
  );

CREATE POLICY "milestones_participant_read"
  ON milestones FOR SELECT
  USING (
    order_id IN (
      SELECT o.id FROM orders o
      WHERE o.buyer_id = public.kreiya_current_user_id()
         OR o.artist_id IN (
           SELECT id FROM artist_profiles WHERE user_id = public.kreiya_current_user_id()
         )
    )
    OR public.kreiya_is_curator_or_admin()
  );

CREATE POLICY "licenses_participant_read"
  ON licenses FOR SELECT
  USING (
    order_id IN (
      SELECT o.id FROM orders o
      WHERE o.buyer_id = public.kreiya_current_user_id()
         OR o.artist_id IN (
           SELECT id FROM artist_profiles WHERE user_id = public.kreiya_current_user_id()
         )
    )
    OR public.kreiya_is_curator_or_admin()
  );

CREATE POLICY "order_history_participant_read"
  ON order_status_history FOR SELECT
  USING (
    order_id IN (
      SELECT o.id FROM orders o
      WHERE o.buyer_id = public.kreiya_current_user_id()
         OR o.artist_id IN (
           SELECT id FROM artist_profiles WHERE user_id = public.kreiya_current_user_id()
         )
    )
    OR public.kreiya_is_curator_or_admin()
  );

-- 5. Messages (Chat Order + Supabase Realtime)
CREATE POLICY "messages_participant_read"
  ON messages FOR SELECT
  USING (
    order_id IN (
      SELECT o.id FROM orders o
      WHERE o.buyer_id = public.kreiya_current_user_id()
         OR o.artist_id IN (
           SELECT id FROM artist_profiles WHERE user_id = public.kreiya_current_user_id()
         )
    )
    OR public.kreiya_is_curator_or_admin()
  );

-- Aktifkan Realtime hanya untuk tabel messages
ALTER PUBLICATION supabase_realtime ADD TABLE messages;

-- 6. Ledger Entries: STRICT APPEND-ONLY (Hanya server service_role/Prisma yang boleh INSERT;
--    tidak ada kebijakan UPDATE atau DELETE bagi pengguna klien mana pun)
CREATE POLICY "ledger_owner_or_admin_read"
  ON ledger_entries FOR SELECT
  USING (
    user_id = public.kreiya_current_user_id()
    OR public.kreiya_is_curator_or_admin()
  );

-- 7. Reports: pelapor dapat membaca laporannya sendiri; kurator/admin membaca seluruh antrean
CREATE POLICY "reports_reporter_or_curator_read"
  ON reports FOR SELECT
  USING (
    reporter_id = public.kreiya_current_user_id()
    OR public.kreiya_is_curator_or_admin()
  );

-- 8. Tabel Komersial Bulan 3 (B2B Inquiries, Creative Challenge, Kreator Pro Waitlist):
--    Berisi data kontak (PII) sehingga hanya CURATOR/ADMIN yang boleh membaca via klien;
--    penulisan dilakukan eksklusif dari server API tervalidasi Zod + rate limiter.
CREATE POLICY "b2b_inquiries_curator_read"
  ON b2b_inquiries FOR SELECT
  USING (public.kreiya_is_curator_or_admin());

CREATE POLICY "challenge_submissions_curator_read"
  ON challenge_submissions FOR SELECT
  USING (public.kreiya_is_curator_or_admin());

CREATE POLICY "pro_waitlist_entries_curator_read"
  ON pro_waitlist_entries FOR SELECT
  USING (public.kreiya_is_curator_or_admin());

-- 9. Sesi pembayaran & payout Iris: hanya CURATOR/ADMIN yang boleh membaca via klien
--    (payment_attempts menyimpan token Snap); penulisan eksklusif dari server.
CREATE POLICY "payment_attempts_curator_read"
  ON payment_attempts FOR SELECT
  USING (public.kreiya_is_curator_or_admin());

CREATE POLICY "creator_payouts_curator_read"
  ON creator_payouts FOR SELECT
  USING (public.kreiya_is_curator_or_admin());
