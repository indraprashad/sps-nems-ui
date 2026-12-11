/** Short privacy notice with expandable details (NFR EXT-001, Data Protection Act 2018 principles). */
export default function PrivacyNotice() {
  return (
    <details className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
      <summary className="cursor-pointer font-medium text-slate-700">
        Privacy notice: we use your Employee ID, name and contact details only to run SPS-NEMS.
      </summary>
      <div className="mt-2 space-y-1.5">
        <p><b>Who:</b> Bhutan Food and Drug Authority (BFDA), as Bhutan&rsquo;s WTO SPS National Enquiry Point.</p>
        <p>
          <b>What we collect:</b> your Employee ID, name, agency, division and designation (from ZESt), your official email and
          contact number, your Bhutan NDI identity proof, and a record of what you do in the system (audit trail).
        </p>
        <p>
          <b>Why:</b> to verify who you are, control access to SPS notifications and enquiries, send account and security
          messages, and keep an accountable record of official SPS communications.
        </p>
        <p>
          <b>Where and how long:</b> stored in the Government Data Centre in Bhutan, protected in transit and at rest, and kept
          only as long as the records-retention schedule requires. It is not shared outside government except as the WTO SPS
          Agreement requires.
        </p>
        <p><b>Your rights:</b> you can ask the NEP Manager to see or correct your details.</p>
        <p className="italic text-slate-500">Demo: no real personal data is processed; everything stays in this browser.</p>
      </div>
    </details>
  );
}
