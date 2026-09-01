const { supabase } = require("../config/supabase");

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
        numReviews: Number(p.num_reviews || 0)
    };
};

// Helper to get or create a wishlist
async function getOrCreateWishlist(userId) {
    let { data: wishlist } = await supabase
        .from("wishlists")
        .select("id")
        .eq("user_id", userId)
        .maybeSingle();

    if (!wishlist) {
        const { data: newW, error } = await supabase
            .from("wishlists")
            .insert({ user_id: userId })
            .select("id")
            .single();
        if (error) throw error;
        wishlist = newW;
    }

    const { data: items, error: itemsErr } = await supabase
        .from("wishlist_items")
        .select(`
            product_id,
            product:products(*)
        `)
        .eq("wishlist_id", wishlist.id);

    if (itemsErr) throw itemsErr;

    const products = (items || []).map(i => formatProduct(i.product)).filter(Boolean);

    return {
        _id: wishlist.id,
        id: wishlist.id,
        user: userId,
        products
    };
}

const getWishlist = async (req, res) => {
    try {
        const userId = req.user.id || req.user._id;
        const wishlist = await getOrCreateWishlist(userId);
        res.json(wishlist);
    } catch (error) {
        console.error("Error in getWishlist:", error);
        res.status(500).json({ message: error.message });
    }
};

const addToWishlist = async (req, res) => {
    try {
        const userId = req.user.id || req.user._id;
        const { productId } = req.body;

        const { data: product, error: pErr } = await supabase
            .from("products")
            .select("id")
            .eq("id", productId)
            .maybeSingle();

        if (pErr || !product) return res.status(404).json({ message: "Product not found" });

        // Ensure wishlist exists
        let { data: wishlist } = await supabase
            .from("wishlists")
            .select("id")
            .eq("user_id", userId)
            .maybeSingle();

        if (!wishlist) {
            const { data: newW, error: wErr } = await supabase
                .from("wishlists")
                .insert({ user_id: userId })
                .select("id")
                .single();
            if (wErr) throw wErr;
            wishlist = newW;
        }

        // Insert into wishlist_items if not present
        await supabase
            .from("wishlist_items")
            .upsert({
                wishlist_id: wishlist.id,
                product_id: productId
            }, { onConflict: "wishlist_id,product_id" });

        const updated = await getOrCreateWishlist(userId);
        res.json(updated);
    } catch (error) {
        console.error("Error in addToWishlist:", error);
        res.status(500).json({ message: error.message });
    }
};

const removeFromWishlist = async (req, res) => {
    try {
        const userId = req.user.id || req.user._id;
        const productId = req.params.id;

        const { data: wishlist } = await supabase
            .from("wishlists")
            .select("id")
            .eq("user_id", userId)
            .maybeSingle();

        if (wishlist) {
            await supabase
                .from("wishlist_items")
                .delete()
                .eq("wishlist_id", wishlist.id)
                .eq("product_id", productId);
        }

        const updated = await getOrCreateWishlist(userId);
        res.json(updated);
    } catch (error) {
        console.error("Error in removeFromWishlist:", error);
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getWishlist, addToWishlist, removeFromWishlist };