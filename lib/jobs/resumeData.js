/**
 * Anas's resume as structured data. The per job tailored resume is rendered FROM THIS FILE:
 * the model may only reorder blocks, choose which to include, and write the summary. It can
 * never write a bullet, so a tailored resume cannot contain an invented fact.
 * Source of truth: Jobs/resume/resume_source.md in the main workspace.
 */
export const CONTACT = {
  name: 'Anas Qureshi',   // professional name; legal name Muhammad Anas goes on forms that ask for it
  email: 'muhammadanasq@gmail.com',
  phone: '+92 302 9222402',
  linkedin: 'linkedin.com/in/anasqureshiai',
  site: 'anas-qureshi-ai-consultant.vercel.app',
  location: 'Islamabad, Pakistan',
};

// SAUDI ROLES ONLY (Anas, 2026-11-16, on Shaheer's advice): his brother in Madinah is arranging a
// transferable Saudi work visa, expected within two weeks of 2026-11-16. Saudi applications show the
// brother's Saudi number, "Moving to Madinah" and the visa with its expected date. Kept truthful on
// purpose: do NOT write "lives in Madinah" or "has the visa" until it is true; when Anas confirms the
// visa is granted, change `visa` to 'Transferable Saudi work visa' and `location` if he has moved.
// Used when a job's lane is 'Gulf' (Saudi) or when the caller passes { saudi: true }.
export const CONTACT_SAUDI = {
  ...CONTACT,
  phone: '+966 50 979 0155',
  location: 'Moving to Saudi Arabia, open to any city',
  visa: 'Transferable Saudi work visa, expected by end of November 2026',
};

export const HEADLINES = {
  // Default since 2026-09-28: AI Implementation Engineer (key stays 'se' so stored rows and code keep working).
  se: 'AI Implementation Engineer | Python, TypeScript, SQL, LLM integrations',
  ai: 'AI Automation Engineer | Python, n8n, LLM Workflows, API Integrations, Data Pipelines',
  data: 'Data and Analytics Engineer | Python, SQL, ETL Pipelines, Tableau, Power BI',
};

// Every skill Anas can truthfully claim. The model picks which to lead with, nothing else.
export const SKILLS = {
  Programming: ['Python', 'TypeScript', 'SQL', 'FastAPI', 'NestJS', 'Next.js', 'React'],
  'AI and Automation': ['LLM features and workflow automation', 'generative AI and LLMs', 'Gemini API including vision', 'RAG and prompt pipelines', 'AI agents', 'n8n', 'API integration'],
  'Backend and Data': ['PostgreSQL with row level security', 'multi tenant design', 'TypeORM', 'Supabase', 'ETL data pipelines', 'relational SQL database design'],
  'Banking and Risk': ['IFRS 9 expected credit loss (PD, LGD, EAD)', 'scenario modelling', 'audit trails'],
  'Auth, Security and Compliance': ['Microsoft Entra ID', 'OAuth', 'email OTP second factor', 'role based access control', 'ECDSA signing', 'ZATCA e invoicing integration'],
  'Cloud and Tools': ['Docker', 'Git', 'Vercel', 'Render', 'Cloudflare R2', 'QStash', 'Postman', 'Jest', 'Odoo', 'Zoho', 'Notion'],
  BI: ['Tableau', 'Power BI', 'Microsoft Excel'],
  Practices: ['test strategy and QA', 'technical documentation', 'C4 architecture models', 'requirement gathering'],
};

export const EXPERIENCE = {
  company: 'Convergent Business Technologies, Pakistan',
  title: 'AI Implementation Engineer (Professional Services Consultant)',
  dates: 'Oct 2023 to present',
  bullets: [
    'Build AI features, integrations and backends for client products in banking, retail, marketing analytics and higher education',
    'Implemented AI assisted workflow automation using LLMs and n8n, reducing processing time by 60 to 75 percent',
    'Developed automated ETL pipelines using Python, SQL and Excel, and designed centralized SQL databases to remove version conflicts',
    'Built dashboards and reports using Tableau and Power BI',
    'Wrote architecture documents, API references and test plans, and collaborated with business, audit and IT teams to ensure system traceability',
  ],
};

