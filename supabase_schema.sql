-- ============================================================
--  KRISHI MARKET — Supabase PostgreSQL Schema
--  Paste this entire script into:
--  Supabase Dashboard → SQL Editor → New Query → Run (F5)
-- ============================================================


-- ============================================================
-- 0. EXTENSIONS
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";   -- uuid_generate_v4()
CREATE EXTENSION IF NOT EXISTS "pgcrypto";    -- gen_random_uuid() (alternative)


-- ============================================================
-- 1. ENUMS
-- ============================================================
DO $$ BEGIN
    CREATE TYPE user_role          AS ENUM ('customer', 'farmer', 'admin');
    EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE product_category   AS ENUM ('vegetables','fruits','grains','dairy','poultry','seeds','fertilizers','equipment','other');
    EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE product_unit       AS ENUM ('kg','gram','litre','piece','dozen','bag','quintal','ton');
    EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE payment_method     AS ENUM ('cod','card','upi','netbanking');
    EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE order_status       AS ENUM ('pending','confirmed','processing','shipped','delivered','cancelled');
    EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE payment_status     AS ENUM ('pending','completed','failed','refunded');
    EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE notification_type  AS ENUM ('order','payment','product','system','promotion');
    EXCEPTION WHEN duplicate_object THEN NULL;
END $$;


-- ============================================================
-- 2. USERS
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name     TEXT        NOT NULL,
    email         TEXT        NOT NULL UNIQUE,
    phone         TEXT        NOT NULL,
    password_hash TEXT        NOT NULL,
    role          user_role   NOT NULL DEFAULT 'customer',

    -- Embedded address
    address_street   TEXT DEFAULT '',
    address_city     TEXT DEFAULT '',
    address_state    TEXT DEFAULT '',
    address_zip_code TEXT DEFAULT '',
    address_country  TEXT DEFAULT 'India',

    -- OTP / password reset
    otp_code        TEXT,
    otp_expires_at  TIMESTAMPTZ,
    reset_token     TEXT,
    reset_expires   TIMESTAMPTZ,

    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();


