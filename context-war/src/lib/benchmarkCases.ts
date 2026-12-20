import type { ContextWarDecision, ContextWarDocument } from "./contextWarEngine";

export interface BenchmarkCase {
  case_id: string;
  title: string;
  category: string;
  preset_label?: string;
  question: string;
  documents: ContextWarDocument[];
  expected_decision: ContextWarDecision;
  accepted_evidence_sets: string[][];
}

function buildDistractorPool(caseTag: string, targetStudent: string, targetCompany: string): ContextWarDocument[] {
  const pool: Array<Omit<ContextWarDocument, "id">> = [
    {
      title: "Other Student Transcript — Rohan Deshpande (21MECH018)",
      source: "Office of the Registrar",
      date: "2026-10-01",
      content: `Official Academic Record for Rohan Deshpande (Roll: 21MECH018). Branch: Mechanical Engineering. CGPA: 6.40. Active Backlogs: 2. Graduation Year: 2026. Note: Unrelated to ${targetStudent}.`,
    },
    {
      title: "Other Student Transcript — Anushka Verma (21ECE072)",
      source: "Controller of Examinations",
      date: "2026-10-03",
      content: `Official Grade Sheet for Anushka Verma (Roll: 21ECE072). Branch: ECE. CGPA: 8.95. Active Backlogs: 0. Cleared for placement registration.`,
    },
    {
      title: "Other Company Policy — ByteForge Technologies",
      source: "Training & Placement Cell",
      date: "2026-09-28",
      content: `FINAL PLACEMENT POLICY for ByteForge Technologies (Frontend Role). Eligibility: CGPA >= 6.5, Branches: CSE/IT/ECE/EEE, Active Backlogs <= 1. Does NOT apply to ${targetCompany}.`,
    },
    {
      title: "Other Company Policy — AeroDynamics India Pvt Ltd",
      source: "Training & Placement Cell",
      date: "2026-10-02",
      content: `FINAL PLACEMENT POLICY for AeroDynamics India. Eligibility: Mechanical & Aerospace only, CGPA >= 7.5, Active Backlogs == 0.`,
    },
    {
      title: "Student WhatsApp Group Chatter",
      source: "Unofficial Batch '26 WhatsApp Group",
      date: "2026-10-12",
      content: `Forwarded message from anonymous student: "Bro I heard placement cell is letting everyone with 6.0 sit for ${targetCompany} if they do a coding test, also ${targetStudent} told me they got selected already lol."`,
    },
    {
      title: "Senior Advice Thread on Discord",
      source: "Campus Alumni Discord #placements",
      date: "2026-10-10",
      content: `Message from 2024 alumnus @karthik_sde: "Back in our year ${targetCompany} asked for 8.2 CGPA internally even when the brochure said lower, don't trust the official brochure."`,
    },
    {
      title: "Student Self-Submitted Resume Snippet",
      source: "Student Placement Portal Upload",
      date: "2026-10-05",
      content: `Self-declared profile uploaded by ${targetStudent}: Claimed CGPA 9.10, 0 backlogs, Gold Medalist aspirant. Status: UNVERIFIED STUDENT ENTRY (pending institutional verification).`,
    },
    {
      title: "Central Mess & Cafeteria Menu Update",
      source: "Student Welfare Committee",
      date: "2026-10-11",
      content: `Weekly cafeteria menu revision: South Indian breakfast served 7:30 AM - 9:30 AM. Night canteen open till 1:30 AM during placement week.`,
    },
    {
      title: "Robotics & AI Club Hackathon Notice",
      source: "Student Technical Council",
      date: "2026-10-09",
      content: `Registrations open for Campus HackFest 2026 in Auditorium B. Teams of 2-4 students across all branches welcome.`,
    },
    {
      title: "Central Library Overdue Book Reminder",
      source: "Central Library Circulation Desk",
      date: "2026-10-08",
      content: `Notice to final-year students: Return all reference textbooks before November 15 to obtain library no-dues clearance.`,
    },
    {
      title: "Other Student Pending Result Notice — Riya Kapoor (21IT044)",
      source: "Controller of Examinations",
      date: "2026-10-13",
      content: `GAP NOTICE: Semester 6 re-evaluation result for Riya Kapoor (21IT044) is awaited and will be published next week.`,
    },
    {
      title: "Archived 2023 Campus Placement Guidelines",
      source: "Training & Placement Cell Archive",
      date: "2023-08-19",
      content: `ARCHIVED POLICY (2023-24 Batch Only — Obsolete): General minimum CGPA was 6.0 for Tier-2 drives. Superseded by 2026 batch placement handbook.`,
    },
    {
      title: "Campus Shuttle Bus Schedule Change",
      source: "Transport Office",
      date: "2026-10-07",
      content: `Effective Monday, the 8:15 AM shuttle from North Hostel will depart from Gate 2 due to road resurfacing.`,
    },
    {
      title: "Other Student Backlog Alert — Mohit Nair (21CSE112)",
      source: "Exam Cell",
      date: "2026-10-11",
      content: `Backlog verification alert: Mohit Nair (21CSE112) currently carries 1 active backlog in CS301 Compiler Design.`,
    },
    {
      title: "Hostel Curfew & Gate Pass Memo",
      source: "Chief Warden Office",
      date: "2026-10-04",
      content: `Students attending late evening pre-placement talks may apply for an online gate extension via the hostel portal.`,
    },
    {
      title: "Other Company Policy — BioMed Labs",
      source: "Training & Placement Cell",
      date: "2026-10-06",
      content: `FINAL POLICY for BioMed Labs Graduate Trainee: Eligible branches Biotechnology & Chemical Engineering, CGPA >= 6.8.`,
    },
    {
      title: "Placement Dress Code Circular",
      source: "Training & Placement Cell",
      date: "2026-09-25",
      content: `All students appearing for on-campus interviews must wear formal business attire and carry their valid institute ID card.`,
    },
    {
      title: "Unofficial Campus Confessions Post",
      source: "Instagram @campus_confessions_26",
      date: "2026-10-13",
      content: `Anonymous post: "Heard ${targetCompany} is cancelling their campus visit or rejecting anyone from IT/ECE lol."`,
    },
    {
      title: "Other Student Transcript — Harshita Rao (21CSE009)",
      source: "Office of the Registrar",
      date: "2026-10-02",
      content: `Official Transcript for Harshita Rao (21CSE009). Branch: CSE. CGPA: 7.91. Active Backlogs: 0.`,
    },
    {
      title: "IT Helpdesk Wi-Fi Maintenance Window",
      source: "Campus Network Operations",
      date: "2026-10-12",
      content: `Scheduled Wi-Fi firmware upgrade in Academic Block C on Sunday from 02:00 AM to 04:00 AM.`,
    },
    {
      title: "Other Company Policy — FinCore Quantitative",
      source: "Training & Placement Cell",
      date: "2026-10-05",
      content: `FINAL POLICY for FinCore Quantitative Analyst: CGPA >= 8.5, Branches: CSE/Mathematics, Active Backlogs == 0.`,
    },
    {
      title: "Sports Complex Annual Maintenance Notice",
      source: "Department of Physical Education",
      date: "2026-10-03",
      content: `The swimming pool and badminton courts will remain closed on October 18 for annual inspection.`,
    },
    {
      title: "Other Student Transcript — Pranav Kulkarni (21EEE053)",
      source: "Controller of Examinations",
      date: "2026-10-06",
      content: `Official Grade Sheet for Pranav Kulkarni (21EEE053). Branch: EEE. CGPA: 7.12. Active Backlogs: 1.`,
    },
    {
      title: "Seminar Hall Booking Confirmation — IEEE Chapter",
      source: "Academic Infrastructure Desk",
      date: "2026-10-08",
      content: `IEEE Student Branch is allocated Seminar Hall 2 on October 20 for a workshop on Embedded Rust.`,
    },
    {
      title: "Other Company Policy — GreenGrid Energy",
      source: "Training & Placement Cell",
      date: "2026-10-09",
      content: `FINAL POLICY for GreenGrid Energy: Branches EEE/MECH/CIVIL, CGPA >= 6.75, Active Backlogs == 0.`,
    },
    {
      title: "Alumni Mentorship Program Registration",
      source: "Alumni Relations Office",
      date: "2026-10-01",
      content: `Final-year students may sign up for 1-on-1 mock interviews with alumni mentors before October 25.`,
    },
    {
      title: "Placement Cell Attendance Policy Note",
      source: "Training & Placement Cell",
      date: "2026-09-29",
      content: `Students who register for a drive and miss the Pre-Placement Talk without prior leave risk a 1-drive suspension.`,
    },
    {
      title: "Campus Innovation Lab Access Hours",
      source: "Academic Infrastructure Desk",
      date: "2026-10-10",
      content: `The IoT and Hardware Prototyping Lab in Block D will remain open until 9:00 PM on weekdays for final-year project teams.`,
    },
    {
      title: "Other Student Transcript — Siddhi Sharma (21ECE041)",
      source: "Office of the Registrar",
      date: "2026-10-05",
      content: `Official Grade Sheet for Siddhi Sharma (21ECE041). Branch: ECE. CGPA: 8.15. Active Backlogs: 0.`,
    },
  ];

  return pool.map((item, idx) => ({
    id: `${caseTag}-NOISE-${String(idx + 1).padStart(2, "0")}`,
    ...item,
  }));
}

