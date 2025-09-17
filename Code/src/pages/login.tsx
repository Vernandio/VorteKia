import Link from "next/link";
import Navbar from "@/components/navbars/navbar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Rocket, ArrowRight } from "lucide-react";
import { invoke } from "@tauri-apps/api/core";
import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "@/context/auth";
import { ToastContainer } from "react-toastify";
import { showToast } from "@/components/utility/toastifyUtil";
import { useUiContext } from "@/context/ui";

export default function LoginPage() {
  let [customerID, setCustomerID] = useState<string>("");
  let [staffID, setStaffID] = useState<string>("");
  let [staffPassword, setStaffPassword] = useState<string>("");
  const [loading, setLoading] = useState(false);
  let navigate = useNavigate();
  const { login_user, login_staff } = useAuth();
  const { uiResponse } = useUiContext();

  const defaultTabValue = uiResponse === "Customer UI" ? "customer" : "staff";

  async function loginCustomer(id: string) {
    setLoading(true);
    if (id == "") {
      showToast("Please enter a customer ID", "error");
      setLoading(false);
      return;
    } else {
      try {
        const response = await invoke<ApiResponse<Customer>>(
          "get_customer_by_id",
          {
            payload: { id },
          }
        );
        if (response.status === "error" || !response.data) {
          showToast(response.message!, "error");
        } else {
          setLoading(false);
          showToast("Login successful", "success");
          await login_user(response.data!);
          navigate("/");
        }
      } catch (error) {
        console.error("Unexpected error:", error);
      }
    }
    setLoading(false);
  }

  const handleUserClick = (event: React.MouseEvent) => {
    event.preventDefault();
    loginCustomer(customerID);
  };

  const handleStaffClick = (event: React.MouseEvent) => {
    event.preventDefault();
    loginStaff(staffID, staffPassword);
  };

  async function loginStaff(id: string, password: string) {
    setLoading(true);
    if (id == "" || password == "") {
      setLoading(false);
      showToast("Please enter a staff ID & password", "error");
      return;
    } else {
      try {
        const response = await invoke<ApiResponse<Staff>>("staff_login", {
          payload: { id, password },
        });
        if (response.status === "error" || !response.data) {
          showToast(response.message!, "error");
        } else {
          setLoading(false);
          await login_staff(response.data!);
          navigate("/");
        }
      } catch (error) {
        console.error("Unexpected error:", error);
      }
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar />

      <div className="container flex items-center justify-center px-4 py-16 md:py-24">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="hidden lg:block relative">
            <div className="absolute -inset-1 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-xl blur-sm opacity-70"></div>
            <div className="relative rounded-xl overflow-hidden border border-gray-800">
              <video
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover opacity-70"
              >
                <source
                  src="./src/assets/background_video.mp4"
                  type="video/mp4"
                />
              </video>
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent rounded-xl"></div>
            <div className="absolute bottom-0 left-0 p-6">
              <div className="flex items-center gap-2 mb-2">
                <Rocket className="h-5 w-5 text-white" />
                <span className="text-lg font-bold bg-gradient-to-r from-purple-500 to-cyan-500 bg-clip-text text-transparent">
                  VorteKia
                </span>
              </div>
              <p className="text-gray-300 text-sm max-w-xs">
                The future of entertainment begins here. Login to access your
                VorteKia experience.
              </p>
            </div>
          </div>

          <div>
            <div className="mb-8 text-center lg:text-left">
              <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-cyan-400">
                Welcome to VorteKia
              </h1>
              <p className="text-gray-400">
                Please select your login type to continue
              </p>
            </div>

            <Tabs defaultValue={defaultTabValue} className="w-full">
              {/* <TabsList className="grid w-full grid-cols-2 mb-8">
                <TabsTrigger
                  value="customer"
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  <User className="h-4 w-4 mr-2" />
                  Customer
                </TabsTrigger>
                <TabsTrigger
                  value="staff"
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  <UserCog className="h-4 w-4 mr-2" />
                  Staff
                </TabsTrigger>
              </TabsList> */}

              <TabsContent value="customer">
                <Card className="border-gray-800 bg-gray-950">
                  <CardHeader>
                    <CardTitle className="text-white">Customer Login</CardTitle>
                    <CardDescription className="text-gray-400">
                      Enter your customer ID to access your account
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form>
                      <div className="grid gap-4">
                        <div className="grid gap-2">
                          <Label htmlFor="customer-id" className="text-white">
                            Customer ID
                          </Label>
                          <Input
                            type="text"
                            placeholder="Enter your customer ID"
                            className="bg-gray-900 border-gray-800 text-white"
                            onChange={(e) => setCustomerID(e.target.value)}
                          />
                        </div>
                        <Button
                          className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700"
                          onClick={handleUserClick}
                          disabled={loading}
                        >
                          {loading ? "Logging in..." : "Login"}
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                  <CardFooter className="flex flex-col items-start gap-2">
                    <div className="text-sm text-gray-400">
                      Don't have a customer ID? Visit our customer service desk
                      at the park.
                    </div>
                    <Link
                      href="/"
                      className="text-sm text-primary hover:underline inline-flex items-center gap-1 text-white"
                    >
                      Return to home <ArrowRight className="h-3 w-3" />
                    </Link>
                  </CardFooter>
                </Card>
              </TabsContent>

              <TabsContent value="staff">
                <Card className="border-gray-800 bg-gray-950">
                  <CardHeader>
                    <CardTitle className="text-white">Staff Login</CardTitle>
                    <CardDescription className="text-gray-400">
                      Enter your staff credentials to access the system
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form>
                      <div className="grid gap-4">
                        <div className="grid gap-2">
                          <Label htmlFor="staff-id" className="text-white">
                            Staff ID
                          </Label>
                          <Input
                            id="staff-id"
                            placeholder="Enter your staff ID"
                            className="bg-gray-900 border-gray-800 text-white"
                            onChange={(e) => setStaffID(e.target.value)}
                          />
                        </div>
                        <div className="grid gap">
                          <Label htmlFor="password" className="text-white">
                            Password
                          </Label>
                          <Input
                            id="password"
                            type="password"
                            placeholder="Enter your password"
                            className="bg-gray-900 border-gray-800 text-white mt-2"
                            onChange={(e) => setStaffPassword(e.target.value)}
                          />
                        </div>
                        <Button
                          onClick={handleStaffClick}
                          className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700"
                          disabled={loading}
                        >
                          {loading ? "Logging in..." : "Login"}
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                  <CardFooter className="flex flex-col items-start gap-2">
                    <div className="text-sm text-gray-400">
                      If you're having trouble logging in, please contact your
                      supervisor or the IT department.
                    </div>
                    <Link
                      href="/"
                      className="text-sm text-primary hover:underline inline-flex items-center gap-1 text-white"
                    >
                      Return to home <ArrowRight className="h-3 w-3" />
                    </Link>
                  </CardFooter>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
      <ToastContainer />
    </div>
  );
}
