import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import Nav from "./components/Nav";
import Login from "./components/Login";
import Welcome from "./components/Welcome";
import BuyingItems from "./components/BuyingItems";
import BuyingHistory from "./components/BuyingHistory";
import SalesItems from "./components/SalesItems";
import SalesHistory from "./components/SalesHistory";
import Report from "./components/Report"; // ✅ new component
import Inventory from "./components/inventory.jsx"; // ✅ Added Inventory import
import Loading from "./components/Loading";

function AppContent() {
  const [loading, setLoading] = useState(false);
  const location = useLocation();

  useEffect(() => {
    // Skip loading on login page
    if (location.pathname === "/") return;

    setLoading(true);
    const timeout = setTimeout(() => setLoading(false), 1500);
    return () => clearTimeout(timeout);
  }, [location]);

  return (
    <>
      {/* ✅ Always show Nav */}
      <Nav />

      {/* ✅ Loading only for non-login pages */}
      {location.pathname !== "/" && <Loading isVisible={loading} />}

      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/buying-items" element={<BuyingItems />} />
        <Route path="/buying-history" element={<BuyingHistory />} />
        <Route path="/sales-items" element={<SalesItems />} />
        <Route path="/sales-history" element={<SalesHistory />} />
        <Route path="/reports" element={<Report />} /> {/* ✅ New Report route */}
        <Route path="/inventory" element={<Inventory />} /> {/* ✅ Inventory route */}
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
