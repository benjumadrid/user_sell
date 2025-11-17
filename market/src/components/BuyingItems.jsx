import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import {
  FiTag,
  FiPackage,
  FiDollarSign,
  FiTruck,
  FiFileText,
  FiCalendar,
} from "react-icons/fi";

export default function BuyingItems() {
  const [fields, setFields] = useState({
    item_name: "",
    quantity: "",
    unit_per_pocket: "",
    price: "",
    taxi_fee: "",
    notes: "",
    purchased_date: "",
  });

  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeField, setActiveField] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    const timeout = setTimeout(() => setPageLoading(false), 1000);
    return () => clearTimeout(timeout);
  }, []);

  const getToday = () => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, "0");
    const d = String(today.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  // 🔹 Remove trailing comma
  const cleanTrailingComma = (value) => value.replace(/,\s*$/, "");

  // 🔹 Handle change
  const handleChange = async (field, value) => {
    setFields((prev) => ({ ...prev, [field]: value }));
    setActiveField(field);

    if (field === "item_name") {
      const lastItem = value.split(",").pop().trim();
      if (lastItem.length > 0) {
        try {
          const res = await axios.get(
            `http://localhost:3000/api/items/search?name=${lastItem}`
          );
          const filtered = res.data.filter((item) =>
            item.item_name.toLowerCase().includes(lastItem.toLowerCase())
          );
          setSuggestions(filtered);
          setShowSuggestions(filtered.length > 0);
          setActiveIndex(-1);
        } catch (err) {
          console.error("Error fetching suggestions:", err);
        }
      } else {
        setSuggestions([]);
        setShowSuggestions(false);
        setActiveIndex(-1);
      }
    }
  };

  // 🔹 Handle blur (remove trailing comma)
  const handleBlur = (field) => {
    setFields((prev) => ({
      ...prev,
      [field]: cleanTrailingComma(prev[field]),
    }));
    if (field === "item_name") setShowSuggestions(false);
  };

  // 🔹 Suggestion click
  const handleSuggestionClick = (suggestion) => {
    const parts = fields.item_name.split(",");
    parts[parts.length - 1] = suggestion;
    setFields((prev) => ({ ...prev, item_name: parts.join(", ") + ", " }));
    setShowSuggestions(false);
    setActiveIndex(-1);
  };

  // 🔹 Keyboard nav for suggestions
  const handleKeyDown = (e) => {
    if (!showSuggestions || suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0) {
        handleSuggestionClick(suggestions[activeIndex].item_name);
      }
    }
  };

  // 🔹 Submit
  const handleSubmit = async (e) => {
    e.preventDefault();

    const { item_name, quantity, unit_per_pocket, price, taxi_fee, notes, purchased_date } =
      fields;

    const items = item_name.split(",").map((i) => i.trim()).filter(Boolean);
    const quantities = quantity.split(",").map((q) => q.trim());
    const units = unit_per_pocket.split(",").map((u) => u.trim());
    const prices = price.split(",").map((p) => p.trim());
    const taxis = taxi_fee.split(",").map((t) => t.trim());
    const notesList = notes.split(",").map((n) => n.trim());

    // 🔹 Ensure lengths match
    const lengths = [items.length, quantities.length, units.length, prices.length];
    if (!lengths.every((len) => len === items.length)) {
      alert("⚠️ The number of items, quantities, units, and prices must match.");
      return;
    }

    if (!items.length || !purchased_date) {
      alert("⚠️ Please fill all required fields.");
      return;
    }

    setLoading(true);
    try {
      let alertMessage = "";

      for (let i = 0; i < items.length; i++) {
        const data = {
          item_name: items[i],
          quantity: parseFloat(quantities[i]),
          unit_per_pocket: parseFloat(units[i]),
          price: parseFloat(prices[i]),
          taxi_fee: parseFloat(taxis[i] || 0),
          notes: notesList[i] || "",
          purchased_date,
        };

        const total = data.quantity * data.price + data.taxi_fee;
        alertMessage += `📦 ${data.item_name} - Total: ${total.toFixed(2)} ETB\n`;

        await axios.post("http://localhost:3000/api/items/create", data);
      }

      alert("✅ Items added successfully!\n\n" + alertMessage);

      setFields({
        item_name: "",
        quantity: "",
        unit_per_pocket: "",
        price: "",
        taxi_fee: "",
        notes: "",
        purchased_date: getToday(),
      });
      setShowSuggestions(false);
      setActiveIndex(-1);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "❌ Failed to add items.");
    } finally {
      setLoading(false);
    }
  };

  const renderInput = (field, label, icon, placeholder, type = "text") => (
    <div className="relative">
      <label className="flex items-center gap-2 text-gray-700 font-semibold mb-2">
        {icon} {label}
      </label>

      {field === "item_name" ? (
        <div className="relative">
          <input
            type="text"
            value={fields[field]}
            onChange={(e) => handleChange(field, e.target.value)}
            onBlur={() => handleBlur(field)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="w-full border-2 border-gray-300 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-pink-400"
            autoComplete="off"
          />
          {showSuggestions && suggestions.length > 0 && (
            <ul className="absolute z-10 bg-white border border-gray-300 rounded-lg shadow-md mt-1 w-full max-h-40 overflow-y-auto">
              {suggestions.map((item, index) => (
                <li
                  key={index}
                  onClick={() => handleSuggestionClick(item.item_name)}
                  className={`px-3 py-2 cursor-pointer ${
                    index === activeIndex ? "bg-pink-200" : "hover:bg-pink-100"
                  }`}
                >
                  {item.item_name}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <input
          type={type}
          value={fields[field]}
          onChange={(e) => handleChange(field, e.target.value)}
          onBlur={() => handleBlur(field)}
          placeholder={placeholder}
          className="w-full border-2 border-gray-300 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-pink-400"
        />
      )}
    </div>
  );

  if (pageLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="text-blue-500 font-bold text-2xl animate-pulse">
          Loading...
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center min-h-screen bg-gray-100 py-10">
      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.2, ease: "easeInOut" }}
        className="w-full max-w-3xl bg-white p-10 rounded-2xl shadow-xl border-2 border-gray-200"
      >
        <h2 className="text-3xl font-bold mb-6 text-gray-700">🛒 Add Buying Items</h2>

        <form className="space-y-6" onSubmit={handleSubmit}>
          {renderInput("item_name", "Item Name(s)", <FiTag />, "e.g., Sugar, Coffee")}
          {renderInput("quantity", "Quantity", <FiPackage />, "e.g., 10, 5")}
          {renderInput("unit_per_pocket", "Unit per Pocket", <FiPackage />, "e.g., 12, 6")}
          {renderInput("price", "Price (ETB)", <FiDollarSign />, "e.g., 100, 50")}
          {renderInput("taxi_fee", "Taxi Fee (ETB)", <FiTruck />, "Optional, e.g., 5, 2")}
          {renderInput("notes", "Notes", <FiFileText />, "Optional, e.g., note1, note2")}
          {renderInput("purchased_date", "Purchased Date", <FiCalendar />, "", "date")}

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-pink-500 text-white font-semibold rounded-xl hover:bg-pink-600 hover:shadow-lg transition duration-300 disabled:opacity-60"
          >
            {loading ? "Saving..." : "💾 Submit Items"}
          </motion.button>
        </form>
      </motion.div>
    </div>
  );
}
