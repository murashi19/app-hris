import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, LockKeyhole } from "lucide-react";
import { useForm } from "react-hook-form";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { Button } from "../../components/ui/Button";
import { apiMessage } from "../../lib/api";
import { useAuth } from "./AuthProvider";

const schema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(8, "Password must contain at least 8 characters"),
});

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });
  if (user) return <Navigate to="/dashboard" replace />;
  const submit = async (values) => {
    try {
      await login(values);
      navigate(location.state?.from ?? "/dashboard", { replace: true });
    } catch (error) {
      setError("root", { message: apiMessage(error, "Unable to sign in") });
    }
  };
  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[1.1fr_0.9fr]">
      <section className="hidden bg-neutral-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3 text-lg font-semibold">
          <span className="rounded-lg bg-primary-600 p-2">
            <Building2 className="size-5" />
          </span>
          HRIS
        </div>
        <div className="max-w-xl">
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-primary-300">
            People operations
          </p>
          <h1 className="mt-4 text-4xl font-semibold leading-tight">
            One place for your people, attendance, and leave workflow.
          </h1>
          <p className="mt-4 text-neutral-400">
            A secure internal workspace designed for employees, managers, HR,
            and administrators.
          </p>
        </div>
        <p className="text-xs text-neutral-500">
          Internal company system · Authorized access only
        </p>
      </section>
      <section className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <span className="inline-flex rounded-lg bg-primary-600 p-2 text-white">
              <Building2 className="size-5" />
            </span>
          </div>
          <LockKeyhole className="mb-4 size-7 text-primary-600" />
          <h2 className="text-2xl font-semibold">Welcome back</h2>
          <p className="mt-2 text-neutral-500">
            Sign in with your company account.
          </p>
          <form
            className="mt-8 space-y-5"
            onSubmit={handleSubmit(submit)}
            noValidate
          >
            {errors.root && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {errors.root.message}
              </div>
            )}
            <div>
              <label className="field-label" htmlFor="email">
                Email *
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                className="field-input"
                {...register("email")}
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.email.message}
                </p>
              )}
            </div>
            <div>
              <label className="field-label" htmlFor="password">
                Password *
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                className="field-input"
                {...register("password")}
              />
              {errors.password && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.password.message}
                </p>
              )}
            </div>
            <Button type="submit" loading={isSubmitting} className="w-full">
              Sign in
            </Button>
          </form>
        </div>
      </section>
    </main>
  );
}
