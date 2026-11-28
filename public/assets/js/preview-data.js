/* ============================================================================
 * File: public/assets/js/preview-data.js
 * Purpose: Sample preview dataset & in-memory browser simulation loaded ONLY
 *          when the live PHP 8 + PostgreSQL backend is unreachable (Vite static
 *          preview). Never loaded or used when ./api.php responds in production.
 * Author: [Your Name / DIU ID]
 * ============================================================================ */

export const PREVIEW_DISTRICTS = [
  { id: 1, code: 'BD-BAR-BRG', name: 'Barguna', division: 'Barishal' },
  { id: 2, code: 'BD-BAR-BSL', name: 'Barishal', division: 'Barishal' },
  { id: 3, code: 'BD-BAR-BHL', name: 'Bhola', division: 'Barishal' },
  { id: 4, code: 'BD-BAR-JHL', name: 'Jhalokati', division: 'Barishal' },
  { id: 5, code: 'BD-BAR-PTK', name: 'Patuakhali', division: 'Barishal' },
  { id: 6, code: 'BD-BAR-PRP', name: 'Pirojpur', division: 'Barishal' },
  { id: 7, code: 'BD-CTG-BND', name: 'Bandarban', division: 'Chattogram' },
  { id: 8, code: 'BD-CTG-BBR', name: 'Brahmanbaria', division: 'Chattogram' },
  { id: 9, code: 'BD-CTG-CNP', name: 'Chandpur', division: 'Chattogram' },
  { id: 10, code: 'BD-CTG-CTG', name: 'Chattogram', division: 'Chattogram' },
  { id: 11, code: 'BD-CTG-CXB', name: "Cox's Bazar", division: 'Chattogram' },
  { id: 12, code: 'BD-CTG-CML', name: 'Cumilla', division: 'Chattogram' },
  { id: 13, code: 'BD-CTG-FEN', name: 'Feni', division: 'Chattogram' },
  { id: 14, code: 'BD-CTG-KHG', name: 'Khagrachhari', division: 'Chattogram' },
  { id: 15, code: 'BD-CTG-LKS', name: 'Lakshmipur', division: 'Chattogram' },
  { id: 16, code: 'BD-CTG-NOK', name: 'Noakhali', division: 'Chattogram' },
  { id: 17, code: 'BD-CTG-RNG', name: 'Rangamati', division: 'Chattogram' },
  { id: 18, code: 'BD-DHK-DHK', name: 'Dhaka', division: 'Dhaka' },
  { id: 19, code: 'BD-DHK-FRD', name: 'Faridpur', division: 'Dhaka' },
  { id: 20, code: 'BD-DHK-GZP', name: 'Gazipur', division: 'Dhaka' },
  { id: 21, code: 'BD-DHK-GPG', name: 'Gopalganj', division: 'Dhaka' },
  { id: 22, code: 'BD-DHK-KSR', name: 'Kishoreganj', division: 'Dhaka' },
  { id: 23, code: 'BD-DHK-MDR', name: 'Madaripur', division: 'Dhaka' },
  { id: 24, code: 'BD-DHK-MNK', name: 'Manikganj', division: 'Dhaka' },
  { id: 25, code: 'BD-DHK-MNS', name: 'Munshiganj', division: 'Dhaka' },
  { id: 26, code: 'BD-DHK-NRG', name: 'Narayanganj', division: 'Dhaka' },
  { id: 27, code: 'BD-DHK-NRS', name: 'Narsingdi', division: 'Dhaka' },
  { id: 28, code: 'BD-DHK-RJB', name: 'Rajbari', division: 'Dhaka' },
  { id: 29, code: 'BD-DHK-SHR', name: 'Shariatpur', division: 'Dhaka' },
  { id: 30, code: 'BD-DHK-TNG', name: 'Tangail', division: 'Dhaka' },
  { id: 31, code: 'BD-KHL-BGR', name: 'Bagerhat', division: 'Khulna' },
  { id: 32, code: 'BD-KHL-CHD', name: 'Chuadanga', division: 'Khulna' },
  { id: 33, code: 'BD-KHL-JSR', name: 'Jashore', division: 'Khulna' },
  { id: 34, code: 'BD-KHL-JHN', name: 'Jhenaidah', division: 'Khulna' },
  { id: 35, code: 'BD-KHL-KHL', name: 'Khulna', division: 'Khulna' },
  { id: 36, code: 'BD-KHL-KST', name: 'Kushtia', division: 'Khulna' },
  { id: 37, code: 'BD-KHL-MGR', name: 'Magura', division: 'Khulna' },
  { id: 38, code: 'BD-KHL-MHR', name: 'Meherpur', division: 'Khulna' },
  { id: 39, code: 'BD-KHL-NRL', name: 'Narail', division: 'Khulna' },
  { id: 40, code: 'BD-KHL-STK', name: 'Satkhira', division: 'Khulna' },
  { id: 41, code: 'BD-MYM-JML', name: 'Jamalpur', division: 'Mymensingh' },
  { id: 42, code: 'BD-MYM-MYM', name: 'Mymensingh', division: 'Mymensingh' },
  { id: 43, code: 'BD-MYM-NTR', name: 'Netrokona', division: 'Mymensingh' },
  { id: 44, code: 'BD-MYM-SHR', name: 'Sherpur', division: 'Mymensingh' },
  { id: 45, code: 'BD-RAJ-BGR', name: 'Bogura', division: 'Rajshahi' },
  { id: 46, code: 'BD-RAJ-CPN', name: 'Chapainawabganj', division: 'Rajshahi' },
  { id: 47, code: 'BD-RAJ-JPR', name: 'Joypurhat', division: 'Rajshahi' },
  { id: 48, code: 'BD-RAJ-NOG', name: 'Naogaon', division: 'Rajshahi' },
  { id: 49, code: 'BD-RAJ-NTR', name: 'Natore', division: 'Rajshahi' },
  { id: 50, code: 'BD-RAJ-PBN', name: 'Pabna', division: 'Rajshahi' },
  { id: 51, code: 'BD-RAJ-RAJ', name: 'Rajshahi', division: 'Rajshahi' },
  { id: 52, code: 'BD-RAJ-SRJ', name: 'Sirajganj', division: 'Rajshahi' },
  { id: 53, code: 'BD-RNG-DNJ', name: 'Dinajpur', division: 'Rangpur' },
  { id: 54, code: 'BD-RNG-GBN', name: 'Gaibandha', division: 'Rangpur' },
  { id: 55, code: 'BD-RNG-KRG', name: 'Kurigram', division: 'Rangpur' },
  { id: 56, code: 'BD-RNG-LLM', name: 'Lalmonirhat', division: 'Rangpur' },
  { id: 57, code: 'BD-RNG-NLP', name: 'Nilphamari', division: 'Rangpur' },
  { id: 58, code: 'BD-RNG-PNC', name: 'Panchagarh', division: 'Rangpur' },
  { id: 59, code: 'BD-RNG-RNG', name: 'Rangpur', division: 'Rangpur' },
  { id: 60, code: 'BD-RNG-THK', name: 'Thakurgaon', division: 'Rangpur' },
  { id: 61, code: 'BD-SYL-HBG', name: 'Habiganj', division: 'Sylhet' },
  { id: 62, code: 'BD-SYL-MLB', name: 'Moulvibazar', division: 'Sylhet' },
  { id: 63, code: 'BD-SYL-SNM', name: 'Sunamganj', division: 'Sylhet' },
  { id: 64, code: 'BD-SYL-SYL', name: 'Sylhet', division: 'Sylhet' }
];

