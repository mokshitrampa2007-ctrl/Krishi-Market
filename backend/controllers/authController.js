const { supabase } = require("../config/supabase");
const bcrypt = require("bcryptjs");
const generateToken = require("../utils/generateToken");

// ==================================================
// REGISTER USER
// ==================================================
const register = async (req, res) => {
    try {
        const { fullName, name, email, phone, password, confirmPassword, role } = req.body;

        const effectiveName  = (fullName || name || "").trim();
        const effectiveEmail = (email || "").toLowerCase().trim();
        const effectivePhone = (phone || "").trim();
        const effectiveRole  = (role || "customer").toLowerCase().trim();

        if (!effectiveName || !effectiveEmail || !password) {
            return res.status(400).json({ success: false, message: "Please provide name, email, and password" });
        }

        if (!["customer", "farmer", "admin"].includes(effectiveRole)) {
            return res.status(400).json({ success: false, message: "Invalid registration role" });
        }

        if (confirmPassword && password !== confirmPassword) {
            return res.status(400).json({ success: false, message: "Passwords do not match" });
        }

        if (password.length < 6) {
            return res.status(400).json({ success: false, message: "Password must contain at least 6 characters" });
        }

        // Check existing user
        const { data: existing } = await supabase
            .from("users")
            .select("id")
            .eq("email", effectiveEmail)
            .maybeSingle();

        if (existing) {
            return res.status(409).json({ success: false, message: "This email is already registered" });
        }

        // Hash password
        const password_hash = await bcrypt.hash(password, 10);

        // Create user
        const { data: newUser, error } = await supabase
            .from("users")
            .insert({
                full_name:     effectiveName,
                email:         effectiveEmail,
                phone:         effectivePhone || "N/A",
                password_hash,
                role:          effectiveRole
            })
            .select("id, full_name, email, phone, role")
            .single();

        if (error) throw error;

        const token = generateToken({ _id: newUser.id, id: newUser.id, role: newUser.role, email: newUser.email });

        return res.status(201).json({
            success: true,
            message: "Account created successfully",
            token,
            user: {
                _id:      newUser.id,
                id:       newUser.id,
                fullName: newUser.full_name,
                name:     newUser.full_name,
                email:    newUser.email,
                phone:    newUser.phone,
                role:     newUser.role
            }
        });
    } catch (error) {
        console.error("❌ REGISTRATION ERROR:", error);
        if (error.code === "23505") {
            return res.status(409).json({ success: false, message: "This email is already registered" });
        }
        return res.status(500).json({ success: false, message: "Server error during registration", error: error.message });
    }
};

// ==================================================
// LOGIN USER
// ==================================================
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email) return res.status(400).json({ success: false, message: "Email is required" });
        if (!password) return res.status(400).json({ success: false, message: "Password is required" });

        const cleanEmail = email.toLowerCase().trim();

        const { data: user, error } = await supabase
            .from("users")
            .select("id, full_name, email, phone, role, password_hash, is_active")
            .eq("email", cleanEmail)
            .maybeSingle();

        if (error) throw error;

        if (!user) {
            return res.status(401).json({ success: false, message: "Invalid email or password" });
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password_hash);
        if (!isPasswordCorrect) {
            return res.status(401).json({ success: false, message: "Invalid email or password" });
        }

        const token = generateToken({ _id: user.id, id: user.id, role: user.role, email: user.email });

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                _id:      user.id,
                id:       user.id,
                fullName: user.full_name,
                name:     user.full_name,
                email:    user.email,
                phone:    user.phone,
                role:     user.role
            }
        });
    } catch (error) {
        console.error("❌ LOGIN ERROR:", error);
        return res.status(500).json({ success: false, message: "Server error during login: " + error.message });
    }
};

// ==================================================
// GET PROFILE
// ==================================================
const getProfile = async (req, res) => {
    try {
        const userId = req.user.id || req.user._id;

        const { data: user, error } = await supabase
            .from("users")
            .select("id, full_name, email, phone, role, address_street, address_city, address_state, address_zip_code, address_country")
            .eq("id", userId)
            .maybeSingle();

        if (error) throw error;
        if (!user) return res.status(404).json({ success: false, message: "User not found" });

        res.json({
            success: true,
            user: {
                _id:      user.id,
                id:       user.id,
                fullName: user.full_name,
                name:     user.full_name,
                email:    user.email,
                phone:    user.phone,
                role:     user.role,
                address: {
                    street:  user.address_street,
                    city:    user.address_city,
                    state:   user.address_state,
                    zipCode: user.address_zip_code,
                    country: user.address_country
                }
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = { register, login, getProfile };