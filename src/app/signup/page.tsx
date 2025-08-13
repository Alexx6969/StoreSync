// src/app/signup/page.tsx
"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

type Role = "OWNER" | "EMPLOYEE";

export default function SignupPage() {
  const router = useRouter();
  const search = useSearchParams();
  const initialRole = (search.get("role") as Role) || "OWNER";

  const [role, setRole] = useState<Role>(initialRole);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    name: "",
    businessName: "",
    businessCode: "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string>("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((s) => ({ ...s, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const body =
      role === "OWNER"
        ? {
            email: formData.email,
            password: formData.password,
            name: formData.name,
            role: "OWNER" as const,
            businessName: formData.businessName,
          }
        : {
            email: formData.email,
            password: formData.password,
            name: formData.name,
            role: "EMPLOYEE" as const,
            businessId: formData.businessCode, // join code / business id
          };

    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = (await res.json()) as { error?: string; user?: unknown };
    setLoading(false);

    if (!res.ok) {
      setMessage(data.error ?? "Signup failed");
      return;
    }

    setMessage("✅ Account created! Redirecting…");
    router.push("/dashboard"); // or use next param if you pass one
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100 p-6">
      <div className="w-full max-w-md bg-white rounded-lg shadow-lg p-8">
        <h1 className="text-2xl font-bold mb-4 text-center">StoreSync Signup</h1>

        <div className="flex mb-6 bg-gray-100 rounded-lg p-1">
          <button
            type="button"
            onClick={() => setRole("OWNER")}
            className={`flex-1 py-2 rounded-md ${
              role === "OWNER" ? "bg-blue-500 text-white" : "text-gray-600"
            }`}
          >
            Business Owner
          </button>
          <button
            type="button"
            onClick={() => setRole("EMPLOYEE")}
            className={`flex-1 py-2 rounded-md ${
              role === "EMPLOYEE" ? "bg-blue-500 text-white" : "text-gray-600"
            }`}
          >
            Employee
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            name="name"
            placeholder="Full Name"
            value={formData.name}
            onChange={handleChange}
            className="w-full p-2 border rounded"
          />
          <input
            name="email"
            placeholder="Email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            className="w-full p-2 border rounded"
          />
          <input
            name="password"
            placeholder="Password"
            type="password"
            value={formData.password}
            onChange={handleChange}
            className="w-full p-2 border rounded"
          />

          {role === "OWNER" && (
            <input
              name="businessName"
              placeholder="Business Name"
              value={formData.businessName}
              onChange={handleChange}
              className="w-full p-2 border rounded"
            />
          )}

          {role === "EMPLOYEE" && (
            <input
              name="businessCode"
              placeholder="Business Code"
              value={formData.businessCode}
              onChange={handleChange}
              className="w-full p-2 border rounded"
            />
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-500 text-white py-2 rounded hover:bg-blue-600 disabled:opacity-50"
          >
            {loading ? "Creating account..." : "Sign Up"}
          </button>
        </form>

        {message && <p className="mt-4 text-center text-sm text-blue-600">{message}</p>}
      </div>
    </div>
  );
}