-- ============================================================
-- 3. PRODUCTS
-- ============================================================
CREATE TABLE IF NOT EXISTS products (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farmer_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    name         TEXT             NOT NULL,
    description  TEXT             NOT NULL,
    category     product_category NOT NULL,
    price        NUMERIC(12,2)    NOT NULL CHECK (price >= 0),
    unit         product_unit     NOT NULL,
    quantity     NUMERIC(12,2)    NOT NULL CHECK (quantity >= 0),

    images       TEXT[]           DEFAULT '{}',   -- array of image URLs
    is_organic   BOOLEAN          DEFAULT FALSE,
    is_available BOOLEAN          DEFAULT TRUE,

    ratings      NUMERIC(3,2)     DEFAULT 0 CHECK (ratings >= 0 AND ratings <= 5),
    num_reviews  INTEGER          DEFAULT 0,

    created_at   TIMESTAMPTZ      DEFAULT NOW(),
    updated_at   TIMESTAMPTZ      DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_products_updated_at ON products;
CREATE TRIGGER trg_products_updated_at
    BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Full-text search index on products
CREATE INDEX IF NOT EXISTS idx_products_search
    ON products USING GIN (to_tsvector('english', name || ' ' || description));

CREATE INDEX IF NOT EXISTS idx_products_farmer   ON products(farmer_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_available ON products(is_available);


-- ============================================================
-- 4. ORDERS
-- ============================================================
CREATE TABLE IF NOT EXISTS orders (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    farmer_id       UUID          REFERENCES users(id) ON DELETE SET NULL,

    -- Shipping address (snapshot at order time)
    shipping_street  TEXT NOT NULL,
    shipping_city    TEXT NOT NULL,
    shipping_state   TEXT NOT NULL,
    shipping_zip     TEXT NOT NULL,
    shipping_country TEXT NOT NULL DEFAULT 'India',

    payment_method   payment_method NOT NULL,

    -- Payment result (from gateway)
    payment_txn_id       TEXT,
    payment_txn_status   TEXT,
    payment_txn_time     TEXT,
    payment_txn_email    TEXT,

    items_price     NUMERIC(12,2) NOT NULL DEFAULT 0,
    tax_price       NUMERIC(12,2) NOT NULL DEFAULT 0,
    shipping_price  NUMERIC(12,2) NOT NULL DEFAULT 0,
    total_price     NUMERIC(12,2) NOT NULL DEFAULT 0,

    is_paid         BOOLEAN       NOT NULL DEFAULT FALSE,
    paid_at         TIMESTAMPTZ,

    is_delivered    BOOLEAN       NOT NULL DEFAULT FALSE,
    delivered_at    TIMESTAMPTZ,

    status          order_status  NOT NULL DEFAULT 'pending',

    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_orders_updated_at ON orders;
CREATE TRIGGER trg_orders_updated_at
    BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE INDEX IF NOT EXISTS idx_orders_user   ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_farmer ON orders(farmer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);


-- ============================================================
-- 5. ORDER ITEMS  (child of orders)
-- ============================================================
CREATE TABLE IF NOT EXISTS order_items (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id    UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id  UUID          REFERENCES products(id) ON DELETE SET NULL,

    -- Snapshot values at order time (so they're preserved if product is edited)
    product_name  TEXT,
    price         NUMERIC(12,2),
    quantity      INTEGER      NOT NULL CHECK (quantity >= 1),
    unit          TEXT,
    image         TEXT,

    created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order   ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id);


-- ============================================================
-- 6. CART
-- ============================================================
CREATE TABLE IF NOT EXISTS carts (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    total_price NUMERIC(12,2) DEFAULT 0,
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_carts_updated_at ON carts;
CREATE TRIGGER trg_carts_updated_at
    BEFORE UPDATE ON carts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();


-- ============================================================
-- 7. CART ITEMS  (child of carts)
-- ============================================================
CREATE TABLE IF NOT EXISTS cart_items (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cart_id     UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
    product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity    INTEGER      NOT NULL DEFAULT 1 CHECK (quantity >= 1),
    price       NUMERIC(12,2),

    UNIQUE (cart_id, product_id)   -- no duplicate products in the same cart
);

CREATE INDEX IF NOT EXISTS idx_cart_items_cart    ON cart_items(cart_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_product ON cart_items(product_id);


-- ============================================================
-- 8. REVIEWS
-- ============================================================
CREATE TABLE IF NOT EXISTS reviews (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    rating      SMALLINT     NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment     TEXT         NOT NULL,
    created_at  TIMESTAMPTZ  DEFAULT NOW(),
    updated_at  TIMESTAMPTZ  DEFAULT NOW(),

    UNIQUE (user_id, product_id)   -- one review per user per product
);

DROP TRIGGER IF EXISTS trg_reviews_updated_at ON reviews;
CREATE TRIGGER trg_reviews_updated_at
    BEFORE UPDATE ON reviews
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user    ON reviews(user_id);


-- ============================================================
-- 9. WISHLIST
-- ============================================================
CREATE TABLE IF NOT EXISTS wishlists (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS wishlist_items (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wishlist_id UUID NOT NULL REFERENCES wishlists(id) ON DELETE CASCADE,
    product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    added_at    TIMESTAMPTZ DEFAULT NOW(),

    UNIQUE (wishlist_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_wishlist_items_wishlist ON wishlist_items(wishlist_id);
CREATE INDEX IF NOT EXISTS idx_wishlist_items_product  ON wishlist_items(product_id);


-- ============================================================
-- 10. PAYMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS payments (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id        UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    payment_method  payment_method  NOT NULL,
    payment_status  payment_status  NOT NULL DEFAULT 'pending',
    amount          NUMERIC(12,2)   NOT NULL CHECK (amount > 0),
    transaction_id  TEXT,
    payment_details JSONB,           -- flexible gateway-specific data
    created_at      TIMESTAMPTZ     DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_payments_updated_at ON payments;
CREATE TRIGGER trg_payments_updated_at
    BEFORE UPDATE ON payments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE INDEX IF NOT EXISTS idx_payments_order  ON payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_user   ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(payment_status);


-- ============================================================
-- 11. NOTIFICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id       UUID              NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type          notification_type NOT NULL,
    title         TEXT              NOT NULL,
    message       TEXT              NOT NULL,
    is_read       BOOLEAN           DEFAULT FALSE,
    related_id    UUID,              -- generic FK to any entity
    related_model TEXT,              -- 'Order', 'Product', etc.
    created_at    TIMESTAMPTZ       DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user    ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_type    ON notifications(type);


-- ============================================================
-- 12. ROW LEVEL SECURITY (RLS)
--     Since your Express backend handles JWT authentication,
--     passwords, and authorization directly in Node.js, we disable RLS
--     so the server can perform all CRUD operations.
-- ============================================================

ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE products DISABLE ROW LEVEL SECURITY;
ALTER TABLE orders DISABLE ROW LEVEL SECURITY;
ALTER TABLE order_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE carts DISABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE reviews DISABLE ROW LEVEL SECURITY;
ALTER TABLE wishlists DISABLE ROW LEVEL SECURITY;
ALTER TABLE wishlist_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE payments DISABLE ROW LEVEL SECURITY;
ALTER TABLE notifications DISABLE ROW LEVEL SECURITY;


-- ============================================================
-- 13. HELPER FUNCTIONS
-- ============================================================

-- Auto-update product ratings after a review is added/updated/deleted
CREATE OR REPLACE FUNCTION refresh_product_ratings()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    UPDATE products
    SET
        ratings     = COALESCE((SELECT AVG(rating) FROM reviews WHERE product_id = COALESCE(NEW.product_id, OLD.product_id)), 0),
        num_reviews = (SELECT COUNT(*)  FROM reviews WHERE product_id = COALESCE(NEW.product_id, OLD.product_id))
    WHERE id = COALESCE(NEW.product_id, OLD.product_id);
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_update_product_ratings ON reviews;
CREATE TRIGGER trg_update_product_ratings
    AFTER INSERT OR UPDATE OR DELETE ON reviews
    FOR EACH ROW EXECUTE FUNCTION refresh_product_ratings();


-- Recalculate cart total after cart_items change
CREATE OR REPLACE FUNCTION refresh_cart_total()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
    v_cart_id UUID;
BEGIN
    v_cart_id := COALESCE(NEW.cart_id, OLD.cart_id);
    UPDATE carts
    SET total_price = (
        SELECT COALESCE(SUM(quantity * price), 0)
        FROM   cart_items
        WHERE  cart_id = v_cart_id
    )
    WHERE id = v_cart_id;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_update_cart_total ON cart_items;
CREATE TRIGGER trg_update_cart_total
    AFTER INSERT OR UPDATE OR DELETE ON cart_items
    FOR EACH ROW EXECUTE FUNCTION refresh_cart_total();


-- ============================================================
-- 14. USEFUL VIEWS
-- ============================================================

-- Products with farmer name
CREATE OR REPLACE VIEW products_with_farmer AS
SELECT
    p.*,
    u.full_name  AS farmer_name,
    u.phone      AS farmer_phone,
    u.email      AS farmer_email
FROM products p
JOIN users u ON u.id = p.farmer_id;

-- Orders with user & item count
CREATE OR REPLACE VIEW orders_summary AS
SELECT
    o.*,
    u.full_name          AS customer_name,
    u.email              AS customer_email,
    COUNT(oi.id)         AS item_count
FROM orders o
JOIN users  u  ON u.id = o.user_id
LEFT JOIN order_items oi ON oi.order_id = o.id
GROUP BY o.id, u.full_name, u.email;


-- ============================================================
-- 15. SAMPLE SEED DATA  (optional — remove in production)
-- ============================================================

-- Admin user (password: Admin@123 — bcrypt hash, change before production)
INSERT INTO users (id, full_name, email, phone, password_hash, role)
VALUES (
    uuid_generate_v4(),
    'Admin Krishi',
    'admin@krishimarket.com',
    '9999999999',
    '$2a$10$placeholder_bcrypt_hash_replace_me',
    'admin'
) ON CONFLICT (email) DO NOTHING;

-- Sample farmer
INSERT INTO users (id, full_name, email, phone, password_hash, role)
VALUES (
    uuid_generate_v4(),
    'Ramesh Farmer',
    'ramesh@farmer.com',
    '9876543210',
    '$2a$10$placeholder_bcrypt_hash_replace_me',
    'farmer'
) ON CONFLICT (email) DO NOTHING;


-- ============================================================
-- 16. QUICK VERIFICATION QUERIES
-- Run these after executing the schema to verify everything.
-- ============================================================

-- Check all tables exist
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;

-- Check all enums
SELECT typname AS enum_name,
       array_agg(enumlabel ORDER BY enumsortorder) AS values
FROM pg_type t
JOIN pg_enum e ON t.oid = e.enumtypid
GROUP BY typname
ORDER BY typname;

-- Check triggers
SELECT trigger_name, event_object_table, event_manipulation
FROM information_schema.triggers
WHERE trigger_schema = 'public'
ORDER BY event_object_table;