// Every bullet below is traced to Anas's own work files (survey of his work folder, 2026-09-26). The bank
// stays unnamed (internal use only); NCICU is named with Anas's approval (2026-09-26). Source of truth: Jobs/resume/resume_source.md.
export const PROJECTS = [
  {
    id: 'zatca', name: 'ZATCA Phase 2 E Invoicing Gateway and Middleware, Saudi Arabia (KSA)', year: '2026',
    stack: 'TypeScript, Next.js, node forge, xmlbuilder2, Supabase, QStash, Vercel, Odoo, Zoho',
    tags: 'saudi arabia ksa gulf gcc zatca api integration compliance tax accounting erp odoo zoho invoicing cryptography multi tenant saas typescript nextjs',
    bullets: [
      'Built a ZATCA (Saudi Arabia Zakat, Tax and Customs Authority) Phase 2 e invoicing gateway that connects accounting software to ZATCA, implementing all 6 ZATCA APIs: compliance CSID, compliance invoice checks, production CSID, clearance, reporting and renewal',
      'Implemented UBL 2.1 invoice XML, ECDSA secp256k1 signing, SHA 256 invoice hash chaining and QR code generation, and fixed double hashing and previous invoice hash encoding bugs',
      'Designed it as a multi tenant middleware for Odoo and Zoho, each tenant isolated, with a headless OpenAPI and pluggable adapters',
      'Wrote the C4 architecture model and developer and user manuals; launched and deployed for use',
    ],
  },
  {
    id: 'ztbl', name: 'ECL Calculator, IFRS 9 Credit Risk Product (built from ZTBL bank automation)', year: '2025 to 2026',
    stack: 'Python, SQL, Docker, Excel',
    tags: 'python sql modelling finance risk credit risk ifrs 9 ecl expected credit loss banking bank fintech product kpmg appsource azure aws excel automation database audit',
    bullets: [
      'Automated 20+ Excel based PD, LGD, EAD and ECL models for ZTBL, a development bank, in Python and SQL, cutting manual effort by about 75 percent, and designed a centralized relational database for model inputs, removing version conflicts',
      'Initiated turning that work into the ECL Calculator, Convergent\'s IFRS 9 expected credit loss product listed on Microsoft AppSource, and held the credit risk domain knowledge behind it',
      'The product cuts a full book ECL rerun from six weeks to 48 hours, with PD, LGD and EAD modelling, baseline, adverse and severely adverse scenarios, and a full audit trail on every run',
      'Methodology co developed with KPMG\'s banking practice; deploys to Azure, AWS or on premises; also made its product launch video',
    ],
  },
  {
    id: 'mmm', name: 'Marketing Mix Modeling Platform, Backend', year: '2026',
    stack: 'NestJS, TypeScript, PostgreSQL, TypeORM, Microsoft Entra ID, Cloudflare R2, Render',
    tags: 'backend nestjs typescript postgres rls multi tenant auth entra oauth api ml integration python data quality saas',
    bullets: [
      'Built the NestJS backend of a multi tenant marketing mix modeling platform in a four person team, owning authentication, data, uploads and model orchestration APIs',
      'Implemented Microsoft Entra ID token authentication, email OTP as a second factor, and invite only projects with three tier permissions',
      'Designed multi tenant PostgreSQL with row level security and separate app and admin database roles, managed through TypeORM migrations',
      'Integrated two modeling engines, Google Meridian and PyMC Marketing, through train, status and results endpoints, plus data quality checks, channel health, exposure metrics and collinearity checks with a ridge fallback',
      'Wrote the API reference, architecture document and Postman collection; 156 commits, all 26 backend test cases passing',
    ],
  },
  {
    id: 'portal', name: 'AI Recruitment Portal, Full Stack', year: '2025 to 2026',
    stack: 'Next.js, TypeScript, Tailwind CSS, Supabase, Gemini API, Vercel',
    tags: 'fullstack nextjs typescript supabase llm gemini vision screening rbac auth product ai',
    bullets: [
      'Built and own a production recruitment portal for a graduate academy program, from application to assessment',
      'Screens resumes with Gemini 2.0 Flash against admin defined criteria, using vision for image only PDFs',
      'Implemented role based access for four roles, Microsoft corporate sign in, assessment slot booking, a reapply cooldown and audit logging',
    ],
  },
  {
    id: 'pepsico', name: 'PepsiCo Retail Analytics, UAE and KSA', year: '2024',
    stack: 'Python, Tableau, Gemini, Docker, Excel',
    tags: 'uae ksa saudi arabia gulf gcc llm data analytics tableau dashboards docker accuracy pipeline retail reporting matching',
    bullets: [
      'Built an end to end monthly reporting pipeline for UAE and KSA retail data, harmonizing SKU level sales, quantity, volume, manufacturer and competitor detail across 13 retailers into one role based platform',
      'Automated SKU matching using Python and AI assisted logic as one step in the pipeline, reducing matching time from 80 minutes to 40 seconds per 100 SKUs, accuracy up from 70 to 95 percent',
      'Automated the full monthly refresh, database push, Tableau dashboard rebuild and Excel report generation, with all numbers validated automatically before delivery',
      'Cut the full monthly reporting cycle from 7 days to about 2 hours, and data validation turnaround from 3 days to 1',
    ],
  },
  {
    id: 'qa', name: 'QA and UAT Lead, NCICU Data Portal (North Carolina Independent Colleges and Universities)', year: '2026',
    stack: 'Test strategy, test case design, defect tracking, role based access testing',
    tags: 'qa testing uat test strategy rbac data isolation documentation education',
    bullets: [
      'Led black box QA and user acceptance testing for the NCICU data portal, where 36 private colleges submit aggregate and student level data for review and approval',
      'Wrote the test strategy, requirements traced from the RFP, severity definitions and 78 test cases, including role based access and cross institution data isolation tests',
      'Ran 60 test cases and logged 15 defects with developer handoff documents, with no high priority defects left open',
    ],
  },
  {
    id: 'recruiting_automation', name: 'CBT Recruitment Workflow Automation', year: '2024',
    stack: 'Python, Notion, n8n, LLMs',
    tags: 'automation n8n llm agents workflow recruiting notion',
    bullets: [
      'Consolidated multiple recruitment workflows into a single Notion based platform',
      'Automated candidate assessment steps using workflow automation and LLMs, reducing coordination time by 60 percent',
      'Piloted AI agents for repetitive tasks, reducing average response time by 2 days',
    ],
  },
  {
    id: 'web', name: 'Company Website and Internal Portal', year: '2026',
    stack: 'Next.js, React, Supabase, Resend',
    tags: 'fullstack nextjs react web design system product frontend',
    bullets: [
      'Built the company website on a central design system with four audience entry points and routed lead forms',
      'Started an internal engagement portal, building the wallet and shop, notification engine and feedback module before handing it over',
    ],
  },
  {
    // Added 2026-10-28 (Anas: "always remember that"). A pilot on synthetic data, so the bullets say pilot.
    id: 'eclagent', name: 'Independent: AI analytics agent pilot for an IFRS 9 RegTech firm', year: '2026',
    stack: 'Python, Microsoft SQL Server, MCP, Gemini, Ollama (Qwen 27B, local), Docker',
    tags: 'ai agent llm text to sql mcp self hosted local llm banking finance fintech ifrs 9 credit risk regtech security row level security sql server analytics',
    bullets: [
      'Built a working pilot of a self hosted AI analytics agent for an IFRS 9 RegTech firm: plain language questions become T-SQL on a 67 column expected credit loss results table, and every answer shows its SQL, the result table and a chart (synthetic data)',
      'Enforced read only access twice, through an MCP server (single SELECT, 500 row cap, 30 second timeout, audit log) and a read only database login, with bank isolation by SQL Server Row-Level Security',
      'Answered 20 of 20 test questions correctly in two full runs on a local 27B model, about 17 seconds per answer, and passed 15 of 15 security tests',
    ],
  },
  {
    id: 'consultant', name: 'Independent: live AI assistant and outreach engine', year: '2026',
    stack: 'Next.js, Supabase, Vercel, Python, Node.js',
    tags: 'llm assistant agent scraping outreach automation product saas',
    bullets: [
      'Built and run a live AI assistant with an admin pipeline at anas-qureshi-ai-consultant.vercel.app',
      'Built a lead generation and outreach engine: public page scraping in Python, email extraction and validation with bounce handling, LLM personalization and automated sequencing',
    ],
  },
];

