"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormik } from "formik";
import * as yup from "yup";

import Toast, { type ToastMessage } from "@/components/Toast";

interface LoginValues {
  email: string;
  password: string;
}

const loginSchema: yup.ObjectSchema<LoginValues> = yup.object({
  email: yup
    .string()
    .trim()
    .email("Enter a valid email address")
    .required("Email is required"),
  password: yup.string().required("Password is required"),
});

const inputClass =
  "w-full rounded-[10px] border-2 border-[#CFA0A8] px-3 py-3 font-normal outline-none transition placeholder:text-[#A58A8F] focus:border-[#D7263D]";

const errorClass = "text-xs font-normal text-[#B3001B]";

export default function LoginPage() {
  const router = useRouter();

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [photoOk, setPhotoOk] = useState(true);

  useEffect(() => {
    const message = sessionStorage.getItem("pp_flash");

    if (message) {
      sessionStorage.removeItem("pp_flash");
      setToast({ type: "success", text: message });
    }

    const error = new URLSearchParams(window.location.search).get("error");

    if (error) {
      setToast({
        type: "error",
        text: `Sign in failed (${error}). Please try again.`,
      });
    }
  }, []);

  const formik = useFormik<LoginValues>({
    initialValues: { email: "", password: "" },
    validationSchema: loginSchema,
    onSubmit: async (values) => {
      try {
        const response = await fetch("/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: values.email.trim(),
            password: values.password,
          }),
        });

        const data = (await response.json().catch(() => ({}))) as {
          home?: string;
          error?: string;
        };

        if (!response.ok || !data.home) {
          setToast({
            type: "error",
            text: data.error || "Invalid email or password.",
          });
          return;
        }

        router.replace(data.home);
      } catch {
        setToast({
          type: "error",
          text: "Something went wrong. Please try again.",
        });
      }
    },
  });

  function fieldError(field: keyof LoginValues): string | undefined {
    return formik.touched[field] ? formik.errors[field] : undefined;
  }

  return (
    <main className="grid min-h-screen grid-cols-1 lg:grid-cols-[1.05fr_1fr]">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <section className="relative flex min-h-[340px] flex-col justify-between overflow-hidden bg-[#7F1224] p-8 text-white sm:p-12 lg:min-h-screen">
        {photoOk && (
          <Image
            src="/client.jpg"
            alt="A happy PesaPay customer"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 52vw"
            className="object-cover object-[center_25%]"
            onError={() => setPhotoOk(false)}
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-b from-[#7F1224]/40 via-transparent to-[#2B0A10]/90" />

        <div className="relative z-10 text-2xl font-extrabold tracking-tight [font-family:var(--head)]">
          Pesa<span className="text-[#FFD1D6]">Pay</span>
        </div>

        <div className="relative z-10 mt-16 max-w-xl">
          <p className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl [font-family:var(--head)]">
            Fast payments. <em className="text-[#FFD1D6]">Secure wallets.</em>
          </p>

          <p className="mt-4 max-w-[34ch] text-base leading-relaxed text-white/90">
            Top up, pay merchants and get settled, all in one wallet.
          </p>
        </div>
      </section>

      <section className="flex min-h-[500px] items-start justify-center bg-white px-6 pb-12 pt-16 text-[#2B0A10] lg:pt-24">
        <form
          onSubmit={formik.handleSubmit}
          noValidate
          className="flex w-full max-w-[440px] flex-col gap-5"
        >
          <div>
            <div className="mb-4 text-2xl font-extrabold tracking-tight text-[#7F1224] [font-family:var(--head)]">
              Pesa<span className="text-[#D7263D]">Pay</span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight [font-family:var(--head)]">
              Log in
            </h1>

            <p className="mt-2 text-sm text-[#7A5A60]">
              Welcome back. Enter your details.
            </p>
          </div>

          <label className="flex flex-col gap-2 text-sm font-semibold">
            Email
            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="Enter your email"
              value={formik.values.email}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              aria-invalid={!!fieldError("email")}
              className={inputClass}
            />
            {fieldError("email") && (
              <span className={errorClass}>{fieldError("email")}</span>
            )}
          </label>

          <label className="flex flex-col gap-2 text-sm font-semibold">
            Password
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={formik.values.password}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                aria-invalid={!!fieldError("password")}
                className={`${inputClass} pr-16`}
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-pressed={showPassword}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#B01E31]"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            {fieldError("password") && (
              <span className={errorClass}>{fieldError("password")}</span>
            )}
          </label>

          <button
            type="submit"
            disabled={formik.isSubmitting}
            className="mt-2 w-full rounded-[10px] bg-[#D7263D] px-5 py-3 font-bold text-white transition hover:-translate-y-0.5 hover:bg-[#B01E31] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {formik.isSubmitting ? "Please wait..." : "Log in"}
          </button>

          <p className="text-center text-sm text-[#7A5A60]">
            Don't have an account?{" "}
            <Link
              href="/register"
              className="font-semibold text-[#B01E31] hover:underline"
            >
              Sign up
            </Link>
          </p>
        </form>
      </section>
    </main>
  );
}