export const PREVIEW_USERS = {
  LITIGANT: {
    id: 101,
    fullName: 'Nusrat Jahan',
    email: 'nusrat.litigant@example.bd',
    phone: '+8801711-220101',
    role: 'LITIGANT',
    districtId: 18,
    districtName: 'Dhaka',
    barCouncilNo: null,
    isVerified: true,
    avgRating: 0,
    totalRatings: 0
  },
  LAWYER: {
    id: 201,
    fullName: 'Adv. Farhana Kabir',
    email: 'farhana.lawyer@example.bd',
    phone: '+8801819-330201',
    role: 'LAWYER',
    districtId: 18,
    districtName: 'Dhaka',
    barCouncilNo: 'BD-BAR-4108',
    isVerified: true,
    avgRating: 4.8,
    totalRatings: 12
  },
  OFFICIAL: {
    id: 301,
    fullName: 'Md. Kamrul Hasan',
    email: 'kamrul.official@example.bd',
    phone: '+8801911-440301',
    role: 'OFFICIAL',
    districtId: 18,
    districtName: 'Dhaka',
    barCouncilNo: null,
    isVerified: true,
    avgRating: 0,
    totalRatings: 0
  },
  ADMIN: {
    id: 401,
    fullName: 'System Administrator',
    email: 'admin@justicehammer.bd',
    phone: '+8801700-000401',
    role: 'ADMIN',
    districtId: 18,
    districtName: 'Dhaka',
    barCouncilNo: null,
    isVerified: true,
    avgRating: 0,
    totalRatings: 0
  }
};

function priorityRank(priority) {
  if (priority === 'HIGH') return 1;
  if (priority === 'MEDIUM') return 2;
  return 3;
}

function getDistrictInfo(id) {
  return PREVIEW_DISTRICTS.find((d) => d.id === Number(id)) || PREVIEW_DISTRICTS[17];
}

