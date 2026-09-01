const { supabase } = require("../config/supabase");

// Helper to get or create a cart for a user
async function getOrCreateCart(userId) {
    let { data: cart } = await supabase
        .from("carts")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

    if (!cart) {
        const { data: newCart, error } = await supabase
            .from("carts")
            .insert({ user_id: userId, total_price: 0 })
            .select()
            .single();
        if (error) throw error;
        cart = newCart;
    }

    // Fetch items
    const { data: items, error: itemsErr } = await supabase
        .from("cart_items")
        .select(`
            id,
            quantity,
            price,
            product:products(id, name, price, images, unit, quantity)
        `)
        .eq("cart_id", cart.id);

    if (itemsErr) throw itemsErr;

    const formattedItems = (items || []).map(item => ({
        _id: item.id,
        id: item.id,
        quantity: item.quantity,
        price: Number(item.price || item.product?.price || 0),
        product: item.product ? {
            _id: item.product.id,
            id: item.product.id,
            name: item.product.name,
            price: Number(item.product.price),
            images: item.product.images || [],
            unit: item.product.unit,
            quantity: item.product.quantity
        } : null
    }));

    const totalPrice = formattedItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);

    return {
        _id: cart.id,
        id: cart.id,
        user: userId,
        items: formattedItems,
        totalPrice
    };
}

const getCart = async (req, res) => {
    try {
        const userId = req.user.id || req.user._id;
        const cart = await getOrCreateCart(userId);
        res.json(cart);
    } catch (error) {
        console.error("Error in getCart:", error);
        res.status(500).json({ message: error.message });
    }
};

const addToCart = async (req, res) => {
    try {
        const userId = req.user.id || req.user._id;
        const { productId, quantity = 1 } = req.body;

        // Check product
        const { data: product, error: pErr } = await supabase
            .from("products")
            .select("id, price")
            .eq("id", productId)
            .maybeSingle();

        if (pErr || !product) return res.status(404).json({ message: "Product not found" });

        // Ensure user cart
        let { data: cart } = await supabase
            .from("carts")
            .select("id")
            .eq("user_id", userId)
            .maybeSingle();

        if (!cart) {
            const { data: newCart, error: cErr } = await supabase
                .from("carts")
                .insert({ user_id: userId, total_price: 0 })
                .select()
                .single();
            if (cErr) throw cErr;
            cart = newCart;
        }

        // Check if item exists in cart
        const { data: existingItem } = await supabase
            .from("cart_items")
            .select("id, quantity")
            .eq("cart_id", cart.id)
            .eq("product_id", productId)
            .maybeSingle();

        if (existingItem) {
            await supabase
                .from("cart_items")
                .update({ quantity: existingItem.quantity + Number(quantity), price: Number(product.price) })
                .eq("id", existingItem.id);
        } else {
            await supabase
                .from("cart_items")
                .insert({
                    cart_id: cart.id,
                    product_id: productId,
                    quantity: Number(quantity),
                    price: Number(product.price)
                });
        }

        const updatedCart = await getOrCreateCart(userId);
        res.json(updatedCart);
    } catch (error) {
        console.error("Error in addToCart:", error);
        res.status(500).json({ message: error.message });
    }
};

const removeFromCart = async (req, res) => {
    try {
        const userId = req.user.id || req.user._id;
        const targetId = req.params.id;

        const { data: cart } = await supabase
            .from("carts")
            .select("id")
            .eq("user_id", userId)
            .maybeSingle();

        if (!cart) return res.status(404).json({ message: "Cart not found" });

        // Delete by product_id OR item id
        await supabase
            .from("cart_items")
            .delete()
            .eq("cart_id", cart.id)
            .or(`product_id.eq.${targetId},id.eq.${targetId}`);

        const updatedCart = await getOrCreateCart(userId);
        res.json(updatedCart);
    } catch (error) {
        console.error("Error in removeFromCart:", error);
        res.status(500).json({ message: error.message });
    }
};

const updateCartItem = async (req, res) => {
    try {
        const userId = req.user.id || req.user._id;
        const { quantity } = req.body;
        const targetId = req.params.id;

        const { data: cart } = await supabase
            .from("carts")
            .select("id")
            .eq("user_id", userId)
            .maybeSingle();

        if (!cart) return res.status(404).json({ message: "Cart not found" });

        await supabase
            .from("cart_items")
            .update({ quantity: Number(quantity) })
            .eq("cart_id", cart.id)
            .or(`product_id.eq.${targetId},id.eq.${targetId}`);

        const updatedCart = await getOrCreateCart(userId);
        res.json(updatedCart);
    } catch (error) {
        console.error("Error in updateCartItem:", error);
        res.status(500).json({ message: error.message });
    }
};

const clearCart = async (req, res) => {
    try {
        const userId = req.user.id || req.user._id;
        const { data: cart } = await supabase
            .from("carts")
            .select("id")
            .eq("user_id", userId)
            .maybeSingle();

        if (cart) {
            await supabase
                .from("cart_items")
                .delete()
                .eq("cart_id", cart.id);

            await supabase
                .from("carts")
                .update({ total_price: 0 })
                .eq("id", cart.id);
        }

        const updatedCart = await getOrCreateCart(userId);
        res.json(updatedCart);
    } catch (error) {
        console.error("Error in clearCart:", error);
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getCart, addToCart, removeFromCart, updateCartItem, clearCart };