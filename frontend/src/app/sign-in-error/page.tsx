export default function SignInError() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-6 text-center">
      <h1 className="text-2xl font-bold text-[#2A0B14]">We couldn&apos;t sign you in</h1>
      <p className="max-w-md text-[#7A5A60]">
        Something went wrong while signing you in. Please try again.
      </p>
      <a
        href="/auth/start"
        className="rounded-[10px] bg-[#D7263D] px-5 py-3 font-bold text-white hover:bg-[#B01E31]"
      >
        Try again
      </a>
    </main>
  );
}