-- ============================================================
-- FIX ROW LEVEL SECURITY (RLS) FOR BACKEND ACCESS
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Option 1: Disable RLS on all tables so your Express backend can read/write freely
ALTER TABLE IF EXISTS users DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS products DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS orders DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS order_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS carts DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS cart_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS reviews DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS wishlists DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS wishlist_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS payments DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS notifications DISABLE ROW LEVEL SECURITY;

-- If you prefer to keep RLS ENABLED, run these permissive policies instead:
/*
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all operations for backend" ON users;
CREATE POLICY "Allow all operations for backend" ON users FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all operations for backend" ON products;
CREATE POLICY "Allow all operations for backend" ON products FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all operations for backend" ON orders;
CREATE POLICY "Allow all operations for backend" ON orders FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all operations for backend" ON order_items;
CREATE POLICY "Allow all operations for backend" ON order_items FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE carts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all operations for backend" ON carts;
CREATE POLICY "Allow all operations for backend" ON carts FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all operations for backend" ON cart_items;
CREATE POLICY "Allow all operations for backend" ON cart_items FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all operations for backend" ON reviews;
CREATE POLICY "Allow all operations for backend" ON reviews FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE wishlists ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all operations for backend" ON wishlists;
CREATE POLICY "Allow all operations for backend" ON wishlists FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE wishlist_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all operations for backend" ON wishlist_items;
CREATE POLICY "Allow all operations for backend" ON wishlist_items FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all operations for backend" ON payments;
CREATE POLICY "Allow all operations for backend" ON payments FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all operations for backend" ON notifications;
CREATE POLICY "Allow all operations for backend" ON notifications FOR ALL USING (true) WITH CHECK (true);
*/
