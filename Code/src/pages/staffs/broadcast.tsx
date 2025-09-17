import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { invoke } from "@tauri-apps/api/core";
import { showToast } from "@/components/utility/toastifyUtil";
import { ToastContainer } from "react-toastify";
import { X } from "lucide-react";
import Navbar from "@/components/navbars/navbar";

const BroadcastPage = () => {
  const [broadcasts, setBroadcasts] = useState<any[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedReceivers, setSelectedReceivers] = useState<string[]>([]);
  const [broadcastText, setBroadcastText] = useState("");
  const [customers, setCustomers] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);

  useEffect(() => {
    fetchBroadcasts();
    fetchCustomers();
    fetchStaff();
  }, []);

  async function fetchBroadcasts() {
    try {
      const response = await invoke<ApiResponse<any[]>>(
        "get_all_broadcasts",
        {}
      );
      if (response.status === "error") {
        showToast(response.message || "Failed to fetch broadcasts", "error");
      } else {
        setBroadcasts(response.data!);
      }
    } catch (error) {
      console.error("Error fetching broadcasts:", error);
    }
  }

  async function fetchCustomers() {
    try {
      const response = await invoke<ApiResponse<any[]>>(
        "get_all_customers",
        {}
      );
      if (response.status === "error") {
        showToast(response.message || "Failed to fetch customers", "error");
      } else {
        setCustomers(response.data!);
      }
    } catch (error) {
      console.error("Error fetching customers:", error);
    }
  }

  async function fetchStaff() {
    try {
      const response = await invoke<ApiResponse<any[]>>("get_all_staff", {});
      if (response.status === "error") {
        showToast(response.message || "Failed to fetch staff", "error");
      } else {
        setStaff(response.data!);
      }
    } catch (error) {
      console.error("Error fetching staff:", error);
    }
  }

  async function createNotification() {
    try {
      for (const receiverId of selectedReceivers) {
        const response = await invoke<ApiResponse<any>>("create_notification", {
          payload: {
            user_id: receiverId,
            text: broadcastText,
          },
        });

        if (response.status === "error") {
          showToast(response.message || "Error creating notification", "error");
        } else {
          showToast("Notification sent successfully", "success");
        }
      }
    } catch (error) {
      showToast("Error creating notification", "error");
      console.error(error);
    }
  }

  async function createBroadcast() {
    if (selectedReceivers.length === 0) {
      showToast("You must select at least one recipient", "error");
      return;
    }

    try {
      const response = await invoke<ApiResponse<any>>("create_broadcast", {
        payload: {
          receiver_ids: selectedReceivers,
          text: broadcastText,
        },
      });

      if (response.status === "error") {
        showToast(response.message || "Failed to send broadcast", "error");
      } else {
        createNotification();
        setSelectedReceivers([]);
        setBroadcastText("");
        showToast("Broadcast sent successfully", "success");
        setIsDialogOpen(false);
        fetchBroadcasts();
      }
    } catch (error) {
      showToast("Error creating broadcast", "error");
      console.error(error);
    }
  }

  const handleReceiverChange = (value: string) => {
    setSelectedReceivers((prev) => {
      if (prev.includes(value)) {
        return prev.filter((receiver) => receiver !== value);
      } else {
        return [...prev, value];
      }
    });
  };

  return (
    <div className="min-h-screen bg-black text-white p-0.5">
      <Navbar />
      <h1 className="text-3xl font-bold mb-4 mt-14">Broadcasts</h1>
      <Button
        className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500"
        onClick={() => setIsDialogOpen(true)}
      >
        Send New Broadcast
      </Button>

      <div className="mt-6">
        <h2 className="text-xl font-semibold mb-4">All Broadcasts</h2>
        <div className="space-y-4">
          {broadcasts.map((broadcast) => (
            <div
              key={broadcast.id}
              className="p-4 bg-gray-900 rounded-lg border border-purple-800 shadow-md"
            >
              <h3 className="font-bold">{broadcast.id}</h3>
              <p>{broadcast.text}</p>
              <div className="mt-2">
                <strong>Receivers: </strong>
                {broadcast.receiver_id.length > 0 ? (
                  broadcast.receiver_id.map((receiverId: string) => {
                    const receiver =
                      customers.find(
                        (customer) => customer.id === receiverId
                      ) ||
                      staff.find(
                        (staffMember) => staffMember.id === receiverId
                      );
                    const role = receiver
                      ? receiver.id.startsWith("ST")
                        ? "Staff"
                        : "Customer"
                      : "Unknown";
                    const name = receiver ? receiver.name : "Unknown";

                    return (
                      <span key={receiverId} className="mr-2 text-purple-300">
                        {name} - {role}
                      </span>
                    );
                  })
                ) : (
                  <span className="text-gray-500">No receivers selected</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {isDialogOpen && (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="bg-black border border-purple-800 shadow-lg">
            <DialogHeader className="flex-row justify-between items-center">
              <DialogTitle className="text-lg font-bold text-white">
                Create Broadcast
              </DialogTitle>

              <Button
                variant="ghost"
                size="icon"
                className="text-gray-400"
                onClick={() => setIsDialogOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </DialogHeader>

            <div className="mt-4">
              <Input
                type="text"
                placeholder="Enter broadcast text"
                value={broadcastText}
                onChange={(e) => setBroadcastText(e.target.value)}
                className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md"
              />
            </div>

            <div className="mt-4">
              <Select
                value={
                  selectedReceivers.length > 0
                    ? selectedReceivers[selectedReceivers.length - 1]
                    : ""
                }
                onValueChange={handleReceiverChange}
              >
                <SelectTrigger className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md shadow-md focus:ring-2 focus:ring-blue-500 transition-all hover:bg-gradient-to-r from-purple-600 to-blue-500">
                  {selectedReceivers.length > 0
                    ? `Selected: ${selectedReceivers.length}`
                    : "Select Receivers"}
                </SelectTrigger>
                <SelectContent className="bg-gray-800 rounded-lg shadow-lg">
                  <div className="p-4">
                    <h3 className="text-lg font-semibold text-white mb-2">
                      Customers
                    </h3>
                    {customers.map((customer) => (
                      <SelectItem
                        key={customer.id}
                        value={customer.id}
                        className={`p-3 rounded-md mb-2 text-white transition-all ease-in-out duration-200 ${
                          selectedReceivers.includes(customer.id)
                            ? "bg-gradient-to-r from-purple-600 to-cyan-500"
                            : "bg-gray-700 hover:bg-gradient-to-r hover:from-purple-500 hover:to-cyan-500"
                        }`}
                      >
                        {customer.id} - {customer.name}
                      </SelectItem>
                    ))}
                  </div>
                  <div className="p-4">
                    <h3 className="text-lg font-semibold text-white mb-2">
                      Staff
                    </h3>
                    {staff.map((staff) => (
                      <SelectItem
                        key={staff.id}
                        value={staff.id}
                        className={`p-3 rounded-md mb-2 text-white transition-all ease-in-out duration-200 ${
                          selectedReceivers.includes(staff.id)
                            ? "bg-gradient-to-r from-purple-600 to-cyan-500"
                            : "bg-gray-700 hover:bg-gradient-to-r hover:from-purple-500 hover:to-cyan-500"
                        }`}
                      >
                        {staff.id} - {staff.name}
                      </SelectItem>
                    ))}
                  </div>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter>
              <Button
                onClick={createBroadcast}
                className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500"
              >
                Send Broadcast
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      <ToastContainer />
    </div>
  );
};

export default BroadcastPage;
