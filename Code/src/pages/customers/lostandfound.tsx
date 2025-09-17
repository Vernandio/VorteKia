import { useEffect, useState } from "react";
import Navbar from "@/components/navbars/navbar";
import { Button } from "@/components/ui/button";
import { showToast } from "@/components/utility/toastifyUtil";
import { invoke } from "@tauri-apps/api/core";
import { Loader, X } from "lucide-react";
import { ToastContainer } from "react-toastify";
import { useAuth } from "@/context/auth";
import { useNavigate } from "react-router";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export default function LostAndFoundPage() {
  const [items, setItems] = useState<LostAndFoundItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const { staff } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchLostAndFoundItems();
  }, []);

  async function fetchLostAndFoundItems() {
    setLoading(true);
    try {
      const response = await invoke<ApiResponse<LostAndFoundItem[]>>(
        "get_all_lost_and_found_items"
      );

      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        setItems(response.data!);
      }
    } catch (error) {
      console.error("Failed to fetch lost and found items:", error);
      showToast("Error fetching items", "error");
    }
    setLoading(false);
  }

  async function createNotification(owner_id: string) {
    try {
      const response = await invoke<ApiResponse<any>>("create_notification", {
        payload: {
          user_id: owner_id,
          text: "Your item has been found!",
        },
      });
      if (response.status === "error") {
        showToast(response.message || "Error creating notification", "error");
      } else {
        showToast("Notification sent successfully", "success");
      }
    } catch (error) {
      showToast("Error creating notification", "error");
      console.error(error);
    }
  }

  async function markItemAsDone(item_id: string) {
    try {
      const response = await invoke<ApiResponse<LostAndFoundItem>>(
        "update_lost_and_found_item_status",
        {
          payload: {
            item_id,
            status: "Done",
          },
        }
      );

      if (response.status === "error") {
        showToast("Failed to update status", "error");
      } else {
        showToast("Item marked as done!", "success");
        fetchLostAndFoundItems();
      }
    } catch (error) {
      console.error("Failed to update item status:", error);
      showToast("Error updating status", "error");
    }
  }

  const [isUpdateOpen, setIsUpdateOpen] = useState(false);

  const [item_id, setItemId] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState("");
  const [color, setColor] = useState("");
  const [status, setStatus] = useState("Missing");
  const [lastSeen, setLastSeen] = useState("");
  const [foundLocation, setFoundLocation] = useState("");
  const [founderId, setFounderId] = useState("");
  const [ownerId, setOwnerId] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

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

  async function updateItem() {
    setLoading(true);

    let image_url;
    if (!imageFile) {
      image_url = await saveImage(imageFile!);
    } else {
      image_url = imagePreview;
    }

    try {
      const response = await invoke<ApiResponse<LostAndFoundItem>>(
        "update_lost_and_found_item",
        {
          payload: {
            id: item_id,
            image_url,
            name: name,
            type: type,
            color: color,
            last_seen: status === "Missing" ? lastSeen : foundLocation,
            founder_id: status === "Found" ? founderId : "",
            owner_id: status === "Missing" ? ownerId : "",
          },
        }
      );
      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        showToast("Item updated successfully", "success");
        fetchLostAndFoundItems();
        setItemId("");
        setIsUpdateOpen(false);
      }
    } catch (error) {
      console.error("Error updating Item:", error);
    }
    setLoading(false);
  }

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-purple-800 via-black to-gray-900 text-white">
      <Navbar />
      <div className="container mx-auto px-6 py-8">
        <div className="flex flex-row mt-10 items-center justify-between">
          <h1 className="text-4xl font-extrabold text-center bg-clip-text text-transparent bg-gradient-to-r from-yellow-300 to-cyan-300">
            Lost and Found
          </h1>

          {staff?.role === "Lost and Found Staff" && (
            <Button
              className="bg-pink-500 hover:bg-pink-600 text-white font-semibold px-4 py-2 rounded-lg shadow-lg transform hover:scale-105"
              onClick={() => navigate(`/create-lost-and-found`)}
            >
              Add Item
            </Button>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center items-center mt-10">
            <Loader className="animate-spin w-10 h-10 text-white" />
            <p className="ml-2 text-xl">Loading the mystery items...</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mt-6">
            {items.length > 0 ? (
              items.map((item) => (
                <div
                  key={item.item_id}
                  className="bg-gray-800 rounded-lg shadow-lg p-4 text-center transition-transform transform hover:scale-105 hover:shadow-2xl"
                >
                  <div className="relative">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-full h-40 object-cover rounded-md cursor-pointer border-2 border-pink-300"
                        onClick={() => setSelectedImage(item.image_url)}
                      />
                    ) : (
                      <div className="w-full h-40 bg-gray-700 flex items-center justify-center rounded-md border-2 border-pink-300">
                        No Image
                      </div>
                    )}
                  </div>

                  <h2 className="text-xl font-bold mt-3 text-pink-300">
                    {item.name}
                  </h2>
                  <p className="text-sm text-gray-400">
                    Type: {item.type} | Color: {item.color}
                  </p>
                  <p className="text-sm text-gray-500">
                    Last Seen: {item.last_seen || "N/A"}
                  </p>

                  <div className="mt-3">
                    <span
                      className={`px-3 py-1 text-sm font-semibold rounded-full ${
                        item.status === "Done"
                          ? "bg-green-500 text-white"
                          : "bg-orange-500 text-white"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  {staff?.role === "Lost and Found Staff" &&
                    item.status !== "Done" && (
                      <Button
                        className="mt-3 bg-blue-500 hover:bg-blue-700 text-white px-4 py-2 rounded-md shadow-md w-full"
                        onClick={() => {
                          {item.status === "Missing" && createNotification(item.owner_id)}
                          markItemAsDone(item.item_id);
                        }}
                      >
                        Mark as Done
                      </Button>
                    )}

                  {staff?.role === "Lost and Found Staff" &&
                    item.status !== "Done" && (
                      <Button
                        className="mt-3 bg-green-500 hover:bg-green-700 text-white px-4 py-2 rounded-md shadow-md w-full"
                        onClick={() => {
                          setItemId(item.item_id);
                          setName(item.name);
                          setType(item.type);
                          setColor(item.color);
                          setStatus(item.status);
                          setLastSeen(item.last_seen);
                          setFoundLocation(item.last_seen);
                          setFounderId(item.founder_id);
                          setOwnerId(item.owner_id);
                          setImagePreview(item.image_url);
                          setIsUpdateOpen(true);
                        }}
                      >
                        Update Item
                      </Button>
                    )}
                </div>
              ))
            ) : (
              <p className="text-center col-span-full text-gray-400 text-lg">
                No lost and found items available.
              </p>
            )}
          </div>
        )}
      </div>

      {selectedImage && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-80 z-50">
          <div className="relative">
            <button
              className="absolute top-4 right-4 text-white p-2"
              onClick={() => setSelectedImage(null)}
            >
              <X className="w-8 h-8" />
            </button>
            <img
              src={selectedImage}
              alt="Enlarged"
              className="max-w-[90vw] max-h-[80vh] rounded-lg border-4 border-pink-300"
            />
          </div>
        </div>
      )}

      {isUpdateOpen && (
        <Dialog open={isUpdateOpen} onOpenChange={setIsUpdateOpen}>
          <DialogContent className="bg-black border border-purple-800 shadow-lg">
            <DialogHeader className="flex-row justify-between items-center">
              <DialogTitle className="text-lg font-bold  text-white">
                Update Item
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
              placeholder="Item Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-1.5 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
            />
            <Input
              type="text"
              placeholder="Type"
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full p-1.5 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
            />
            <Input
              type="text"
              placeholder="Color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="w-full p-1.5 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
            />

            {status === "Found" ? (
              <>
                <Input
                  type="text"
                  placeholder="Found Location"
                  value={foundLocation}
                  onChange={(e) => setFoundLocation(e.target.value)}
                  className="w-full p-1.5 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
                />
                <Input
                  type="text"
                  placeholder="Finder ID"
                  value={founderId}
                  onChange={(e) => setFounderId(e.target.value)}
                  className="w-full p-1.5 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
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
              </>
            ) : (
              <>
                <Input
                  type="text"
                  placeholder="Last Seen Location"
                  value={lastSeen}
                  onChange={(e) => setLastSeen(e.target.value)}
                  className="w-full p-1.5 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
                />
                <Input
                  type="text"
                  placeholder="Owner ID"
                  value={ownerId}
                  onChange={(e) => setOwnerId(e.target.value)}
                  className="w-full p-1.5 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
                />
              </>
            )}

            <DialogFooter>
              <Button
                onClick={updateItem}
                className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 rounded-md shadow-md"
                disabled={loading}
              >
                Update Item
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      <ToastContainer />
    </div>
  );
}
