const { supabase } = require("../config/supabase");

const createPayment = async (req, res) => {
    try {
        const { orderId, paymentMethod, amount } = req.body;
        const userId = req.user.id || req.user._id;

        // Check if order exists
        const { data: order, error: oErr } = await supabase
            .from("orders")
            .select("id")
            .eq("id", orderId)
            .maybeSingle();

        if (oErr || !order) return res.status(404).json({ message: "Order not found" });

        const transactionId = "TXN" + Date.now();

        // Insert payment record
        const { data: payment, error: pErr } = await supabase
            .from("payments")
            .insert({
                order_id: orderId,
                user_id: userId,
                payment_method: paymentMethod || "upi",
                payment_status: "completed",
                amount: Number(amount),
                transaction_id: transactionId
            })
            .select()
            .single();

        if (pErr) throw pErr;

        // Update order status
        await supabase
            .from("orders")
            .update({
                is_paid: true,
                paid_at: new Date().toISOString(),
                payment_txn_id: transactionId,
                payment_txn_status: "completed"
            })
            .eq("id", orderId);

        res.status(201).json({
            _id: payment.id,
            id: payment.id,
            order: orderId,
            user: userId,
            paymentMethod: payment.payment_method,
            paymentStatus: payment.payment_status,
            amount: Number(payment.amount),
            transactionId: payment.transaction_id,
            createdAt: payment.created_at
        });
    } catch (error) {
        console.error("Error in createPayment:", error);
        res.status(500).json({ message: error.message });
    }
};

const getPayments = async (req, res) => {
    try {
        const userId = req.user.id || req.user._id;

        const { data: payments, error } = await supabase
            .from("payments")
            .select(`
                *,
                order:orders(*)
            `)
            .eq("user_id", userId)
            .order("created_at", { ascending: false });

        if (error) throw error;

        const formatted = (payments || []).map(p => ({
            _id: p.id,
            id: p.id,
            order: p.order,
            user: p.user_id,
            paymentMethod: p.payment_method,
            paymentStatus: p.payment_status,
            amount: Number(p.amount),
            transactionId: p.transaction_id,
            createdAt: p.created_at
        }));

        res.json(formatted);
    } catch (error) {
        console.error("Error in getPayments:", error);
        res.status(500).json({ message: error.message });
    }
};

module.exports = { createPayment, getPayments };