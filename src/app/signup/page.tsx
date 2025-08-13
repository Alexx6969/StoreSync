"use client"

import { useState, type ChangeEvent, type FormEvent } from "react"

/**
 * /signup – unified Auth page (Sign Up / Log In, Owner / Employee)
 * - After SIGNUP: auto-login, then full redirect by role (OWNER → /admin, EMPLOYEE → /dashboard)
 * - After LOGIN: full redirect by actual user role from server
 * - Clean, modern styling with Tailwind
 */
export default function AuthPage() {
  // UI state
  const [mode, setMode] = useState<"SIGNUP" | "LOGIN">("SIGNUP")
  const [role, setRole] = useState<"OWNER" | "EMPLOYEE">("OWNER")
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  // Form state
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    businessName: "",
    businessCode: "",
  })

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setForm((s) => ({ ...s, [name]: value }))
  }

  // Helpers
  const redirectByRole = (userRole: string | undefined) => {
    const target = userRole === "OWNER" ? "/admin" : "/dashboard"
    // Full navigation so cookies are applied and middleware runs
    window.location.assign(target)
  }

  const loginWith = async (email: string, password: string) => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data?.error || "Login failed")
    return data
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage(null)

    try {
      if (mode === "LOGIN") {
        // Login directly
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: form.email, password: form.password }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data?.error || "Invalid email or password")
        setMessage("✅ Success! Redirecting…")
        redirectByRole(data?.user?.role)
        return
      }

      // SIGNUP flow
      const payload =
        role === "OWNER"
          ? {
              name: form.name,
              email: form.email,
              password: form.password,
              role: "OWNER",
              businessName: form.businessName,
            }
          : {
              name: form.name,
              email: form.email,
              password: form.password,
              role: "EMPLOYEE",
              businessCode: form.businessCode, // your signup route expects businessCode
            }

      const signRes = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const signData = await signRes.json().catch(() => ({}))
      if (!signRes.ok) {
        throw new Error(signData?.error || "Signup failed")
      }

      // Immediately log in with the same credentials
      const loginData = await loginWith(form.email, form.password)
      setMessage("✅ Account created! Redirecting…")
      // Use actual role from server response to decide
      redirectByRole(loginData?.user?.role)
    } catch (err: any) {
      setMessage(`❌ ${err?.message || "Something went wrong"}`)
    } finally {
      setLoading(false)
    }
  }

  // Basic validators (UI only; server still validates)
  const ownerSignupInvalid =
    mode === "SIGNUP" && role === "OWNER" && (!form.name || !form.email || !form.password || !form.businessName)
  const employeeSignupInvalid =
    mode === "SIGNUP" && role === "EMPLOYEE" && (!form.name || !form.email || !form.password || !form.businessCode)
  const loginInvalid = mode === "LOGIN" && (!form.email || !form.password)

  const disableSubmit =
    loading || (mode === "LOGIN" ? loginInvalid : role === "OWNER" ? ownerSignupInvalid : employeeSignupInvalid)

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-indigo-50 to-purple-50 flex">
      {/* Left brand / marketing panel */}
      <section className="hidden lg:flex w-1/2 items-center justify-center p-12">
        <div className="max-w-md">
          <div className="inline-flex items-center gap-2 rounded-full border bg-white/70 px-3 py-1 text-xs text-gray-600 mb-4">
            <span className="h-2 w-2 rounded-full bg-green-500" /> StoreSync
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-gray-900">
            StoreSync
          </h1>
          <p className="mt-4 text-gray-600 leading-relaxed">
            A universal POS and business management tool. Create your business, invite your team with a
            <span className="font-medium"> Business Code</span>, and start selling with receipts, tax, discounts, and stock updates.
          </p>
          <ul className="mt-6 space-y-2 text-sm text-gray-700">
            <li>• POS with products & services</li>
            <li>• Tax, discounts, multiple payment methods (simulated)</li>
            <li>• Receipts (PDF), stock decrement, top sellers</li>
            <li>• Dashboard KPIs, reports, appointments</li>
          </ul>
        </div>
      </section>

      {/* Right auth card */}
      <section className="w-full lg:w-1/2 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white/90 backdrop-blur rounded-2xl shadow-xl border border-gray-100 p-8">
          {/* Brand on mobile */}
          <div className="lg:hidden mb-6 text-center">
            <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">StoreSync</h1>
            <p className="text-xs text-gray-500 mt-1">POS & Business Management</p>
          </div>

          {/* Tabs: Sign Up / Log In */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-gray-100 text-sm font-medium mb-6">
            <button
              onClick={() => setMode("SIGNUP")}
              className={`rounded-md py-2 transition ${
                mode === "SIGNUP" ? "bg-indigo-600 text-white" : "text-gray-600 hover:text-gray-800"
              }`}
              type="button"
              aria-pressed={mode === "SIGNUP"}
            >
              Sign Up
            </button>
            <button
              onClick={() => setMode("LOGIN")}
              className={`rounded-md py-2 transition ${
                mode === "LOGIN" ? "bg-indigo-600 text-white" : "text-gray-600 hover:text-gray-800"
              }`}
              type="button"
              aria-pressed={mode === "LOGIN"}
            >
              Log In
            </button>
          </div>

          {/* Tabs: Owner / Employee (always visible to keep it obvious) */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-gray-100 text-sm font-medium mb-6">
            <button
              onClick={() => setRole("OWNER")}
              className={`rounded-md py-2 transition ${
                role === "OWNER" ? "bg-blue-600 text-white" : "text-gray-600 hover:text-gray-800"
              }`}
              type="button"
              aria-pressed={role === "OWNER"}
            >
              Owner
            </button>
            <button
              onClick={() => setRole("EMPLOYEE")}
              className={`rounded-md py-2 transition ${
                role === "EMPLOYEE" ? "bg-blue-600 text-white" : "text-gray-600 hover:text-gray-800"
              }`}
              type="button"
              aria-pressed={role === "EMPLOYEE"}
            >
              Employee
            </button>
          </div>

          {/* Form */}
          <form onSubmit={onSubmit} className="space-y-4">
            {mode === "SIGNUP" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="name">
                  Full Name
                </label>
                <input
                  id="name"
                  name="name"
                  value={form.name}
                  onChange={onChange}
                  autoComplete="name"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="e.g., Jordan Lee"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={form.email}
                onChange={onChange}
                autoComplete="email"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="you@business.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                value={form.password}
                onChange={onChange}
                autoComplete={mode === "LOGIN" ? "current-password" : "new-password"}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder={mode === "LOGIN" ? "Your password" : "Create a strong password"}
              />
            </div>

            {/* Owner-only field on SIGNUP */}
            {mode === "SIGNUP" && role === "OWNER" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="businessName">
                  Business Name
                </label>
                <input
                  id="businessName"
                  name="businessName"
                  value={form.businessName}
                  onChange={onChange}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Acme Detailing"
                />
              </div>
            )}

            {/* Employee-only field on SIGNUP */}
            {mode === "SIGNUP" && role === "EMPLOYEE" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="businessCode">
                  Business Code
                </label>
                <input
                  id="businessCode"
                  name="businessCode"
                  value={form.businessCode}
                  onChange={onChange}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ask your owner for this"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Tip: business owners can see the code on their Admin page.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={disableSubmit}
              className={`w-full rounded-lg px-4 py-2 font-semibold text-white transition ${
                loading || disableSubmit ? "bg-gray-400 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700"
              }`}
            >
              {loading
                ? mode === "LOGIN"
                  ? "Logging in…"
                  : "Creating account…"
                : mode === "LOGIN"
                ? "Log In"
                : "Create Account"}
            </button>

            {message && (
              <div
                className={`text-center text-sm ${
                  message.startsWith("✅") ? "text-green-700" : "text-rose-600"
                }`}
              >
                {message}
              </div>
            )}
          </form>

          {/* Little footnote */}
          <p className="mt-6 text-center text-xs text-gray-500">
            By continuing you agree to the StoreSync Terms. Your business code will be available on the Owner page.
          </p>
        </div>
      </section>
    </div>
  )
}
