import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import { invoke } from "@tauri-apps/api/core";
import { showToast } from "@/components/utility/toastifyUtil";
import Navbar from "@/components/navbars/navbar";
import { Button } from "@/components/ui/button";
import { NeonGradientCard } from "@/components/magicui/neon-gradient-card";
import { ArrowLeft, Search, X } from "lucide-react";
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

export default function RestaurantDetailPage() {
  const { restaurantId } = useParams();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [menu, setMenu] = useState<Menu[]>([]);
  const { staff, customer } = useAuth();
  const navigate = useNavigate();

  const [isUpdateOpen, setIsUpdateOpen] = useState(false);
  const [restaurantName, setRestaurantName] = useState<string>("");
  const [openingTime, setOpeningTime] = useState<string>("");
  const [closingTime, setClosingTime] = useState<string>("");
  const [cuisineType, setCuisineType] = useState<string>("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const [menuId, setMenuId] = useState<string>("");
  const [price, setPrice] = useState<string>("");
  const [isCheckoutDialogOpen, setIsCheckoutDialogOpen] = useState(false);
  const [amount, setAmount] = useState<string>("");

  const [assignedWaiter, setAssignedWaiter] = useState<Staff | null>(null);
  const [assignedChef, setAssignedChef] = useState<Staff | null>(null);

  useEffect(() => {
    if (!restaurantId) {
      showToast("Restaurant ID is missing", "error");
      return;
    }

    fetchRestaurantById(restaurantId);
    fetchMenu(restaurantId);
  }, [restaurantId]);

  async function fetchStaff(id: string, role: string) {
    try {
      const response = await invoke<ApiResponse<Staff>>("get_staff_by_id", {
        payload: { id },
      });
      if (response.status === "error") {
        showToast(response.message || "Failed to fetch staff", "error");
      } else {
        if (role === "Waiter") {
          setAssignedWaiter(response.data!);
        } else if (role === "Chef") {
          setAssignedChef(response.data!);
        }
      }
    } catch (error) {
      console.error("Error fetching staff:", error);
      showToast("Error fetching staff", "error");
    }
  }

  async function fetchRestaurantById(id: string) {
    try {
      const response = await invoke<ApiResponse<Restaurant>>(
        "get_restaurant_by_id",
        {
          payload: { id },
        }
      );
      if (response.status === "error") {
        showToast(response.message || "Failed to fetch restaurant", "error");
      } else {
        setRestaurant(response.data!);
        setRestaurantName(response.data!.name);
        setOpeningTime(response.data!.opening_time.substring(0, 5));
        setClosingTime(response.data!.closing_time.substring(0, 5));
        setCuisineType(response.data!.cuisine_type);
        setImagePreview(response.data!.image_url);
        fetchStaff(response.data!.chef_id, "Chef");
        fetchStaff(response.data!.waiter_id, "Waiter");
      }
    } catch (error) {
      console.error("Error fetching restaurant:", error);
      showToast("Error fetching restaurant", "error");
    }
  }

  async function fetchMenu(restaurantId: string) {
    try {
      const response = await invoke<ApiResponse<Menu[]>>(
        "get_all_menu_by_restaurant",
        {
          payload: { restaurant_id: restaurantId },
        }
      );
      if (response.status === "error") {
        showToast(response.message || "Failed to fetch menu", "error");
      } else {
        setMenu(response.data!);
      }
    } catch (error) {
      console.error("Error fetching menu:", error);
      showToast("Error fetching menu", "error");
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

  async function updateRestaurant() {
    setLoading(true);
    if (!restaurantName || !openingTime || !closingTime || !cuisineType) {
      showToast("All fields must be filled", "error");
      return;
    }
    let image_url;
    if (!imageFile) {
      image_url = await saveImage(imageFile!);
    } else {
      image_url = restaurant!.image_url;
    }

    try {
      const response = await invoke<ApiResponse<Store>>("update_restaurant", {
        payload: {
          id: restaurantId,
          name: restaurantName,
          image_url,
          opening_time: openingTime + ":00",
          closing_time: closingTime + ":00",
          cuisine_type: cuisineType,
          status: restaurant!.status,
          chef_id: restaurant!.chef_id,
          waiter_id: restaurant!.waiter_id,
        },
      });
      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        showToast("Restaurant updated successfully", "success");
        fetchRestaurantById(restaurantId!);
        setIsUpdateOpen(false);
      }
    } catch (error) {
      console.error("Error updating restaurant:", error);
    }
    setLoading(false);
  }

  async function deleteRestaurant() {
    try {
      const response = await invoke<ApiResponse<Proposal>>(
        "delete_restaurant_by_id",
        {
          payload: {
            id: restaurant!.id,
          },
        }
      );

      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        showToast("Restaurant deleted successfully", "success");
        navigate("/restaurants");
      }
    } catch (error) {
      showToast("Failed to create proposal", "error");
    }
  }

  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [chefList, setChefList] = useState<Staff[]>([]);
  const [waiterList, setWaiterList] = useState<Staff[]>([]);
  const [selectedChefId, setSelectedChefId] = useState<string>("");
  const [selectedWaiterId, setSelectedWaiterId] = useState<string>("");

  async function fetchStaffList() {
    try {
      setSelectedChefId(restaurant?.chef_id || "");
      setSelectedWaiterId(restaurant?.waiter_id || "");
      const response = await invoke<ApiResponse<Staff[]>>(
        "get_all_staff_by_role",
        { payload: { role: "Chef" } }
      );

      if (response.status === "error") {
        showToast(response.message || "Failed to fetch chef", "error");
      } else {
        const allChef = response.data!;

        const availableChef: Staff[] = [];

        for (const staff of allChef) {
          const restaurantResponse = await invoke<
            ApiResponse<Restaurant | null>
          >("get_restaurant_by_chefid", { payload: { staff_id: staff.id } });
          if (!restaurantResponse.data) {
            availableChef.push(staff);
          } else if (staff.id === restaurant?.chef_id) {
            availableChef.push(staff);
          }
        }
        setChefList(availableChef);
      }

      const response2 = await invoke<ApiResponse<Staff[]>>(
        "get_all_staff_by_role",
        { payload: { role: "Waiter" } }
      );

      if (response2.status === "error") {
        showToast(response2.message || "Failed to fetch waiter", "error");
      } else {
        const allWaiter = response2.data!;

        const availableWaiter: Staff[] = [];

        for (const staff of allWaiter) {
          const restaurantResponse = await invoke<
            ApiResponse<Restaurant | null>
          >("get_restaurant_by_waiterid", { payload: { staff_id: staff.id } });
          if (!restaurantResponse.data) {
            availableWaiter.push(staff);
          } else if (staff.id === restaurant?.waiter_id) {
            availableWaiter.push(staff);
          }
        }
        setWaiterList(availableWaiter);
      }
    } catch (error) {
      console.error("Error fetching staff:", error);
      showToast("Error fetching staff", "error");
    }
  }

  async function assignStaff() {
    setLoading(true);
    if (!selectedChefId || !selectedWaiterId) {
      showToast("Please select a staff member", "error");
      return;
    }
    try {
      const response = await invoke<ApiResponse<Restaurant>>(
        "update_restaurant",
        {
          payload: {
            id: restaurant!.id,
            name: restaurant!.name,
            image_url: restaurant!.image_url,
            opening_time: restaurant!.opening_time.substring(0, 5) + ":00",
            closing_time: restaurant!.closing_time.substring(0, 5) + ":00",
            cuisine_type: restaurant!.cuisine_type,
            status: restaurant!.status,
            chef_id: selectedChefId,
            waiter_id: selectedWaiterId,
          },
        }
      );

      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        console.log(response);
        showToast("Staff assigned successfully", "success");
        setIsAssignDialogOpen(false);
        fetchRestaurantById(restaurantId!);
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

    await invoke("create_transaction", {
      payload: {
        customer_id: customer!.id,
        transaction_type: "Restaurant",
        place_id: restaurant?.id,
        item_id: menuId,
        quantity: Number(amount),
        revenue: Number(amount) * Number(price),
        status: "Pending",
      },
    });

    showToast("Transaction completed successfully", "success");
    customer!.balance =
      parseInt(customer!.balance.toString()) -
      parseInt((Number(price) * Number(amount)).toString());
    setIsCheckoutDialogOpen(false);

    setLoading(false);
  }

  const [searchTerm, setSearchTerm] = useState("");
  const filteredMenu = menu.filter((menu) => {
    const matchesSearch = menu.name
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    return matchesSearch;
  });

  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar />

      <section
        className="relative pt-80 pb-4 text-white"
        style={{
          backgroundImage: restaurant ? `url(${restaurant.image_url})` : "none",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="container mx-auto px-4 text-center flex items-center justify-center">
          {restaurant ? (
            <NeonGradientCard className="max-w-sm items-center justify-center text-center">
              <span className="pointer-events-none z-10 h-full whitespace-pre-wrap bg-gradient-to-br from-[#ff2975] from-35% to-[#00FFF1] bg-clip-text text-center text-6xl font-bold leading-none tracking-tighter text-transparent dark:drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)]">
                {restaurant.name}
              </span>
              <div className="mt-5 text-lg text-violet-600 font-bold">
                Waiter: {assignedWaiter ? assignedWaiter.name : "Not Assigned"}
              </div>
              <div className="text-lg text-indigo-600 font-bold">
                Chef: {assignedChef ? assignedChef.name : "Not Assigned"}
              </div>
            </NeonGradientCard>
          ) : (
            <p className="text-white">Loading restaurant details...</p>
          )}
        </div>

        <Button
          onClick={() => navigate("/restaurants")}
          className="ml-5 p-2 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 "
        >
          <ArrowLeft className="mr-0.5" />
          Back
        </Button>

        {staff && staff!.role === "F&B Supervisor" && (
          <Button
            onClick={deleteRestaurant}
            className="ml-5 p-2 bg-gradient-to-r from-red-500 to-red-700 hover:from-red-700 hover:to-red-500 "
          >
            Delete Restaurant
          </Button>
        )}

        {staff && staff!.role === "F&B Supervisor" && (
          <Button
            onClick={() => setIsUpdateOpen(true)}
            className="ml-5 p-2 bg-gradient-to-r from-teal-500 to-teal-700 hover:from-teal-700 hover:to-teal-500 "
          >
            Update Restaurant
          </Button>
        )}

        {staff && staff!.role === "F&B Supervisor" && (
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
            <h2 className="text-2xl font-semibold text-white mb-4">Menu</h2>
            <div className="flex items-center gap-2 w-full md:w-auto mb-4">
              {staff?.role == "F&B Supervisor" && (
                <div>
                  <Button
                    className="bg-green-400 hover:bg-green-600 hover:text-blue-100"
                    onClick={() => navigate(`/create-menu/${restaurantId}`)}
                  >
                    Add Menu
                  </Button>
                </div>
              )}

              <div className="relative w-full md:w-96">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search restaurants..."
                  className="pl-10 bg-gray-900 border-gray-700 text-white"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </div>
          {filteredMenu.length === 0 ? (
            <p className="text-gray-400">No menu items available.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredMenu.map((item) => (
                <div
                  key={item.id}
                  className="bg-gray-900 p-4 rounded-lg border border-purple-800 shadow-md"
                >
                  <img
                    src={item.image_url}
                    alt={item.name}
                    className="w-full h-32 object-cover rounded-lg mb-4"
                  />
                  <h3 className="text-lg font-bold text-white">{item.name}</h3>
                  <p className="text-sm text-gray-400">
                    Price: ${parseFloat(item.price.toString()).toFixed(2)}
                  </p>
                  {customer && (
                    <Button
                      className="mt-4 w-full bg-gradient-to-r from-purple-500 to-blue-500"
                      onClick={() => {
                        setMenuId(item.id);
                        setPrice(item.price.toString());
                        setIsCheckoutDialogOpen(true);
                      }}
                    >
                      Order
                    </Button>
                  )}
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
                Update Restaurant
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
              placeholder="Enter restaurant name"
              value={restaurantName}
              onChange={(e) => setRestaurantName(e.target.value)}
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
              type="text"
              placeholder="Cuisine Type"
              value={cuisineType}
              onChange={(e) => setCuisineType(e.target.value)}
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
                className="w-50 h-32 object-cover rounded-lg self-center"
              />
            )}

            <DialogFooter>
              <Button
                onClick={updateRestaurant}
                className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 rounded-md shadow-md"
                disabled={loading}
              >
                Update Restaurant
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
                Assign Chef & Waiter to Restaurant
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

            <h1 className="text-white">Chef</h1>

            <Select value={selectedChefId} onValueChange={setSelectedChefId}>
              <SelectTrigger className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500">
                {selectedChefId
                  ? chefList.find((chef) => chef.id === selectedChefId)?.name ||
                    selectedChefId
                  : "Select a chef member"}
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border border-purple-800 text-white">
                <SelectItem key={"None"} value={"None"}>
                  None
                </SelectItem>
                {chefList.map((chef) => (
                  <SelectItem key={chef.id} value={chef.id}>
                    {chef.id} - {chef.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <h1 className="text-white">Waiter</h1>
            <Select
              value={selectedWaiterId}
              onValueChange={setSelectedWaiterId}
            >
              <SelectTrigger className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500">
                {selectedWaiterId
                  ? waiterList.find((waiter) => waiter.id === selectedWaiterId)
                      ?.name || selectedWaiterId
                  : "Select a waiter member"}
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border border-purple-800 text-white">
                <SelectItem key={"None"} value={"None"}>
                  None
                </SelectItem>
                {waiterList.map((waiter) => (
                  <SelectItem key={waiter.id} value={waiter.id}>
                    {waiter.id} - {waiter.name}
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
              placeholder="Enter menu amount"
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
