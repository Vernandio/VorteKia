"use client";

import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router";
import { invoke } from "@tauri-apps/api/core";
import Navbar from "@/components/navbars/navbar";
import { Button } from "@/components/ui/button";
import { ToastContainer } from "react-toastify";
import { showToast } from "@/components/utility/toastifyUtil";
import { useAuth } from "@/context/auth";
import { ArrowLeft, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export default function MaintenanceDetailPage() {
  const { maintenanceId } = useParams();
  const [maintenance, setMaintenance] = useState<Maintenance | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [report, setReport] = useState("");
  const navigate = useNavigate();
  const { staff } = useAuth();

  useEffect(() => {
    if (!maintenanceId) {
      showToast("Maintenance ID is missing", "error");
      return;
    }
    fetchMaintenanceDetail(maintenanceId);
  }, [maintenanceId]);

  async function fetchMaintenanceDetail(id: string) {
    try {
      const response = await invoke<ApiResponse<Maintenance>>(
        "get_maintenance_by_id",
        { payload: { id } }
      );
      if (response.status === "error") {
        showToast(
          response.message || "Failed to fetch maintenance details",
          "error"
        );
      } else {
        setMaintenance(response.data!);
      }
    } catch (error) {
      console.error("Error fetching maintenance details:", error);
      showToast("Error fetching maintenance details", "error");
    }
  }

  async function updateMaintenanceStatus() {
    if (!maintenanceId) return;
    try {
      await invoke("update_maintenance_status", {
        payload: {
          maintenance_id: maintenanceId,
          status: "Waiting for approval",
          staff_id: staff?.id,
          report: report,
        },
      });
      showToast("Maintenance status updated successfully", "success");
      fetchMaintenanceDetail(maintenanceId);
      navigate("/maintenances");
    } catch (error) {
      console.error("Failed to update maintenance status:", error);
      showToast("Error updating maintenance status", "error");
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-black">
      <Navbar />
      <div className="w-full max-w-3xl bg-black p-6 rounded-lg shadow-lg border border-purple-800">
        <div className="mb-6 flex justify-between items-center">
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-cyan-400">
            Maintenance Details
          </h1>
          <Button
            onClick={() => navigate("/maintenances")}
            className="bg-transparent p-0 hover:bg-transparent hover:underline flex items-center"
          >
            <ArrowLeft />
            Go Back
          </Button>
        </div>

        {maintenance ? (
          <div className="space-y-4">
            <p className="text-lg text-white font-semibold">
              Issue: {maintenance.problem}
            </p>
            <p className="text-gray-400">Status: {maintenance.status}</p>
            <p className="text-gray-400">Ride ID: {maintenance.ride_id}</p>
            <p className="text-gray-400">Staff ID: {maintenance.staff_id}</p>
            <p className="text-gray-400">Problem: {maintenance.problem}</p>

            {staff?.role === "Maintenance Staff" &&
              maintenance.status === "In Progress" && (
                <Button
                  onClick={() => setIsDialogOpen(true)}
                  className="mt-4 w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500"
                >
                  Finish Maintenance
                </Button>
              )}
          </div>
        ) : (
          <p className="text-gray-400 text-center">
            Loading maintenance details...
          </p>
        )}
      </div>
      {isDialogOpen && (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="bg-black border border-purple-800 shadow-lg">
            <DialogHeader className="flex-row justify-between items-center">
              <DialogTitle className="text-lg font-bold text-white">
                Maintenance Report
              </DialogTitle>

              <Button
                variant="ghost"
                size="icon"
                className="text-gray-400"
                onClick={() => {
                  setIsDialogOpen(false);
                }}
              >
                <X className="h-5 w-5" />
              </Button>
            </DialogHeader>

            <Input
              type="text"
              placeholder="Enter Report"
              value={report}
              onChange={(e) => setReport(e.target.value)}
              className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
            />

            <DialogFooter>
              <Button
                onClick={() => updateMaintenanceStatus()}
                className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 rounded-md shadow-md"
              >
                Submit
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
      <ToastContainer />
    </div>
  );
}
