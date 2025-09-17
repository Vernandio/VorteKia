import { useEffect, useState } from "react";
import Navbar from "@/components/navbars/navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth";
import { showToast } from "@/components/utility/toastifyUtil";
import { useNavigate } from "react-router";
import { invoke } from "@tauri-apps/api/core";
import { ArrowLeft } from "lucide-react";
import { ToastContainer } from "react-toastify";

export default function CreateStorePage() {
  const [storeName, setStoreName] = useState<string>("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [openingTime, setOpeningTime] = useState<string>("");
  const [closingTime, setClosingTime] = useState<string>("");

  let navigate = useNavigate();
  const { staff } = useAuth();

  useEffect(() => {
    if (staff?.role !== "Retail Manager") {
      showToast("You do not have permission to create stores", "error");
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
      console.error("Image upload failed:", error);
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

  async function createStore() {
    setLoading(true);
    if (!storeName || !imageFile) {
      showToast("All fields must be filled", "error");
      return;
    }

    let image_url = await saveImage(imageFile);
    if (!image_url) return;

    try {
      const response = await invoke<ApiResponse<Store>>("create_store", {
        payload: {
          name: storeName,
          staff_id: "None",
          image_url,
          opening_time: openingTime + ":00",
          closing_time: closingTime + ":00",
          status: "Waiting for approval",
        },
      });

      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        setLoading(false);
        await createProposal(response.data!.id);
        resetForm();
        navigate("/stores");
      }
    } catch (error) {
      console.error("Unexpected error:", error);
      showToast("Failed to create store", "error");
    }
  }

  function resetForm() {
    setStoreName("");
    setImageFile(null);
    setImagePreview("");
    setOpeningTime("");
    setClosingTime("");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-black">
      <Navbar />
      <div className="w-full max-w-md bg-black p-6 rounded-lg shadow-lg border border-purple-800">
        <div className="mb-6 text-center lg:text-left">
          <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-cyan-400">
            Register New Store
          </h1>
          <p className="text-gray-400">
            Enter details to create a store profile
          </p>
        </div>

        <div className="mt-4 flex flex-col gap-4">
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

          <Button
            onClick={createStore}
            className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 rounded-md shadow-md"
            disabled={loading}
          >
            {loading ? "Creating..." : "Create Store"}
          </Button>

          <Button
            onClick={() => navigate("/stores")}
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
