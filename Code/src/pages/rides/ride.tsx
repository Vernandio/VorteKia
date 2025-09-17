import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import { invoke } from "@tauri-apps/api/core";
import { showToast } from "@/components/utility/toastifyUtil";
import Navbar from "@/components/navbars/navbar";
import { Button } from "@/components/ui/button";
import { NeonGradientCard } from "@/components/magicui/neon-gradient-card";
import { ArrowLeft, X } from "lucide-react";
import { ToastContainer } from "react-toastify";
import { useAuth } from "@/context/auth";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";

export default function RideDetailPage() {
  const { rideId } = useParams();
  const [ride, setRide] = useState<Ride | null>(null);
  const [queue, setQueue] = useState<Queue[]>([]);
  const [customers, setCustomers] = useState<Map<string, Customer>>(new Map());
  const navigate = useNavigate();
  const { customer, staff } = useAuth();
  const [customerIdInput, setCustomerIdInput] = useState(customer?.id);
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const [isUpdateOpen, setIsUpdateOpen] = useState(false);
  const [rideName, setRideName] = useState<string>("");
  const [capacity, setCapacity] = useState<number | "">("");
  const [price, setPrice] = useState<number | "">("");
  const [staffId, setStaffId] = useState<string>("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [openingTime, setOpeningTime] = useState<string>("");
  const [closingTime, setClosingTime] = useState<string>("");

  const [assignedStaff, setAssignedStaff] = useState<Staff | null>(null);

  useEffect(() => {
    if (!rideId) {
      showToast("Ride ID is missing", "error");
      return;
    }

    fetchRideById(rideId);
    fetchQueue(rideId);
  }, [rideId]);

  async function fetchStaff(id: string) {
    try {
      const response = await invoke<ApiResponse<Staff>>("get_staff_by_id", {
        payload: { id },
      });
      if (response.status === "error") {
        showToast(response.message || "Failed to fetch staff", "error");
      } else {
        setAssignedStaff(response.data!);
      }
    } catch (error) {
      console.error("Error fetching staff:", error);
      showToast("Error fetching staff", "error");
    }
  }

  async function fetchRideById(id: string) {
    try {
      const response = await invoke<ApiResponse<Ride>>("get_ride_by_id", {
        payload: { id },
      });
      if (response.status === "error") {
        showToast(response.message || "Failed to fetch ride", "error");
      } else {
        setRide(response.data!);
        setRideName(response.data!.name);
        setCapacity(response.data!.capacity);
        setPrice(response.data!.price);
        setStaffId(response.data!.staff_id);
        setImagePreview(response.data!.image_url);
        setOpeningTime(response.data!.opening_time.substring(0, 5));
        setClosingTime(response.data!.closing_time.substring(0, 5));
        fetchStaff(response.data!.staff_id);
      }
    } catch (error) {
      console.error("Error fetching ride:", error);
      showToast("Error fetching ride", "error");
    }
  }

  async function fetchQueue(id: string) {
    try {
      const response = await invoke<ApiResponse<Queue[]>>(
        "get_all_queue_by_ride_id",
        {
          payload: { id },
        }
      );
      if (response.status === "error") {
        showToast(response.message || "Failed to fetch queue", "error");
      } else {
        setQueue(response.data!);
        fetchCustomerDetails(response.data!);
      }
    } catch (error) {
      console.error("Error fetching queue:", error);
      showToast("Error fetching queue", "error");
    }
  }

  async function fetchCustomerDetails(queue: Queue[]) {
    const customerMap = new Map<string, Customer>();

    for (const item of queue) {
      try {
        const response = await invoke<ApiResponse<Customer>>(
          "get_customer_by_id",
          {
            payload: { id: item.customer_id },
          }
        );
        if (response.status === "error") {
          showToast(response.message || "Failed to fetch customer", "error");
        } else {
          customerMap.set(item.customer_id, response.data!);
        }
      } catch (error) {
        console.error("Error fetching customer:", error);
        showToast("Error fetching customer", "error");
      }
    }
    setCustomers(customerMap);
  }

  async function addQueue() {
    setLoading(true);
    if (!customerIdInput)
      return showToast("Please enter a customer ID", "error");
    await invoke("create_queue", {
      payload: {
        ride_id: rideId,
        customer_id: customerIdInput,
        status: "Waiting",
      },
    });
    showToast("Customer added to queue", "success");
    setCustomerIdInput("");
    setLoading(false);
    fetchQueue(rideId!);
  }

  async function deleteQueue(queueId: string) {
    if (customer && !staff) {
      if (Number(customer.balance) < Number(ride!.price)) {
        return showToast("Insufficient balance", "error");
      } else {
        await invoke("update_balance", {
          payload: {
            id: customer.id,
            balance:
              parseInt(customer!.balance.toString()) -
              parseInt(ride!.price.toString()),
          },
        });
      }
      await invoke("create_transaction", {
        payload: {
          customer_id: customer!.id,
          transaction_type: "Ride",
          place_id: rideId,
          item_id: "",
          quantity: Number(1),
          revenue: Number(ride!.price),
          status: "Completed",
        },
      });
      showToast("Successfully ride", "success");
    }
    await invoke("delete_queue_by_id", { payload: { id: queueId } });
    fetchQueue(rideId!);
    customer!.balance =
      parseInt(customer!.balance.toString()) - parseInt(ride!.price.toString());

    if (staff) {
      showToast("Customer removed from queue", "success");
    }
  }

  async function updateQueueStatus(queueId: string, newStatus: string) {
    await invoke("update_queue_status", {
      payload: { id: queueId, status: newStatus },
    });
    fetchQueue(rideId!);
  }

  async function updateRideStatus(status: string) {
    try {
      const response = await invoke<ApiResponse<Proposal>>(
        "update_ride_status",
        {
          payload: {
            id: ride!.id,
            status,
          },
        }
      );

      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        showToast("Ride updated successfully", "success");
        setIsDialogOpen(false);
      }
    } catch (error) {
      showToast("Failed to create proposal", "error");
    }
  }

  async function createMaintenance() {
    try {
      const response = await invoke<ApiResponse<Proposal>>(
        "create_maintenance",
        {
          payload: {
            ride_id: ride!.id,
            staff_id: "",
            problem,
            status: "Pending",
            report: "",
          },
        }
      );

      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        await updateRideStatus("Under Maintenance");
        showToast("Maintenance requested successfully", "success");
        setIsDialogOpen(false);
        navigate("/rides");
      }
    } catch (error) {
      showToast("Failed to create maintenance request", "error");
    }
  }

  async function createProposal() {
    try {
      const response = await invoke<ApiResponse<Proposal>>("create_proposal", {
        payload: {
          type: ride!.id,
          status: "Removing",
          reason: "",
        },
      });

      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        showToast("Proposal created successfully", "success");
      }
    } catch (error) {
      showToast("Failed to create proposal", "error");
    }
  }

  async function saveImage(image: File) {
    const data = new FormData();
    data.append("file", image);
    data.append("upload_preset", "TPA_DO");
    data.append("cloud_name", "dr09lvoly");

    try {
      const response = await fetch(
        "https://api.cloudinary.com/v1_1/dr09lvoly/image/upload",
        {
          method: "POST",
          body: data,
        }
      );
      const uploadedImageUrl = await response.json();
      return uploadedImageUrl.url;
    } catch (error) {
      console.error("Image upload failed:", error);
      showToast("Failed to upload image", "error");
      return null;
    }
  }

  async function updateRide() {
    setLoading(true);
    if (!rideName || !capacity || !price || !staffId) {
      showToast("All fields must be filled", "error");
      return;
    }
    let image_url;
    if (!imageFile) {
      image_url = await saveImage(imageFile!);
    } else {
      image_url = ride!.image_url;
    }

    try {
      const response = await invoke<ApiResponse<Ride>>("update_ride", {
        payload: {
          id: rideId,
          name: rideName,
          image_url,
          capacity: Number(capacity),
          price: Number(price),
          status: ride!.status,
          staff_id: ride!.staff_id,
          opening_time: openingTime + ":00",
          closing_time: closingTime + ":00",
        },
      });
      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        showToast("Ride updated successfully", "success");
        fetchRideById(rideId!);
        setIsUpdateOpen(false);
      }
    } catch (error) {
      console.error("Error updating ride:", error);
    }
    setLoading(false);
  }

  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState<string>("");

  async function fetchStaffList() {
    try {
      setSelectedStaffId(ride?.staff_id || "");
      const response = await invoke<ApiResponse<Staff[]>>(
        "get_all_staff_by_role",
        { payload: { role: "Ride Staff" } }
      );

      if (response.status === "error") {
        showToast(response.message || "Failed to fetch staff", "error");
      } else {
        const allStaff = response.data!;

        const availableStaff: Staff[] = [];

        for (const staff of allStaff) {
          console.log(staff);
          const rideResponse = await invoke<ApiResponse<Ride | null>>(
            "get_ride_by_staffid",
            { payload: { staff_id: staff.id } }
          );
          if (!rideResponse.data) {
            availableStaff.push(staff);
          } else if (staff.id === ride?.staff_id) {
            availableStaff.push(staff);
          }
        }
        setStaffList(availableStaff);
      }
    } catch (error) {
      console.error("Error fetching staff:", error);
      showToast("Error fetching staff", "error");
    }
  }

  async function assignStaff() {
    setLoading(true);
    if (!selectedStaffId) {
      showToast("Please select a staff member", "error");
      return;
    }

    try {
      console.log("Assigning staff", selectedStaffId);
      const response = await invoke<ApiResponse<Ride>>("update_ride", {
        payload: {
          id: ride!.id,
          name: ride!.name,
          image_url: ride!.image_url,
          capacity: Number(ride!.capacity),
          price: Number(ride!.price),
          status: ride!.status,
          staff_id: selectedStaffId,
        },
      });

      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        console.log(response);
        showToast("Staff assigned successfully", "success");
        setIsAssignDialogOpen(false);
        fetchRideById(rideId!);
      }
    } catch (error) {
      console.error("Error assigning staff:", error);
      showToast("Failed to assign staff", "error");
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar />
      <section
        className="relative pt-60 pb-4 text-white"
        style={{
          backgroundImage: ride ? `url(${ride.image_url})` : "none",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="container mx-auto px-4 text-center flex items-center justify-center">
          {ride ? (
            <NeonGradientCard className="max-w-sm items-center justify-center text-center">
              <span className="pointer-events-none z-10 h-full whitespace-pre-wrap bg-gradient-to-br from-[#ff2975] from-35% to-[#00FFF1] bg-clip-text text-center text-6xl font-bold leading-none tracking-tighter text-transparent dark:drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)]">
                {ride.name}
              </span>
              <div className="mt-5 text-lg text-violet-600 font-bold">
                Staff: {assignedStaff ? assignedStaff.name : "Not Assigned"}
              </div>
            </NeonGradientCard>
          ) : (
            <p className="text-white">Loading ride details...</p>
          )}
        </div>

        <Button
          onClick={() => navigate("/rides")}
          className="ml-5 p-2 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 "
        >
          <ArrowLeft className="mr-0.5" />
          Back
        </Button>

        {staff && (staff?.role === "Ride Manager" || staff?.role === "CEO") && (
          <Button
            onClick={createProposal}
            className="ml-5 p-2 bg-gradient-to-r from-red-500 to-red-700 hover:from-red-700 hover:to-red-500 "
          >
            Delete Ride
          </Button>
        )}

        {staff && (staff?.role === "Ride Manager" || staff?.role === "CEO") && (
          <Button
            onClick={() => setIsDialogOpen(true)}
            className="ml-5 p-2 bg-gradient-to-r from-gray-500 to-gray-700 hover:from-gray-700 hover:to-gray-500 "
          >
            Request Maintenance
          </Button>
        )}

        {staff && (staff?.role === "Ride Manager" || staff?.role === "CEO") && (
          <Button
            onClick={() => setIsUpdateOpen(true)}
            className="ml-5 p-2 bg-gradient-to-r from-teal-500 to-teal-700 hover:from-teal-700 hover:to-teal-500 "
          >
            Update Ride
          </Button>
        )}

        {staff && (staff?.role === "Ride Manager" || staff?.role === "CEO") && (
          <Button
            onClick={() => {
              fetchStaffList();
              setStaffId(ride!.staff_id);
              setIsAssignDialogOpen(true);
            }}
            className="ml-5 p-2 bg-gradient-to-r from-cyan-500 to-cyan-700 hover:from-cyan-700 hover:to-cyan-500 "
          >
            Assign Staff
          </Button>
        )}
      </section>
      <section className="py-12 bg-gradient-to-b from-gray-900 to-black text-white">
        <div className="container mx-auto px-6">
          <h2 className="text-3xl font-bold text-center mb-6 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-cyan-400">
            Ride Queue
          </h2>

          {customer &&
            !queue.some((item) => item.customer_id === customer.id) && (
              <div className="flex justify-center mb-6">
                <Button
                  onClick={addQueue}
                  className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg shadow-md transform hover:scale-105 transition-all"
                  disabled={loading}
                >
                  {loading ? "Loading..." : "Join Queue"}
                </Button>
              </div>
            )}

          {(staff?.id === ride?.staff_id || staff?.role === "CEO") && (
            <div className="flex flex-col items-center mb-8">
              <input
                type="text"
                placeholder="Enter Customer ID"
                value={customerIdInput}
                onChange={(e) => setCustomerIdInput(e.target.value)}
                className="w-full max-w-md px-4 py-2 text-black rounded-md border border-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
              <Button
                onClick={addQueue}
                className="mt-4 px-6 py-2 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-lg shadow-md transform hover:scale-105 transition-all"
                disabled={loading}
              >
                {loading ? "Loading..." : "Add to Queue"}
              </Button>
            </div>
          )}

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {queue.map((item, index) => (
              <div
                key={item.id}
                className="relative p-6 border border-purple-500 rounded-lg shadow-lg bg-gray-800 transition-all transform hover:scale-105"
              >
                <div className="absolute -top-3 -left-3 bg-purple-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                  #{index + 1}
                </div>

                <p className="text-lg font-semibold text-gray-200">
                  Customer:{" "}
                  <span className="text-yellow-300">
                    {customers.get(item.customer_id)?.name || "Loading..."}
                  </span>
                </p>
                <span className="text-gray-300">
                  {item.status || "Loading..."}
                </span>

                <div className="mt-4 flex gap-4">
                  {staff?.id === ride?.staff_id &&
                    item.status === "Waiting" && (
                      <Button
                        onClick={() => updateQueueStatus(item.id, "Ride Time!")}
                        className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-md shadow-md transition-all"
                      >
                        Update
                      </Button>
                    )}
                  {staff?.id === ride?.staff_id && (
                    <Button
                      onClick={() => deleteQueue(item.id)}
                      className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-md shadow-md transition-all"
                    >
                      Delete
                    </Button>
                  )}
                  {customer?.id === item.customer_id &&
                    item.status === "Ride Time!" && (
                      <Button
                        onClick={() => deleteQueue(item.id)}
                        className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-md shadow-md transition-all"
                      >
                        Ride
                      </Button>
                    )}
                </div>
              </div>
            ))}
          </div>

          {queue.length === 0 && (
            <p className="text-center text-gray-400 mt-8 text-lg">
              No one is in the queue yet...
            </p>
          )}
        </div>
      </section>

      <footer className="py-12 text-center">
        <p>© {new Date().getFullYear()} VorteKia Theme Park.</p>
      </footer>

      {isDialogOpen && (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="bg-black border border-purple-800 shadow-lg">
            <DialogHeader className="flex-row justify-between items-center">
              <DialogTitle className="text-lg font-bold text-white">
                Request Maintenance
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

            <p className="text-gray-400 text-sm">
              Please provide a problem to this ride.
            </p>

            <Input
              type="text"
              placeholder="Enter reason"
              value={problem}
              onChange={(e) => setProblem(e.target.value)}
              className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
            />

            <DialogFooter>
              <Button
                onClick={createMaintenance}
                className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 rounded-md shadow-md"
              >
                Submit Request
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {isUpdateOpen && (
        <Dialog open={isUpdateOpen} onOpenChange={setIsUpdateOpen}>
          <DialogContent className="bg-black border border-purple-800 shadow-lg">
            <DialogHeader className="flex-row justify-between items-center">
              <DialogTitle className="text-lg font-bold  text-white">
                Update Ride
              </DialogTitle>

              <Button
                variant="ghost"
                size="icon"
                className="text-gray-400"
                onClick={() => setIsUpdateOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </DialogHeader>

            <Input
              type="text"
              placeholder="Enter ride name"
              value={rideName}
              onChange={(e) => setRideName(e.target.value)}
              className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
            />

            <Input
              type="time"
              placeholder="Opening Time (HH:MM)"
              value={openingTime}
              onChange={(e) => setOpeningTime(e.target.value)}
              className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
            />

            <Input
              type="time"
              placeholder="Closing Time (HH:MM)"
              value={closingTime}
              onChange={(e) => setClosingTime(e.target.value)}
              className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
            />

            <Input
              type="number"
              placeholder="Capacity"
              value={capacity}
              onChange={(e) =>
                setCapacity(e.target.value ? Number(e.target.value) : "")
              }
              className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
            />

            <Input
              type="number"
              placeholder="Price"
              value={price}
              onChange={(e) =>
                setPrice(e.target.value ? Number(e.target.value) : "")
              }
              className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
            />

            <Input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setImageFile(file);
                  setImagePreview(URL.createObjectURL(file));
                }
              }}
              className="w-full p-1.5 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
            />

            {imagePreview && (
              <img
                src={imagePreview}
                alt="Preview"
                className="w-32 h-32 object-cover rounded-lg self-center"
              />
            )}

            <DialogFooter>
              <Button
                onClick={updateRide}
                className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 rounded-md shadow-md"
                disabled={loading}
              >
                Update Ride
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {isAssignDialogOpen && (
        <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
          <DialogContent className="bg-black border border-purple-800 shadow-lg">
            <DialogHeader className="flex-row justify-between items-center">
              <DialogTitle className="text-lg font-bold text-white">
                Assign Staff to Ride
              </DialogTitle>
              <Button
                variant="ghost"
                size="icon"
                className="text-gray-400"
                onClick={() => setIsAssignDialogOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </DialogHeader>

            <Select value={selectedStaffId} onValueChange={setSelectedStaffId}>
              <SelectTrigger className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500">
                {selectedStaffId
                  ? staffList.find((staff) => staff.id === selectedStaffId)
                      ?.name || selectedStaffId
                  : "Select a staff member"}
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border border-purple-800 text-white">
                <SelectItem key={"None"} value={"None"}>
                  None
                </SelectItem>
                {staffList.map((staff) => (
                  <SelectItem key={staff.id} value={staff.id}>
                    {staff.id} - {staff.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <DialogFooter>
              <Button
                onClick={assignStaff}
                className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 rounded-md shadow-md"
                disabled={loading}
              >
                Assign Staff
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
      <ToastContainer />
    </div>
  );
}
