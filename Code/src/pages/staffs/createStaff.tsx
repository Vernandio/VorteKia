import { useEffect, useState } from "react";
import Navbar from "@/components/navbars/navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { useAuth } from "@/context/auth";
import { showToast } from "@/components/utility/toastifyUtil";
import { useNavigate } from "react-router";
import { invoke } from "@tauri-apps/api/core";
import { ToastContainer } from "react-toastify";

const divisions = [
  {
    division: "Customer Service Assistance",
    roles: [
      "Customer Service Manager",
      "Customer Service",
      "Lost and Found Staff",
    ],
  },
  { division: "Operational", roles: ["Ride Manager", "Ride Staff"] },
  { division: "Consumption", roles: ["F&B Supervisor", "Chef", "Waiter"] },
  {
    division: "Care and Maintenance",
    roles: ["Maintenance Manager", "Maintenance Staff"],
  },
  { division: "Marketing", roles: ["Retail Manager", "Sales Associate"] },
  { division: "Executive", roles: ["CEO", "CFO", "COO"] },
];

export default function CreateStaffPage() {
  const [staffName, setStaffName] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [selectedDivision, setSelectedDivision] = useState<string>("");
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [roleOptions, setRoleOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  let navigate = useNavigate();
  const { staff } = useAuth();

  useEffect(() => {
    if (staff?.role != "COO") {
      showToast("You do not have permission to create staff", "error");
      navigate("/");
    }
  }, []);

  // Update available roles when division changes
  useEffect(() => {
    const divisionData = divisions.find((d) => d.division === selectedDivision);
    if (divisionData) {
      setRoleOptions(divisionData.roles);
      setSelectedRole(divisionData.roles[0]); // Default first role
    }
  }, [selectedDivision]);

  async function createStaff() {
    setLoading(true);
    if (!staffName || !password || !selectedDivision || !selectedRole) {
      showToast("Please fill out all fields", "error");
      return;
    }
    try {
      const response = await invoke<ApiResponse<Staff>>("create_staff", {
        payload: {
          name: staffName,
          password,
          role: selectedRole,
          division: selectedDivision,
        },
      });
      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        setLoading(false);
        showToast("Staff created successfully", "success");
        resetForm();
      }
    } catch (error) {
      console.error("Unexpected error:", error);
    }
  }

  function resetForm() {
    setStaffName("");
    setPassword("");
    setSelectedDivision("");
    setSelectedRole("");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-black">
      <Navbar />
      <div className="w-full max-w-md bg-black p-6 rounded-lg shadow-lg border border-purple-800">
        <div className="mb-6 text-center lg:text-left">
          <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-cyan-400">
            Register New Staff
          </h1>
          <p className="text-gray-400">
            Enter details to create a staff profile
          </p>
        </div>

        <div className="mt-4 flex flex-col gap-4">
          <Input
            type="text"
            placeholder="Enter staff name"
            value={staffName}
            onChange={(e) => setStaffName(e.target.value)}
            className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
          />

          <Input
            type="password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
          />

          <Select value={selectedDivision} onValueChange={setSelectedDivision}>
            <SelectTrigger className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500">
              {selectedDivision || "Select Division"}
            </SelectTrigger>
            <SelectContent>
              {divisions.map((d) => (
                <SelectItem key={d.division} value={d.division}>
                  {d.division}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedRole} onValueChange={setSelectedRole}>
            <SelectTrigger className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500">
              {selectedRole || "Select Role"}
            </SelectTrigger>
            <SelectContent>
              {roleOptions.map((role) => (
                <SelectItem key={role} value={role}>
                  {role}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            onClick={() => createStaff()}
            className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 rounded-md shadow-md"
            disabled={loading}
          >
            {loading ? "Creating Staff..." : "Register Staff"}
          </Button>
        </div>
      </div>
      <ToastContainer />
    </div>
  );
}
