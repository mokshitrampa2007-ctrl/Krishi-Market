const { supabase } = require("../config/supabase");
const { validationResult } = require("express-validator");

// Helper to format product fields for frontend compatibility
const formatProduct = (p) => {
    if (!p) return null;
    return {
        _id: p.id,
        id: p.id,
        name: p.name,
        description: p.description,
        category: p.category,
        price: Number(p.price),
        unit: p.unit,
        quantity: Number(p.quantity),
        images: Array.isArray(p.images) ? p.images : [],
        isOrganic: p.is_organic,
        isAvailable: p.is_available,
        ratings: Number(p.ratings || 0),
        numReviews: Number(p.num_reviews || 0),
        farmer: p.farmer ? {
            _id: p.farmer.id,
            id: p.farmer.id,
            name: p.farmer.full_name,
            fullName: p.farmer.full_name,
            email: p.farmer.email,
            phone: p.farmer.phone
        } : p.farmer_id,
        createdAt: p.created_at,
        updatedAt: p.updated_at
    };
};

const getProducts = async (req, res) => {
    try {
        const { category, isOrganic, minPrice, maxPrice, search } = req.query;
        let query = supabase
            .from("products")
            .select(`
                *,
                farmer:users!products_farmer_id_fkey(id, full_name, email, phone)
            `);

        if (category) query = query.eq("category", category);
        if (isOrganic !== undefined && isOrganic !== "") query = query.eq("is_organic", isOrganic === "true");
        if (minPrice) query = query.gte("price", Number(minPrice));
        if (maxPrice) query = query.lte("price", Number(maxPrice));
        if (search) query = query.ilike("name", `%${search}%`);

        const { data, error } = await query.order("created_at", { ascending: false });
        if (error) throw error;

        const formatted = (data || []).map(formatProduct);
        res.json(formatted);
    } catch (error) {
        console.error("Error fetching products:", error);
        res.status(500).json({ message: error.message });
    }
};

const getProductById = async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("products")
            .select(`
                *,
                farmer:users!products_farmer_id_fkey(id, full_name, email, phone)
            `)
            .eq("id", req.params.id)
            .maybeSingle();

        if (error) throw error;
        if (!data) return res.status(404).json({ message: "Product not found" });

        res.json(formatProduct(data));
    } catch (error) {
        console.error("Error getting product by id:", error);
        res.status(500).json({ message: error.message });
    }
};

const createProduct = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { name, description, category, price, unit, quantity, isOrganic } = req.body;
        const images = req.files ? req.files.map(f => f.filename) : [];

        const { data, error } = await supabase
            .from("products")
            .insert({
                farmer_id: req.user.id || req.user._id,
                name,
                description,
                category,
                price: Number(price),
                unit,
                quantity: Number(quantity),
                images,
                is_organic: isOrganic === true || isOrganic === "true"
            })
            .select()
            .single();

        if (error) throw error;
        res.status(201).json(formatProduct(data));
    } catch (error) {
        console.error("Error creating product:", error);
        res.status(500).json({ message: error.message });
    }
};

const updateProduct = async (req, res) => {
    try {
        const { data: existing, error: fetchErr } = await supabase
            .from("products")
            .select("*")
            .eq("id", req.params.id)
            .maybeSingle();

        if (fetchErr) throw fetchErr;
        if (!existing) return res.status(404).json({ message: "Product not found" });

        const userId = req.user.id || req.user._id;
        if (existing.farmer_id !== userId && req.user.role !== "admin") {
            return res.status(403).json({ message: "Not authorized to update this product" });
        }

        const updates = {};
        if (req.body.name !== undefined) updates.name = req.body.name;
        if (req.body.description !== undefined) updates.description = req.body.description;
        if (req.body.category !== undefined) updates.category = req.body.category;
        if (req.body.price !== undefined) updates.price = Number(req.body.price);
        if (req.body.unit !== undefined) updates.unit = req.body.unit;
        if (req.body.quantity !== undefined) updates.quantity = Number(req.body.quantity);
        if (req.body.isOrganic !== undefined) updates.is_organic = req.body.isOrganic === true || req.body.isOrganic === "true";
        if (req.body.isAvailable !== undefined) updates.is_available = req.body.isAvailable === true || req.body.isAvailable === "true";

        if (req.files && req.files.length > 0) {
            updates.images = req.files.map(file => file.filename);
        }

        const { data: updated, error: updateErr } = await supabase
            .from("products")
            .update(updates)
            .eq("id", req.params.id)
            .select()
            .single();

        if (updateErr) throw updateErr;
        res.json(formatProduct(updated));
    } catch (error) {
        console.error("Error updating product:", error);
        res.status(500).json({ message: error.message });
    }
};

const deleteProduct = async (req, res) => {
    try {
        const { data: existing, error: fetchErr } = await supabase
            .from("products")
            .select("farmer_id")
            .eq("id", req.params.id)
            .maybeSingle();

        if (fetchErr) throw fetchErr;
        if (!existing) return res.status(404).json({ message: "Product not found" });

        const userId = req.user.id || req.user._id;
        if (existing.farmer_id !== userId && req.user.role !== "admin") {
            return res.status(403).json({ message: "Not authorized to delete this product" });
        }

        const { error: delErr } = await supabase
            .from("products")
            .delete()
            .eq("id", req.params.id);

        if (delErr) throw delErr;
        res.json({ message: "Product removed" });
    } catch (error) {
        console.error("Error deleting product:", error);
        res.status(500).json({ message: error.message });
    }
};

const getFarmerProducts = async (req, res) => {
    try {
        const userId = req.user.id || req.user._id;
        const { data, error } = await supabase
            .from("products")
            .select("*")
            .eq("farmer_id", userId)
            .order("created_at", { ascending: false });

        if (error) throw error;
        res.json((data || []).map(formatProduct));
    } catch (error) {
        console.error("Error getting farmer products:", error);
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getProducts, getProductById, createProduct, updateProduct, deleteProduct, getFarmerProducts };