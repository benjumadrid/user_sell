import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiEye, FiEyeOff, FiPhone, FiLock } from "react-icons/fi";
import { motion } from "framer-motion";

export default function Login() {
  const [phone, setPhone] = useState(""); // EMPTY on load
  const [password, setPassword] = useState(""); // EMPTY on load
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!phone || !password) return alert("📌 Fill both fields");

    const cleanedPhone = phone.replace(/\s+/g, "");
    const normalizedPhone = cleanedPhone.startsWith("+251")
      ? "0" + cleanedPhone.slice(4)
      : cleanedPhone;

    try {
      const res = await fetch("http://localhost:3000/api/users/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: normalizedPhone, password }),
      });

      const data = await res.json();
      if (!res.ok) return alert("❌ Not authorized");

      navigate("/welcome", {
        state: { username: data.user.username || data.user.phone },
      });
    } catch (err) {
      console.error(err);
      alert("⚠️ Server error. Try again later.");
    }
  };

  return (
    <div className="flex items-start justify-center min-h-screen bg-gradient-to-b from-gray-100 via-white to-gray-100 mt-2">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="w-full max-w-md bg-white p-12 rounded-2xl shadow-2xl border border-gray-200"
      >
        <h1 className="text-4xl font-bold text-center text-gray-800 mb-10">
          Login
        </h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Phone */}
          <div>
            <label className="block text-gray-700 text-sm font-medium mb-2">
              Phone
            </label>
            <div className="relative">
              <FiPhone
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={20}
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-400 rounded-xl focus:ring-2 focus:ring-pink-400 focus:outline-none text-gray-700"
                placeholder="Enter phone number"
                autoComplete="on"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-gray-700 text-sm font-medium mb-2">
              Password
            </label>
            <div className="relative">
              <FiLock
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={20}
              />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-12 py-3 border border-gray-400 rounded-xl focus:ring-2 focus:ring-pink-400 focus:outline-none text-gray-700"
                placeholder="Enter password"
                autoComplete="off"
              />
              <span
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 cursor-pointer hover:text-gray-700"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <FiEye size={22} /> : <FiEyeOff size={22} />}
              </span>
            </div>
          </div>

          {/* Login Button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            type="submit"
            className="w-full py-3 bg-pink-500 text-white font-semibold rounded-xl hover:bg-pink-600 hover:shadow-lg transition duration-300"
          >
            Login
          </motion.button>
        </form>
      </motion.div>
    </div>
  );
}
