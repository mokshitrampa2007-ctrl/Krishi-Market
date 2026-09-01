const { supabase } = require("../config/supabase");

const getNotifications = async (req, res) => {
    try {
        const userId = req.user.id || req.user._id;

        const { data: notifications, error } = await supabase
            .from("notifications")
            .select("*")
            .eq("user_id", userId)
            .order("created_at", { ascending: false });

        if (error) throw error;

        const formatted = (notifications || []).map(n => ({
            _id: n.id,
            id: n.id,
            user: n.user_id,
            type: n.type,
            title: n.title,
            message: n.message,
            isRead: n.is_read,
            relatedId: n.related_id,
            relatedModel: n.related_model,
            createdAt: n.created_at
        }));

        res.json(formatted);
    } catch (error) {
        console.error("Error in getNotifications:", error);
        res.status(500).json({ message: error.message });
    }
};

const markAsRead = async (req, res) => {
    try {
        const { data: notification, error } = await supabase
            .from("notifications")
            .update({ is_read: true })
            .eq("id", req.params.id)
            .select()
            .single();

        if (error) throw error;
        if (!notification) return res.status(404).json({ message: "Notification not found" });

        res.json({
            _id: notification.id,
            id: notification.id,
            user: notification.user_id,
            type: notification.type,
            title: notification.title,
            message: notification.message,
            isRead: notification.is_read,
            createdAt: notification.created_at
        });
    } catch (error) {
        console.error("Error in markAsRead:", error);
        res.status(500).json({ message: error.message });
    }
};

const deleteNotification = async (req, res) => {
    try {
        const { error } = await supabase
            .from("notifications")
            .delete()
            .eq("id", req.params.id);

        if (error) throw error;
        res.json({ message: "Notification removed" });
    } catch (error) {
        console.error("Error in deleteNotification:", error);
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getNotifications, markAsRead, deleteNotification };