import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";

import "./App.css";
import LandingPage from "./pages/landingPage";
import LoginPage from "./pages/login";
import RidesPage from "./pages/rides/allRides";
import StoresPage from "./pages/stores/allStores";
import RestaurantsPage from "./pages/restaurants/allRestaurants";
import TestPage from "./pages/testPage";
import CreateCustomerPage from "./pages/staffs/createCustomer";
import { AuthProvider } from "./context/auth";
import CreateRestaurantPage from "./pages/staffs/createRestaurant";
import CreateStorePage from "./pages/staffs/createStore";
import CreateRidePage from "./pages/staffs/createRide";
import CreateStaffPage from "./pages/staffs/createStaff";
import { ToastContainer } from "react-toastify";
import ProposalListPage from "./pages/staffs/proposal";
import StoreDetailPage from "./pages/stores/store";
import RestaurantDetailPage from "./pages/restaurants/restaurant";
import RideDetailPage from "./pages/rides/ride";
import CreateMenuPage from "./pages/staffs/createMenu";
import CreateSouvenirPage from "./pages/staffs/createSouvenir";
import TopUpBalancePage from "./pages/customers/topupBalance";
import LostAndFoundPage from "./pages/customers/lostandfound";
import CreateLostAndFoundItemPage from "./pages/staffs/createLostAndFound";
import MaintenanceListPage from "./pages/staffs/allMaintenance";
import MaintenanceDetailPage from "./pages/staffs/maintenance";
import Chat from "./pages/chat";
import OfficialChat from "./pages/staffs/officialChat";
import BroadcastPage from "./pages/staffs/broadcast";
import NotificationsPage from "./pages/notification";
import TransactionsPage from "./pages/transaction";
import { UiProvider } from "./context/ui";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <UiProvider>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/rides" element={<RidesPage />} />
          <Route path="/stores" element={<StoresPage />} />
          <Route path="/restaurants" element={<RestaurantsPage />} />
          <Route path="/topup" element={<TopUpBalancePage />} />
          <Route path="/lostandfound" element={<LostAndFoundPage />} />
          <Route path="/create-staff" element={<CreateStaffPage />} />
          <Route path="/create-customer" element={<CreateCustomerPage />} />
          <Route path="/create-restaurant" element={<CreateRestaurantPage />} />
          <Route path="/create-ride" element={<CreateRidePage />} />
          <Route path="/create-store" element={<CreateStorePage />} />
          <Route
            path="/create-lost-and-found"
            element={<CreateLostAndFoundItemPage />}
          />
          <Route
            path="/create-menu/:restaurantId"
            element={<CreateMenuPage />}
          />
          <Route
            path="/create-souvenir/:storeId"
            element={<CreateSouvenirPage />}
          />
          <Route path="/maintenances" element={<MaintenanceListPage />} />
          <Route
            path="/maintenance/:maintenanceId"
            element={<MaintenanceDetailPage />}
          />
          <Route path="/proposal" element={<ProposalListPage />} />
          <Route path="/store/:storeId" element={<StoreDetailPage />} />
          <Route
            path="/restaurant/:restaurantId"
            element={<RestaurantDetailPage />}
          />
          <Route path="/ride/:rideId" element={<RideDetailPage />} />
          <Route path="/chat-official" element={<OfficialChat />} />
          <Route path="/chat/:chatId" element={<Chat />} />
          <Route path="/secret-egg" element={<TestPage />} />
          <Route path="/broadcast" element={<BroadcastPage />} />
          <Route path="/notification" element={<NotificationsPage />} />
          <Route path="/transaction" element={<TransactionsPage />} />
          <Route path="/*" element={<LandingPage />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </AuthProvider>
  </UiProvider>
);
