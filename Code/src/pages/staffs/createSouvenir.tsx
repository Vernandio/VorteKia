import { useEffect, useState } from "react";
import Navbar from "@/components/navbars/navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth";
import { showToast } from "@/components/utility/toastifyUtil";
import { useNavigate, useParams } from "react-router";
import { invoke } from "@tauri-apps/api/core";
import { ArrowLeft } from "lucide-react";
import { ToastContainer } from "react-toastify";

export default function CreateSouvenirPage() {
  const { storeId } = useParams();
  const [souvenirName, setSouvenirName] = useState<string>("");
  const [price, setPrice] = useState<string>("");
  const [stock, setStock] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [loading, setLoading] = useState(false);

  let navigate = useNavigate();
  const { staff } = useAuth();

  useEffect(() => {
    if (staff?.role !== "Retail Manager") {
      showToast("You do not have permission to create souvenirs", "error");
      navigate(`/`);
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

  async function createSouvenir() {
    setLoading(true);
    if (
      !storeId ||
      !souvenirName ||
      !price ||
      !stock ||
      !description ||
      !imageFile
    ) {
      showToast("All fields must be filled", "error");
      return;
    }

    let image_url = await saveImage(imageFile);
    if (!image_url) return;

    try {
      const response = await invoke<ApiResponse<Souvenir>>("create_souvenir", {
        payload: {
          store_id: storeId,
          name: souvenirName,
          price: parseFloat(price),
          stock: parseInt(stock),
          description,
          image_url,
        },
      });

      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        setLoading(false);
        resetForm();
        navigate(`/store/${storeId}`);
      }
    } catch (error) {
      console.error("Unexpected error:", error);
      showToast("Failed to create souvenir", "error");
    }
  }

  function resetForm() {
    setSouvenirName("");
    setPrice("");
    setStock("");
    setDescription("");
    setImageFile(null);
    setImagePreview("");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-black">
      <Navbar />
      <div className="w-full max-w-md bg-black p-6 rounded-lg shadow-lg border border-purple-800">
        <div className="mb-6 text-center lg:text-left">
          <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-cyan-400">
            Add New Souvenir
          </h1>
          <p className="text-gray-400">
            Enter details to create a souvenir item
          </p>
        </div>

        <div className="mt-4 flex flex-col gap-4">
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

          <Button
            onClick={createSouvenir}
            className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 rounded-md shadow-md"
            disabled={loading}
          >
            {loading ? "Creating..." : "Create Souvenir"}
          </Button>

          <Button
            onClick={() => navigate(`/store/${storeId}`)}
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
