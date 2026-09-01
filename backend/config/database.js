const { connectSupabase, supabase } = require("./supabase");

const connectDB = async () => {
    return await connectSupabase();
};

module.exports = connectDB;
module.exports.connectDB = connectDB;
module.exports.supabase = supabase;