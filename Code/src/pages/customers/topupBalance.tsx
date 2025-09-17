import { useEffect, useState } from "react";
import Navbar from "@/components/navbars/navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { showToast } from "@/components/utility/toastifyUtil";
import { useNavigate } from "react-router";
import { invoke } from "@tauri-apps/api/core";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/context/auth";
import { ToastContainer } from "react-toastify";

export default function TopUpBalancePage() {
  const [cardNumber, setCardNumber] = useState<string>("");
  const [amount, setAmount] = useState<number>(0);
  const { customer, logout_user, login_user } = useAuth();
  const [loading, setLoading] = useState(false);

  let navigate = useNavigate();

  useEffect(() => {
    if (!customer) {
      showToast("You are not authorized to topup balance.", "error");
      navigate("/");
    }
  }, [customer, navigate]);

  async function topUpBalance() {
    setLoading(true);
    if (!cardNumber || !amount) {
      showToast("All fields must be filled", "error");
      return;
    }

    try {
      const response = await invoke<ApiResponse<Customer>>("update_balance", {
        payload: {
          id: customer?.id,
          balance: parseInt(customer!.balance.toString()) + parseInt(amount.toString()),
        },
      });

      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        setLoading(false);
        await logout_user();
        await login_user(response.data!);
        showToast("Balance successfully updated!", "success");
        resetForm();
        navigate("/");
      }
    } catch (error) {
      console.error("Unexpected error:", error);
      showToast("Failed to top up balance", "error");
    }
  }

  function resetForm() {
    setCardNumber("");
    setAmount(0);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-black">
      <Navbar />
      <div className="w-full max-w-md bg-black p-6 rounded-lg shadow-lg border border-purple-800">
        <div className="mb-6 text-center lg:text-left">
          <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-cyan-400">
            Top Up Balance
          </h1>
          <p className="text-gray-400">Enter your card number and amount</p>
        </div>

        <div className="mt-4 flex flex-col gap-4">
          <Input
            type="text"
            placeholder="Enter card number"
            value={cardNumber}
            onChange={(e) => setCardNumber(e.target.value)}
            className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
          />

          <Input
            type="number"
            placeholder="Enter top-up amount"
            value={amount}
            onChange={(e) => setAmount(parseInt(e.target.value))}
            className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
          />

          <Button
            onClick={topUpBalance}
            className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 rounded-md shadow-md"
            disabled={loading}
          >
            {loading ? "Updating..." : "Top Up"}
          </Button>

          <Button
            onClick={() => navigate("/profile")}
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
