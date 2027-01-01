export function Header() {
  return (
    <header className="border-b border-[#E4E3DC] bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center px-5 sm:px-8">
        <a
          href="#top"
          className="inline-flex items-center gap-2.5 text-[#141413] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3D91] rounded-sm"
        >
          <span
            className="flex h-6 w-6 items-center justify-center rounded-[4px] bg-[#0B3D91]"
            aria-hidden="true"
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
              <path d="M3.5 2.5h9v2.2H6v2.1h5.3V9H6v4.5H3.5v-11Z" fill="#FFFFFF" />
            </svg>
          </span>
          <span className="text-[15px] font-semibold tracking-[-0.015em]">FileSure</span>
        </a>
      </div>
    </header>
  );
}
