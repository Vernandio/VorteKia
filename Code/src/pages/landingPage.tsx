"use client";

import { motion } from "framer-motion";
import { ArrowRight, Ticket, Coffee, ShoppingBag } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Navbar from "@/components/navbars/navbar";
import { useAuth } from "@/context/auth";
import { ToastContainer } from "react-toastify";
import { invoke } from "@tauri-apps/api/core";
import { useEffect } from "react";
import { useUiContext } from "@/context/ui";

export default function LandingPage() {
  const { customer, staff } = useAuth();
  const userType = customer || staff ? "logged_in" : "guest";
  const navigate = useNavigate();
  const { isUiRequestMade, setIsUiRequestMade, setUiResponse } = useUiContext();

  useEffect(() => {
    if (isUiRequestMade) return;

    const fetchUiResponse = async () => {
      try {
        const response = await invoke<ApiResponse<string>>("handle_ui_request");
        console.log("UI response:", response.data);

        switch (response.data) {
          case "Staff UI":
            navigate("/login");
            break;
          case "Ride UI":
            navigate("/rides");
            break;
          case "Restaurant UI":
            navigate("/restaurants");
            break;
          case "Store UI":
            navigate("/stores");
            break;
          case "Customer UI":
            navigate("/login");
            break;
          default:
            break;
        }

        setIsUiRequestMade(true);
        setUiResponse(response.data);
      } catch (error) {
        console.error("Failed to get UI response:", error);
      }
    };

    fetchUiResponse();
  }, [isUiRequestMade, setIsUiRequestMade, navigate]);

  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar />

      <section className="relative min-h-screen flex items-center justify-center bg-black text-white">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-b from-black via-gray-900 to-black z-10">
            <video
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover opacity-40"
            >
              <source
                src="./src/assets/background_video.mp4"
                type="video/mp4"
              />
            </video>
          </div>
        </div>

        <div className="container mx-auto px-4 relative z-20 pt-16 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl md:text-6xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-cyan-400 mb-4">
              Welcome to VorteKia
            </h1>
            <p className="text-xl text-gray-400 mb-8">
              Experience the future of entertainment at Bandung's most
              innovative theme park
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              {userType === "guest" && (
                <Button
                  asChild
                  size="lg"
                  className="bg-gradient-to-r from-cyan-600 to-purple-600 hover:from-cyan-700 hover:to-purple-700"
                >
                  <Link to="/login">Login</Link>
                </Button>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      <section className="py-20 bg-black">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-cyan-400">
              Discover VorteKia
            </h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              Explore our futuristic attractions, delicious dining options, and
              exclusive merchandise.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <Card className="border-gray-800 bg-gray-950 shadow-md shadow-purple-700/40 transition-all hover:shadow-purple-500/60">
              <CardHeader>
                <div className="w-12 h-12 rounded-full bg-purple-800 flex items-center justify-center mb-4">
                  <Ticket className="h-6 w-6 text-purple-400" />
                </div>
                <CardTitle>Thrilling Rides</CardTitle>
                <CardDescription className="text-gray-400">
                  Experience our state-of-the-art attractions with cutting-edge
                  technology.
                </CardDescription>
              </CardHeader>
              <CardFooter>
                <Button
                  asChild
                  variant="ghost"
                  className="text-purple-400 hover:text-purple-500"
                >
                  <Link to="/rides" className="flex items-center">
                    View All Rides
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </CardFooter>
            </Card>

            <Card className="border-gray-800 bg-gray-950 shadow-md shadow-cyan-700/40 transition-all hover:shadow-cyan-500/60">
              <CardHeader>
                <div className="w-12 h-12 rounded-full bg-cyan-800 flex items-center justify-center mb-4">
                  <Coffee className="h-6 w-6 text-cyan-400" />
                </div>
                <CardTitle>Futuristic Dining</CardTitle>
                <CardDescription className="text-gray-400">
                  Enjoy innovative culinary experiences at our themed
                  restaurants.
                </CardDescription>
              </CardHeader>
              <CardFooter>
                <Button
                  asChild
                  variant="ghost"
                  className="text-cyan-400 hover:text-cyan-500"
                >
                  <Link to="/restaurants" className="flex items-center">
                    Explore Restaurants
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </CardFooter>
            </Card>

            <Card className="border-gray-800 bg-gray-950 shadow-md shadow-blue-700/40 transition-all hover:shadow-blue-500/60">
              <CardHeader>
                <div className="w-12 h-12 rounded-full bg-blue-800 flex items-center justify-center mb-4">
                  <ShoppingBag className="h-6 w-6 text-blue-400" />
                </div>
                <CardTitle>Exclusive Merchandise</CardTitle>
                <CardDescription className="text-gray-400">
                  Take home a piece of the future with our unique souvenirs.
                </CardDescription>
              </CardHeader>
              <CardFooter>
                <Button
                  asChild
                  variant="ghost"
                  className="text-blue-400 hover:text-blue-500"
                >
                  <Link to="/stores" className="flex items-center">
                    Visit Stores
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          </div>
        </div>
      </section>

      <footer className="bg-black text-gray-400 py-12">
        <div className="container mx-auto px-16 text-center">
          <p className="text-sm">
            © {new Date().getFullYear()} VorteKia Theme Park. All rights
            reserved.
          </p>
        </div>
      </footer>
      <ToastContainer />
    </div>
  );
}
