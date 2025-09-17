"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/navbars/navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth";
import { showToast } from "@/components/utility/toastifyUtil";
import { useNavigate } from "react-router";
import { invoke } from "@tauri-apps/api/core";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { ArrowLeft, X } from "lucide-react";
import { ToastContainer } from "react-toastify";

export default function ProposalListPage() {
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [selectedProposal, setSelectedProposal] = useState<Proposal | null>(
    null
  );
  const [updateReason, setUpdateReason] = useState("");
  const [newStatus, setNewStatus] = useState<"Accepted" | "Rejected" | null>(
    null
  );
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const navigate = useNavigate();
  const { staff } = useAuth();

  useEffect(() => {
    if (
      staff?.role !== "CEO" &&
      staff?.role !== "CFO" &&
      staff?.role !== "COO" &&
      staff?.role !== "Ride Manager" &&
      staff?.role !== "Retail Manager" &&
      staff?.role !== "F&B Supervisor"
    ) {
      showToast("You do not have permission to view proposals", "error");
      navigate("/");
    }
    fetchProposals();
  }, []);

  async function fetchProposals() {
    try {
      const response = await invoke<ApiResponse<Proposal[]>>(
        "get_all_proposals"
      );
      let allProposals = response.data || [];

      const roleFilters: Record<string, string[]> = {
        CEO: ["RS", "SR"],
        CFO: ["RS"],
        COO: ["RD"],
        "F&B Supervisor": ["RS"],
        "Retail Manager": ["SR"],
        "Ride Manager": ["RD"],
      };

      const allowedPrefixes = roleFilters[staff!.role.toString()] || [];

      const filteredProposals = allProposals.filter((proposal) =>
        allowedPrefixes.some((prefix) => proposal.type.startsWith(prefix))
      );

      setProposals(filteredProposals);
    } catch (error) {
      console.error("Failed to fetch proposals:", error);
      showToast("Error fetching proposals", "error");
    }
  }

  function openDialog(proposal: Proposal, status: "Accepted" | "Rejected") {
    setSelectedProposal(proposal);
    setNewStatus(status);
    setUpdateReason("");
    setIsDialogOpen(true);
  }

  async function deleteType(id: string) {
    if (id.startsWith("RD")) {
      await invoke("delete_ride_by_id", {
        payload: {
          id,
        },
      });
    } else if (id.startsWith("SR")) {
      await invoke("delete_store_by_id", {
        payload: {
          id,
        },
      });
    }
  }

  async function updateType(status: string) {
    if (selectedProposal?.type.startsWith("RS")) {
      try {
        const response = await invoke<{ status: string; message?: string }>(
          "update_restaurant_status",
          {
            payload: {
              id: selectedProposal.type,
              status,
            },
          }
        );

        if (response.status === "error") {
          showToast(response.message || "Failed to update restaurant", "error");
        }
      } catch (error) {
        console.error("Failed to update restaurant:", error);
        showToast("Error updating restaurant", "error");
      }
    } else if (selectedProposal?.type.startsWith("RD")) {
      try {
        const response = await invoke<{ status: string; message?: string }>(
          "update_ride_status",
          {
            payload: {
              id: selectedProposal.type,
              status,
            },
          }
        );

        if (response.status === "error") {
          showToast(response.message || "Failed to update ride", "error");
        } else {
          console.log(response.message);
        }
      } catch (error) {
        console.error("Failed to update ride:", error);
        showToast("Error updating ride", "error");
      }
    } else if (selectedProposal?.type.startsWith("SR")) {
      try {
        const response = await invoke<{ status: string; message?: string }>(
          "update_store_status",
          {
            payload: {
              id: selectedProposal.type,
              status,
            },
          }
        );

        if (response.status === "error") {
          showToast(response.message || "Failed to update store", "error");
        } else {
          console.log(response.message);
        }
      } catch (error) {
        console.error("Failed to update store:", error);
        showToast("Error updating store", "error");
      }
    }
  }

  async function updateProposal() {
    if (!selectedProposal || !newStatus) return;

    try {
      const response = await invoke<{ status: string; message?: string }>(
        "update_proposal",
        {
          payload: {
            id: selectedProposal.id,
            status: newStatus,
            reason: updateReason,
          },
        }
      );

      if (response.status === "error") {
        showToast(response.message || "Failed to update proposal", "error");
      } else {
        // showToast("Proposal updated successfully", "success");
        console.log(selectedProposal.status);
        if (selectedProposal.status === "Pending") {
          let status = newStatus == "Accepted" ? "Open" : "Rejected";
          await updateType(status);
        } else if (selectedProposal.status === "Removing") {
          console.log("Masuk Sini");
          if (newStatus === "Accepted") {
            console.log("Masuk Sini2");
            await deleteType(selectedProposal.type);
          }
        }
        setIsDialogOpen(false);
        fetchProposals();
      }
    } catch (error) {
      console.error("Failed to update proposal:", error);
      showToast("Error updating proposal", "error");
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-black">
      <Navbar />
      <div className="w-full max-w-4xl bg-black p-6 rounded-lg shadow-lg border border-purple-800">
        <div className="mb-6 flex justify-between items-center">
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-cyan-400">
            Proposal Management
          </h1>
          <Button
            onClick={() => navigate("/")}
            className="bg-transparent p-0 hover:bg-transparent hover:underline flex items-center"
          >
            <ArrowLeft />
            Go Back
          </Button>
        </div>

        {proposals.length === 0 ? (
          <p className="text-gray-400 text-center">No proposals found.</p>
        ) : (
          <div className="space-y-4">
            {proposals.map((proposal) => (
              <div
                key={proposal.id}
                className="flex justify-between items-center bg-gray-900 p-4 rounded-lg border border-purple-800 shadow-md"
              >
                <div>
                  <h2 className="text-lg font-bold text-white">
                    {proposal.type}
                  </h2>
                  <p
                    className={`text-sm ${
                      proposal.status === "Pending"
                        ? "text-yellow-400"
                        : proposal.status === "Removing"
                        ? "text-red-400"
                        : "text-gray-400"
                    }`}
                  >
                    Status: {proposal.status}
                  </p>
                  {proposal.reason && (
                    <p className="text-xs text-gray-400 mt-1">
                      Reason: {proposal.reason}
                    </p>
                  )}
                </div>

                {(proposal.status === "Pending" ||
                  proposal.status === "Removing") &&
                  (staff!.role === "CEO" ||
                    staff!.role === "CFO" ||
                    staff!.role === "COO") && (
                    <div className="flex gap-2">
                      <Button
                        onClick={() => openDialog(proposal, "Accepted")}
                        className="bg-green-500 hover:bg-green-600 text-white"
                      >
                        Approve
                      </Button>
                      <Button
                        onClick={() => openDialog(proposal, "Rejected")}
                        className="bg-red-500 hover:bg-red-600 text-white"
                      >
                        Reject
                      </Button>
                    </div>
                  )}
              </div>
            ))}
          </div>
        )}
      </div>

      {isDialogOpen && (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="bg-black border border-purple-800 shadow-lg">
            <DialogHeader className="flex-row justify-between items-center">
              <DialogTitle className="text-lg font-bold text-white">
                {newStatus === "Accepted"
                  ? "Approve Proposal"
                  : "Reject Proposal"}
              </DialogTitle>

              <Button
                variant="ghost"
                size="icon"
                className="text-gray-400"
                onClick={() => setIsDialogOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </DialogHeader>

            <p className="text-gray-400 text-sm">
              Please provide a reason for{" "}
              {newStatus === "Accepted" ? "approving" : "rejecting"} this
              proposal.
            </p>

            <Input
              type="text"
              placeholder="Enter reason"
              value={updateReason}
              onChange={(e) => setUpdateReason(e.target.value)}
              className="w-full p-3 bg-gray-900 text-white border border-purple-800 rounded-md focus:ring-2 focus:ring-blue-500"
            />

            <DialogFooter>
              <Button
                onClick={updateProposal}
                className="w-full p-3 text-lg font-semibold bg-gradient-to-r from-purple-500 to-blue-500 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 rounded-md shadow-md"
              >
                Update Proposal
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
      <ToastContainer />
    </div>
  );
}
