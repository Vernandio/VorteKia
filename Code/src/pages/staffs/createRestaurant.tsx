import { useState, useEffect } from "react";
import Navbar from "@/components/navbars/navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth";
import { showToast } from "@/components/utility/toastifyUtil";
import { useNavigate } from "react-router";
import { invoke } from "@tauri-apps/api/core";
import { ArrowLeft } from "lucide-react";
import { ToastContainer } from "react-toastify";

export default function CreateRestaurantPage() {
  const [restaurantName, setRestaurantName] = useState<string>("");
  const [openingTime, setOpeningTime] = useState<string>("");
  const [closingTime, setClosingTime] = useState<string>("");
  const [cuisineType, setCuisineType] = useState<string>("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [loading, setLoading] = useState(false);

  let navigate = useNavigate();
  const { staff } = useAuth();

  useEffect(() => {
    if (staff?.role != "F&B Supervisor") {
      showToast("You do not have permission to create restaurants", "error");
      navigate("/");
    }
  }, []);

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
      showToast("Failed to upload image", "error");
      return null;
    }
  }

  async function createProposal(id: string) {
    setLoading(true);
    try {
      const response = await invoke<ApiResponse<Proposal>>("create_proposal", {
        payload: {
          type: id,
          status: "Pending",
          reason: "",
        },
      });

      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        setLoading(false);
        resetForm();
      }
    } catch (error) {
      showToast("Failed to create proposal", "error");
    }
  }

  async function createRestaurant() {
    setLoading(true);
    if (
      !restaurantName ||
      !openingTime ||
      !closingTime ||
      !cuisineType ||
      !imageFile
    ) {
      showToast("All fields must be filled", "error");
      return;
    }

    let image_url = await saveImage(imageFile);
    if (!image_url) return;

    try {
      const response = await invoke<ApiResponse<Restaurant>>(
        "create_restaurant",
        {
          payload: {
            name: restaurantName,
            image_url,
            opening_time: openingTime + ":00",
            closing_time: closingTime + ":00",
            cuisine_type: cuisineType,
            status: "Waiting for approval",
            chef_id: "None",
            waiter_id: "None",
          },
        }
      );

      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        setLoading(false);
        await createProposal(response.data!.id);
        resetForm();
        navigate("/restaurants");
      }
    } catch (error) {
      showToast("Failed to create restaurant", "error");
    }
  }

  function resetForm() {
    setRestaurantName("");
    setImageFile(null);
    setImagePreview("");
    setOpeningTime("");
    setClosingTime("");
    setCuisineType("");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-black">
      <Navbar />
      <div className="w-full max-w-md bg-black p-6 rounded-lg shadow-lg border border-purple-800">
        <div className="mb-6 text-center lg:text-left">
          <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-cyan-400">
            Register New Restaurant
          </h1>
          <p className="text-gray-400">
            Enter details to create a restaurant profile
          </p>
        </div>

        <div className="mt-4 flex flex-col gap-4">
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

          <Button
            onClick={createRestaurant}
            className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 rounded-md shadow-md"
            disabled={loading}
          >
            {loading ? "Creating..." : "Create Restaurant"}
          </Button>

          <Button
            onClick={() => navigate("/restaurants")}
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
