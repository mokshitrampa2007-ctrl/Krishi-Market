const { supabase } = require("../config/supabase");

const formatUser = (user) => {
    if (!user) return null;
    return {
        _id: user.id,
        id: user.id,
        fullName: user.full_name,
        name: user.full_name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        address: {
            street: user.address_street || "",
            city: user.address_city || "",
            state: user.address_state || "",
            zipCode: user.address_zip_code || "",
            country: user.address_country || "India"
        },
        createdAt: user.created_at,
        updatedAt: user.updated_at
    };
};

const getUsers = async (req, res) => {
    try {
        const { data: users, error } = await supabase
            .from("users")
            .select("id, full_name, email, phone, role, address_street, address_city, address_state, address_zip_code, address_country, created_at, updated_at")
            .order("created_at", { ascending: false });

        if (error) throw error;
        res.json((users || []).map(formatUser));
    } catch (error) {
        console.error("Error getting users:", error);
        res.status(500).json({ message: error.message });
    }
};

const getUserById = async (req, res) => {
    try {
        const { data: user, error } = await supabase
            .from("users")
            .select("id, full_name, email, phone, role, address_street, address_city, address_state, address_zip_code, address_country, created_at, updated_at")
            .eq("id", req.params.id)
            .maybeSingle();

        if (error) throw error;
        if (!user) return res.status(404).json({ message: "User not found" });

        res.json(formatUser(user));
    } catch (error) {
        console.error("Error getting user by id:", error);
        res.status(500).json({ message: error.message });
    }
};

const updateUser = async (req, res) => {
    try {
        const updates = {};
        if (req.body.fullName || req.body.name) updates.full_name = req.body.fullName || req.body.name;
        if (req.body.email) updates.email = req.body.email;
        if (req.body.phone) updates.phone = req.body.phone;

        if (req.body.address && typeof req.body.address === "object") {
            if (req.body.address.street !== undefined) updates.address_street = req.body.address.street;
            if (req.body.address.city !== undefined) updates.address_city = req.body.address.city;
            if (req.body.address.state !== undefined) updates.address_state = req.body.address.state;
            if (req.body.address.zipCode !== undefined || req.body.address.zip !== undefined) {
                updates.address_zip_code = req.body.address.zipCode || req.body.address.zip;
            }
            if (req.body.address.country !== undefined) updates.address_country = req.body.address.country;
        }

        const { data: updatedUser, error } = await supabase
            .from("users")
            .update(updates)
            .eq("id", req.params.id)
            .select("id, full_name, email, phone, role, address_street, address_city, address_state, address_zip_code, address_country, created_at, updated_at")
            .single();

        if (error) throw error;
        if (!updatedUser) return res.status(404).json({ message: "User not found" });

        res.json(formatUser(updatedUser));
    } catch (error) {
        console.error("Error updating user:", error);
        res.status(500).json({ message: error.message });
    }
};

const deleteUser = async (req, res) => {
    try {
        const { error } = await supabase
            .from("users")
            .delete()
            .eq("id", req.params.id);

        if (error) throw error;
        res.json({ message: "User removed" });
    } catch (error) {
        console.error("Error deleting user:", error);
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getUsers, getUserById, updateUser, deleteUser };