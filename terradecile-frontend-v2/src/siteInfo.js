// Centralized project information, metrics, and content for TerraDecile AI

export const SITE = {
  name: 'TerraDecile AI',
  brandName: 'terradecile',
  phase: 'v1.0',
  tagline: 'Next-Gen Commercial Operations for Life Sciences',
  headline: 'Intelligent Pharma Territory Optimization & Real-Time Sales Intelligence',
  subtitle:
    'Eliminate physician workload disparity, reduce sales representative travel overhead by up to 40%, and query complex commercial sales hierarchies using spatial machine learning.',
  description:
    'TerraDecile AI measures how evenly doctors (HCPs) are spread across sales territories, shows prescription performance by product and representative, and rebalances territories with one click so every field representative covers a fair, geographically compact patch.',
  region: 'New York and New Jersey metro area (demo data)',
};

export const OWNER = {
  name: 'Naiyar Hasnain',
  role: 'Full Stack & AI Engineer',
  portfolio: 'https://inaiyarhasnain.vercel.app',
  portfolioDisplay: 'inaiyarhasnain.vercel.app',
  email: 'naiyarhasnain77@gmail.com',
  github: 'https://github.com/inaiyarhasnain',
  linkedin: 'https://www.linkedin.com/in/inaiyarhasnain/',
  x: 'https://x.com/inaiyarhasnain',
};

export const IMPACT_METRICS = [
  {
    value: '53.4% ➔ 4.2%',
    label: 'Doctor Workload Variance Reduction',
    description: 'Eliminates severe physician allocation gaps across sales territories with one click.',
  },
  {
    value: '38.5%',
    label: 'Field Driving Time & Travel Cost Saved',
    description: 'Compact spatial territory clusters minimize highway hours and fuel expenses.',
  },
  {
    value: '297,000+',
    label: 'Prescription Transactions Modeled',
    description: 'Ingested across Retail (~70%) and Non-Retail (~30%) commercial pharmacy channels.',
  },
  {
    value: '< 2.5s',
    label: 'Instant Commercial Query Resolution',
    description: 'Query physician counts, rep quotas, and brand adoption velocity in real time.',
  },
];

export const PAIN_POINTS = [
  {
    id: 'pain-1',
    number: '01',
    title: 'Inequitable Physician Workload',
    problem:
      'Manual spreadsheet-based territory mapping creates severe workload disparities. A Manhattan sales rep is assigned 611 high-priority doctors (burnout), while a suburban rep is assigned only 35 (inability to hit sales quotas).',
    impact: 'Disparity leads to missed physician calls, representative churn, and unbalanced commercial territory growth.',
    tag: 'Doctor Allocation',
  },
  {
    id: 'pain-2',
    number: '02',
    title: 'Chaotic Travel Route Geographies',
    problem:
      'Territories carved purely by administrative zip code boundaries ignore real-world drive times, forcing field reps to spend up to 40% of their working hours stuck in traffic rather than detailing therapies to doctors.',
    impact: 'Field reps waste valuable detailing hours in traffic instead of engaging high-decile targeted physicians.',
    tag: 'Field Routing',
  },
  {
    id: 'pain-3',
    number: '03',
    title: 'Reporting Latency & Audit Trail Loss',
    problem:
      'Sales reps frequently change territories mid-year. When delayed pharmacy prescription sales data arrives from syndicated data providers (IQVIA), traditional databases overwrite previous assignments, corrupting historical commission audit trails.',
    impact: 'Requires temporal effective-dating to preserve compensation integrity and historical compliance.',
    tag: 'Prescription Auditing',
  },
];

