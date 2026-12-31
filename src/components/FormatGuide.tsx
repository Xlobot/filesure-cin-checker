import { CIN_SEGMENT_META, MCA_COMPANY_TYPES } from '../data/mcaCodes';

export function FormatGuide() {
  const companyTypes = Object.values(MCA_COMPANY_TYPES);

  return (
    <section
      id="format-reference"
      className="border-t border-[#E4E3DC] bg-[#F6F5F1] py-14 sm:py-16"
    >
      <div className="mx-auto max-w-6xl space-y-12 px-5 sm:px-8">
        {/* Section header + CIN/LLPIN structure */}
        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          <div>
            <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#141413]">
              Format reference
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[#4A4A44]">
              Every Indian company CIN follows a fixed 21-character layout issued by the Registrar of Companies. LLPs receive a sequential LLPIN (<code className="font-mono-tabular text-[13px] text-[#141413]">AAA-1234</code>).
            </p>
          </div>

          <div>
            {/* Desktop / tablet table */}
            <div className="hidden sm:block">
              <table className="w-full border-collapse text-left text-[13.5px]">
                <thead>
                  <tr className="border-b border-[#D8D6CE] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6E6D66]">
                    <th className="pb-2.5 pr-4 font-medium">Pos.</th>
                    <th className="pb-2.5 px-4 font-medium">Segment</th>
                    <th className="pb-2.5 px-4 font-medium">Sample</th>
                    <th className="pb-2.5 pl-4 font-medium">Meaning</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E3DC]">
                  {CIN_SEGMENT_META.map((seg) => (
                    <tr key={seg.key}>
                      <td className="py-2.5 pr-4 font-mono-tabular text-[12.5px] text-[#6E6D66] whitespace-nowrap">
                        {seg.positions}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-[#141413] whitespace-nowrap">
                        {seg.label}
                      </td>
                      <td className="py-2.5 px-4 font-mono-tabular font-medium text-[#0B3D91] whitespace-nowrap">
                        {seg.example}
                      </td>
                      <td className="py-2.5 pl-4 text-[#4A4A44]">{seg.rule}</td>
                    </tr>
                  ))}
                  <tr>
                    <td className="py-2.5 pr-4 font-mono-tabular text-[12.5px] text-[#6E6D66] whitespace-nowrap">
                      LLPIN
                    </td>
                    <td className="py-2.5 px-4 font-medium text-[#141413] whitespace-nowrap">
                      Partnership ID
                    </td>
                    <td className="py-2.5 px-4 font-mono-tabular font-medium text-[#0B3D91] whitespace-nowrap">
                      AAA-1234
                    </td>
                    <td className="py-2.5 pl-4 text-[#4A4A44]">
                      3 letters, hyphen, 4 digits (no state or year encoded)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Mobile stacked rows — zero horizontal clipping */}
            <dl className="divide-y divide-[#E4E3DC] border-t border-[#D8D6CE] sm:hidden">
              {CIN_SEGMENT_META.map((seg) => (
                <div key={seg.key} className="flex items-baseline justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <dt className="flex items-baseline gap-2">
                      <span className="text-[13.5px] font-medium text-[#141413]">{seg.label}</span>
                      <span className="font-mono-tabular text-[11px] text-[#6E6D66]">
                        pos {seg.positions}
                      </span>
                    </dt>
                    <dd className="mt-0.5 text-[12.5px] leading-snug text-[#4A4A44]">{seg.rule}</dd>
                  </div>
                  <span className="shrink-0 font-mono-tabular text-[13px] font-semibold text-[#0B3D91]">
                    {seg.example}
                  </span>
                </div>
              ))}
              <div className="flex items-baseline justify-between gap-4 py-3">
                <div className="min-w-0">
                  <dt className="flex items-baseline gap-2">
                    <span className="text-[13.5px] font-medium text-[#141413]">Partnership ID</span>
                    <span className="font-mono-tabular text-[11px] text-[#6E6D66]">LLPIN</span>
                  </dt>
                  <dd className="mt-0.5 text-[12.5px] leading-snug text-[#4A4A44]">
                    3 letters, hyphen, 4 digits (no state or year encoded)
                  </dd>
                </div>
                <span className="shrink-0 font-mono-tabular text-[13px] font-semibold text-[#0B3D91]">
                  AAA-1234
                </span>
              </div>
            </dl>
          </div>
        </div>

        {/* Company class directory — clean 2-column hairline list, zero card soup */}
        <div className="grid gap-8 border-t border-[#E4E3DC] pt-12 lg:grid-cols-[280px_1fr]">
          <div>
            <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[#141413]">
              Company class codes
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#4A4A44]">
              Characters 13–15 identify the legal structure and ownership pattern.
            </p>
          </div>

          <dl className="grid gap-x-8 sm:grid-cols-2">
            {companyTypes.map((type) => (
              <div
                key={type.code}
                className="flex items-baseline gap-3 border-b border-[#E4E3DC] py-3"
              >
                <dt className="w-10 shrink-0 font-mono-tabular text-[13px] font-semibold text-[#0B3D91]">
                  {type.code}
                </dt>
                <dd className="min-w-0">
                  <span className="text-[13.5px] font-medium text-[#141413]">
                    {type.label}
                  </span>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-[#6E6D66]">
                    {type.description}
                  </p>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Edge-case notes */}
        <div className="grid gap-8 border-t border-[#E4E3DC] pt-12 lg:grid-cols-[280px_1fr]">
          <div>
            <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[#141413]">
              MCA nuances handled
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#4A4A44]">
              Real registry data is messier than textbook regexes.
            </p>
          </div>

          <div className="grid gap-x-8 gap-y-6 text-[13.5px] leading-relaxed text-[#4A4A44] sm:grid-cols-2">
            <div>
              <h4 className="font-semibold text-[#141413]">Legacy state codes stay valid</h4>
              <p className="mt-1">
                Permanent CINs keep <code className="font-mono-tabular text-[12.5px] text-[#141413]">OR</code> (now <code className="font-mono-tabular text-[12.5px] text-[#141413]">OD</code>), <code className="font-mono-tabular text-[12.5px] text-[#141413]">TG</code> (now <code className="font-mono-tabular text-[12.5px] text-[#141413]">TS</code>), <code className="font-mono-tabular text-[12.5px] text-[#141413]">UR</code> (now <code className="font-mono-tabular text-[12.5px] text-[#141413]">UT</code>), <code className="font-mono-tabular text-[12.5px] text-[#141413]">DD</code>, and <code className="font-mono-tabular text-[12.5px] text-[#141413]">DN</code>. Chhattisgarh always uses <code className="font-mono-tabular text-[12.5px] text-[#141413]">CT</code>, never <code className="font-mono-tabular text-[12.5px] text-[#141413]">CG</code>.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-[#141413]">NIC-2004 vs. NIC-2008</h4>
              <p className="mt-1">
                Sector codes shifted after 2008 — division <code className="font-mono-tabular text-[12.5px] text-[#141413]">17</code> meant <em>Textiles</em> in NIC-2004 and <em>Paper</em> in NIC-2008. Labels adapt by incorporation year.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-[#141413]">Review warnings, not false fails</h4>
              <p className="mt-1">
                Unusual combinations like <code className="font-mono-tabular text-[12.5px] text-[#141413]">L</code> + <code className="font-mono-tabular text-[12.5px] text-[#141413]">OPC</code>, pre-2014 <code className="font-mono-tabular text-[12.5px] text-[#141413]">OPC</code>, or <code className="font-mono-tabular text-[12.5px] text-[#141413]">L</code> + <code className="font-mono-tabular text-[12.5px] text-[#141413]">PTC</code> (listed debt/NCDs) are flagged for review rather than rejected blindly.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-[#141413]">Related corporate IDs</h4>
              <p className="mt-1">
                Pasted <code className="font-mono-tabular text-[12.5px] text-[#141413]">F01234</code> (FCRN / FLLPIN), 15-char GSTINs, or 10-char PANs are recognized and explained instead of returning a generic error.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
