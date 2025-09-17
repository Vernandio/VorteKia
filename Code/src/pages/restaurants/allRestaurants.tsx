"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Search, Filter, Clock, ForkKnife } from "lucide-react";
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

export default function RestaurantsPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [cuisineFilter, setCuisineFilter] = useState("all");
  const { staff } = useAuth();
  const navigate = useNavigate();

  function isRestaurantOpen(openingTime: string, closingTime: string): boolean {
    const now = new Date();
    const [openingHours, openingMinutes] = openingTime.split(":").map(Number);
    const [closingHours, closingMinutes] = closingTime.split(":").map(Number);

    const openingDate = new Date(now);
    openingDate.setHours(openingHours, openingMinutes, 0, 0);
    const closingDate = new Date(now);
    closingDate.setHours(closingHours, closingMinutes, 0, 0);
    return now >= openingDate && now <= closingDate;
  }

  async function fetchRestaurants() {
    try {
      const response = await invoke<ApiResponse<Restaurant[]>>(
        "get_all_restaurants"
      );
      const fetchedRestaurants = response.data || [];

      const updatedRestaurants = fetchedRestaurants.map((restaurant) => {
        if (restaurant.status !== "Open") {
          return restaurant;
        }
        if (restaurant.chef_id === "None" || restaurant.waiter_id === "None") {
          restaurant.status = "Closed (No Staff)";
        } else if (
          !isRestaurantOpen(restaurant.opening_time, restaurant.closing_time)
        ) {
          restaurant.status = "Closed (Not Open Yet)";
        }
        return restaurant;
      });

      setRestaurants(updatedRestaurants);
    } catch (error) {
      console.error("Unexpected error:", error);
    }
  }

  // async function fetchRestaurants() {
  //   try {
  //     const response = await invoke<ApiResponse<Restaurant[]>>(
  //       "get_all_restaurants"
  //     );
  //     setRestaurants(response.data || []);
  //   } catch (error) {
  //     console.error("Unexpected error:", error);
  //   }
  // }

  useEffect(() => {
    fetchRestaurants();

    // Set up the interval to fetch every 1 minute (60000 milliseconds)
    const intervalId = setInterval(fetchRestaurants, 60000);

    // Cleanup the interval when the component unmounts
    return () => clearInterval(intervalId);
  }, []);

  const filteredRestaurants = restaurants.filter((restaurant) => {
    const matchesSearch =
      restaurant.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      restaurant.cuisine_type.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCuisine =
      cuisineFilter === "all" ||
      restaurant.cuisine_type === cuisineFilter ||
      restaurant.status === cuisineFilter;

    return matchesSearch && matchesCuisine;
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
              Futuristic Dining Experiences
            </h1>
            <p className="text-xl text-white/80 mb-8">
              Discover innovative culinary delights at our themed restaurants
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-8 bg-black">
        <div className="container mx-auto px-4 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search restaurants..."
              className="pl-10 bg-gray-900 border-gray-700 text-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto ml-auto">
            <Filter className="text-gray-400 h-4 w-4" />
            <Select value={cuisineFilter} onValueChange={setCuisineFilter}>
              <SelectTrigger className="w-full md:w-[180px] bg-gray-900 border-gray-700 text-white">
                <SelectValue placeholder="Cuisine" />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-gray-700 text-white">
                <SelectItem value="all">All Cuisines</SelectItem>
                {Array.from(
                  new Set(
                    restaurants.map((restaurant) => restaurant.cuisine_type)
                  )
                ).map((cuisine) => (
                  <SelectItem key={cuisine} value={cuisine}>
                    {cuisine}
                  </SelectItem>
                ))}
                {Array.from(
                  new Set(restaurants.map((restaurant) => restaurant.status))
                ).map((status) => (
                  <SelectItem key={status} value={status}>
                    {status}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {staff?.role == "F&B Supervisor" && (
            <div className="items-center gap-2 w-full md:w-auto">
              <Button
                className="bg-red-600 hover:bg-red-300 hover:text-pink-500"
                onClick={() => navigate("/create-restaurant")}
              >
                Propose Restaurant
              </Button>
            </div>
          )}
        </div>
      </section>

      <section className="py-12 bg-black">
        <div className="container mx-auto px-4">
          {filteredRestaurants.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredRestaurants.map((restaurant) => (
                <Card
                  key={restaurant.id}
                  className="bg-gray-950 border-gray-800 shadow-lg shadow-purple-500/40"
                >
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={restaurant.image_url}
                      alt={restaurant.name}
                      className="w-full h-full object-cover rounded-t-xl"
                    />
                  </div>

                  <CardHeader>
                    <CardTitle className="text-white">
                      {restaurant.name}
                    </CardTitle>
                    <CardDescription className="text-gray-400">
                      {restaurant.status}
                    </CardDescription>
                  </CardHeader>

                  <CardContent>
                    <div className="text-sm text-gray-400 flex items-center gap-2">
                      <ForkKnife className="text-white w-4"></ForkKnife>
                      {restaurant.cuisine_type}
                    </div>
                    <div className="text-sm text-gray-400 flex items-center gap-2">
                      <Clock className="text-white w-4"></Clock>
                      {restaurant.opening_time} - {restaurant.closing_time}
                    </div>
                  </CardContent>

                  <CardFooter>
                    <Button
                      className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700"
                      disabled={
                        staff?.role !== "F&B Supervisor" &&
                        (restaurant.status !== "Open")
                      }
                      onClick={() => navigate(`/restaurant/${restaurant.id}`)}
                    >
                      {staff?.role === "F&B Supervisor" && restaurant.status !== "Open" ? (
                        <span>Disabled For Customer</span>
                      ) : restaurant.status === "Open"? (
                        <span>View Restaurant</span>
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
              <h3 className="text-xl font-medium mb-2">No restaurants found</h3>
              <Button
                className="text-black"
                variant="outline"
                onClick={() => {
                  setSearchTerm("");
                  setCuisineFilter("all");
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
