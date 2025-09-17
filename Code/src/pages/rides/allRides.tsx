"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Search, Filter, Users, Clock } from "lucide-react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Navbar from "@/components/navbars/navbar";
import { invoke } from "@tauri-apps/api/core";
import { useAuth } from "@/context/auth";
import { ToastContainer } from "react-toastify";

export default function RidesPage() {
  const [rides, setRides] = useState<Ride[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [rideFilter, setRideFilter] = useState("all");
  const { staff } = useAuth();
  const navigate = useNavigate();

  function isRideOpen(openingTime: string, closingTime: string): boolean {
    const now = new Date();
    const [openingHours, openingMinutes] = openingTime.split(":").map(Number);
    const [closingHours, closingMinutes] = closingTime.split(":").map(Number);

    const openingDate = new Date(now);
    openingDate.setHours(openingHours, openingMinutes, 0, 0);
    const closingDate = new Date(now);
    closingDate.setHours(closingHours, closingMinutes, 0, 0);
    return now >= openingDate && now <= closingDate;
  }

  async function fetchRides() {
    try {
      const response = await invoke<ApiResponse<Ride[]>>("get_all_rides");

      const fetchedRides = response.data || [];
      const updatedRides = fetchedRides.map((ride) => {
        if (ride.status !== "Open") {
          return ride;
        }
        if (ride.staff_id === "None" || ride.staff_id === "") {
          ride.status = "Closed (No Staff)";
        } else if (!isRideOpen(ride.opening_time, ride.closing_time)) {
          ride.status = "Closed (Not Open Yet)";
        }
        return ride;
      });

      setRides(updatedRides);
    } catch (error) {
      console.error("Unexpected error:", error);
    }
  }

  useEffect(() => {
    fetchRides();
  }, []);

  const filteredRides = rides.filter((ride) => {
    const matchesSearch = ride.name
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesRides = rideFilter === "all" || ride.status === rideFilter;

    return matchesSearch && matchesRides;
  });

  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar />
      <section className="relative pt-16 pb-12 bg-gradient-to-r from-purple-950 to-cyan-950 text-white">
        <div className="container mx-auto px-4 pt-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Explore Our Futuristic Rides
            </h1>
            <p className="text-xl text-white/80 mb-8">
              Experience cutting-edge technology and thrilling adventures
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-8 bg-black">
        <div className="container mx-auto px-4 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search rides..."
              className="pl-10 bg-gray-900 border-gray-700 text-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="ml-auto flex items-center gap-2 w-full md:w-auto">
            <Filter className="text-gray-400 h-4 w-4" />
            <Select value={rideFilter} onValueChange={setRideFilter}>
              <SelectTrigger className="w-full md:w-[180px] bg-gray-900 border-gray-700 text-white">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-gray-700 text-white">
                <SelectItem value="all">All Categories</SelectItem>
                {Array.from(new Set(rides.map((ride) => ride.status))).map(
                  (status) => (
                    <SelectItem key={status} value={status}>
                      {status}
                    </SelectItem>
                  )
                )}
              </SelectContent>
            </Select>
          </div>

          {(staff?.role == "Ride Manager" || staff?.role === "CEO") && (
            <div className="items-center gap-2 w-full md:w-auto">
              <Button
                className="bg-red-600 hover:bg-red-300 hover:text-pink-500"
                onClick={() => navigate("/create-ride")}
              >
                Propose Ride
              </Button>
            </div>
          )}
        </div>
      </section>

      <section className="py-12 bg-black">
        <div className="container mx-auto px-4">
          {filteredRides.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredRides.map((ride) => (
                <Card
                  key={ride.id}
                  className="bg-gray-950 border-gray-800 shadow-lg shadow-purple-500/40"
                >
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={ride.image_url}
                      alt={ride.name}
                      className="w-full h-full object-cover rounded-t-xl"
                    />
                  </div>

                  <CardHeader>
                    <CardTitle className="text-white">{ride.name}</CardTitle>
                    <CardDescription className="text-gray-400">
                      {ride.status}
                    </CardDescription>
                  </CardHeader>

                  <CardContent>
                    <div className="flex items-center text-gray-400 mb-2">
                      Price: {ride.price}$
                    </div>
                    <div className="text-sm text-gray-400 flex items-center gap-2">
                      <Users className="w-4" />
                      Capacity: {ride.capacity}
                    </div>
                    <div className="text-sm text-gray-400 flex items-center gap-2">
                      <Clock className="text-white w-4"></Clock>
                      {ride.opening_time} - {ride.closing_time}
                    </div>
                  </CardContent>

                  <CardFooter>
                    <Button
                      className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700"
                      disabled={
                        staff?.role !== "Ride Manager" && ride.status !== "Open"
                      }
                      onClick={() => navigate(`/ride/${ride.id}`)}
                    >
                      {staff?.role === "Ride Manager" &&
                      ride.status !== "Open" ? (
                        <span>Disabled for Customer</span>
                      ) : ride.status === "Open" ? (
                        <span>View Ride</span>
                      ) : (
                        <span>Disabled</span>
                      )}
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <h3 className="text-xl font-medium mb-2">No rides found</h3>
              <Button
                className="text-black"
                variant="outline"
                onClick={() => {
                  setSearchTerm("");
                  setRideFilter("all");
                }}
              >
                Reset Filters
              </Button>
            </div>
          )}
        </div>
      </section>

      <footer className="bg-black text-gray-400 py-12 text-center">
        <p>
          © {new Date().getFullYear()} VorteKia Theme Park. All rights reserved.
        </p>
      </footer>
      <ToastContainer />
    </div>
  );
}