// Forward deployed framing added 2026-10-11 (Anas: FDE is the best fit for how he works). Used when a
// job has no drafted summary yet. Mirrors the Summary in Jobs/resume/resume_source.md.
export const DEFAULT_SUMMARY = "AI Implementation Engineer who works the forward deployed way: sits with the client's business and IT teams, finds the manual process, and ships the AI system into their real stack until it runs in production. At Convergent Business Technologies since October 2023, delivering for banks, retailers and education clients in Saudi Arabia, the UAE, Pakistan and the US. Built a ZATCA Phase 2 e invoicing gateway that connects accounting software (Odoo and Zoho) to Saudi Arabia's tax authority, an AI assisted reporting pipeline for UAE and KSA retail that cut the monthly cycle from 7 days to about 2 hours, and initiated the ECL Calculator, Convergent's IFRS 9 expected credit loss product (methodology co developed with KPMG, on Microsoft AppSource) that cuts a full book rerun from six weeks to 48 hours. Also built a NestJS backend with Microsoft Entra ID and row level security, and an AI recruitment portal that screens resumes with Gemini.";

export const EDUCATION = 'Iqra University, Islamabad. Bachelor of Science, Computer Science, 2019 to 2023.';

// ONE PAGE LAYOUT (2026-11-24, after a rejection audit: 151 applications, 0 interviews). Screeners skim the
// Experience section; the old resume had 5 generic bullets there and every real result under "Projects",
// on two pages. Now the client work sits under the Convergent job as engagements, one page, short bullets.
// Each short bullet only condenses facts already in PROJECTS above; nothing new may be added here.
export const EXPERIENCE_INTRO = 'Work directly with client business and IT teams to ship AI features, integrations and backends into their live systems, for banks, retailers and universities in Saudi Arabia, the UAE, Pakistan and the US.';

