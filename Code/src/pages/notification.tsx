import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { showToast } from "@/components/utility/toastifyUtil";
import { useAuth } from "@/context/auth";
import Navbar from "@/components/navbars/navbar";
import { Bell } from "lucide-react";

export default function NotificationsPage() {
  const { customer, staff } = useAuth();
  const userId = customer?.id || staff?.id;
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    if (!userId) {
      showToast("You must be logged in to view notifications.", "error");
      return;
    }
    fetchNotifications(userId);
  }, [userId]);

  const fetchNotifications = async (userId: string) => {
    try {
      const response = await invoke<ApiResponse<Notification[]>>(
        "get_all_notifications",
        {
          payload: { user_id: userId },
        }
      );
      if (response.status === "error") {
        showToast(
          response.message || "Failed to fetch notifications.",
          "error"
        );
      } else {
        setNotifications(response.data!);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
      showToast("Error fetching notifications", "error");
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-0.5">
      <Navbar />
      <div className="flex flex-row items-center justify-center">
        <Bell className="h-4 w-4 text-white mt-12 mx-5" />
        <h1 className="text-2xl font-bold text-center text-gradient-to-r from-purple-600 to-blue-500 mb-6 mt-16">
          Notifications
        </h1>
        <Bell className="h-4 w-4 text-white mt-12 mx-5" />
      </div>
      {notifications.length === 0 ? (
        <div className="text-center text-gray-400">
          <p>No notifications available.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className="p-4 rounded-lg shadow-md bg-gray-900 border border-purple-800 flex flex-row"
            >
              <div className="h-2 w-2 rounded-full bg-white mt-2.5" />
              <p className="font-semibold text-white mx-5">{notification.text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
