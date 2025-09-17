"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/navbars/navbar";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router";
import { invoke } from "@tauri-apps/api/core";
import { ArrowLeft, X } from "lucide-react";
import { ToastContainer } from "react-toastify";
import { showToast } from "@/components/utility/toastifyUtil";
import { useAuth } from "@/context/auth";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";

export default function MaintenanceListPage() {
  const [maintenances, setMaintenances] = useState<Maintenance[]>([]);
  const navigate = useNavigate();
  const { staff } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [rideId, setRideId] = useState("");
  const [maintenanceId, setMaintenanceId] = useState("");
  const [problem, setProblem] = useState("");
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [report, setReport] = useState("");

  useEffect(() => {
    fetchMaintenances();
  }, []);

  async function fetchMaintenances() {
    try {
      const response = await invoke<ApiResponse<Maintenance[]>>(
        "get_all_maintenances"
      );
      if (response.status === "error") {
        showToast(
          response.message || "Failed to fetch maintenance records",
          "error"
        );
      } else {
        setMaintenances(response.data!);
      }
    } catch (error) {
      console.error("Error fetching maintenance records:", error);
      showToast("Error fetching maintenance records", "error");
    }
  }

  async function updateRideStatus(id: string, status: string) {
    try {
      await invoke("update_ride_status", {
        payload: { id: id, status },
      });
      showToast("Ride status updated successfully", "success");
    } catch (error) {
      console.error("Failed to update ride status:", error);
      showToast("Error updating ride status", "error");
    }
  }

  async function updateMaintenanceStatus(status: string) {
    if (status === "In Progress" && selectedStaffId === "None") {
      showToast("Please select a staff member", "error");
    }
    try {
      const response = await invoke<ApiResponse<Proposal>>(
        "update_maintenance_status",
        {
          payload: {
            maintenance_id: maintenanceId,
            status: status,
            staff_id: selectedStaffId,
            report: report,
          },
        }
      );

      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        if (status === "Done") {
          await updateRideStatus(rideId, "Open");
        }
        showToast("Maintenance updated successfully", "success");
        setIsDialogOpen(false);
        fetchMaintenances();
      }
    } catch (error) {
      showToast("Failed to update maintenance", "error");
    }
  }

  async function createMaintenance() {
    if (selectedStaffId === "None") {
      showToast("Please select a staff member", "error");
      return;
    }
    try {
      const response = await invoke<ApiResponse<Proposal>>(
        "create_maintenance",
        {
          payload: {
            ride_id: selectedRideId,
            staff_id: selectedStaffId,
            problem,
            status: "In Progress",
            report: "",
          },
        }
      );

      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        await updateRideStatus(selectedRideId, "Under Maintenance");
        setSelectedRideId("None");
        setSelectedStaffId("None");
        showToast("Maintenance created successfully", "success");
        setIsDialogOpen(false);
        fetchMaintenances();
        setIsCreateOpen(false);
      }
    } catch (error) {
      showToast("Failed to create maintenance request", "error");
    }
  }

  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState<string>("None");

  async function fetchStaffList() {
    try {
      const response = await invoke<ApiResponse<Staff[]>>(
        "get_all_staff_by_role",
        { payload: { role: "Maintenance Staff" } }
      );

      const allStaff = response.data!;

      const availableStaff: Staff[] = [];

      for (const staff of allStaff) {
        const maintenanceResponse = await invoke<
          ApiResponse<Maintenance | null>
        >("get_maintenance_by_staffid", { payload: { id: staff.id } });
        if (maintenanceResponse.data?.length !== 0) {
          if (maintenanceResponse.data[0].status === "Done") {
            availableStaff.push(staff);
          }
        } else if (maintenanceResponse.data?.length === 0) {
          availableStaff.push(staff);
        }
      }
      setStaffList(availableStaff);
    } catch (error) {
      console.error("Error fetching staff:", error);
      showToast("Error fetching staff", "error");
    }
  }

  const [rideList, setRideList] = useState<Ride[]>([]);
  const [selectedRideId, setSelectedRideId] = useState<string>("");

  async function fetchRideList() {
    try {
      const response = await invoke<ApiResponse<Ride[]>>("get_all_rides");

      if (response.status === "error") {
        showToast(response.message || "Failed to fetch staff", "error");
      } else {
        const allRide = response.data!;

        const availableRide: Ride[] = [];

        for (const ride of allRide) {
          if (ride.status === "Open") {
            availableRide.push(ride);
          }
        }
        setRideList(availableRide);
      }
    } catch (error) {
      console.error("Error fetching staff:", error);
      showToast("Error fetching staff", "error");
    }
  }

  async function deleteMaintenance(ride_id: string, id: string) {
    try {
      const response = await invoke<ApiResponse<Maintenance>>(
        "delete_maintenance_by_id",
        { payload: { id } }
      );

      if (response.status === "error") {
        showToast(response.message || "Failed to delete maintenance", "error");
      } else {
        await updateRideStatus(ride_id, "Open");
        showToast("Maintenance deleted successfully", "success");
        fetchMaintenances();
      }
    } catch (error) {
      console.error("Error deleting maintenance:", error);
      showToast("Error deleting maintenance", "error");
    }
  }

  const [isUpdateOpen, setIsUpdateOpen] = useState(false);
  const [loading, setLoading] = useState<boolean>(false);

  async function updateMaintenance() {
    if (selectedStaffId === "None") {
      showToast("Please select a staff member", "error");
      return;
    }
    setLoading(true);
    try {
      const response = await invoke<ApiResponse<Proposal>>(
        "update_maintenance",
        {
          payload: {
            maintenance_id: maintenanceId,
            staff_id: selectedStaffId,
            problem: problem,
          },
        }
      );

      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        showToast("Maintenance updated successfully", "success");
        setIsUpdateOpen(false);
        setSelectedStaffId("None");
        fetchMaintenances();
      }
    } catch (error) {
      showToast("Failed to update maintenance", "error");
    }
    setLoading(false);
  }

  async function updateReport(id: string) {
    setLoading(true);
    try {
      const response = await invoke<ApiResponse<Proposal>>("update_report", {
        payload: {
          maintenance_id: id,
          report: report,
        },
      });

      if (response.status === "error") {
        showToast(response.message!, "error");
      } else {
        showToast("Maintenance report updated successfully", "success");
        setIsReportOpen(false);
        setReport("");
        setMaintenanceId("");
        fetchMaintenances();
      }
    } catch (error) {
      showToast("Failed to update maintenance report", "error");
    }
    setLoading(false);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-black">
      <Navbar />
      <div className="w-full max-w-4xl bg-black p-6 rounded-lg shadow-lg border border-purple-800">
        <div className="mb-6 flex justify-between items-center">
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-cyan-400">
            Maintenances
          </h1>
          <Button
            onClick={() => navigate("/")}
            className="bg-transparent p-0 hover:bg-transparent hover:underline flex items-center"
          >
            <ArrowLeft />
            Go Back
          </Button>
        </div>

        {maintenances.length === 0 ? (
          <p className="text-gray-400 text-center">
            No maintenance records found.
          </p>
        ) : (
          <div className="space-y-4">
            {maintenances.map((maintenance) => (
              <div
                key={maintenance.id}
                className="flex items-center bg-gray-900 p-4 rounded-lg border border-purple-800 shadow-md"
              >
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Issue: {maintenance.problem}
                  </h2>
                  <p className="text-sm text-gray-400">
                    Status: {maintenance.status}
                  </p>
                  <p className="text-xs text-gray-500">
                    Ride ID: {maintenance.ride_id}
                  </p>
                  <p className="text-xs text-gray-500">
                    Report: {maintenance.report}
                  </p>
                  <p className="text-xs text-gray-500">
                    Staff: {maintenance.staff_id}
                  </p>
                </div>
                <div className="ml-auto flex gap-2">
                  {(staff?.role === "Maintenance Manager" ||
                    staff?.role === "CEO") &&
                    maintenance.status === "Pending" && (
                      <Button
                        onClick={() => {
                          setMaintenanceId(maintenance.id);
                          fetchStaffList();
                          setIsDialogOpen(true);
                        }}
                        className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500"
                      >
                        Accept Request
                      </Button>
                    )}
                  {(staff?.role === "Maintenance Manager" ||
                    staff?.role === "CEO") &&
                    maintenance.status === "Waiting for approval" && (
                      <Button
                        onClick={() => {
                          setMaintenanceId(maintenance.id);
                          setRideId(maintenance.ride_id);
                          setSelectedStaffId(maintenance.staff_id);
                          setReport(maintenance.report);
                          updateMaintenanceStatus("Done");
                        }}
                        className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500"
                      >
                        Approve
                      </Button>
                    )}
                  {(staff?.role === "Maintenance Manager" ||
                    staff?.role === "CEO") &&
                    maintenance.status !== "Done" &&
                    maintenance.status !== "Pending" && (
                      <Button
                        onClick={() => {
                          setSelectedStaffId(maintenance.staff_id);
                          setProblem(maintenance.problem);
                          setMaintenanceId(maintenance.id);
                          fetchStaffList();
                          setIsUpdateOpen(true);
                        }}
                        className="bg-gradient-to-r from-green-500 to-teal-400 hover:from-teal-400 hover:to-green-500"
                      >
                        Update Maintenance
                      </Button>
                    )}
                  {(staff?.role === "Maintenance Manager" ||
                    staff?.role === "CEO") &&
                    maintenance.status !== "Done" &&
                    maintenance.status !== "Pending" && (
                      <Button
                        onClick={() => {
                          deleteMaintenance(
                            maintenance.ride_id,
                            maintenance.id
                          );
                        }}
                        className="bg-gradient-to-r from-red-500 to-orange-500 hover:from-orange-500 hover:to-red-500"
                      >
                        Delete Maintenance
                      </Button>
                    )}
                  {((staff?.role === "Maintenance Staff" &&
                    maintenance.staff_id === staff?.id) ||
                    staff?.role === "CEO") &&
                    maintenance.status === "In Progress" && (
                      <Button
                        onClick={() =>
                          navigate(`/maintenance/${maintenance.id}`)
                        }
                        className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500"
                      >
                        View Details
                      </Button>
                    )}
                  {((staff?.role === "Maintenance Staff" &&
                    maintenance.staff_id === staff?.id) ||
                    staff?.role === "CEO" ||
                    staff?.role === "Maintenance Manager") &&
                    maintenance.status === "Done" && (
                      <Button
                        onClick={() => {
                          setReport(maintenance.report);
                          setMaintenanceId(maintenance.id);
                          setIsReportOpen(true);
                        }}
                        className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500"
                      >
                        Update Report
                      </Button>
                    )}
                </div>
              </div>
            ))}
          </div>
        )}

        {(staff?.role == "Maintenance Manager" || staff?.role === "CEO") && (
          <div className="items-center gap-2 w-full md:w-auto">
            <Button
              className="bg-gray-600 hover:bg-gray-900 hover:text-teal-300 mt-5"
              onClick={() => {
                fetchStaffList();
                fetchRideList();
                setIsCreateOpen(true);
              }}
            >
              Create Maintenance
            </Button>
          </div>
        )}
      </div>

      {isCreateOpen && (
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogContent className="bg-black border border-purple-800 shadow-lg">
            <DialogHeader className="flex-row justify-between items-center">
              <DialogTitle className="text-lg font-bold text-white">
                Create Maintenance
              </DialogTitle>

              <Button
                variant="ghost"
                size="icon"
                className="text-gray-400"
                onClick={() => setIsCreateOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </DialogHeader>

            <Select value={selectedRideId} onValueChange={setSelectedRideId}>
              <SelectTrigger className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500">
                {selectedRideId
                  ? rideList.find((ride) => ride.id === selectedRideId)?.name ||
                    selectedRideId
                  : "Select a ride"}
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border border-purple-800 text-white">
                <SelectItem key={"None"} value={"None"}>
                  None
                </SelectItem>
                {rideList.map((ride) => (
                  <SelectItem key={ride.id} value={ride.id}>
                    {ride.id} - {ride.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedStaffId} onValueChange={setSelectedStaffId}>
              <SelectTrigger className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500">
                {selectedStaffId
                  ? staffList.find((staff) => staff.id === selectedStaffId)
                      ?.name || selectedStaffId
                  : "Select a staff member"}
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border border-purple-800 text-white">
                <SelectItem key={"None"} value={"None"}>
                  None
                </SelectItem>
                {staffList.map((staff) => (
                  <SelectItem key={staff.id} value={staff.id}>
                    {staff.id} - {staff.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              type="text"
              placeholder="Enter Problem"
              value={problem}
              onChange={(e) => setProblem(e.target.value)}
              className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
            />

            <DialogFooter>
              <Button
                onClick={() => createMaintenance()}
                className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 rounded-md shadow-md"
              >
                Create
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {isDialogOpen && (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="bg-black border border-purple-800 shadow-lg">
            <DialogHeader className="flex-row justify-between items-center">
              <DialogTitle className="text-lg font-bold text-white">
                Accept Maintenance Request
              </DialogTitle>

              <Button
                variant="ghost"
                size="icon"
                className="text-gray-400"
                onClick={() => {
                  setIsDialogOpen(false);
                  setSelectedStaffId("None");
                }}
              >
                <X className="h-5 w-5" />
              </Button>
            </DialogHeader>

            <p className="text-gray-400 text-sm">
              Please assign maintenance staff to this report.
            </p>

            <Select value={selectedStaffId} onValueChange={setSelectedStaffId}>
              <SelectTrigger className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500">
                {selectedStaffId
                  ? staffList.find((staff) => staff.id === selectedStaffId)
                      ?.name || selectedStaffId
                  : "Select a staff member"}
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border border-purple-800 text-white">
                <SelectItem key={"None"} value={"None"}>
                  None
                </SelectItem>
                {staffList.map((staff) => (
                  <SelectItem key={staff.id} value={staff.id}>
                    {staff.id} - {staff.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <DialogFooter>
              <Button
                onClick={() => updateMaintenanceStatus("In Progress")}
                className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 rounded-md shadow-md"
              >
                Submit
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {isUpdateOpen && (
        <Dialog open={isUpdateOpen} onOpenChange={setIsUpdateOpen}>
          <DialogContent className="bg-black border border-purple-800 shadow-lg">
            <DialogHeader className="flex-row justify-between items-center">
              <DialogTitle className="text-lg font-bold  text-white">
                Update Maintenance
              </DialogTitle>

              <Button
                variant="ghost"
                size="icon"
                className="text-gray-400"
                onClick={() => setIsUpdateOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </DialogHeader>

            <Select value={selectedStaffId} onValueChange={setSelectedStaffId}>
              <SelectTrigger className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500">
                {selectedStaffId
                  ? staffList.find((staff) => staff.id === selectedStaffId)
                      ?.name || selectedStaffId
                  : "Select a staff member"}
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border border-purple-800 text-white">
                <SelectItem key={"None"} value={"None"}>
                  None
                </SelectItem>
                {staffList.map((staff) => (
                  <SelectItem key={staff.id} value={staff.id}>
                    {staff.id} - {staff.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              type="text"
              placeholder="Enter Problem"
              value={problem}
              onChange={(e) => setProblem(e.target.value)}
              className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
            />

            <DialogFooter>
              <Button
                onClick={updateMaintenance}
                className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 rounded-md shadow-md"
                disabled={loading}
              >
                Update Item
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {isReportOpen && (
        <Dialog open={isReportOpen} onOpenChange={setIsReportOpen}>
          <DialogContent className="bg-black border border-purple-800 shadow-lg">
            <DialogHeader className="flex-row justify-between items-center">
              <DialogTitle className="text-lg font-bold text-white">
                Update Maintenance Report
              </DialogTitle>
              <Button
                variant="ghost"
                size="icon"
                className="text-gray-400"
                onClick={() => {
                  setIsReportOpen(false);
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
                onClick={() => updateReport(maintenanceId)}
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
