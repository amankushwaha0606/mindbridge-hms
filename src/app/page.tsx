import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50">
      <div className="text-center">
        <h1 className="text-5xl font-bold tracking-tight text-gray-900">
          MindBridge <span className="text-blue-500">HMS</span>
        </h1>
        <p className="mt-4 text-lg text-gray-600 max-w-md mx-auto">
          Streamline your hiring process. Manage candidates, collaborate with
          your team, and make better hiring decisions.
        </p>
        <div className="mt-8 flex items-center justify-center gap-4">
          <Link
            href="/signup"
            className="rounded-lg bg-blue-500 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-600 transition-colors cursor-pointer"
          >
            Get Started
          </Link>
          <Link
            href="/login"
            className="rounded-lg bg-white px-6 py-3 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-gray-300 hover:bg-gray-50 transition-colors cursor-pointer"
          >
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
