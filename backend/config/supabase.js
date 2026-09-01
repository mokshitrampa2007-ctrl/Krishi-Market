const { createClient } = require("@supabase/supabase-js");

// Strip trailing path (e.g. "/rest/v1/") — Supabase client needs only the base project URL
const rawUrl = process.env.SUPABASE_URL || "";
const SUPABASE_URL = rawUrl.replace(/\/rest\/v1\/?$/, "").replace(/\/$/, "");
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
    console.warn("⚠️  [Supabase] SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY is missing in .env");
}

// Create a single shared Supabase client for the entire backend
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY || "dummy_key", {
    auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
    }
});

/**
 * Verifies the Supabase connection.
 */
const connectSupabase = async () => {
    try {
        if (!SUPABASE_URL || !SUPABASE_KEY) {
            throw new Error("Supabase credentials are missing in .env");
        }

        const { error } = await supabase.auth.getSession();

        if (error) {
            console.warn("⚠️  Supabase auth check warning:", error.message);
        } else {
            console.log("✅ Supabase connected successfully");
        }

        console.log(`   URL: ${SUPABASE_URL}`);
        console.log(`   Connected to: ${SUPABASE_URL.replace(/https:\/\//, "").split(".")[0]}.supabase.co`);
        return true;

    } catch (err) {
        console.error("❌ Supabase connection failed:", err.message);
        return false;
    }
};

// Export so both `const supabase = require(...)` and `const { supabase } = require(...)` work
module.exports = supabase;
module.exports.supabase = supabase;
module.exports.connectSupabase = connectSupabase;
module.exports.default = supabase;
