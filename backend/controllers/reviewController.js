const { supabase } = require("../config/supabase");

const createReview = async (req, res) => {
    try {
        const { rating, comment } = req.body;
        const productId = req.params.productId;
        const userId = req.user.id || req.user._id;

        // Check if product exists
        const { data: product, error: pErr } = await supabase
            .from("products")
            .select("id")
            .eq("id", productId)
            .maybeSingle();

        if (pErr || !product) return res.status(404).json({ message: "Product not found" });

        // Check if already reviewed
        const { data: alreadyReviewed } = await supabase
            .from("reviews")
            .select("id")
            .eq("user_id", userId)
            .eq("product_id", productId)
            .maybeSingle();

        if (alreadyReviewed) {
            return res.status(400).json({ message: "Product already reviewed" });
        }

        const { data: review, error: rErr } = await supabase
            .from("reviews")
            .insert({
                user_id: userId,
                product_id: productId,
                rating: Number(rating),
                comment
            })
            .select()
            .single();

        if (rErr) throw rErr;

        // Recalculate average rating
        const { data: allReviews } = await supabase
            .from("reviews")
            .select("rating")
            .eq("product_id", productId);

        if (allReviews && allReviews.length > 0) {
            const numReviews = allReviews.length;
            const avgRating = allReviews.reduce((acc, r) => acc + Number(r.rating), 0) / numReviews;

            await supabase
                .from("products")
                .update({
                    num_reviews: numReviews,
                    ratings: avgRating
                })
                .eq("id", productId);
        }

        res.status(201).json({
            _id: review.id,
            id: review.id,
            user: userId,
            product: productId,
            rating: Number(review.rating),
            comment: review.comment,
            createdAt: review.created_at
        });
    } catch (error) {
        console.error("Error creating review:", error);
        res.status(500).json({ message: error.message });
    }
};

const getProductReviews = async (req, res) => {
    try {
        const productId = req.params.productId;

        const { data: reviews, error } = await supabase
            .from("reviews")
            .select(`
                *,
                user:users(id, full_name)
            `)
            .eq("product_id", productId)
            .order("created_at", { ascending: false });

        if (error) throw error;

        const formatted = (reviews || []).map(r => ({
            _id: r.id,
            id: r.id,
            rating: Number(r.rating),
            comment: r.comment,
            user: r.user ? {
                _id: r.user.id,
                id: r.user.id,
                name: r.user.full_name,
                fullName: r.user.full_name
            } : r.user_id,
            createdAt: r.created_at
        }));

        res.json(formatted);
    } catch (error) {
        console.error("Error getting product reviews:", error);
        res.status(500).json({ message: error.message });
    }
};

const deleteReview = async (req, res) => {
    try {
        const { data: review, error: fErr } = await supabase
            .from("reviews")
            .select("id, product_id")
            .eq("id", req.params.id)
            .maybeSingle();

        if (fErr || !review) return res.status(404).json({ message: "Review not found" });

        await supabase.from("reviews").delete().eq("id", req.params.id);

        res.json({ message: "Review removed" });
    } catch (error) {
        console.error("Error deleting review:", error);
        res.status(500).json({ message: error.message });
    }
};

module.exports = { createReview, getProductReviews, deleteReview };