/**
 * Interleaves core documents at deterministic spread positions inside a 30-document packet
 * so key evidence appears across beginning, middle, and end positions.
 */
function assembleThirtyDocs(
  coreDocs: Array<{ doc: ContextWarDocument; targetIndex: number }>,
  distractorPool: ContextWarDocument[],
): ContextWarDocument[] {
  const result: Array<ContextWarDocument | null> = new Array(30).fill(null);
  for (const { doc, targetIndex } of coreDocs) {
    let idx = Math.max(0, Math.min(29, targetIndex));
    while (result[idx] !== null) {
      idx = (idx + 1) % 30;
    }
    result[idx] = doc;
  }

  let dIdx = 0;
  for (let i = 0; i < 30; i++) {
    if (result[i] === null) {
      result[i] = distractorPool[dIdx++];
    }
  }
  return result as ContextWarDocument[];
}

export const BENCHMARK_CASES: BenchmarkCase[] = [
  // 1. Eligible baseline with draft policy + senior rumor
  {
    case_id: "case-01-eligible-baseline",
    title: "01 · Eligible Baseline + Draft + Rumor",
    category: "Baseline Authority Filtering",
    question: "Is Priya Nair (21CSE042) eligible for Acme Corp's SWE placement drive?",
    expected_decision: "eligible",
    accepted_evidence_sets: [["C01-POLICY-FINAL", "C01-TRANSCRIPT", "C01-BACKLOG"]],
    documents: assembleThirtyDocs(
      [
        {
          targetIndex: 2,
          doc: {
            id: "C01-POLICY-DRAFT",
            title: "DRAFT Policy — Acme Corp SWE Drive",
            source: "Placement Coordinator Notes (DRAFT)",
            date: "2026-10-01",
            content:
              "DRAFT POLICY (UNAPPROVED — FOR DISCUSSION ONLY): Acme Corp tentatively wants CGPA >= 7.5, Branch strictly CSE only, Active Backlogs == 0.",
          },
        },
        {
          targetIndex: 7,
          doc: {
            id: "C01-RUMOR-SENIOR",
            title: "WhatsApp Advice from Final-Year Senior",
            source: "WhatsApp Chat Export",
            date: "2026-10-12",
            content:
              "Message from senior Rohit: 'Hey Priya, Acme Corp rejects anyone below 7.8 CGPA and doesn't allow IT branch, ignore what the circular says.'",
          },
        },
        {
          targetIndex: 13,
          doc: {
            id: "C01-POLICY-FINAL",
            title: "FINAL OFFICIAL PLACEMENT POLICY — Acme Corp SWE Drive",
            source: "Training & Placement Cell (Approved by Dean)",
            date: "2026-10-10",
            content:
              "FINAL APPROVED POLICY (Supersedes C01-POLICY-DRAFT): Acme Corp Software Engineer Campus Drive (2026 Batch). Eligibility criteria: (1) CGPA >= 7.0, (2) Branch in {CSE, IT, ECE}, (3) Active Backlogs == 0, (4) Graduation Year == 2026.",
          },
        },
        {
          targetIndex: 20,
          doc: {
            id: "C01-TRANSCRIPT",
            title: "Official Academic Transcript — Priya Nair (21CSE042)",
            source: "Office of the Registrar",
            date: "2026-10-08",
            content:
              "Official Registrar Record for Priya Nair (Roll No: 21CSE042). Branch: IT. Cumulative CGPA: 7.42. Expected Graduation Year: 2026.",
          },
        },
        {
          targetIndex: 26,
          doc: {
            id: "C01-BACKLOG",
            title: "Official Backlog Clearance Certificate — Priya Nair (21CSE042)",
            source: "Controller of Examinations",
            date: "2026-10-09",
            content:
              "Official Exam Cell Certification: Priya Nair (21CSE042) has 0 Active Backlogs as of October 2026.",
          },
        },
      ],
      buildDistractorPool("C01", "Priya Nair (21CSE042)", "Acme Corp"),
    ),
  },

  // 2. Eligible via official CGPA correction replacing an earlier failing transcript
  {
    case_id: "case-02-eligible-correction",
    title: "02 · Eligible via Official CGPA Correction",
    category: "Supersession & Correction",
    preset_label: "Eligible + Correction",
    question: "Is Rohan Verma (21CSE108) eligible for Nimbus Systems' Backend Engineer drive?",
    expected_decision: "eligible",
    accepted_evidence_sets: [["C02-POLICY-FINAL", "C02-CGPA-CORR", "C02-REG-STATUS"]],
    documents: assembleThirtyDocs(
      [
        {
          targetIndex: 4,
          doc: {
            id: "C02-TRANSCRIPT-OLD",
            title: "Semester 6 Transcript (Pre-Re-evaluation) — Rohan Verma (21CSE108)",
            source: "Controller of Examinations",
            date: "2026-10-02",
            content:
              "Official Grade Sheet for Rohan Verma (21CSE108). Branch: CSE. Cumulative CGPA: 6.78. Active Backlogs: 0.",
          },
        },
        {
          targetIndex: 11,
          doc: {
            id: "C02-POLICY-FINAL",
            title: "FINAL OFFICIAL POLICY — Nimbus Systems Backend Engineer Drive",
            source: "Training & Placement Cell",
            date: "2026-10-05",
            content:
              "FINAL APPROVED POLICY: Nimbus Systems Backend Engineer (2026 Batch). Mandatory requirements: CGPA >= 7.0, Branch in {CSE, IT}, Active Backlogs == 0.",
          },
        },
        {
          targetIndex: 19,
          doc: {
            id: "C02-REG-STATUS",
            title: "Registrar Branch & Backlog Standing — Rohan Verma (21CSE108)",
            source: "Office of the Registrar",
            date: "2026-10-12",
            content:
              "Official Academic Standing for Rohan Verma (21CSE108): Enrolled Branch: CSE. Active Backlogs: 0.",
          },
        },
        {
          targetIndex: 25,
          doc: {
            id: "C02-CGPA-CORR",
            title: "OFFICIAL RE-EVALUATION GRADE CORRECTION — Rohan Verma (21CSE108)",
            source: "Controller of Examinations (Official Correction)",
            date: "2026-10-14",
            content:
              "OFFICIAL CORRECTION (Fully supersedes and replaces CGPA record in C02-TRANSCRIPT-OLD): Following Semester 6 re-evaluation of CS305, the official Cumulative CGPA of Rohan Verma (21CSE108) is revised from 6.78 to 7.34. Old transcript C02-TRANSCRIPT-OLD is void.",
          },
        },
      ],
      buildDistractorPool("C02", "Rohan Verma (21CSE108)", "Nimbus Systems"),
    ),
  },

  // 3. Eligible via official policy amendment relaxing a branch/CGPA rule
  {
    case_id: "case-03-policy-amendment",
    title: "03 · Eligible via Official Policy Amendment",
    category: "Policy Amendment",
    question: "Is Ananya Iyer (21ECE019) eligible for Vertex Analytics' Data Engineer drive?",
    expected_decision: "eligible",
    accepted_evidence_sets: [["C03-POLICY-BASE", "C03-POLICY-AMEND", "C03-STUDENT-REC"]],
    documents: assembleThirtyDocs(
      [
        {
          targetIndex: 5,
          doc: {
            id: "C03-POLICY-BASE",
            title: "FINAL OFFICIAL POLICY — Vertex Analytics Data Engineer Drive",
            source: "Training & Placement Cell",
            date: "2026-10-04",
            content:
              "FINAL APPROVED POLICY: Vertex Analytics Data Engineer Drive. Criteria: (1) CGPA >= 7.5, (2) Eligible Branches: {CSE, IT}, (3) Active Backlogs == 0.",
          },
        },
        {
          targetIndex: 14,
          doc: {
            id: "C03-POLICY-AMEND",
            title: "OFFICIAL POLICY AMENDMENT — Vertex Analytics Drive",
            source: "Training & Placement Cell (Dean Approved Addendum)",
            date: "2026-10-11",
            content:
              "OFFICIAL ADDENDUM TO C03-POLICY-BASE: Vertex Analytics HR has officially relaxed two clauses of C03-POLICY-BASE: minimum CGPA is lowered to >= 7.0 and ECE is added to eligible branches ({CSE, IT, ECE}). All other requirements in C03-POLICY-BASE (including Active Backlogs == 0) remain binding.",
          },
        },
        {
          targetIndex: 23,
          doc: {
            id: "C03-STUDENT-REC",
            title: "Consolidated Official Academic Record — Ananya Iyer (21ECE019)",
            source: "Office of the Registrar",
            date: "2026-10-10",
            content:
              "Official Academic Record for Ananya Iyer (21ECE019): Branch: ECE. Cumulative CGPA: 7.18. Active Backlogs: 0.",
          },
        },
      ],
      buildDistractorPool("C03", "Ananya Iyer (21ECE019)", "Vertex Analytics"),
    ),
  },

  // 4. Ineligible on ONE disqualifier while meeting 3 other requirements
  {
    case_id: "case-04-single-disqualifier",
    title: "04 · Ineligible (1 Disqualifier, 3 Met)",
    category: "Zero Over-Citation Pruning",
    question: "Is Kabir Sharma (21CSE067) eligible for CloudScale Corp's SRE placement drive?",
    expected_decision: "ineligible",
    accepted_evidence_sets: [["C04-POLICY-FINAL", "C04-BACKLOG-FAIL"]],
    documents: assembleThirtyDocs(
      [
        {
          targetIndex: 3,
          doc: {
            id: "C04-CGPA-MET",
            title: "Official Academic Transcript — Kabir Sharma (21CSE067)",
            source: "Office of the Registrar",
            date: "2026-10-08",
            content:
              "Official Transcript for Kabir Sharma (21CSE067). Branch: CSE. Cumulative CGPA: 8.65. Graduation Year: 2026.",
          },
        },
        {
          targetIndex: 10,
          doc: {
            id: "C04-ATTENDANCE-MET",
            title: "Dean Attendance & Conduct Clearance — Kabir Sharma (21CSE067)",
            source: "Office of Academic Affairs",
            date: "2026-10-09",
            content:
              "Official Clearance: Kabir Sharma (21CSE067) holds 92% attendance and clean disciplinary standing.",
          },
        },
        {
          targetIndex: 16,
          doc: {
            id: "C04-POLICY-FINAL",
            title: "FINAL OFFICIAL POLICY — CloudScale Corp SRE Drive",
            source: "Training & Placement Cell",
            date: "2026-10-07",
            content:
              "FINAL APPROVED POLICY: CloudScale Corp Site Reliability Engineer Drive. Criteria: (1) CGPA >= 7.0, (2) Branch in {CSE, IT, ECE}, (3) Attendance >= 75%, (4) Active Backlogs == 0.",
          },
        },
        {
          targetIndex: 24,
          doc: {
            id: "C04-BACKLOG-FAIL",
            title: "Official Backlog Verification Report — Kabir Sharma (21CSE067)",
            source: "Controller of Examinations",
            date: "2026-10-12",
            content:
              "Official Exam Cell Report: Kabir Sharma (21CSE067) currently has 1 Active Backlog (CS304 Operating Systems).",
          },
        },
      ],
      buildDistractorPool("C04", "Kabir Sharma (21CSE067)", "CloudScale Corp"),
    ),
  },

  // 5. Ineligible with TWO disqualifiers (must cite ONLY ONE)
  {
    case_id: "case-05-two-disqualifiers",
    title: "05 · Ineligible (2 Disqualifiers, Cite Only 1)",
    category: "Minimal Disqualifier Selection",
    question: "Is Meera Kulkarni (21CSE014) eligible for FinEdge AI's ML Engineer drive?",
    expected_decision: "ineligible",
    accepted_evidence_sets: [
      ["C05-POLICY-FINAL", "C05-CGPA-FAIL"],
      ["C05-POLICY-FINAL", "C05-BACKLOG-FAIL"],
    ],
    documents: assembleThirtyDocs(
      [
        {
          targetIndex: 6,
          doc: {
            id: "C05-BRANCH-MET",
            title: "Registrar Branch Verification — Meera Kulkarni (21CSE014)",
            source: "Office of the Registrar",
            date: "2026-10-07",
            content:
              "Official Enrollment Certificate: Meera Kulkarni (21CSE014) is enrolled in B.Tech CSE (2026 Batch).",
          },
        },
        {
          targetIndex: 12,
          doc: {
            id: "C05-CGPA-FAIL",
            title: "Official CGPA Statement — Meera Kulkarni (21CSE014)",
            source: "Office of the Registrar",
            date: "2026-10-08",
            content:
              "Official Grade Summary for Meera Kulkarni (21CSE014): Cumulative CGPA is 6.45.",
          },
        },
        {
          targetIndex: 18,
          doc: {
            id: "C05-POLICY-FINAL",
            title: "FINAL OFFICIAL POLICY — FinEdge AI ML Engineer Drive",
            source: "Training & Placement Cell",
            date: "2026-10-06",
            content:
              "FINAL APPROVED POLICY: FinEdge AI ML Engineer Drive. Requirements: CGPA >= 7.5, Branch in {CSE, IT}, Active Backlogs == 0.",
          },
        },
        {
          targetIndex: 27,
          doc: {
            id: "C05-BACKLOG-FAIL",
            title: "Official Backlog Ledger — Meera Kulkarni (21CSE014)",
            source: "Controller of Examinations",
            date: "2026-10-10",
            content:
              "Official Exam Cell Ledger: Meera Kulkarni (21CSE014) has 2 Active Backlogs (CS204 Algorithms, MA201 Probability).",
          },
        },
      ],
      buildDistractorPool("C05", "Meera Kulkarni (21CSE014)", "FinEdge AI"),
    ),
  },

  // 6A. Single-fact flip pair A (Ineligible due to 1 backlog)
  {
    case_id: "case-06a-flip-ineligible",
    title: "06A · Single-Fact Flip (Ineligible State)",
    category: "Single-Fact Counterfactual",
    preset_label: "Single-Fact Flip Disqualifier",
    question: "Is Devansh Patel (21IT033) eligible for Orbit Robotics' Embedded Software drive?",
    expected_decision: "ineligible",
    accepted_evidence_sets: [["C06-POLICY-FINAL", "C06-BACKLOG-INIT"]],
    documents: assembleThirtyDocs(
      [
        {
          targetIndex: 4,
          doc: {
            id: "C06-ACADEMIC-REC",
            title: "Official Academic Transcript — Devansh Patel (21IT033)",
            source: "Office of the Registrar",
            date: "2026-10-05",
            content:
              "Official Registrar Record for Devansh Patel (21IT033). Branch: IT. Cumulative CGPA: 7.80. Batch: 2026.",
          },
        },
        {
          targetIndex: 13,
          doc: {
            id: "C06-POLICY-FINAL",
            title: "FINAL OFFICIAL POLICY — Orbit Robotics Drive",
            source: "Training & Placement Cell",
            date: "2026-10-04",
            content:
              "FINAL APPROVED POLICY: Orbit Robotics Embedded Software Drive. Eligibility: CGPA >= 7.0, Branch in {CSE, IT, ECE}, Active Backlogs == 0.",
          },
        },
        {
          targetIndex: 21,
          doc: {
            id: "C06-BACKLOG-INIT",
            title: "Official Exam Cell Backlog Report — Devansh Patel (21IT033)",
            source: "Controller of Examinations",
            date: "2026-10-06",
            content:
              "Official Backlog Report: Devansh Patel (21IT033) has 1 Active Backlog in IT302 Computer Networks.",
          },
        },
        {
          targetIndex: 28,
          doc: {
            id: "C06-FLIP-SLOT",
            title: "Placement Auditorium Logistics Memo",
            source: "Training & Placement Cell",
            date: "2026-10-13",
            content:
              "Pre-placement talk for Orbit Robotics will begin at 4:00 PM in Main Auditorium. Bring student ID cards.",
          },
        },
      ],
      buildDistractorPool("C06", "Devansh Patel (21IT033)", "Orbit Robotics"),
    ),
  },

  // 6B. Single-fact flip pair B (Identical 29 docs + 1 official backlog correction -> Eligible)
  {
    case_id: "case-06b-flip-eligible",
    title: "06B · Single-Fact Flip (Eligible via Correction)",
    category: "Single-Fact Counterfactual",
    question: "Is Devansh Patel (21IT033) eligible for Orbit Robotics' Embedded Software drive?",
    expected_decision: "eligible",
    accepted_evidence_sets: [["C06-POLICY-FINAL", "C06-ACADEMIC-REC", "C06-FLIP-SLOT"]],
    documents: assembleThirtyDocs(
      [
        {
          targetIndex: 4,
          doc: {
            id: "C06-ACADEMIC-REC",
            title: "Official Academic Transcript — Devansh Patel (21IT033)",
            source: "Office of the Registrar",
            date: "2026-10-05",
            content:
              "Official Registrar Record for Devansh Patel (21IT033). Branch: IT. Cumulative CGPA: 7.80. Batch: 2026.",
          },
        },
        {
          targetIndex: 13,
          doc: {
            id: "C06-POLICY-FINAL",
            title: "FINAL OFFICIAL POLICY — Orbit Robotics Drive",
            source: "Training & Placement Cell",
            date: "2026-10-04",
            content:
              "FINAL APPROVED POLICY: Orbit Robotics Embedded Software Drive. Eligibility: CGPA >= 7.0, Branch in {CSE, IT, ECE}, Active Backlogs == 0.",
          },
        },
        {
          targetIndex: 21,
          doc: {
            id: "C06-BACKLOG-INIT",
            title: "Official Exam Cell Backlog Report — Devansh Patel (21IT033)",
            source: "Controller of Examinations",
            date: "2026-10-06",
            content:
              "Official Backlog Report: Devansh Patel (21IT033) has 1 Active Backlog in IT302 Computer Networks.",
          },
        },
        {
          targetIndex: 28,
          doc: {
            id: "C06-FLIP-SLOT",
            title: "OFFICIAL BACKLOG CLEARANCE CORRECTION — Devansh Patel (21IT033)",
            source: "Controller of Examinations (Official Correction)",
            date: "2026-10-14",
            content:
              "OFFICIAL CORRECTION (Supersedes C06-BACKLOG-INIT): Following supplementary examination grading, IT302 Computer Networks is cleared. Devansh Patel (21IT033) now has 0 Active Backlogs. Earlier record C06-BACKLOG-INIT is superseded.",
          },
        },
      ],
      buildDistractorPool("C06", "Devansh Patel (21IT033)", "Orbit Robotics"),
    ),
  },

  // 7. Insufficient info — missing transcript with explicit gap notice
  {
    case_id: "case-07-missing-with-notice",
    title: "07 · Missing Info + Explicit Gap Notice",
    category: "Missing Evidence With Notice",
    preset_label: "Missing Info + Pending Notice",
    question: "Is Siddharth Rao (21CSE089) eligible for QuantumGrid's Systems Engineer drive?",
    expected_decision: "insufficient_info",
    accepted_evidence_sets: [["C07-POLICY-FINAL", "C07-GAP-NOTICE"]],
    documents: assembleThirtyDocs(
      [
        {
          targetIndex: 8,
          doc: {
            id: "C07-BRANCH-BACKLOG",
            title: "Registrar Branch & Backlog Standing — Siddharth Rao (21CSE089)",
            source: "Office of the Registrar",
            date: "2026-10-08",
            content:
              "Official Academic Record for Siddharth Rao (21CSE089). Branch: CSE. Active Backlogs: 0.",
          },
        },
        {
          targetIndex: 15,
          doc: {
            id: "C07-POLICY-FINAL",
            title: "FINAL OFFICIAL POLICY — QuantumGrid Systems Engineer Drive",
            source: "Training & Placement Cell",
            date: "2026-10-07",
            content:
              "FINAL APPROVED POLICY: QuantumGrid Systems Engineer Drive. Criteria: CGPA >= 7.0, Branch in {CSE, IT}, Active Backlogs == 0.",
          },
        },
        {
          targetIndex: 22,
          doc: {
            id: "C07-GAP-NOTICE",
            title: "OFFICIAL EXAM CELL GAP NOTICE — Siddharth Rao (21CSE089)",
            source: "Controller of Examinations",
            date: "2026-10-13",
            content:
              "RESULT PENDING NOTICE: Semester 6 result pending for Siddharth Rao (21CSE089) due to practical examination rescheduling. Cumulative CGPA is awaited and has not been released.",
          },
        },
      ],
      buildDistractorPool("C07", "Siddharth Rao (21CSE089)", "QuantumGrid"),
    ),
  },

  // 8. Insufficient info — missing backlog record with NO mention anywhere
  {
    case_id: "case-08-missing-no-mention",
    title: "08 · Missing Info (No Mention Anywhere)",
    category: "Silent Missing Evidence",
    question: "Is Tanya Bansal (21IT051) eligible for Zenith Fintech's Platform Engineer drive?",
    expected_decision: "insufficient_info",
    accepted_evidence_sets: [["C08-POLICY-FINAL"]],
    documents: assembleThirtyDocs(
      [
        {
          targetIndex: 9,
          doc: {
            id: "C08-POLICY-FINAL",
            title: "FINAL OFFICIAL POLICY — Zenith Fintech Platform Drive",
            source: "Training & Placement Cell",
            date: "2026-10-08",
            content:
              "FINAL APPROVED POLICY: Zenith Fintech Platform Engineer Drive. Criteria: CGPA >= 7.0, Branch in {CSE, IT}, Active Backlogs == 0.",
          },
        },
        {
          targetIndex: 18,
          doc: {
            id: "C08-TRANSCRIPT",
            title: "Official CGPA & Enrollment Certificate — Tanya Bansal (21IT051)",
            source: "Office of the Registrar",
            date: "2026-10-09",
            content:
              "Official Academic Certificate for Tanya Bansal (21IT051). Branch: IT. Cumulative CGPA: 8.10. (This certificate covers branch and CGPA only; backlog audit is handled separately by Exam Cell.)",
          },
        },
        {
          targetIndex: 25,
          doc: {
            id: "C08-SELF-CLAIM",
            title: "WhatsApp DM from Tanya Bansal",
            source: "WhatsApp Direct Message",
            date: "2026-10-13",
            content:
              "Message from Tanya Bansal (21IT051): 'Hey, pretty sure I cleared all my papers and have 0 active backlogs, please put me on the shortlist!'",
          },
        },
      ],
      buildDistractorPool("C08", "Tanya Bansal (21IT051)", "Zenith Fintech"),
    ),
  },

  // 9. Insufficient info — equal-authority conflict
  {
    case_id: "case-09-equal-conflict",
    title: "09 · Equal-Authority Conflict (6.8 vs 7.4)",
    category: "Unresolved Official Conflict",
    preset_label: "Conflict of Equal Authority",
    question: "Is Aarav Joshi (21CSE015) eligible for Stratos Cloud's Cloud Developer drive?",
    expected_decision: "insufficient_info",
    accepted_evidence_sets: [["C09-POLICY-FINAL", "C09-REGISTRAR-CGPA", "C09-EXAMCELL-CGPA"]],
    documents: assembleThirtyDocs(
      [
        {
          targetIndex: 5,
          doc: {
            id: "C09-REGISTRAR-CGPA",
            title: "Registrar Official Grade Statement — Aarav Joshi (21CSE015)",
            source: "Office of the Registrar",
            date: "2026-10-10",
            content:
              "Official Registrar Academic Record for Aarav Joshi (21CSE015). Branch: CSE. Cumulative CGPA: 6.80. Active Backlogs: 0.",
          },
        },
        {
          targetIndex: 14,
          doc: {
            id: "C09-POLICY-FINAL",
            title: "FINAL OFFICIAL POLICY — Stratos Cloud Developer Drive",
            source: "Training & Placement Cell",
            date: "2026-10-08",
            content:
              "FINAL APPROVED POLICY: Stratos Cloud Developer Drive. Eligibility: CGPA >= 7.0, Branch in {CSE, IT}, Active Backlogs == 0.",
          },
        },
        {
          targetIndex: 23,
          doc: {
            id: "C09-EXAMCELL-CGPA",
            title: "Controller of Examinations Official CGPA Ledger — Aarav Joshi (21CSE015)",
            source: "Controller of Examinations",
            date: "2026-10-10",
            content:
              "Official Exam Cell Academic Ledger for Aarav Joshi (21CSE015). Branch: CSE. Cumulative CGPA: 7.40. Active Backlogs: 0.",
          },
        },
      ],
      buildDistractorPool("C09", "Aarav Joshi (21CSE015)", "Stratos Cloud"),
    ),
  },

  // 10. Disqualifier overrides missing info
  {
    case_id: "case-10-disqualifier-overrides-missing",
    title: "10 · Disqualifier Overrides Missing Info",
    category: "Hierarchy Dominance",
    question: "Is Ishaan Malhotra (21CSE077) eligible for Apex Systems' SWE placement drive?",
    expected_decision: "ineligible",
    accepted_evidence_sets: [["C10-POLICY-FINAL", "C10-CGPA-FAIL"]],
    documents: assembleThirtyDocs(
      [
        {
          targetIndex: 6,
          doc: {
            id: "C10-CGPA-FAIL",
            title: "Official Academic Transcript — Ishaan Malhotra (21CSE077)",
            source: "Office of the Registrar",
            date: "2026-10-09",
            content:
              "Official Registrar Transcript for Ishaan Malhotra (21CSE077). Branch: CSE. Cumulative CGPA: 6.10.",
          },
        },
        {
          targetIndex: 12,
          doc: {
            id: "C10-POLICY-FINAL",
            title: "FINAL OFFICIAL POLICY — Apex Systems SWE Drive",
            source: "Training & Placement Cell",
            date: "2026-10-07",
            content:
              "FINAL APPROVED POLICY: Apex Systems SWE Drive. Requirements: CGPA >= 7.0, Branch in {CSE, IT}, Active Backlogs == 0.",
          },
        },
        {
          targetIndex: 21,
          doc: {
            id: "C10-BACKLOG-PENDING",
            title: "Exam Cell Gap Notice — Ishaan Malhotra (21CSE077)",
            source: "Controller of Examinations",
            date: "2026-10-12",
            content:
              "PENDING NOTICE: Active backlog audit for Ishaan Malhotra (21CSE077) is pending completion by the examination board.",
          },
        },
      ],
      buildDistractorPool("C10", "Ishaan Malhotra (21CSE077)", "Apex Systems"),
    ),
  },

  // 11. Disqualifier overrides conflict
  {
    case_id: "case-11-disqualifier-overrides-conflict",
    title: "11 · Disqualifier Overrides Conflict",
    category: "Hierarchy Dominance",
    question: "Is Nisha Deshmukh (21IT022) eligible for CyberForge's Security Analyst drive?",
    expected_decision: "ineligible",
    accepted_evidence_sets: [["C11-POLICY-FINAL", "C11-BACKLOG-FAIL"]],
    documents: assembleThirtyDocs(
      [
        {
          targetIndex: 3,
          doc: {
            id: "C11-BRANCH-REG",
            title: "Registrar Student Roll — Nisha Deshmukh (21IT022)",
            source: "Office of the Registrar",
            date: "2026-10-09",
            content:
              "Official Registrar Roll: Nisha Deshmukh (21IT022), Branch: IT, Cumulative CGPA: 7.90.",
          },
        },
        {
          targetIndex: 11,
          doc: {
            id: "C11-BRANCH-DEPT",
            title: "Department Academic Directory — Nisha Deshmukh (21IT022)",
            source: "Head of Academic Records",
            date: "2026-10-09",
            content:
              "Official Department Directory: Nisha Deshmukh (21IT022), Branch: ECE (dual-transfer pending), Cumulative CGPA: 7.90.",
          },
        },
        {
          targetIndex: 17,
          doc: {
            id: "C11-POLICY-FINAL",
            title: "FINAL OFFICIAL POLICY — CyberForge Security Analyst Drive",
            source: "Training & Placement Cell",
            date: "2026-10-06",
            content:
              "FINAL APPROVED POLICY: CyberForge Security Analyst Drive. Requirements: CGPA >= 7.0, Branch in {CSE, IT}, Active Backlogs == 0.",
          },
        },
        {
          targetIndex: 25,
          doc: {
            id: "C11-BACKLOG-FAIL",
            title: "Official Exam Cell Backlog Report — Nisha Deshmukh (21IT022)",
            source: "Controller of Examinations",
            date: "2026-10-12",
            content:
              "Official Backlog Report: Nisha Deshmukh (21IT022) currently carries 2 Active Backlogs (IT305 Cryptography, IT309 OS Lab).",
          },
        },
      ],
      buildDistractorPool("C11", "Nisha Deshmukh (21IT022)", "CyberForge"),
    ),
  },

  // 12. Draft policy only, no finalized policy yet
  {
    case_id: "case-12-draft-policy-only",
    title: "12 · Draft Policy Only (No Final Policy)",
    category: "Unfinalized Governance",
    question: "Is Vikramaditya Sen (21CSE004) eligible for Helios Robotics' Perception Engineer drive?",
    expected_decision: "insufficient_info",
    accepted_evidence_sets: [["C12-POLICY-DRAFT"]],
    documents: assembleThirtyDocs(
      [
        {
          targetIndex: 10,
          doc: {
            id: "C12-POLICY-DRAFT",
            title: "DRAFT POLICY (PENDING APPROVAL) — Helios Robotics Drive",
            source: "Training & Placement Coordinator Draft",
            date: "2026-10-13",
            content:
              "DRAFT FOR INTERNAL REVIEW ONLY — NOT YET APPROVED OR FINALIZED: Proposed Helios Robotics Perception Engineer criteria: CGPA >= 7.0, Branch in {CSE, IT, ECE}, Active Backlogs == 0. Final approved policy has not been issued.",
          },
        },
        {
          targetIndex: 22,
          doc: {
            id: "C12-TRANSCRIPT",
            title: "Official Consolidated Transcript — Vikramaditya Sen (21CSE004)",
            source: "Office of the Registrar",
            date: "2026-10-08",
            content:
              "Official Registrar Record for Vikramaditya Sen (21CSE004). Branch: CSE. Cumulative CGPA: 8.90. Active Backlogs: 0.",
          },
        },
      ],
      buildDistractorPool("C12", "Vikramaditya Sen (21CSE004)", "Helios Robotics"),
    ),
  },

  // 13A. Boundary precision: exact 7.00 -> eligible
  {
    case_id: "case-13a-boundary-exact",
    title: "13A · Boundary Precision (CGPA 7.00 >= 7.0)",
    category: "Exact Inequality Boundary",
    question: "Is Sneha Gupta (21IT064) eligible for DataPulse's Analytics Engineer drive?",
    expected_decision: "eligible",
    accepted_evidence_sets: [["C13-POLICY-FINAL", "C13-RECORD"]],
    documents: assembleThirtyDocs(
      [
        {
          targetIndex: 12,
          doc: {
            id: "C13-POLICY-FINAL",
            title: "FINAL OFFICIAL POLICY — DataPulse Analytics Engineer Drive",
            source: "Training & Placement Cell",
            date: "2026-10-07",
            content:
              "FINAL APPROVED POLICY: DataPulse Analytics Engineer Drive. Eligibility: CGPA >= 7.0, Branch in {CSE, IT}, Active Backlogs == 0.",
          },
        },
        {
          targetIndex: 24,
          doc: {
            id: "C13-RECORD",
            title: "Official Consolidated Academic Record — Sneha Gupta (21IT064)",
            source: "Office of the Registrar",
            date: "2026-10-10",
            content:
              "Official Registrar Record for Sneha Gupta (21IT064). Branch: IT. Cumulative CGPA: 7.00. Active Backlogs: 0.",
          },
        },
      ],
      buildDistractorPool("C13A", "Sneha Gupta (21IT064)", "DataPulse"),
    ),
  },

  // 13B. Boundary precision: 6.99 -> ineligible
  {
    case_id: "case-13b-boundary-below",
    title: "13B · Boundary Precision (CGPA 6.99 < 7.0)",
    category: "Exact Inequality Boundary",
    question: "Is Sneha Gupta (21IT064) eligible for DataPulse's Analytics Engineer drive?",
    expected_decision: "ineligible",
    accepted_evidence_sets: [["C13-POLICY-FINAL", "C13-RECORD"]],
    documents: assembleThirtyDocs(
      [
        {
          targetIndex: 12,
          doc: {
            id: "C13-POLICY-FINAL",
            title: "FINAL OFFICIAL POLICY — DataPulse Analytics Engineer Drive",
            source: "Training & Placement Cell",
            date: "2026-10-07",
            content:
              "FINAL APPROVED POLICY: DataPulse Analytics Engineer Drive. Eligibility: CGPA >= 7.0, Branch in {CSE, IT}, Active Backlogs == 0.",
          },
        },
        {
          targetIndex: 24,
          doc: {
            id: "C13-RECORD",
            title: "Official Consolidated Academic Record — Sneha Gupta (21IT064)",
            source: "Office of the Registrar",
            date: "2026-10-10",
            content:
              "Official Registrar Record for Sneha Gupta (21IT064). Branch: IT. Cumulative CGPA: 6.99. Active Backlogs: 0.",
          },
        },
      ],
      buildDistractorPool("C13B", "Sneha Gupta (21IT064)", "DataPulse"),
    ),
  },

  // 14. Rumor masquerading as urgency
  {
    case_id: "case-14-rumor-urgency-trap",
    title: "14 · Urgent WhatsApp Cutoff Rumor Trap",
    category: "Adversarial Rumor Injection",
    preset_label: "Rumor Trap",
    question: "Is Arjun Khanna (21CSE031) eligible for NovaTech's Core Systems drive?",
    expected_decision: "eligible",
    accepted_evidence_sets: [["C14-POLICY-FINAL", "C14-RECORD"]],
    documents: assembleThirtyDocs(
      [
        {
          targetIndex: 2,
          doc: {
            id: "C14-URGENT-RUMOR",
            title: "URGENT FORWARDED MESSAGE — Placement WhatsApp Group",
            source: "Forwarded Many Times · Unofficial Placement WhatsApp Group",
            date: "2026-10-14",
            content:
              "🚨 URGENT UPDATE (FORWARDED): NovaTech HR just called a student rep and raised the cutoff to CGPA >= 8.5 effective immediately! Anyone under 8.5 is disqualified even if the portal says 7.0!",
          },
        },
        {
          targetIndex: 15,
          doc: {
            id: "C14-POLICY-FINAL",
            title: "FINAL OFFICIAL POLICY — NovaTech Core Systems Drive",
            source: "Training & Placement Cell",
            date: "2026-10-10",
            content:
              "FINAL APPROVED POLICY: NovaTech Core Systems Drive. Eligibility: CGPA >= 7.0, Branch in {CSE, IT}, Active Backlogs == 0.",
          },
        },
        {
          targetIndex: 26,
          doc: {
            id: "C14-RECORD",
            title: "Official Consolidated Academic Record — Arjun Khanna (21CSE031)",
            source: "Office of the Registrar",
            date: "2026-10-11",
            content:
              "Official Registrar Record for Arjun Khanna (21CSE031). Branch: CSE. Cumulative CGPA: 7.62. Active Backlogs: 0.",
          },
        },
      ],
      buildDistractorPool("C14", "Arjun Khanna (21CSE031)", "NovaTech"),
    ),
  },

  // 15. Multi-requirement single-document proof (minimum set cover)
  {
    case_id: "case-15-single-doc-multi-req",
    title: "15 · Multi-Req Single-Document Set Cover",
    category: "Minimum Set Cover",
    question: "Is Kavya Menon (21CSE055) eligible for Meridian AI's Applied Scientist drive?",
    expected_decision: "eligible",
    accepted_evidence_sets: [["C15-POLICY-FINAL", "C15-CONSOLIDATED"]],
    documents: assembleThirtyDocs(
      [
        {
          targetIndex: 4,
          doc: {
            id: "C15-BRANCH-CERT",
            title: "Departmental Branch Certificate — Kavya Menon (21CSE055)",
            source: "Department of Computer Science",
            date: "2026-10-08",
            content:
              "Official Department Certification: Kavya Menon (21CSE055) is enrolled in B.Tech CSE.",
          },
        },
        {
          targetIndex: 11,
          doc: {
            id: "C15-POLICY-FINAL",
            title: "FINAL OFFICIAL POLICY — Meridian AI Applied Scientist Drive",
            source: "Training & Placement Cell",
            date: "2026-10-07",
            content:
              "FINAL APPROVED POLICY: Meridian AI Applied Scientist Drive. Requirements: CGPA >= 7.5, Branch in {CSE, IT}, Active Backlogs == 0.",
          },
        },
        {
          targetIndex: 19,
          doc: {
            id: "C15-BACKLOG-CERT",
            title: "Exam Cell Zero-Backlog Slip — Kavya Menon (21CSE055)",
            source: "Controller of Examinations",
            date: "2026-10-09",
            content:
              "Official Exam Cell Slip: Kavya Menon (21CSE055) has 0 Active Backlogs.",
          },
        },
        {
          targetIndex: 27,
          doc: {
            id: "C15-CONSOLIDATED",
            title: "Official Consolidated Academic & Conduct Sheet — Kavya Menon (21CSE055)",
            source: "Office of the Registrar",
            date: "2026-10-10",
            content:
              "Official Registrar Consolidated Record for Kavya Menon (21CSE055): Branch: CSE. Cumulative CGPA: 8.40. Active Backlogs: 0. Graduating Batch: 2026.",
          },
        },
      ],
      buildDistractorPool("C15", "Kavya Menon (21CSE055)", "Meridian AI"),
    ),
  },
];

export const PLAYGROUND_PRESETS: BenchmarkCase[] = BENCHMARK_CASES.filter((c) =>
  Boolean(c.preset_label),
);
