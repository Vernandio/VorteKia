import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { invoke } from "@tauri-apps/api/core";
import { showToast } from "@/components/utility/toastifyUtil";
import Navbar from "@/components/navbars/navbar";
import { Button } from "@/components/ui/button";
import { NeonGradientCard } from "@/components/magicui/neon-gradient-card";
import { ArrowLeft, X } from "lucide-react";
import { useAuth } from "@/context/auth";
import { ToastContainer } from "react-toastify";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export default function StoreDetailPage() {
  const { storeId } = useParams();
  const [store, setStore] = useState<Store | null>(null);
  const [souvenirs, setSouvenirs] = useState<Souvenir[]>([]);
  const navigate = useNavigate();
  const { staff, customer } = useAuth();

  const [isUpdateOpen, setIsUpdateOpen] = useState(false);
  const [souvenirId, setSouvenirId] = useState<string>("");
  const [souvenirName, setSouvenirName] = useState<string>("");
  const [price, setPrice] = useState<string>("");
  const [stock, setStock] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [openingTime, setOpeningTime] = useState<string>("");
  const [closingTime, setClosingTime] = useState<string>("");

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [storeName, setStoreName] = useState<string>("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const [isCheckoutDialogOpen, setIsCheckoutDialogOpen] = useState(false);
  const [amount, setAmount] = useState<string>("");

  const [assignedStaff, setAssignedStaff] = useState<Staff | null>(null);

  useEffect(() => {
    if (!storeId) {
      showToast("Store ID is missing", "error");
      return;
    }

    fetchStoreById(storeId);
    fetchSouvenirs(storeId);
  }, [storeId]);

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

  async function fetchStoreById(id: string) {
    try {
      const response = await invoke<ApiResponse<Store>>("get_store_by_id", {
        payload: { id },
      });
      if (response.status === "error") {
        showToast(response.message || "Failed to fetch store", "error");
      } else {
        setStore(response.data!);
        setStoreName(response.data!.name);
        setImagePreview(response.data!.image_url);
        setOpeningTime(response.data!.opening_time.substring(0, 5));
        setClosingTime(response.data!.closing_time.substring(0, 5));
        fetchStaff(response.data!.staff_id);
      }
    } catch (error) {
      console.error("Error fetching store:", error);
      showToast("Error fetching store", "error");
    }
  }

  async function fetchSouvenirs(storeId: string) {
    try {
      const response = await invoke<ApiResponse<Souvenir[]>>(
        "get_all_souvenirs_by_store",
        {
          payload: { store_id: storeId },
        }
      );
      if (response.status === "error") {
        showToast(response.message || "Failed to fetch souvenirs", "error");
      } else {
        setSouvenirs(response.data!);
      }
    } catch (error) {
      console.error("Error fetching souvenirs:", error);
      showToast("Error fetching souvenirs", "error");
    }
  }

  async function createProposal() {
    try {
      const response = await invoke<ApiResponse<Proposal>>("create_proposal", {
        payload: {
          type: store!.id,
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

  async function deleteSouvenir(id: string) {
    try {
      const response = await invoke<ApiResponse<Store>>(
        "delete_souvenir_by_id",
        {
          payload: { id },
        }
      );
      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        showToast("Souvenir deleted successfully", "success");
        fetchSouvenirs(storeId!);
      }
    } catch (error) {
      console.error("Error deleting souvenir:", error);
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

  async function updateStore() {
    setLoading(true);
    if (!storeName) {
      showToast("All fields must be filled", "error");
      return;
    }
    let image_url;
    if (!imageFile) {
      image_url = await saveImage(imageFile!);
    } else {
      image_url = store!.image_url;
    }

    try {
      const response = await invoke<ApiResponse<Store>>("update_store", {
        payload: {
          id: store!.id,
          name: storeName,
          image_url,
          status: store!.status,
          staff_id: store!.staff_id,
          opening_time: openingTime + ":00",
          closing_time: closingTime + ":00",
        },
      });
      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        showToast("Store updated successfully", "success");
        fetchStoreById(storeId!);
        setIsDialogOpen(false);
      }
    } catch (error) {
      console.error("Error updating store:", error);
    }
    setLoading(false);
  }

  async function updateSouvenir() {
    setLoading(true);
    let image_url;
    if (!imageFile) {
      image_url = await saveImage(imageFile!);
    } else {
      image_url = store!.image_url;
    }

    try {
      const response = await invoke<ApiResponse<Store>>("update_souvenir", {
        payload: {
          id: souvenirId,
          store_id: store!.id,
          name: souvenirName,
          price: parseFloat(price),
          image_url: image_url,
          description: description,
          stock: parseInt(stock),
        },
      });
      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        fetchSouvenirs(storeId!);
        showToast("Souvenir updated successfully", "success");
        setIsUpdateOpen(false);
      }
    } catch (error) {
      console.error("Error updating souvenir:", error);
    }
    setLoading(false);
  }

  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState<string>("");

  async function fetchStaffList() {
    try {
      setSelectedStaffId(store?.staff_id || "");
      const response = await invoke<ApiResponse<Staff[]>>(
        "get_all_staff_by_role",
        { payload: { role: "Sales Associate" } }
      );

      if (response.status === "error") {
        showToast(response.message || "Failed to fetch staff", "error");
      } else {
        const allStaff = response.data!;

        const availableStaff: Staff[] = [];

        for (const staff of allStaff) {
          console.log(staff);
          const storeResponse = await invoke<ApiResponse<Store | null>>(
            "get_store_by_staffid",
            { payload: { staff_id: staff.id } }
          );
          if (!storeResponse.data) {
            availableStaff.push(staff);
          } else if (staff.id === store?.staff_id) {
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
      const response = await invoke<ApiResponse<Store>>("update_store", {
        payload: {
          id: store!.id,
          name: store!.name,
          image_url: store!.image_url,
          status: store!.status,
          staff_id: selectedStaffId,
        },
      });

      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        console.log(response);
        showToast("Staff assigned successfully", "success");
        setIsAssignDialogOpen(false);
        fetchStoreById(storeId!);
      }
    } catch (error) {
      console.error("Error assigning staff:", error);
      showToast("Failed to assign staff", "error");
    }
    setLoading(false);
  }

  async function checkout() {
    setLoading(true);

    if (Number(amount) <= 0 || !amount) {
      showToast("Amount must be greater than 0", "error");
      setLoading(false);
      return;
    } else if (Number(amount) > Number(stock)) {
      showToast("Stock is not enough", "error");
      setLoading(false);
      return;
    } else if (customer!.balance < Number(price) * Number(amount)) {
      showToast("Insufficient balance", "error");
      setLoading(false);
      return;
    } else {
      await invoke("update_balance", {
        payload: {
          id: customer!.id,
          balance:
            parseInt(customer!.balance.toString()) -
            parseInt((Number(price) * Number(amount)).toString()),
        },
      });
    }

    await invoke<ApiResponse<Store>>("update_souvenir", {
      payload: {
        id: souvenirId,
        store_id: store!.id,
        name: souvenirName,
        price: parseFloat(price),
        image_url: imagePreview,
        description: description,
        stock: parseInt(stock) - parseInt(amount),
      },
    });

    await invoke("create_transaction", {
      payload: {
        customer_id: customer!.id,
        transaction_type: "Store",
        place_id: store?.id,
        item_id: souvenirId,
        quantity: Number(amount),
        revenue: Number(amount) * Number(price),
        status: "Completed",
      },
    });

    showToast("Transaction completed successfully", "success");
    setSouvenirs([]);
    fetchSouvenirs(store!.id);
    customer!.balance =
      parseInt(customer!.balance.toString()) -
      parseInt((Number(price) * Number(amount)).toString());
    setIsCheckoutDialogOpen(false);

    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar />

      <section
        className="relative pt-80 pb-4 text-white"
        style={{
          backgroundImage: store ? `url(${store.image_url})` : "none",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="container mx-auto px-4 text-center flex items-center justify-center">
          {store ? (
            <NeonGradientCard className="max-w-sm items-center justify-center text-center">
              <span className="pointer-events-none z-10 h-full whitespace-pre-wrap bg-gradient-to-br from-[#ff2975] from-35% to-[#00FFF1] bg-clip-text text-center text-6xl font-bold leading-none tracking-tighter text-transparent dark:drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)]">
                {store.name}
              </span>
              <div className="mt-5 text-lg text-violet-600 font-bold">
                Staff: {assignedStaff ? assignedStaff.name : "Not Assigned"}
              </div>
            </NeonGradientCard>
          ) : (
            <p className="text-white">Loading store details...</p>
          )}
        </div>
        <Button
          onClick={() => navigate("/stores")}
          className="ml-5 p-2 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 "
        >
          <ArrowLeft className="mr-0.5" />
          Back
        </Button>

        {staff &&
          (staff?.role === "Retail Manager" || staff?.role === "CEO") && (
            <Button
              onClick={createProposal}
              className="ml-5 p-2 bg-gradient-to-r from-red-500 to-red-700 hover:from-red-700 hover:to-red-500 "
            >
              <ArrowLeft className="mr-0.5" />
              Delete Store
            </Button>
          )}

        {staff &&
          (staff?.role === "Retail Manager" || staff?.role === "CEO") && (
            <Button
              onClick={() => setIsDialogOpen(true)}
              className="ml-5 p-2 bg-gradient-to-r from-teal-500 to-teal-700 hover:from-teal-700 hover:to-teal-500 "
            >
              Update Store
            </Button>
          )}

        {staff &&
          (staff?.role === "Retail Manager" || staff?.role === "CEO") && (
            <Button
              onClick={() => {
                fetchStaffList();
                setIsAssignDialogOpen(true);
              }}
              className="ml-5 p-2 bg-gradient-to-r from-cyan-500 to-cyan-700 hover:from-cyan-700 hover:to-cyan-500 "
            >
              Assign Staff
            </Button>
          )}
      </section>

      <section className="py-12 bg-black">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-2xl font-semibold text-white mb-4">Souvenir</h2>
            {(staff?.role == "Retail Manager" || staff?.role === "CEO") && (
              <div className="items-center gap-2 w-full md:w-auto mb-4">
                <Button
                  className="bg-green-400 hover:bg-green-600 hover:text-blue-100"
                  onClick={() => navigate(`/create-souvenir/${storeId}`)}
                >
                  Add Souvenir
                </Button>
              </div>
            )}
          </div>

          {souvenirs.length === 0 ? (
            <p className="text-gray-400">No souvenirs available.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {souvenirs.map((souvenir) => (
                <div
                  key={souvenir.id}
                  className="bg-gray-900 p-4 rounded-lg border border-purple-800 shadow-md flex flex-col h-full"
                >
                  <img
                    src={souvenir.image_url}
                    alt={souvenir.name}
                    className="w-full h-32 object-cover rounded-lg mb-4"
                  />

                  <div className="flex-grow">
                    <h3 className="text-lg font-bold text-white">
                      {souvenir.name}
                    </h3>
                    <p className="text-sm text-gray-400">
                      Price: ${parseFloat(souvenir.price.toString()).toFixed(2)}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      Stock: {souvenir.stock}
                    </p>
                    <p className="text-sm text-gray-400 mt-1">
                      {souvenir.description}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-col gap-3">
                    {customer && (
                      <Button
                        className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500"
                        onClick={() => {
                          setSouvenirName(souvenir.name);
                          setPrice(souvenir.price.toString());
                          setStock(souvenir.stock.toString());
                          setDescription(souvenir.description);
                          setImagePreview(souvenir.image_url);
                          setSouvenirId(souvenir.id);
                          setIsCheckoutDialogOpen(true);
                        }}
                      >
                        Checkout
                      </Button>
                    )}
                    {staff &&
                      (staff?.role === "Retail Manager" ||
                        staff?.role === "CEO") && (
                        <Button
                          className="w-full bg-gradient-to-r from-green-500 to-green-800 hover:from-green-800 hover:to-green-500"
                          onClick={() => {
                            setSouvenirName(souvenir.name);
                            setPrice(souvenir.price.toString());
                            setStock(souvenir.stock.toString());
                            setDescription(souvenir.description);
                            setImagePreview(souvenir.image_url);
                            setSouvenirId(souvenir.id);
                            setIsUpdateOpen(true);
                            setSouvenirId(souvenir.id);
                          }}
                        >
                          Update Souvenir
                        </Button>
                      )}
                    {staff &&
                      (staff?.role === "Retail Manager" ||
                        staff?.role === "CEO") && (
                        <Button
                          className="w-full bg-gradient-to-r from-red-500 to-red-800 hover:from-red-800 hover:to-red-500"
                          onClick={() => deleteSouvenir(souvenir.id)}
                        >
                          Delete Souvenir
                        </Button>
                      )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <footer className="bg-black text-gray-400 py-12 text-center">
        <p>
          © {new Date().getFullYear()} VorteKia Theme Park. All rights reserved.
        </p>
      </footer>

      {isUpdateOpen && (
        <Dialog open={isUpdateOpen} onOpenChange={setIsUpdateOpen}>
          <DialogContent className="bg-black border border-purple-800 shadow-lg">
            <DialogHeader className="flex-row justify-between items-center">
              <DialogTitle className="text-lg font-bold  text-white">
                Update Souvenir {souvenirId}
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
              placeholder="Enter souvenir name"
              value={souvenirName}
              onChange={(e) => setSouvenirName(e.target.value)}
              className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
            />

            <Input
              type="number"
              placeholder="Enter souvenir price"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
            />

            <Input
              type="number"
              placeholder="Enter stock quantity"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
            />

            <textarea
              placeholder="Enter description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 h-28 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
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
                onClick={updateSouvenir}
                className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 rounded-md shadow-md"
                disabled={loading}
              >
                Update Souvenir
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {isDialogOpen && (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="bg-black border border-purple-800 shadow-lg">
            <DialogHeader className="flex-row justify-between items-center">
              <DialogTitle className="text-lg font-bold  text-white">
                Update Store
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

            <Input
              type="text"
              placeholder="Enter store name"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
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
                onClick={updateStore}
                className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 rounded-md shadow-md"
                disabled={loading}
              >
                Update Store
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
                Assign Staff to Store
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

      {isCheckoutDialogOpen && (
        <Dialog
          open={isCheckoutDialogOpen}
          onOpenChange={setIsCheckoutDialogOpen}
        >
          <DialogContent className="bg-black border border-purple-800 shadow-lg">
            <DialogHeader className="flex-row justify-between items-center">
              <DialogTitle className="text-lg font-bold text-white">
                Quantity
              </DialogTitle>
              <Button
                variant="ghost"
                size="icon"
                className="text-gray-400"
                onClick={() => setIsCheckoutDialogOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </DialogHeader>

            <Input
              type="number"
              placeholder="Enter souvenir amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
            />

            <DialogFooter>
              <Button
                onClick={checkout}
                className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 rounded-md shadow-md"
                disabled={loading}
              >
                Checkout
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      <ToastContainer />
    </div>
  );
}
