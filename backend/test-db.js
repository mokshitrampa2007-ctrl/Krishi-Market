const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
require("dotenv").config();
const { supabase, connectSupabase } = require("./config/supabase");

async function testConnection() {
    console.log("=================================================");
    console.log("🔍 Checking Krishi Market Supabase Connection...");
    console.log("=================================================");

    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_PUBLISHABLE_KEY;

    if (!url || !key) {
        console.error("❌ ERROR: SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY is not set in backend/.env file.");
        process.exitCode = 1;
        return;
    }

    console.log(`Supabase URL: ${url}`);
    console.log(`Public Key:   ${key.substring(0, 12)}...`);

    try {
        const isConnected = await connectSupabase();

        if (!isConnected) {
            throw new Error("Unable to connect to Supabase instance.");
        }

        // Test querying public tables
        const { data, error } = await supabase.from("products").select("id").limit(1);

        console.log("=================================================");
        console.log("✅ Supabase Connected Successfully!");
        console.log(`URL:          ${url}`);
        if (error) {
            console.log(`Table Status: ⚠️ Notice: 'products' table check: ${error.message}`);
            console.log("💡 Tip: Make sure you ran 'supabase_schema.sql' in your Supabase SQL Editor!");
        } else {
            console.log("Table Status: ✅ Public schema & tables accessible");
        }
        console.log("State:        Connected (Ready to read & write)");
        console.log("=================================================");
        process.exitCode = 0;
    } catch (error) {
        console.log("=================================================");
        console.error("❌ Supabase Connection Failed!");
        console.error(`Reason: ${error.message}`);
        console.log("=================================================");
        process.exitCode = 1;
    }
}

testConnection();
