import { useState, useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { showToast } from "@/components/utility/toastifyUtil";
import { useAuth } from "@/context/auth";
import Navbar from "@/components/navbars/navbar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router";

export default function TransactionsPage() {
  const { staff } = useAuth();
  const userRole = staff?.role;
  const staffId = staff?.id;
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [transactionId, setTransactionId] = useState<String>("");
  const [timeFilter, setTimeFilter] = useState("daily");
  const [typeFilter, setTypeFilter] = useState("all");
  const currentDate = new Date().toISOString().split("T")[0];
  const hasSetTimeFilter = useRef(false);

  useEffect(() => {
    if (
      !staff ||
      (staff.role != "CFO" &&
        staff.role != "Sales Associate" &&
        staff.role != "Retail Manager" &&
        staff.role != "Waiter" &&
        staff.role != "Chef" &&
        staff.role != "F&B Supervisor" &&
        staff.role != "Ride Manager" &&
        staff.role != "Ride Staff")
    ) {
      showToast("You are not authorized to view transaction.", "error");
      navigate("/");
      return;
    }
    if (!userRole || !staffId) {
      showToast("You must be logged in to view transactions.", "error");
      return;
    }
    fetchTransactions(userRole, staffId, timeFilter, typeFilter);
  }, [userRole, staffId, timeFilter, typeFilter]);

  const fetchTransactions = async (
    role: string,
    staffId: string,
    timeFilter: string,
    typeFilter: string
  ) => {
    try {
      let response;
      switch (role) {
        case "Ride Manager":
          response = await invoke<ApiResponse<Transaction[]>>(
            "get_transaction_by_type",
            {
              payload: { transaction_type: "Ride" },
            }
          );
          break;
        case "Ride Staff":
          const ride = await invoke<ApiResponse<any>>("get_ride_by_staffid", {
            payload: { staff_id: staffId },
          });
          response = await invoke<ApiResponse<Transaction[]>>(
            "get_transaction_by_place",
            {
              payload: { place_id: ride.data[0]?.id },
            }
          );
          break;
        case "F&B Supervisor":
          response = await invoke<ApiResponse<Transaction[]>>(
            "get_transaction_by_type",
            {
              payload: { transaction_type: "Restaurant" },
            }
          );
          break;
        case "Chef":
        case "Waiter":
          const restaurant =
            userRole === "Chef"
              ? await invoke<ApiResponse<any>>("get_restaurant_by_chefid", {
                  payload: { staff_id: staffId },
                })
              : await invoke<ApiResponse<any>>("get_restaurant_by_waiterid", {
                  payload: { staff_id: staffId },
                });
          response = await invoke<ApiResponse<Transaction[]>>(
            "get_transaction_by_place",
            {
              payload: { place_id: restaurant.data[0]?.id },
            }
          );
          break;
        case "Retail Manager":
          response = await invoke<ApiResponse<Transaction[]>>(
            "get_transaction_by_type",
            {
              payload: { transaction_type: "Store" },
            }
          );
          break;
        case "Sales Associate":
          const store = await invoke<ApiResponse<any>>("get_store_by_staffid", {
            payload: { staff_id: staffId },
          });
          response = await invoke<ApiResponse<Transaction[]>>(
            "get_transaction_by_place",
            {
              payload: { place_id: store.data[0]?.id },
            }
          );
          break;
        case "CFO":
          if (!hasSetTimeFilter.current) {
            setTimeFilter("all time");
            hasSetTimeFilter.current = true;
          }
          response = await invoke<ApiResponse<Transaction[]>>(
            "get_all_transactions",
            { payload: {} }
          );
          break;
        default:
          showToast(
            "You do not have permission to view transactions.",
            "error"
          );
          return;
      }

      if (response.status === "error") {
        showToast(response.message || "Failed to fetch transactions.", "error");
      } else {
        let filteredTransactions = response.data;
        setTransactions(filteredTransactions || []);

        if (typeFilter !== "all") {
          filteredTransactions = filteredTransactions!.filter(
            (txn) => txn.type === typeFilter
          );
          setTransactions(filteredTransactions || []);
        }

        if (timeFilter !== "all time") {
          const filteredByTime = filteredTransactions!.filter((txn) => {
            const txnDate = new Date(txn.time.toString());
            const now = new Date();
            const diffInMs = now.getTime() - txnDate.getTime();
            const diffInHours = diffInMs / (1000 * 60 * 60);

            switch (timeFilter) {
              case "daily":
                return diffInHours <= 24;
              case "weekly":
                return diffInHours <= 24 * 7;
              case "monthly":
                return diffInHours <= 24 * 30;
              default:
                return true; // "all time" or fallback
            }
          });

          setTransactions(filteredByTime || []);
        }
      }
    } catch (error) {
      console.error("Error fetching transactions:", error);
      showToast("Error fetching transactions.", "error");
    }
  };

  const getWeekOfYear = (date: Date) => {
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
    const days = Math.floor(
      (date.getTime() - firstDayOfYear.getTime()) / (24 * 60 * 60 * 1000)
    );
    return Math.ceil((days + firstDayOfYear.getDay() + 1) / 7);
  };

  async function updateTransaction(newStatus: string) {
    if (!newStatus) {
      showToast("There is no status", "error");
      return;
    }

    try {
      const response = await invoke<ApiResponse<Transaction>>(
        "update_transaction_status",
        {
          payload: {
            transaction_id: transactionId,
            status: newStatus,
          },
        }
      );
      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        setTransactions([]);
        fetchTransactions(staff!.role, staff!.id, timeFilter, typeFilter);
        showToast("Transaction updated successfully", "success");
      }
    } catch (error) {
      console.error("Error updating transaction:", error);
    }
  }

  return (
    <div className="min-h-screen bg-black text-white p-0.5">
      <Navbar />
      <h1 className="text-2xl font-bold text-center text-gradient-to-r from-purple-600 to-blue-500 mb-6 mt-16">
        Transactions
      </h1>

      {userRole === "CFO" && (
        <div className="flex items-center gap-2 mb-10">
          <Filter className="text-gray-400 h-4 w-4" />
          <Select value={timeFilter} onValueChange={setTimeFilter}>
            <SelectTrigger className="w-full md:w-[180px] bg-gray-900 border-gray-700 text-white">
              <SelectValue placeholder="Time Filter" />
            </SelectTrigger>
            <SelectContent className="bg-gray-900 border-gray-700 text-white">
              <SelectItem value="all time">All</SelectItem>
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
            </SelectContent>
          </Select>

          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-full md:w-[180px] bg-gray-900 border-gray-700 text-white">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent className="bg-gray-900 border-gray-700 text-white">
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="Store">Store</SelectItem>
              <SelectItem value="Restaurant">Restaurant</SelectItem>
              <SelectItem value="Ride">Ride</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {transactions.length === 0 ? (
        <div className="text-center text-gray-400">
          <p>No transactions available for today.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {transactions.map((transaction) => (
            <div
              key={transaction.id.toString()}
              className="p-6 rounded-lg shadow-xl bg-gradient-to-r from-purple-600 via-pink-500 to-red-500 transform"
            >
              <p className="font-semibold text-white text-lg">
                Transaction ID: {transaction.id}
              </p>
              <div className="mt-2">
                <p className="text-sm text-gray-200">
                  <strong>Customer ID:</strong> {transaction.customer_id}
                </p>
                <p className="text-sm text-gray-200">
                  <strong>Type:</strong>{" "}
                  <span className="font-bold">{transaction.type}</span>
                </p>
                <p className="text-sm text-gray-200">
                  <strong>Place ID:</strong> {transaction.place_id}
                </p>
                <p className="text-sm text-gray-200">
                  <strong>Item ID:</strong> {transaction.item_id || "N/A"}
                </p>
                <p className="text-sm text-gray-200">
                  <strong>Quantity:</strong> {transaction.quantity}
                </p>
                <p className="text-sm text-gray-200">
                  <strong>Revenue:</strong> $
                  {Number(transaction.revenue).toFixed(2)}
                </p>
                <p className="text-sm text-gray-200">
                  <strong>Status:</strong>{" "}
                  <span
                    className={`font-semibold ${
                      transaction.status === "Completed"
                        ? "text-green-400"
                        : "text-red-400"
                    }`}
                  >
                    {transaction.status}
                  </span>
                </p>
                <p className="text-sm text-gray-200">
                  <strong>Time:</strong>{" "}
                  {new Date(transaction.time.toString()).toLocaleString()}
                </p>
                {staff!.role === "Waiter" &&
                  transaction.status === "Pending" && (
                    <Button
                      onClick={() => {
                        setTransactionId(transaction.id);
                        updateTransaction("Cooking");
                      }}
                      className="mt-5 p-2 bg-gradient-to-r from-teal-500 to-teal-700 hover:from-teal-700 hover:to-teal-500 "
                    >
                      Ready to Cook
                    </Button>
                  )}
                {staff!.role === "Chef" && transaction.status === "Cooking" && (
                  <Button
                    onClick={() => {
                      setTransactionId(transaction.id);
                      updateTransaction("Ready to serve");
                    }}
                    className="mt-5 p-2 bg-gradient-to-r from-teal-500 to-teal-700 hover:from-teal-700 hover:to-teal-500 "
                  >
                    Ready to Serve
                  </Button>
                )}
                {staff!.role === "Waiter" &&
                  transaction.status === "Ready to serve" && (
                    <Button
                      onClick={() => {
                        setTransactionId(transaction.id);
                        updateTransaction("Completed");
                      }}
                      className="mt-5 p-2 bg-gradient-to-r from-teal-500 to-teal-700 hover:from-teal-700 hover:to-teal-500 "
                    >
                      Serve to Customer
                    </Button>
                  )}
              </div>
            </div>
          ))}
        </div>
      )}

      <span className="text-2xl font-bold">
        Total Revenue: $
        {transactions
          .reduce((sum, transaction) => {
            const revenue = Number(transaction.revenue);
            return sum + (isNaN(revenue) ? 0 : revenue);
          }, 0)
          .toFixed(2)}
      </span>
    </div>
  );
}
