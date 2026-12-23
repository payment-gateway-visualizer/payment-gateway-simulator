export default function Footer() {
  return (
    <footer className="border-t border-[#EBDDE0] bg-[#FBF6F7]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2 text-[13px] text-[#6B5A5F] sm:px-6">
        <span>© 2026 PesaPay · Payment gateway simulator</span>

        <nav aria-label="Footer" className="flex flex-wrap gap-x-5">
          <a href="#" className="py-3 hover:text-[#D92A42] hover:underline">Help</a>
          <a href="#" className="py-3 hover:text-[#D92A42] hover:underline">Terms</a>
          <a href="#" className="py-3 hover:text-[#D92A42] hover:underline">Privacy</a>
          <a href="#" className="py-3 hover:text-[#D92A42] hover:underline">Contact</a>
        </nav>

        <span>Demo only. No real money moves.</span>
      </div>
    </footer>
  );
}