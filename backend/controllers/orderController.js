const { supabase } = require("../config/supabase");

// Helper to format order for frontend
const formatOrder = (order, items = [], user = null) => {
    return {
        _id: order.id,
        id: order.id,
        user: user ? {
            _id: user.id,
            id: user.id,
            name: user.full_name,
            fullName: user.full_name,
            email: user.email,
            phone: user.phone
        } : order.user_id,
        farmer: order.farmer_id,
        orderItems: (items || []).map(item => ({
            _id: item.id,
            id: item.id,
            product: item.product_id,
            name: item.product_name,
            price: Number(item.price),
            quantity: Number(item.quantity),
            unit: item.unit,
            image: item.image
        })),
        shippingAddress: {
            street: order.shipping_street,
            city: order.shipping_city,
            state: order.shipping_state,
            zipCode: order.shipping_zip,
            country: order.shipping_country || "India"
        },
        paymentMethod: order.payment_method,
        paymentResult: {
            id: order.payment_txn_id,
            status: order.payment_txn_status,
            update_time: order.payment_txn_time,
            email_address: order.payment_txn_email
        },
        itemsPrice: Number(order.items_price || 0),
        taxPrice: Number(order.tax_price || 0),
        shippingPrice: Number(order.shipping_price || 0),
        totalPrice: Number(order.total_price || 0),
        isPaid: order.is_paid,
        paidAt: order.paid_at,
        isDelivered: order.is_delivered,
        deliveredAt: order.delivered_at,
        status: order.status,
        createdAt: order.created_at,
        updatedAt: order.updated_at
    };
};

const createOrder = async (req, res) => {
    try {
        const { orderItems, shippingAddress, paymentMethod } = req.body;

        if (!orderItems || orderItems.length === 0) {
            return res.status(400).json({ message: "No order items" });
        }

        const userId = req.user.id || req.user._id;

        // Fetch products from database
        const productIds = orderItems.map(item => item.product || item.productId || item.id);
        const { data: dbProducts, error: pErr } = await supabase
            .from("products")
            .select("*")
            .in("id", productIds);

        if (pErr) throw pErr;

        const productMap = new Map((dbProducts || []).map(p => [p.id, p]));

        const itemsFromDB = orderItems.map(item => {
            const pId = item.product || item.productId || item.id;
            const product = productMap.get(pId);
            if (!product) throw new Error(`Product ${pId} not found`);
            return {
                product_id: product.id,
                product_name: product.name,
                price: Number(product.price),
                quantity: Number(item.quantity || 1),
                unit: product.unit,
                image: (product.images && product.images[0]) || ""
            };
        });

        const itemsPrice = itemsFromDB.reduce((acc, item) => acc + item.price * item.quantity, 0);
        const shippingPrice = itemsPrice > 500 ? 0 : 50;
        const taxPrice = 0.18 * itemsPrice;
        const totalPrice = itemsPrice + shippingPrice + taxPrice;

        // Determine farmer_id if all items belong to same farmer
        const firstFarmer = dbProducts[0]?.farmer_id || null;

        // Insert order
        const { data: newOrder, error: orderErr } = await supabase
            .from("orders")
            .insert({
                user_id: userId,
                farmer_id: firstFarmer,
                shipping_street: shippingAddress?.street || "",
                shipping_city: shippingAddress?.city || "",
                shipping_state: shippingAddress?.state || "",
                shipping_zip: shippingAddress?.zipCode || shippingAddress?.zip || "",
                shipping_country: shippingAddress?.country || "India",
                payment_method: paymentMethod || "cod",
                items_price: itemsPrice,
                shipping_price: shippingPrice,
                tax_price: taxPrice,
                total_price: totalPrice,
                status: "pending"
            })
            .select()
            .single();

        if (orderErr) throw orderErr;

        // Insert order items
        const orderItemsToInsert = itemsFromDB.map(item => ({
            order_id: newOrder.id,
            ...item
        }));

        const { data: insertedItems, error: oiErr } = await supabase
            .from("order_items")
            .insert(orderItemsToInsert)
            .select();

        if (oiErr) throw oiErr;

        res.status(201).json(formatOrder(newOrder, insertedItems, req.user));
    } catch (error) {
        console.error("Error creating order:", error);
        res.status(500).json({ message: error.message });
    }
};

const getOrders = async (req, res) => {
    try {
        const userId = req.user.id || req.user._id;

        const { data: orders, error: oErr } = await supabase
            .from("orders")
            .select(`
                *,
                items:order_items(*)
            `)
            .eq("user_id", userId)
            .order("created_at", { ascending: false });

        if (oErr) throw oErr;

        const formatted = (orders || []).map(o => formatOrder(o, o.items));
        res.json(formatted);
    } catch (error) {
        console.error("Error getting orders:", error);
        res.status(500).json({ message: error.message });
    }
};

const getOrderById = async (req, res) => {
    try {
        const { data: order, error: oErr } = await supabase
            .from("orders")
            .select(`
                *,
                user:users(id, full_name, email, phone),
                items:order_items(*)
            `)
            .eq("id", req.params.id)
            .maybeSingle();

        if (oErr) throw oErr;
        if (!order) return res.status(404).json({ message: "Order not found" });

        res.json(formatOrder(order, order.items, order.user));
    } catch (error) {
        console.error("Error getting order by id:", error);
        res.status(500).json({ message: error.message });
    }
};

const updateOrderToPaid = async (req, res) => {
    try {
        const { data: updated, error } = await supabase
            .from("orders")
            .update({
                is_paid: true,
                paid_at: new Date().toISOString(),
                payment_txn_id: req.body.id || req.body.transactionId,
                payment_txn_status: req.body.status || "completed",
                payment_txn_time: req.body.update_time || new Date().toISOString(),
                payment_txn_email: req.body.email_address
            })
            .eq("id", req.params.id)
            .select(`*, items:order_items(*)`)
            .single();

        if (error) throw error;
        res.json(formatOrder(updated, updated.items));
    } catch (error) {
        console.error("Error updating order to paid:", error);
        res.status(500).json({ message: error.message });
    }
};

const updateOrderToDelivered = async (req, res) => {
    try {
        const { data: updated, error } = await supabase
            .from("orders")
            .update({
                is_delivered: true,
                delivered_at: new Date().toISOString(),
                status: "delivered"
            })
            .eq("id", req.params.id)
            .select(`*, items:order_items(*)`)
            .single();

        if (error) throw error;
        res.json(formatOrder(updated, updated.items));
    } catch (error) {
        console.error("Error updating order to delivered:", error);
        res.status(500).json({ message: error.message });
    }
};

const getAllOrders = async (req, res) => {
    try {
        const { data: orders, error } = await supabase
            .from("orders")
            .select(`
                *,
                user:users(id, full_name, email, phone),
                items:order_items(*)
            `)
            .order("created_at", { ascending: false });

        if (error) throw error;
        const formatted = (orders || []).map(o => formatOrder(o, o.items, o.user));
        res.json(formatted);
    } catch (error) {
        console.error("Error getting all orders:", error);
        res.status(500).json({ message: error.message });
    }
};

module.exports = { createOrder, getOrders, getOrderById, updateOrderToPaid, updateOrderToDelivered, getAllOrders };