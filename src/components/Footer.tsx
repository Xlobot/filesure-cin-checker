import { ArrowUpRight } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-[#E4E3DC] bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-7 text-[12.5px] text-[#6E6D66] sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p className="max-w-xl leading-relaxed">
          Format verification only — checks MCA CIN and LLPIN structure locally in your browser without uploading data or querying live company records.
        </p>
        <div className="flex shrink-0 items-center gap-5 font-medium text-[#4A4A44]">
          <a
            href="https://www.mca.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 hover:text-[#141413]"
          >
            MCA Portal
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <a
            href="https://filesure.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-[#0B3D91] hover:text-[#082E6E]"
          >
            FileSure
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </footer>
  );
}