export const SHORT = {
  zatca: { label: 'ZATCA Phase 2 e invoicing gateway, Saudi Arabia', stack: 'TypeScript, Next.js, Supabase', bullets: [
    'Built a multi tenant gateway that connects Odoo and Zoho to Saudi Arabia\'s tax authority, implementing all 6 ZATCA APIs with UBL 2.1 XML, ECDSA signing, invoice hash chaining and QR codes; launched and deployed',
  ] },
  ztbl: { label: 'IFRS 9 credit risk automation and the ECL Calculator product, banking', stack: 'Python, SQL, Docker', bullets: [
    'Automated 20+ Excel PD, LGD, EAD and ECL models for ZTBL, a development bank, in Python and SQL, cutting manual effort by about 75 percent',
    'Initiated turning it into the ECL Calculator, Convergent\'s IFRS 9 product on Microsoft AppSource (methodology co developed with KPMG), which cuts a full book rerun from six weeks to 48 hours',
  ] },
  pepsico: { label: 'PepsiCo retail reporting, UAE and KSA', stack: 'Python, Gemini, Tableau, Docker', bullets: [
    'Automated the monthly reporting pipeline across 13 Gulf retailers, cutting the cycle from 7 days to about 2 hours',
    'AI assisted SKU matching went from 80 minutes to 40 seconds per 100 SKUs, with accuracy up from 70 to 95 percent',
  ] },
  portal: { label: 'AI recruitment portal, in production', stack: 'Next.js, Supabase, Gemini', bullets: [
    'Built and own the portal a graduate academy runs from application to assessment: Gemini screens resumes against admin criteria, with vision for image only PDFs, plus access for four roles, Microsoft sign in and audit logging',
  ] },
  mmm: { label: 'Marketing mix modeling platform, backend', stack: 'NestJS, PostgreSQL, TypeORM', bullets: [
    'Owned authentication, data and model APIs in a four person team: Microsoft Entra ID with email OTP, multi tenant PostgreSQL with row level security, and two modeling engines (Google Meridian, PyMC Marketing); 26 of 26 backend tests passing',
  ] },
  recruiting_automation: { label: 'Recruitment workflow automation', stack: 'n8n, LLMs, Notion', bullets: [
    'Moved recruitment into one Notion workspace and automated assessment steps with n8n and LLMs, cutting coordination time by 60 percent',
  ] },
  qa: { label: 'QA and UAT lead, NCICU data portal, US', stack: 'Test strategy, role based access testing', bullets: [
    'Wrote the test strategy and 78 test cases, including role based access and data isolation tests; logged 15 defects with no high priority defect left open',
  ] },
  eclagent: { label: 'Independent: AI analytics agent pilot for an IFRS 9 RegTech firm', stack: 'Python, MCP, SQL Server, local LLM', bullets: [
    'Plain language questions become read only T-SQL through an MCP server, with row level security per bank; 20 of 20 test questions answered and 15 of 15 security tests passed (synthetic data)',
  ] },
  whatsappbot: { label: 'Independent: AI WhatsApp receptionist bot', stack: 'Next.js, WhatsApp Cloud API, Groq LLM, Supabase', bullets: [
    'Built a WhatsApp assistant on the Meta Cloud API webhook that replies in English, Urdu or Arabic, keeps each conversation\'s history in Supabase and takes booking requests through LLM function calling, with a hard rule never to confirm a slot it cannot see',
  ] },
  consultant: { label: 'Independent: live AI assistant and outreach engine', stack: 'Next.js, Supabase, Python', bullets: [
    'Built and run a live AI assistant with an admin pipeline, plus a scraping, email validation and LLM personalization engine',
  ] },
};
export const INDEPENDENT_IDS = ['eclagent', 'whatsappbot', 'consultant'];
export const ONE_PAGE_DEFAULT_ORDER = ['zatca', 'ztbl', 'pepsico', 'portal', 'mmm', 'eclagent'];

