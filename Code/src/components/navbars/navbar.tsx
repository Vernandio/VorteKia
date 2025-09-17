"use client";

import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Menu, X, User, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/context/auth";
import { getCustomerLinks, getStaffLinks, guestLinks } from "./navbarLinks";
import { showToast } from "../utility/toastifyUtil";
import { invoke } from "@tauri-apps/api/core";
import { useUiContext } from "@/context/ui";

export default function Navbar() {
  const location = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const { logout_user, logout_staff } = useAuth();
  const navigate = useNavigate();
  const { customer, staff } = useAuth();
  const [assignedId, setAssignedId] = useState<string | null>(null);
  const { uiResponse } = useUiContext();

  useEffect(() => {
    console.log("UI response:", uiResponse);
  }, [uiResponse]);

  useEffect(() => {
    if (!staff && !customer) return;
    async function fetchAssignedId() {
      try {
        let response;
        if (!staff && customer) {
          response = await invoke<ApiResponse<any>>("get_chat_by_customer", {
            payload: { customer_id: customer!.id },
          });

          if (response.message?.startsWith("No chat found for customer")) {
            response = await invoke<ApiResponse<any>>("create_chat", {
              payload: {
                chat_type: "Customer Service",
                customer_id: customer!.id,
              },
            });
          }
          setAssignedId(response.data.id);
        } else if (staff!.role === "Ride Manager") {
          response = await invoke<ApiResponse<any>>("get_chat_by_customer", {
            payload: { customer_id: staff!.id },
          });

          if (response.message?.startsWith("No chat found for customer")) {
            response = await invoke<ApiResponse<any>>("create_chat", {
              payload: {
                chat_type: "Maintenance Official",
                customer_id: staff!.id,
              },
            });
          }
          setAssignedId(response.data.id);
        } else if (staff!.role === "Chef") {
          response = await invoke<ApiResponse<any>>(
            "get_restaurant_by_chefid",
            {
              payload: { staff_id: staff!.id },
            }
          );
        } else if (staff!.role === "Waiter") {
          response = await invoke<ApiResponse<any>>(
            "get_restaurant_by_waiterid",
            {
              payload: { staff_id: staff!.id },
            }
          );
        } else if (staff!.role === "Sales Associate") {
          response = await invoke<ApiResponse<any>>("get_store_by_staffid", {
            payload: { staff_id: staff!.id },
          });
        } else if (staff!.role === "Ride Staff") {
          response = await invoke<ApiResponse<any>>("get_ride_by_staffid", {
            payload: { staff_id: staff!.id },
          });
        } else if (staff!.role === "Maintenance Staff") {
          response = await invoke<ApiResponse<any>>(
            "get_maintenance_by_staffid",
            {
              payload: { id: staff!.id },
            }
          );
        }
        if (
          response &&
          response.status === "success" &&
          response.data.length > 0
        ) {
          console.log("Assigned ID: ", response.data[0].id);
          setAssignedId(response.data[0].id);
        }
      } catch (error) {
        console.error("Error fetching assigned ID:", error);
      }
    }

    fetchAssignedId();
  }, [staff, customer]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const logoutUser = () => {
    if (customer) {
      logout_user();
    } else {
      logout_staff();
    }
    showToast("Logged out successfully", "success");
    navigate("/login");
  };

  var links = staff
    ? getStaffLinks(staff.role.toString(), assignedId!)
    : customer
    ? getCustomerLinks(assignedId!)
    : guestLinks;

  if (uiResponse === "Restaurant UI") {
    links = guestLinks.filter((link) => link.name === "Restaurants");
  } else if (uiResponse === "Ride UI") {
    links = guestLinks.filter((link) => link.name === "Rides");
  } else if (uiResponse === "Store UI") {
    links = guestLinks.filter((link) => link.name === "Stores");
  } else if (uiResponse === "Staff UI" && !staff || (!customer && uiResponse === "Customer UI")) {
    links = guestLinks.filter((link) => link.name === "Staffs");
  }

  return (
    <header
      className={`fixed top-0 w-full z-50 transition-all duration-300 ${
        isScrolled
          ? "backdrop-blur-md bg-gray-900/80 shadow-lg border-b border-gray-800"
          : "bg-transparent"
      }`}
    >
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center">
            <Link to="/" className="flex items-center">
              <span className="font-bold text-xl bg-clip-text text-transparent bg-gradient-to-r from-purple-500 to-cyan-400">
                VorteKia
              </span>
            </Link>
          </div>

          <div className="flex items-center">
            {customer && (
              <Badge
                variant="outline"
                className="mr-2 bg-gradient-to-r from-purple-500 to-cyan-500 text-white shadow-md shadow-cyan-500/50"
              >
                ${customer?.balance}
              </Badge>
            )}

            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:text-cyan-400"
                >
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="right"
                className="w-[300px] sm:w-[400px] bg-gray-950 border-gray-800 shadow-lg"
              >
                <div className="flex flex-col h-full">
                  <div className="flex items-center justify-between py-4">
                    <div className="flex items-center">
                      {staff || customer ? (
                        <span className="font-bold text-lg bg-clip-text text-transparent bg-gradient-to-r from-purple-500 to-cyan-400">
                          Welcome, {customer?.name} {staff?.name}
                        </span>
                      ) : (
                        <span className="font-bold text-lg bg-clip-text text-transparent bg-gradient-to-r from-purple-500 to-cyan-400">
                          VorteKia
                        </span>
                      )}
                    </div>
                    <SheetTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-gray-400 hover:text-black"
                      >
                        <X className="h-5 w-5" />
                      </Button>
                    </SheetTrigger>
                  </div>

                  <nav className="flex flex-col space-y-2 mt-4">
                    {links.map((link) => (
                      <Button
                        key={link.path}
                        variant={
                          location.pathname === link.path ? "default" : "ghost"
                        }
                        size="sm"
                        asChild
                        className={`justify-start ${
                          location.pathname === link.path
                            ? "bg-gradient-to-r from-purple-500 to-cyan-500 text-white shadow-md shadow-purple-500/40"
                            : "text-gray-400 hover:text-black"
                        }`}
                      >
                        <Link to={link.path} className="flex items-center">
                          {link.icon}
                          {link.name}
                        </Link>
                      </Button>
                    ))}
                  </nav>

                  <div className="mt-auto pb-4">
                    {staff || customer ? (
                      <Button
                        variant="destructive"
                        className="w-full bg-red-600 hover:bg-red-700 text-white"
                        onClick={logoutUser}
                      >
                        <LogOut className="h-4 w-4 mr-2" />
                        Logout
                      </Button>
                    ) : (
                      <Button
                        className="w-full bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 shadow-md shadow-purple-500/50 text-white"
                        asChild
                        onClick={() => navigate("/login")}
                      >
                        <Link to="/login">
                          <User className="h-4 w-4 mr-2" />
                          Login
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
