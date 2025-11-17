import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { FiTag, FiPackage, FiDollarSign, FiFileText, FiCalendar } from "react-icons/fi";

export default function SalesItems() {
  const [fields, setFields] = useState({
    itemName: "",
    quantitySold: "",
    sellingPrice: "",
    notes: "",
    salesDate: "",
  });
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [activeField, setActiveField] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const [history, setHistory] = useState({
    itemName: [],
    quantitySold: [],
    sellingPrice: [],
    notes: [],
  });

  const [dynamicItems, setDynamicItems] = useState([]);
  const [itemStocks, setItemStocks] = useState({}); // key: item_name.toLowerCase()

  useEffect(() => {
    const timeout = setTimeout(() => setPageLoading(false), 1000);
    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    // Load saved history
    const saved = JSON.parse(localStorage.getItem("salesItemsHistory")) || {};
    setHistory({
      itemName: saved.itemName || [],
      quantitySold: saved.quantitySold || [],
      sellingPrice: saved.sellingPrice || [],
      notes: saved.notes || [],
    });

    // Fetch buying items from backend
    const fetchItems = async () => {
      try {
        const res = await axios.get("http://localhost:3000/api/items"); // your route
        const items = res.data || [];
        setDynamicItems(items.map(i => i.item_name));

        // Normalize stock info
        const stocks = {};
        items.forEach(i => {
          stocks[i.item_name.toLowerCase().trim()] = {
            stock_units: parseFloat(i.stock_units ?? 0),
            unit_per_pocket: parseFloat(i.unit_per_pocket ?? 0),
          };
        });
        setItemStocks(stocks);
      } catch (err) {
        console.error("Error fetching buying items:", err);
      }
    };
    fetchItems();
  }, []);

  const getToday = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = (today.getMonth() + 1).toString().padStart(2, "0");
    const day = today.getDate().toString().padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const getSuggestions = (field, value) => {
    const lastWord = value.split(",").pop().trim().toLowerCase();
    if (!lastWord) return [];

    const options = [...(history[field] || []), ...dynamicItems];
    return Array.from(new Set(options)).filter(opt =>
      String(opt).toLowerCase().startsWith(lastWord)
    );
  };

  const handleChange = (field, value) => {
    setFields(prev => ({ ...prev, [field]: value }));
    setActiveField(field);
    const sug = getSuggestions(field, value);
    setSuggestions(sug);
    setShowSuggestions(sug.length > 0);
    setActiveIndex(-1);
  };

  const handleSelectSuggestion = (field, suggestion) => {
    const parts = fields[field].split(",");
    parts[parts.length - 1] = suggestion;
    setFields(prev => ({ ...prev, [field]: parts.join(", ") + ", " }));
    setShowSuggestions(false);
  };

  const handleBlur = (field) => {
    setFields(prev => ({
      ...prev,
      [field]: prev[field].replace(/,\s*$/, "")
    }));
    setShowSuggestions(false);
  };

  const handleKeyDown = (field, e) => {
    if (!showSuggestions || suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex(prev => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex(prev => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      handleSelectSuggestion(field, suggestions[activeIndex]);
      setActiveIndex(-1);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { itemName, quantitySold, sellingPrice, notes, salesDate } = fields;

    if (!salesDate) {
      alert("Please select a sales date.");
      return;
    }

    const items = itemName.split(",").map(i => i.trim()).filter(Boolean);
    const quantities = quantitySold.split(",").map(q => q.trim()).filter(Boolean);
    const prices = sellingPrice.split(",").map(p => parseFloat(p.trim())).filter(Boolean);
    const notesList = notes.split(",").map(n => n.trim());

    if (!items.length || !quantities.length || !prices.length) {
      alert("Please fill all required fields.");
      return;
    }

    if (items.length !== quantities.length || items.length !== prices.length) {
      alert("Each item must have a quantity and price.");
      return;
    }

    setLoading(true);
    try {
      const newHistory = { ...history };

      for (let i = 0; i < items.length; i++) {
        const itemKey = items[i].toLowerCase().trim();
        const stockInfo = itemStocks[itemKey];
        if (!stockInfo) {
          alert(`Stock info for '${items[i]}' not found.`);
          continue;
        }

        let qtyToSell;
        if (quantities[i].toLowerCase().includes("pocket")) {
          qtyToSell = stockInfo.unit_per_pocket; // sell one pocket
        } else {
          qtyToSell = parseFloat(quantities[i]);
          if (isNaN(qtyToSell)) {
            alert(`Invalid quantity for '${items[i]}'`);
            continue;
          }
        }

        if (qtyToSell > stockInfo.stock_units) {
          alert(`Not enough stock for '${items[i]}'. Available: ${stockInfo.stock_units}`);
          continue;
        }

        const newStockUnits = parseFloat((stockInfo.stock_units - qtyToSell).toFixed(2));

        // Prepare data for backend
        const data = {
          item_name: items[i],
          quantity_sold: qtyToSell,
          selling_price: prices[i],
          notes: notesList[i] || "",
          sale_date: salesDate,
        };

        await axios.post("http://localhost:3000/api/sales/create", data);

        // Update local stock info
        setItemStocks(prev => ({
          ...prev,
          [itemKey]: {
            ...prev[itemKey],
            stock_units: newStockUnits
          }
        }));

        // Update history
        newHistory.itemName.push(items[i]);
        newHistory.quantitySold.push(quantities[i]);
        newHistory.sellingPrice.push(prices[i]);
        if (notesList[i]) newHistory.notes.push(notesList[i]);
      }

      // Remove duplicates
      Object.keys(newHistory).forEach(key => {
        newHistory[key] = Array.from(new Set(newHistory[key]));
      });

      setHistory(newHistory);
      localStorage.setItem("salesItemsHistory", JSON.stringify(newHistory));

      setFields({ itemName: "", quantitySold: "", sellingPrice: "", notes: "", salesDate: getToday() });
      alert("✅ Sales recorded successfully!");
    } catch (err) {
      console.error("Error creating sale:", err);
      alert(err.response?.data?.message || "❌ Failed to save sales.");
    } finally {
      setLoading(false);
    }
  };

  const renderInput = (field, label, icon, placeholder, value, type = "text") => (
    <div className="relative">
      <label className="flex items-center gap-2 text-gray-700 font-semibold mb-2">{icon} {label}</label>
      <input
        type={type}
        value={value}
        onChange={e => handleChange(field, e.target.value)}
        onKeyDown={e => handleKeyDown(field, e)}
        onBlur={() => handleBlur(field)}
        placeholder={placeholder}
        className="w-full border border-gray-300 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-pink-400"
      />
      {showSuggestions && activeField === field && suggestions.length > 0 && (
        <ul className="absolute bg-white border border-gray-300 rounded-lg mt-1 w-full max-h-40 overflow-y-auto z-10">
          {suggestions.map((s, i) => (
            <li
              key={i}
              onMouseDown={() => handleSelectSuggestion(field, s)}
              className={`p-2 cursor-pointer ${i === activeIndex ? "bg-pink-200" : "hover:bg-pink-100"}`}
            >
              {s}
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  if (pageLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="text-blue-500 font-bold text-2xl animate-pulse">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center min-h-screen bg-gray-100 py-10 gap-8">
      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.2, ease: "easeInOut" }}
        className="w-full max-w-3xl bg-white p-10 rounded-2xl shadow-xl border border-gray-200"
      >
        <h2 className="text-3xl font-bold mb-6 text-gray-700">💵 Add Sales Items</h2>
        <form className="space-y-6" onSubmit={handleSubmit}>
          {renderInput("itemName", "Item Name(s)", <FiTag />, "e.g., sugar, tea, coffee", fields.itemName)}
          {renderInput("quantitySold", "Quantity Sold", <FiPackage />, "e.g., 1, 1 pocket, 3.5", fields.quantitySold)}
          {renderInput("sellingPrice", "Selling Price (ETB)", <FiDollarSign />, "e.g., 100,200,150", fields.sellingPrice)}
          {renderInput("notes", "Notes", <FiFileText />, "Optional", fields.notes)}
          {renderInput("salesDate", "Sales Date", <FiCalendar />, "", fields.salesDate, "date")}

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-pink-500 text-white font-semibold rounded-xl hover:bg-pink-600 hover:shadow-lg transition duration-300 disabled:opacity-60"
          >
            {loading ? "Saving..." : "💾 Submit Sales"}
          </motion.button>
        </form>
      </motion.div>
    </div>
  );
}