export const SHORT_SUMMARY = 'AI implementation engineer who ships production AI systems into client stacks in banking, tax and retail. Built a ZATCA e invoicing gateway for Saudi accounting software, IFRS 9 credit risk automation that became a KPMG co developed product, and AI assisted reporting for PepsiCo UAE and KSA.';

export const SKILLS_SHORT = {
  'Languages and frameworks': ['Python', 'TypeScript', 'SQL', 'FastAPI', 'NestJS', 'Next.js', 'React'],
  AI: ['LLM integration (Gemini API, vision)', 'RAG', 'AI agents', 'MCP', 'n8n', 'prompt pipelines'],
  'Data and backend': ['PostgreSQL with row level security', 'Supabase', 'multi tenant design', 'ETL pipelines', 'Tableau', 'Power BI'],
  'Integration and security': ['REST APIs', 'Odoo', 'Zoho', 'ZATCA', 'Microsoft Entra ID', 'OAuth', 'Docker', 'Git'],
};

export const PROJECT_IDS = PROJECTS.map(p => p.id);
export const projectById = id => PROJECTS.find(p => p.id === id);

/** Fallback order when the model gives nothing usable. */
export const DEFAULT_ORDER = {
  se: ['zatca', 'pepsico', 'ztbl', 'mmm', 'portal', 'consultant'],
  ai: ['portal', 'pepsico', 'ztbl', 'zatca', 'recruiting_automation', 'mmm'],
  data: ['pepsico', 'ztbl', 'mmm', 'zatca', 'recruiting_automation', 'portal'],
};
