import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Navbar from "@/components/navbars/navbar";
import { useAuth } from "@/context/auth";
import { useNavigate } from "react-router";
import { showToast } from "@/components/utility/toastifyUtil";
import { ToastContainer } from "react-toastify";

function CreateCustomerPage() {
  const [customerName, setCustomerName] = useState<string>("");
  const [customerBalance, setCustomerBalance] = useState<number>(0);
  const { staff } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!staff || staff?.role != "Customer Service") {
      showToast("You are not authorized to create customer.", "error");
      navigate("/");
    }
  }, []);

  async function createCustomer(name: string) {
    setLoading(true);
    try {
      const response = await invoke<ApiResponse<Customer>>("create_customer", {
        payload: { name, balance: parseInt(customerBalance.toString()) },
      });

      if (response.status === "error") {
        console.error("Error creating customer:", response.message);
      } else {
        setLoading(false);
        navigate("/");
      }
    } catch (error) {
      console.error("Unexpected error:", error);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-black">
      <Navbar />
      <div className="w-full max-w-md bg-black p-6 rounded-lg shadow-lg border border-[#4B0082]">
        <div className="mb-6 text-center lg:text-left">
          <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-cyan-400">
            Create a New Customer
          </h1>
          <p className="text-gray-400">Enter customer name to register</p>
        </div>

        <div className="mt-4 flex flex-col gap-4">
          <Input
            type="text"
            placeholder="Enter customer name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="w-full p-3 bg-[#1A1A1A] text-white border border-[#4B0082] rounded-md focus:ring-2 focus:ring-blue-500"
          />
          <Input
            type="number"
            placeholder="Enter top-up amount"
            value={customerBalance}
            onChange={(e) => setCustomerBalance(parseInt(e.target.value))}
            className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
          />

          <Button
            onClick={() => createCustomer(customerName)}
            className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 rounded-md shadow-md"
            disabled={loading}
          >
            {loading ? "Creating..." : "Create Customer"}
          </Button>
        </div>
      </div>
      <ToastContainer />
    </div>
  );
}

export default CreateCustomerPage;
