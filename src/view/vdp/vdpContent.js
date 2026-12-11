// Content mirrors the GovTech Agency Vulnerability Disclosure Policy
// (https://tech.gov.bt/Vulnerability-Disclosure-Policy/), with the scope set to this system's domain.

export const VDP_PATH = '/vulnerability-disclosure-policy';
export const VDP_SCOPE_DOMAIN = 'nabas.systems.gov.bt';
export const VDP_REPORT_EMAIL = 'cirt@btcirt.bt';

export const OBJECTIVE = [
  'GovTech Agency is committed to ensuring the security and resilience of government digital infrastructure, maintaining system availability, and protecting public information from unauthorized access or disclosure.',
  'This Vulnerability Disclosure Policy (VDP) provides clear guidance to security researchers on the responsible identification and reporting of security vulnerabilities. Researchers who act in good faith and adhere strictly to the provisions of this policy will not be subject to legal action. Please note that the GovTech Agency does not provide financial compensation for the discovery or reporting of potential or confirmed vulnerabilities.',
];

export const SCOPE_INTRO = 'This policy applies exclusively to the public-facing and internet-accessible systems and services under:';
export const SCOPE_NOTE = 'Without written permission, assessments are limited to vulnerabilities and exposures identified through normal browsing and inspection, including the review of publicly accessible information and public source code.';

export const OUT_OF_SCOPE = [
  'Reports from automated tools or scans.',
  'Denial of Service (DoS/DDoS) - activities intended to degrade, disrupt, or impair the availability or performance of systems or services. This includes excessive traffic generation and/or resource exhaustion.',
  'Attempts to gain unauthorized physical access to facilities (e.g., tailgating, testing open doors).',
  'Social engineering attacks such as phishing, vishing, or impersonation.',
  'Red-team or full-scope penetration testing: Simulated attacks that involve unauthorized access, lateral movement, or exploitation of production systems.',
  'Uploading or using malware, backdoors, webshells, or similar weaponized tools.',
  'Unauthorized account access to access, modify, or reset accounts that do not belong to you.',
  'To take advantage of the vulnerability or problem discovered, by downloading more data than necessary to demonstrate the vulnerability or Data modification or destruction - any effort to alter, delete, or corrupt data may result in legal consequences.',
  'Disclosure of known public files or directories.',
  'Report the “use of outdated software” which was identified on a legacy version; however, the system has since been upgraded to the latest secure version. The outdated software would mean one version lower than the latest stable release.',
  'Previously known vulnerable libraries without a working Proof-of-Concept.',
];

export const REPORT_REQUIREMENTS = [
  'The specific location of the vulnerability, a description of its potential impact if exploited, and any relevant CVEs (Common Vulnerabilities and Exposures).',
  'All technical information and steps required to reproduce the issue.',
  'Supporting evidence, such as screenshots. Any exploit code must be clearly labeled and handled cautiously to prevent unintended exposure.',
  'Your contact details (email address or mobile number) so our team can reach out for necessary clarifications.',
];

export const REPORT_CLOSING = 'The GovTech Agency is committed to the timely correction of vulnerabilities. We ask that security researchers refrain from publicly sharing information about discovered vulnerabilities after receiving our acknowledgment of your report.';

export const EXPECTATIONS = [
  'The GovTech Agency will confirm the existence of the reported vulnerability within five (5) working days.',
  'Upon validation, the vulnerability report will be shared with the appropriate system owners for remediation.',
  'The reporter will be kept informed throughout the internal investigation and, if applicable, the remediation process.',
];
// The last expectation contains the reporting email, so the page renders it with a link.
export const EXPECTATION_REGISTRATION = 'Researchers who act in good faith and want to conduct detailed research on any government domain must request registration and approval for the conduct at';
