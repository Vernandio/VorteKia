import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Navbar from "@/components/navbars/navbar";
import { useAuth } from "@/context/auth";
import { useNavigate } from "react-router";
import { showToast } from "@/components/utility/toastifyUtil";
import { ToastContainer } from "react-toastify";
import { ArrowLeft } from "lucide-react";

function CreateLostAndFoundItemPage() {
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
  const [loading, setLoading] = useState(false);

  const { staff } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (staff?.role !== "Lost and Found Staff") {
      showToast(
        "You do not have permission to create lost and found items",
        "error"
      );
      navigate("/lostandfound");
    }
  }, []);

  async function uploadImage(image: File): Promise<string | null> {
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
      const uploadedImage = await response.json();
      return uploadedImage.url;
    } catch (error) {
      showToast("Failed to upload image", "error");
      return null;
    }
  }

  async function createLostAndFoundItem() {
    setLoading(true);
    if (
      !name ||
      !type ||
      !color ||
      (status === "Found" && (!foundLocation || !founderId || !imageFile)) ||
      (status === "Missing" && (!lastSeen || !ownerId))
    ) {
      showToast("All required fields must be filled!", "error");
      return;
    }

    let finalImageUrl: string | null = "";
    if (status === "Found" && imageFile) {
      finalImageUrl = await uploadImage(imageFile);
      if (!finalImageUrl) return;
    }

    try {
      const response = await invoke<ApiResponse<LostAndFoundItem>>(
        "create_lost_and_found_item",
        {
          payload: {
            name,
            type,
            color,
            status,
            image_url: finalImageUrl,
            founder_id: status === "Found" ? founderId : "",
            last_seen: status === "Missing" ? lastSeen : foundLocation,
            owner_id: status === "Missing" ? ownerId : "",
          },
        }
      );

      if (response.status === "error") {
        showToast("Error creating item: " + response.message, "error");
      } else {
        setLoading(false);
        showToast("Item created successfully!", "success");
        navigate("/lostandfound");
      }
    } catch (error) {
      showToast("Unexpected error occurred", "error");
      console.log(error);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-black">
      <Navbar />
      <div className="w-full max-w-md bg-black p-6 rounded-lg shadow-lg border border-[#4B0082]">
        <div className="mb-6 text-center">
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-cyan-400">
            Report Lost or Found Item
          </h1>
          <p className="text-gray-400">
            Fill in the details to report an item.
          </p>
        </div>

        <div className="mt-4 flex flex-col gap-4 text-white">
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

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="text-sm w-full p-1.5 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
          >
            <option value="Missing">Missing</option>
            <option value="Found">Found</option>
          </select>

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

          <Button
            onClick={createLostAndFoundItem}
            className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 rounded-md shadow-md"
            disabled={loading}
          >
            {loading ? "Loading..." : "Add Item"}
          </Button>

          <Button
            onClick={() => navigate("/lostandfound")}
            className="bg-transparent mr-auto p-0 hover:bg-transparent hover:underline"
          >
            <ArrowLeft />
            Go Back
          </Button>
        </div>
      </div>
      <ToastContainer />
    </div>
  );
}

export default CreateLostAndFoundItemPage;