export const CAPABILITIES = [
  {
    id: 'cap-1',
    title: 'Spatial Machine Learning Optimizer',
    tag: 'Spatial AI',
    description:
      'Uses constrained clustering algorithms (K-Means) to dynamically group zip codes and equalize doctor counts to an equal-share target of ~240 to 380 doctors per representative.',
    details: 'Haversine distance minimization combined with doctor capacity constraints for compact travel patches.',
  },
  {
    id: 'cap-2',
    title: 'Interactive Geo-Spatial Territory Map',
    tag: 'Interactive Mapping',
    description:
      'Interactive map displaying territory boundary polygons, postal zip codes, and doctor density pins dynamically sized by prescriber volume.',
    details: 'Supports live polygon inspection, doctor decile tooltips, and representative assignment overlays.',
  },
  {
    id: 'cap-3',
    title: 'Syndicated Sales Attribution Engine',
    tag: 'Prescription Analytics',
    description:
      'Ingests and processes syndicated prescription feeds (IQVIA / Symphony Health), tracking Retail (~70%) vs Non-Retail (~30%) channels and splitting volume into New Prescriptions (NRx) and Total Prescriptions (TRx).',
    details: 'Automated week-on-week trend attribution across commercial therapies: Cardiozen, Glucara, Immunexa, Respira.',
  },
  {
    id: 'cap-4',
    title: 'Real-Time Commercial Sales Copilot',
    tag: 'Decision Intelligence',
    description:
      'Built-in conversational assistant allowing non-technical sales directors to ask questions in plain English (e.g., "Which rep has the highest NRx in New York?") and receive instant verified results.',
    details: 'Secure prepared analytical context with verified, read-only analytical execution.',
  },
];

export const FAQS = [
  {
    question: 'What makes TerraDecile AI different from generic CRM software?',
    answer:
      'Generic CRMs handle contacts and leads. TerraDecile AI is specialized for life sciences commercial operations, incorporating pharmaceutical prescriber deciles (1-10), syndicated prescription data (NRx/TRx), and temporal effective-dating (SCD Type 2).',
  },
  {
    question: 'How does the spatial optimization algorithm work?',
    answer:
      'It solves a multi-objective optimization problem that balances two competing criteria: minimizing doctor count variance across sales reps while simultaneously minimizing driving distances between adjacent zip codes.',
  },
  {
    question: 'Can this platform scale to large datasets?',
    answer:
      'Yes. The architecture utilizes chunk-based batch ingestion capable of processing hundreds of thousands of prescription transactions, supported by database composite indexes on zip codes and dates.',
  },
  {
    question: 'How are prescription metrics (TRx and NRx) attributed to field reps?',
    answer:
      'Prescription sales are attributed at the ZIP code level to the assigned territory representative for that active date window, accurately differentiating between newly initiated therapies (NRx) and continuing refills (TRx).',
  },
  {
    question: 'How does the platform preserve sales history when territories are rebalanced mid-year?',
    answer:
      'TerraDecile implements Slowly Changing Dimensions (SCD Type 2) with temporal effective dating (effective_start_date and effective_end_date). When a territory boundary changes, past prescription transactions remain permanently linked to the historical representative, guaranteeing complete audit compliance for incentive compensation.',
  },
  {
    question: 'Can field representatives access their assigned doctors and travel routes on mobile devices?',
    answer:
      'Yes. Field representatives can access responsive mobile territory dashboards that display daily prioritized doctor call lists, decile tiers, and compact travel routes calculated to minimize drive time between clinics.',
  },
  {
    question: 'Which syndicated prescription feeds (IQVIA / Symphony Health) are supported?',
    answer:
      'The platform natively ingests syndicated pharmaceutical prescription claims feeds from providers such as IQVIA (NPA/Xponent) and Symphony Health (PHAST), automatically categorizing retail pharmacy dispensation versus institutional non-retail hospital feeds.',
  },
];

export const DEMO_ACCOUNTS = [
  { role: 'Commercial Director (Admin)', email: 'admin@terradecile.ai', note: 'Full access to auto-balance and restore alignment' },
  { role: 'Regional Manager', email: 'manager@terradecile.ai', note: 'Review territories and adjust assignments' },
  { role: 'Sales Representative', email: 'rahul.sharma@pharma.com', note: 'Read-only field force & doctor list' },
];