export function createPreviewStore() {
  let nextCaseId = 1006;
  let nextEvId = 505;
  let nextTimelineId = 800;
  let nextChatId = 900;
  let nextNotifId = 700;

  const lawyersDirectory = [
    {
      id: 201,
      fullName: 'Adv. Farhana Kabir',
      email: 'farhana.lawyer@example.bd',
      districtId: 18,
      districtName: 'Dhaka',
      barCouncilNo: 'BD-BAR-4108',
      isVerified: true,
      avgRating: 4.8,
      totalRatings: 12
    },
    {
      id: 202,
      fullName: 'Adv. Tanvir Ahmed',
      email: 'tanvir.lawyer@example.bd',
      districtId: 10,
      districtName: 'Chattogram',
      barCouncilNo: 'BD-BAR-5294',
      isVerified: true,
      avgRating: 4.6,
      totalRatings: 7
    },
    {
      id: 203,
      fullName: 'Adv. Mahmuda Sultana',
      email: 'mahmuda.lawyer@example.bd',
      districtId: 20,
      districtName: 'Gazipur',
      barCouncilNo: 'BD-BAR-6812',
      isVerified: false,
      avgRating: 0.0,
      totalRatings: 0
    }
  ];

  const officialsDirectory = [
    { id: 301, fullName: 'Md. Kamrul Hasan', email: 'kamrul.official@example.bd', districtId: 18, districtName: 'Dhaka' },
    { id: 302, fullName: 'Sabina Yasmin', email: 'sabina.official@example.bd', districtId: 18, districtName: 'Dhaka' },
    { id: 303, fullName: 'Rafiqul Islam', email: 'rafiq.ctg@example.bd', districtId: 10, districtName: 'Chattogram' },
    { id: 304, fullName: 'Sharmin Akter', email: 'sharmin.gzp@example.bd', districtId: 20, districtName: 'Gazipur' }
  ];

  let cases = [
    {
      id: 1001,
      trackingCode: 'JH-2026-1001',
      title: 'Ancestral Land Boundary Encroachment in Savar',
      category: 'LAND_DISPUTE',
      description: 'Neighboring commercial developer erected boundary pillars inside recorded Dag No. 412 without demarcation survey or notice.',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      prioritySource: 'RULE',
      priorityRank: 1,
      incidentDate: '2026-10-18',
      createdOn: '2026-10-20T09:15:00Z',
      lastUpdatedOn: '2026-11-12T11:30:00Z',
      solvedOn: null,
      closedOn: null,
      ageDays: 39.0,
      districtId: 18,
      districtName: 'Dhaka',
      divisionName: 'Dhaka',
      litigantId: 101,
      litigantName: 'Nusrat Jahan',
      assignedOfficialId: 301,
      officialName: 'Md. Kamrul Hasan',
      selectedLawyerId: 201,
      lawyerName: 'Adv. Farhana Kabir'
    },
    {
      id: 1002,
      trackingCode: 'JH-2026-1002',
      title: 'Unpaid Garment Factory Overtime Wages (3 Months)',
      category: 'LABOR_RIGHTS',
      description: 'Fourteen sewing-line workers have not received overtime wages for August–October despite verified attendance cards.',
      status: 'ASSIGNED',
      priority: 'HIGH',
      prioritySource: 'RULE',
      priorityRank: 1,
      incidentDate: '2026-11-02',
      createdOn: '2026-11-05T14:20:00Z',
      lastUpdatedOn: '2026-11-10T10:00:00Z',
      solvedOn: null,
      closedOn: null,
      ageDays: 23.0,
      districtId: 20,
      districtName: 'Gazipur',
      divisionName: 'Dhaka',
      litigantId: 101,
      litigantName: 'Nusrat Jahan',
      assignedOfficialId: 304,
      officialName: 'Sharmin Akter',
      selectedLawyerId: null,
      lawyerName: null
    },
    {
      id: 1003,
      trackingCode: 'JH-2026-1003',
      title: 'Online Mobile Banking Phishing & Unauthorized Transfer',
      category: 'CYBER_CRIME',
      description: 'Impersonation call tricked complainant into sharing OTP, leading to BDT 84,000 unauthorized transfer across two merchant accounts.',
      status: 'FILED',
      priority: 'MEDIUM',
      prioritySource: 'DEFAULT',
      priorityRank: 2,
      incidentDate: '2026-11-19',
      createdOn: '2026-11-21T08:40:00Z',
      lastUpdatedOn: '2026-11-21T08:40:00Z',
      solvedOn: null,
      closedOn: null,
      ageDays: 7.0,
      districtId: 18,
      districtName: 'Dhaka',
      divisionName: 'Dhaka',
      litigantId: 101,
      litigantName: 'Nusrat Jahan',
      assignedOfficialId: null,
      officialName: null,
      selectedLawyerId: null,
      lawyerName: null
    },
    {
      id: 1004,
      trackingCode: 'JH-2026-1004',
      title: 'Defective Solar Inverter Warranty Refusal',
      category: 'CONSUMER_FRAUD',
      description: 'Authorized distributor refused replacement within the 24-month written warranty period after verified battery controller failure.',
      status: 'SOLVED',
      priority: 'LOW',
      prioritySource: 'DEFAULT',
      priorityRank: 3,
      incidentDate: '2026-09-10',
      createdOn: '2026-09-14T10:00:00Z',
      lastUpdatedOn: '2026-11-01T16:15:00Z',
      solvedOn: '2026-11-01T16:15:00Z',
      closedOn: null,
      ageDays: 48.2,
      districtId: 18,
      districtName: 'Dhaka',
      divisionName: 'Dhaka',
      litigantId: 101,
      litigantName: 'Nusrat Jahan',
      assignedOfficialId: 301,
      officialName: 'Md. Kamrul Hasan',
      selectedLawyerId: 201,
      lawyerName: 'Adv. Farhana Kabir'
    },
    {
      id: 1005,
      trackingCode: 'JH-2026-1005',
      title: 'Commercial Lease Deposit Withheld in Agrabad',
      category: 'CIVIL_CONTRACT',
      description: 'Landlord withheld BDT 250,000 security deposit after peaceful handover and cleared utility bills.',
      status: 'ASSIGNED',
      priority: 'MEDIUM',
      prioritySource: 'DEFAULT',
      priorityRank: 2,
      incidentDate: '2026-11-10',
      createdOn: '2026-11-12T12:10:00Z',
      lastUpdatedOn: '2026-11-14T09:05:00Z',
      solvedOn: null,
      closedOn: null,
      ageDays: 16.0,
      districtId: 10,
      districtName: 'Chattogram',
      divisionName: 'Chattogram',
      litigantId: 102,
      litigantName: 'Tariqul Islam',
      assignedOfficialId: 303,
      officialName: 'Rafiqul Islam',
      selectedLawyerId: null,
      lawyerName: null
    }
  ];

  const evidenceByCase = {
    1001: [
      {
        id: 501,
        originalFilename: 'savar_khatian_record.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: 842100,
        sha256Hash: '4e9c7a12bd8342f1098c55a37e8d9c1f22b4e7d9103f1c88b712a9e0411a9c2d',
        description: 'Certified CS/RS Khatian copy for Dag No. 412',
        uploaderName: 'Nusrat Jahan',
        createdOn: '2026-10-20T09:16:00Z'
      }
    ],
    1002: [
      {
        id: 502,
        originalFilename: 'overtime_attendance_sheet.jpg',
        mimeType: 'image/jpeg',
        fileSizeBytes: 512040,
        sha256Hash: '9b22f0a8e110c4d7b2a931f5c6e7d8a10b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e',
        description: 'Signed factory attendance register (Aug–Oct)',
        uploaderName: 'Nusrat Jahan',
        createdOn: '2026-11-05T14:22:00Z'
      }
    ],
    1004: [
      {
        id: 503,
        originalFilename: 'warranty_invoice_dhaka.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: 318400,
        sha256Hash: 'a31e88bc92014d5f6a7b8c9d0e1f2a3b4c5d6e7f8091a2b3c4d5e6f708192a3b',
        description: 'Distributor warranty card and purchase invoice',
        uploaderName: 'Nusrat Jahan',
        createdOn: '2026-09-14T10:02:00Z'
      }
    ]
  };

  const timelineByCase = {
    1001: [
      { id: 1, eventType: 'CASE_FILED', actorName: 'Nusrat Jahan', summary: 'Case JH-2026-1001 filed in Dhaka.', createdOn: '2026-10-20T09:15:00Z' },
      { id: 2, eventType: 'EVIDENCE_UPLOADED', actorName: 'Nusrat Jahan', summary: 'Uploaded evidence: savar_khatian_record.pdf (822 KB).', createdOn: '2026-10-20T09:16:00Z' },
      { id: 3, eventType: 'OFFICIAL_ASSIGNED', actorName: 'System Administrator', summary: 'Assigned District Official Md. Kamrul Hasan to JH-2026-1001.', createdOn: '2026-10-22T10:00:00Z' },
      { id: 4, eventType: 'LAWYER_SELECTED', actorName: 'Nusrat Jahan', summary: 'Litigant selected Adv. Farhana Kabir.', createdOn: '2026-10-25T15:40:00Z' }
    ],
    1002: [
      { id: 5, eventType: 'CASE_FILED', actorName: 'Nusrat Jahan', summary: 'Case JH-2026-1002 filed in Gazipur.', createdOn: '2026-11-05T14:20:00Z' },
      { id: 6, eventType: 'OFFICIAL_ASSIGNED', actorName: 'System Administrator', summary: 'Assigned District Official Sharmin Akter to JH-2026-1002.', createdOn: '2026-11-10T10:00:00Z' }
    ],
    1003: [
      { id: 7, eventType: 'CASE_FILED', actorName: 'Nusrat Jahan', summary: 'Case JH-2026-1003 filed in Dhaka.', createdOn: '2026-11-21T08:40:00Z' }
    ],
    1004: [
      { id: 8, eventType: 'CASE_FILED', actorName: 'Nusrat Jahan', summary: 'Case JH-2026-1004 filed in Dhaka.', createdOn: '2026-09-14T10:00:00Z' },
      { id: 9, eventType: 'LAWYER_SELECTED', actorName: 'Nusrat Jahan', summary: 'Litigant selected Adv. Farhana Kabir.', createdOn: '2026-09-18T11:20:00Z' },
      { id: 10, eventType: 'CASE_SOLVED', actorName: 'Adv. Farhana Kabir', summary: 'Status changed from IN_PROGRESS to SOLVED.', createdOn: '2026-11-01T16:15:00Z' }
    ],
    1005: [
      { id: 11, eventType: 'CASE_FILED', actorName: 'Tariqul Islam', summary: 'Case JH-2026-1005 filed in Chattogram.', createdOn: '2026-11-12T12:10:00Z' }
    ]
  };

  const interestsByCase = {
    1001: [
      {
        lawyerId: 201,
        lawyerName: 'Adv. Farhana Kabir',
        barCouncilNo: 'BD-BAR-4108',
        avgRating: 4.8,
        totalRatings: 12,
        proposalNote: '10 years handling civil land demarcation & injunction suits in Dhaka Judge Court.',
        interestStatus: 'SELECTED',
        createdOn: '2026-10-23T11:00:00Z'
      }
    ],
    1002: [
      {
        lawyerId: 202,
        lawyerName: 'Adv. Tanvir Ahmed',
        barCouncilNo: 'BD-BAR-5294',
        avgRating: 4.6,
        totalRatings: 7,
        proposalNote: 'Represented RMG workers in Labour Court wage recovery claims.',
        interestStatus: 'PENDING',
        createdOn: '2026-11-11T09:30:00Z'
      }
    ],
    1004: [
      {
        lawyerId: 201,
        lawyerName: 'Adv. Farhana Kabir',
        barCouncilNo: 'BD-BAR-4108',
        avgRating: 4.8,
        totalRatings: 12,
        proposalNote: 'Consumer Rights Protection mediation and legal notice.',
        interestStatus: 'SELECTED',
        createdOn: '2026-09-16T14:00:00Z'
      }
    ]
  };

  const chatByCase = {
    1001: [
      {
        id: 901,
        senderId: 201,
        senderName: 'Adv. Farhana Kabir',
        messageText: 'I reviewed your CS/RS Khatian scan. Please keep the original mouza map ready for the survey petition.',
        createdOn: '2026-10-26T10:15:00Z'
      },
      {
        id: 902,
        senderId: 101,
        senderName: 'Nusrat Jahan',
        messageText: 'Thank you, I have the certified copy from the Savar AC Land office ready.',
        createdOn: '2026-10-26T10:42:00Z'
      }
    ],
    1004: [
      {
        id: 903,
        senderId: 201,
        senderName: 'Adv. Farhana Kabir',
        messageText: 'Distributor agreed to full unit replacement after our statutory notice.',
        createdOn: '2026-11-01T15:50:00Z'
      }
    ]
  };

  const ratingsByCase = {};

  let notifications = [
    {
      id: 701,
      userId: 101,
      caseId: 1004,
      title: 'JH-2026-1004 marked SOLVED',
      message: 'Adv. Farhana Kabir marked your case solved. You can now submit a 1–5 rating.',
      isRead: false,
      createdOn: '2026-11-01T16:15:00Z'
    },
    {
      id: 702,
      userId: 101,
      caseId: 1002,
      title: 'New lawyer interest on JH-2026-1002',
      message: 'Adv. Tanvir Ahmed (BD-BAR-5294) submitted a representation proposal.',
      isRead: false,
      createdOn: '2026-11-11T09:30:00Z'
    },
    {
      id: 703,
      userId: 201,
      caseId: 1001,
      title: 'Selected for JH-2026-1001',
      message: 'You were selected as counsel for JH-2026-1001.',
      isRead: false,
      createdOn: '2026-10-25T15:40:00Z'
    },
    {
      id: 704,
      userId: 301,
      caseId: 1003,
      title: 'New Dhaka case JH-2026-1003',
      message: 'Cyber crime complaint awaiting review in Dhaka District.',
      isRead: false,
      createdOn: '2026-11-21T08:40:00Z'
    },
    {
      id: 705,
      userId: 401,
      caseId: null,
      title: 'Lawyer verification requested',
      message: 'Adv. Mahmuda Sultana (BD-BAR-6812) awaits Bar Council verification.',
      isRead: false,
      createdOn: '2026-11-22T09:00:00Z'
    }
  ];

  function enrichCase(c, viewer) {
    const evList = evidenceByCase[c.id] || [];
    const intList = interestsByCase[c.id] || [];
    return {
      ...c,
      evidenceCount: evList.length,
      interestedLawyersCount: intList.filter((i) => i.interestStatus !== 'WITHDRAWN').length,
      hasMyPendingInterest: viewer
        ? intList.some((i) => i.lawyerId === viewer.id && i.interestStatus === 'PENDING')
        : false
    };
  }

  function listCasesFor(viewer) {
    return cases
      .filter((c) => {
        if (viewer.role === 'ADMIN') return true;
        if (viewer.role === 'LITIGANT') return c.litigantId === viewer.id;
        if (viewer.role === 'OFFICIAL') return c.districtId === viewer.districtId;
        if (viewer.role === 'LAWYER') {
          if (c.selectedLawyerId === viewer.id) return true;
          const myInt = (interestsByCase[c.id] || []).find((i) => i.lawyerId === viewer.id);
          if (myInt && myInt.interestStatus !== 'WITHDRAWN') return true;
          return !c.selectedLawyerId && ['FILED', 'ASSIGNED', 'IN_PROGRESS'].includes(c.status);
        }
        return false;
      })
      .map((c) => enrichCase(c, viewer))
      .sort((a, b) => a.priorityRank - b.priorityRank || a.id - b.id);
  }

  function buildAdminData() {
    const byDistrict = {};
    cases.forEach((c) => {
      if (!byDistrict[c.districtName]) {
        byDistrict[c.districtName] = { district_name: c.districtName, total_cases: 0 };
      }
      byDistrict[c.districtName].total_cases += 1;
    });

    return {
      summary: {
        total_cases: cases.length,
        open_cases: cases.filter((c) => ['FILED', 'ASSIGNED', 'IN_PROGRESS'].includes(c.status)).length,
        solved_cases: cases.filter((c) => ['SOLVED', 'CLOSED'].includes(c.status)).length,
        filed_cases: cases.filter((c) => c.status === 'FILED').length,
        assigned_cases: cases.filter((c) => c.status === 'ASSIGNED').length,
        in_progress_cases: cases.filter((c) => c.status === 'IN_PROGRESS').length,
        only_solved_cases: cases.filter((c) => c.status === 'SOLVED').length,
        closed_cases: cases.filter((c) => c.status === 'CLOSED').length
      },
      districtStats: Object.values(byDistrict),
      monthlyTrends: [
        { month_label: '2026-09', total_filed: 1, resolved_count: 1 },
        { month_label: '2026-10', total_filed: 1, resolved_count: 0 },
        { month_label: '2026-11', total_filed: cases.length - 2, resolved_count: 0 }
      ],
      lawyers: lawyersDirectory.map((l) => ({ ...l })),
      officials: officialsDirectory.map((o) => ({ ...o }))
    };
  }

  function addTimeline(caseId, actorName, eventType, summary) {
    if (!timelineByCase[caseId]) timelineByCase[caseId] = [];
    timelineByCase[caseId].unshift({
      id: ++nextTimelineId,
      eventType,
      actorName,
      summary,
      createdOn: new Date().toISOString()
    });
  }

  function addNotification(userId, caseId, title, message) {
    notifications.unshift({
      id: ++nextNotifId,
      userId,
      caseId,
      title,
      message,
      isRead: false,
      createdOn: new Date().toISOString()
    });
  }

  return {
    getRoleSnapshot(viewer) {
      return {
        cases: listCasesFor(viewer),
        notifications: notifications.filter((n) => n.userId === viewer.id),
        adminData: viewer.role === 'ADMIN' ? buildAdminData() : null
      };
    },

    getCaseDetail(caseId, viewer) {
      const c = cases.find((item) => item.id === Number(caseId));
      if (!c) throw new Error('Case not found in preview sample data.');
      const canChat = Boolean(c.selectedLawyerId) && (viewer.id === c.litigantId || viewer.id === c.selectedLawyerId);
      return {
        case: enrichCase(c, viewer),
        timeline: [...(timelineByCase[c.id] || [])],
        evidence: [...(evidenceByCase[c.id] || [])],
        interests: [...(interestsByCase[c.id] || [])],
        messages: canChat ? [...(chatByCase[c.id] || [])] : [],
        rating: ratingsByCase[c.id] || null,
        districtOfficials:
          viewer.role === 'ADMIN' ? officialsDirectory.filter((o) => o.districtId === c.districtId) : []
      };
    },

    fileCase(formData, viewer) {
      const title = String(formData.get('title') || '').trim();
      const description = String(formData.get('description') || '').trim();
      const districtId = Number(formData.get('districtId') || viewer.districtId);
      const category = String(formData.get('category') || 'OTHER');
      const priority = String(formData.get('priority') || 'MEDIUM');
      const incidentDate = String(formData.get('incidentDate') || '') || null;
      const evFile = formData.get('evidence');
      const evDesc = String(formData.get('evidenceDesc') || '').trim();

      if (title.length < 5) throw new Error('Case title must be at least 5 characters.');
      if (description.length < 15) throw new Error('Please enter at least 15 characters describing the case.');

      const dist = getDistrictInfo(districtId);
      const id = nextCaseId++;
      const trackingCode = `JH-2026-${id}`;
      const now = new Date().toISOString();

      const newCase = {
        id,
        trackingCode,
        title,
        category,
        description,
        status: 'FILED',
        priority,
        prioritySource: priority === 'MEDIUM' ? 'DEFAULT' : 'RULE',
        priorityRank: priorityRank(priority),
        incidentDate,
        createdOn: now,
        lastUpdatedOn: now,
        solvedOn: null,
        closedOn: null,
        ageDays: 0.0,
        districtId: dist.id,
        districtName: dist.name,
        divisionName: dist.division,
        litigantId: viewer.id,
        litigantName: viewer.fullName,
        assignedOfficialId: null,
        officialName: null,
        selectedLawyerId: null,
        lawyerName: null
      };
      cases.unshift(newCase);
      addTimeline(id, viewer.fullName, 'CASE_FILED', `Case ${trackingCode} filed in ${dist.name}.`);

      if (evFile && evFile.name) {
        evidenceByCase[id] = [
          {
            id: nextEvId++,
            originalFilename: evFile.name,
            mimeType: evFile.type || 'application/octet-stream',
            fileSizeBytes: evFile.size || 1024,
            sha256Hash: 'preview_sha256_sample_' + String(id),
            description: evDesc || 'Preview supporting evidence',
            uploaderName: viewer.fullName,
            createdOn: now
          }
        ];
        addTimeline(id, viewer.fullName, 'EVIDENCE_UPLOADED', `Uploaded evidence: ${evFile.name}.`);
      }

      addNotification(401, id, `New case ${trackingCode} filed`, `A ${priority} priority case in ${dist.name} awaits assignment.`);
      return {
        caseId: id,
        trackingCode,
        message: `Preview mode: sample case created with tracking code ${trackingCode} (not saved to PostgreSQL).`
      };
    },

    uploadEvidence(caseId, formData, viewer) {
      const file = formData.get('evidence');
      if (!file || !file.name) throw new Error('Please choose a PDF, JPG, or PNG file.');
      if (file.size > 5242880) throw new Error('Evidence file must be 5 MB or smaller.');
      if (!evidenceByCase[caseId]) evidenceByCase[caseId] = [];
      evidenceByCase[caseId].push({
        id: nextEvId++,
        originalFilename: file.name,
        mimeType: file.type || 'application/pdf',
        fileSizeBytes: file.size || 2048,
        sha256Hash: 'preview_sha256_sample_' + Date.now().toString(16),
        description: String(formData.get('description') || '').trim() || 'Preview uploaded document',
        uploaderName: viewer.fullName,
        createdOn: new Date().toISOString()
      });
      addTimeline(Number(caseId), viewer.fullName, 'EVIDENCE_UPLOADED', `Uploaded evidence: ${file.name}.`);
      return { message: 'Preview mode: sample evidence attached (simulated SHA-256 in browser).' };
    },

    assignOfficial(caseId, officialId, viewer) {
      const c = cases.find((item) => item.id === Number(caseId));
      const off = officialsDirectory.find((o) => o.id === Number(officialId));
      if (!c || !off) throw new Error('Select a valid same-district official.');
      if (off.districtId !== c.districtId) throw new Error('Official must belong to the same district as the case.');
      c.assignedOfficialId = off.id;
      c.officialName = off.fullName;
      if (c.status === 'FILED') c.status = 'ASSIGNED';
      addTimeline(c.id, viewer.fullName, 'OFFICIAL_ASSIGNED', `Assigned District Official ${off.fullName} to ${c.trackingCode}.`);
      addNotification(c.litigantId, c.id, `Official assigned to ${c.trackingCode}`, `${off.fullName} was assigned.`);
      return { message: `Preview mode: assigned ${off.fullName} to ${c.trackingCode}.` };
    },

    expressInterest(caseId, proposalNote, viewer) {
      const c = cases.find((item) => item.id === Number(caseId));
      if (!c) throw new Error('Case not found.');
      if (!proposalNote || proposalNote.trim().length < 5) {
        throw new Error('Please include a proposal note of at least 5 characters.');
      }
      if (!interestsByCase[c.id]) interestsByCase[c.id] = [];
      const existing = interestsByCase[c.id].find((i) => i.lawyerId === viewer.id);
      if (existing) {
        existing.proposalNote = proposalNote.trim();
        existing.interestStatus = 'PENDING';
      } else {
        interestsByCase[c.id].push({
          lawyerId: viewer.id,
          lawyerName: viewer.fullName,
          barCouncilNo: viewer.barCouncilNo,
          avgRating: viewer.avgRating,
          totalRatings: viewer.totalRatings,
          proposalNote: proposalNote.trim(),
          interestStatus: 'PENDING',
          createdOn: new Date().toISOString()
        });
      }
      addTimeline(c.id, viewer.fullName, 'LAWYER_INTEREST', `${viewer.fullName} expressed interest in ${c.trackingCode}.`);
      return { message: 'Preview mode: sample interest submitted.' };
    },

    withdrawInterest(caseId, viewer) {
      const list = interestsByCase[Number(caseId)] || [];
      const row = list.find((i) => i.lawyerId === viewer.id && i.interestStatus === 'PENDING');
      if (!row) throw new Error('No pending interest found.');
      row.interestStatus = 'WITHDRAWN';
      addTimeline(Number(caseId), viewer.fullName, 'NOTE_ADDED', `${viewer.fullName} withdrew pending interest.`);
      return { message: 'Preview mode: pending interest withdrawn.' };
    },

    selectLawyer(caseId, lawyerId, viewer) {
      const c = cases.find((item) => item.id === Number(caseId));
      const list = interestsByCase[Number(caseId)] || [];
      const chosen = list.find((i) => i.lawyerId === Number(lawyerId));
      if (!c || !chosen) throw new Error('Lawyer interest not found.');
      list.forEach((i) => {
        if (i.lawyerId === Number(lawyerId)) i.interestStatus = 'SELECTED';
        else if (i.interestStatus === 'PENDING') i.interestStatus = 'REJECTED';
      });
      c.selectedLawyerId = chosen.lawyerId;
      c.lawyerName = chosen.lawyerName;
      if (['FILED', 'ASSIGNED'].includes(c.status)) c.status = 'IN_PROGRESS';
      addTimeline(c.id, viewer.fullName, 'LAWYER_SELECTED', `Litigant selected ${chosen.lawyerName}.`);
      return { message: `Preview mode: selected ${chosen.lawyerName}. Case moved to IN_PROGRESS.` };
    },

    sendChat(caseId, messageText, viewer) {
      const cid = Number(caseId);
      if (!messageText || !messageText.trim()) throw new Error('Message text cannot be empty.');
      if (!chatByCase[cid]) chatByCase[cid] = [];
      chatByCase[cid].push({
        id: ++nextChatId,
        senderId: viewer.id,
        senderName: viewer.fullName,
        messageText: messageText.trim(),
        createdOn: new Date().toISOString()
      });
    },

    officialUpdate(caseId, payload, viewer) {
      const c = cases.find((item) => item.id === Number(caseId));
      if (!c) throw new Error('Case not found.');
      if (payload.status) c.status = payload.status;
      if (payload.priority) {
        if (c.priority !== payload.priority) c.prioritySource = 'HUMAN_OVERRIDE';
        c.priority = payload.priority;
        c.priorityRank = priorityRank(payload.priority);
      }
      if (payload.note && payload.note.trim()) {
        addTimeline(c.id, viewer.fullName, 'NOTE_ADDED', `${viewer.fullName} (Official): ${payload.note.trim()}`);
      } else {
        addTimeline(c.id, viewer.fullName, 'STATUS_CHANGED', `Status updated to ${c.status}.`);
      }
      return { message: 'Preview mode: district case queue updated.' };
    },

    markSolved(caseId, resolutionNote, viewer) {
      const c = cases.find((item) => item.id === Number(caseId));
      if (!c) throw new Error('Case not found.');
      c.status = 'SOLVED';
      c.solvedOn = new Date().toISOString();
      addTimeline(c.id, viewer.fullName, 'CASE_SOLVED', `Marked SOLVED${resolutionNote ? ': ' + resolutionNote : '.'}`);
      return { message: 'Preview mode: case marked SOLVED.' };
    },

    submitRating(caseId, rating, comment, viewer) {
      const score = Number(rating);
      if (score < 1 || score > 5) throw new Error('Please select a rating between 1 and 5.');
      ratingsByCase[Number(caseId)] = {
        id: Date.now(),
        rating: score,
        reviewComment: comment || '',
        createdOn: new Date().toISOString()
      };
      addTimeline(Number(caseId), viewer.fullName, 'RATING_SUBMITTED', `Litigant submitted a ${score}/5 rating.`);
      return { message: 'Preview mode: sample rating recorded.' };
    },

    verifyLawyer(lawyerId) {
      const lawyer = lawyersDirectory.find((l) => l.id === Number(lawyerId));
      if (!lawyer) throw new Error('Lawyer not found.');
      lawyer.isVerified = true;
      return { message: `Preview mode: verified ${lawyer.fullName}.` };
    },

    markNotificationRead(notificationId) {
      const n = notifications.find((item) => item.id === Number(notificationId));
      if (n) n.isRead = true;
    },

    markAllRead(viewer) {
      notifications.forEach((n) => {
        if (n.userId === viewer.id) n.isRead = true;
      });
    },

    runSqlExplorer(params) {
      const qid = params.queryId || 'q1_case_overview';
      const distId = params.districtId && params.districtId !== 'ALL' ? Number(params.districtId) : null;
      const status = params.status && params.status !== 'ALL' ? params.status : null;
      const search = (params.search || '').trim().toLowerCase();

      const filtered = cases.filter((c) => {
        if (distId && c.districtId !== distId) return false;
        if (status && c.status !== status) return false;
        if (qid === 'q9_full_text_search' && search && !`${c.title} ${c.description}`.toLowerCase().includes(search)) {
          return false;
        }
        return true;
      });

      if (qid === 'q2_district_having') {
        const grouped = {};
        filtered.forEach((c) => {
          if (!grouped[c.districtName]) {
            grouped[c.districtName] = { district: c.districtName, division: c.divisionName, total_cases: 0, open_cases: 0 };
          }
          grouped[c.districtName].total_cases += 1;
          if (['FILED', 'ASSIGNED', 'IN_PROGRESS'].includes(c.status)) grouped[c.districtName].open_cases += 1;
        });
        const rows = Object.values(grouped);
        return {
          sql: `-- Preview SQL (runs live on PostgreSQL via queries/explorer_q2_district_having.sql)\nSELECT d.name_en AS district, d.division_en AS division, COUNT(c.case_id) AS total_cases\nFROM districts d JOIN cases c ON c.district_id = d.district_id\nGROUP BY d.district_id, d.name_en, d.division_en HAVING COUNT(c.case_id) >= 1;`,
          columns: rows.length ? Object.keys(rows[0]) : ['district', 'division', 'total_cases', 'open_cases'],
          rows
        };
      }

      if (qid === 'q3_top_lawyers') {
        const rows = lawyersDirectory
          .filter((l) => l.isVerified && (!distId || l.districtId === distId))
          .map((l, idx) => ({
            lawyer_name: l.fullName,
            district_name: l.districtName,
            bar_council_no: l.barCouncilNo,
            avg_rating: l.avgRating,
            total_ratings: l.totalRatings,
            leaderboard_rank: idx + 1
          }));
        return {
          sql: `-- Preview SQL (runs live on PostgreSQL via queries/explorer_q3_top_lawyers.sql)\nSELECT l.lawyer_name, l.district_name, l.bar_council_no, l.avg_rating, l.leaderboard_rank FROM v_lawyer_leaderboard l;`,
          columns: rows.length ? Object.keys(rows[0]) : ['lawyer_name', 'district_name', 'bar_council_no', 'avg_rating'],
          rows
        };
      }

      const rows = filtered.map((c) => ({
        tracking_code: c.trackingCode,
        title: c.title,
        district: c.districtName,
        status: c.status,
        priority: c.priority,
        litigant: c.litigantName,
        official: c.officialName || 'Unassigned',
        lawyer: c.lawyerName || 'None'
      }));
      return {
        sql: `-- Preview SQL (runs live on PostgreSQL via queries/${qid}.sql)\nSELECT c.tracking_code, c.title, d.name_en AS district, c.status, c.priority\nFROM cases c JOIN districts d ON d.district_id = c.district_id\nWHERE c.is_deleted = FALSE ORDER BY c.created_on ASC;`,
        columns: rows.length ? Object.keys(rows[0]) : ['tracking_code', 'title', 'district', 'status', 'priority'],
        rows
      };
    },

    runRollbackDemo(simulateFailure) {
      const before = {
        cases: cases.length,
        timeline: Object.values(timelineByCase).reduce((s, a) => s + a.length, 0),
        caseHistory: cases.length * 2
      };
      if (simulateFailure) {
        return {
          mode: 'ROLLBACK',
          executedAt: new Date().toLocaleTimeString(),
          before,
          after: { ...before },
          steps: [
            'BEGIN; -- Preview simulation of PostgreSQL transaction',
            'INSERT INTO cases (...) RETURNING case_id=1099;',
            'INSERT INTO lawyer_ratings (..., rating) VALUES (..., 9); -- chk_ratings_score violation (23514)',
            'ROLLBACK; -- All staged writes reverted cleanly'
          ],
          outcome: 'Preview mode: simulated ROLLBACK preserved all row counts.'
        };
      }
      return {
        mode: 'COMMIT',
        executedAt: new Date().toLocaleTimeString(),
        before,
        after: { cases: before.cases + 1, timeline: before.timeline + 1, caseHistory: before.caseHistory + 1 },
        steps: [
          'BEGIN; -- Preview simulation of PostgreSQL transaction',
          'INSERT INTO cases (...) RETURNING case_id=1099;',
          'COMMIT; -- Staged rows committed atomically'
        ],
        outcome: 'Preview mode: simulated COMMIT incremented row counts.'
      };
    },

    getCascadePreview(caseId) {
      const cid = Number(caseId);
      return {
        evidence: (evidenceByCase[cid] || []).length,
        case_lawyer_interests: (interestsByCase[cid] || []).length,
        chat_messages: (chatByCase[cid] || []).length,
        timeline: (timelineByCase[cid] || []).length,
        lawyer_ratings: ratingsByCase[cid] ? 1 : 0,
        notifications: notifications.filter((n) => n.caseId === cid).length,
        case_history: 2
      };
    },

    executeCascadeDelete(caseId) {
      const cid = Number(caseId);
      const target = cases.find((c) => c.id === cid);
      if (!target) throw new Error('Case not found.');
      const counts = this.getCascadePreview(cid);
      const childTotal = Object.values(counts).reduce((a, b) => a + b, 0);
      cases = cases.filter((c) => c.id !== cid);
      delete evidenceByCase[cid];
      delete interestsByCase[cid];
      delete chatByCase[cid];
      delete timelineByCase[cid];
      delete ratingsByCase[cid];
      notifications = notifications.filter((n) => n.caseId !== cid);
      return {
        trackingCode: target.trackingCode,
        title: target.title,
        deletedChildCounts: counts,
        totalRowsRemoved: 1 + childTotal,
        message: `Preview mode: removed ${target.trackingCode} and ${childTotal} dependent sample rows.`
      };
    }
  };
}
