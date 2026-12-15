import {
  ActivityEntry,
  Appointment,
  AutomationLog,
  AutomationRule,
  BusinessSettings,
  CRMDatabase,
  CallLog,
  CallOutcome,
  CommissionRecord,
  ConversationThread,
  Deal,
  Employee,
  FollowUpTask,
  Lead,
  LeadCategory,
  LeadPriority,
  LeadSource,
  MarketingCampaign,
  MessageTemplate,
  NotificationItem,
  Payment,
  PipelineStage,
  Property,
  PropertyCategory,
  PropertyStatus,
  SampleDocument,
} from '../types/crm';
import { getISODateOffset, getISOTimestampOffset } from '../utils/currency';
import { calculateCommissionBreakdown } from '../utils/financials';
import { createV2AccountingState, DEFAULT_EXPENSE_CATEGORIES } from './accountingSeed';

const FIRST_NAMES = [
  'Ahmed', 'Bilal', 'Usman', 'Hamza', 'Zain', 'Faisal', 'Tariq', 'Imran', 'Saad', 'Kamran',
  'Salman', 'Omar', 'Hassan', 'Adnan', 'Rizwan', 'Kashif', 'Nadeem', 'Waqas', 'Farhan', 'Junaid',
  'Ayesha', 'Fatima', 'Zainab', 'Sana', 'Hina', 'Mariam', 'Nadia', 'Sadia', 'Amna', 'Anum',
  'Mehwish', 'Rabia', 'Kiran', 'Mahira', 'Sobia', 'Nida', 'Bushra', 'Samina', 'Uzma', 'Tahira',
];

const LAST_NAMES = [
  'Malik', 'Khan', 'Qureshi', 'Siddiqui', 'Raza', 'Cheema', 'Butt', 'Sheikh', 'Chaudhry', 'Abbasi',
  'Mirza', 'Javed', 'Awan', 'Kayani', 'Gillani', 'Bukhari', 'Hashmi', 'Zafar', 'Mahmood', 'Iqbal',
  'Farooq', 'Rashid', 'Saeed', 'Nawaz', 'Hussain', 'Akhtar', 'Mughal', 'Rana', 'Virk', 'Bajwa',
];

const SOCIETIES = [
  { society: 'DHA Islamabad', phase: 'DHA Phase 3', sectors: ['A', 'B', 'C', 'D', 'F', 'G', 'J', 'K', 'L', 'M'], weight: 42 },
  { society: 'DHA Islamabad', phase: 'DHA Phase 2', sectors: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'J'], weight: 28 },
  { society: 'DHA Valley', phase: 'DHA Valley', sectors: ['Bougainvillea', 'Jasmine', 'Lily', 'Lotus', 'Magnolia', 'Rose'], weight: 12 },
  { society: 'AGOCHS', phase: 'AGOCHS Phase 1', sectors: ['A', 'B', 'C', 'D'], weight: 7 },
  { society: 'CBR Town', phase: 'CBR Phase 1', sectors: ['A', 'B', 'C', 'D', 'E'], weight: 6 },
  { society: 'Soan Garden', phase: 'Soan Garden', sectors: ['A', 'B', 'C', 'D', 'F'], weight: 5 },
];

const OVERSEAS_LOCATIONS = [
  { city: 'London', country: 'United Kingdom', tz: 'Europe/London', callback: '6:00 PM PKT' },
  { city: 'Dubai', country: 'UAE', tz: 'Asia/Dubai', callback: '5:00 PM PKT' },
  { city: 'Riyadh', country: 'Saudi Arabia', tz: 'Asia/Riyadh', callback: '7:00 PM PKT' },
  { city: 'Toronto', country: 'Canada', tz: 'America/Toronto', callback: '8:30 PM PKT' },
  { city: 'Manchester', country: 'United Kingdom', tz: 'Europe/London', callback: '6:30 PM PKT' },
  { city: 'Houston', country: 'United States', tz: 'America/Chicago', callback: '9:00 PM PKT' },
];

const PAK_CITIES = ['Islamabad', 'Rawalpindi', 'Lahore', 'Peshawar', 'Karachi', 'Wah Cantt', 'Abbottabad'];

function pick<T>(arr: T[], idx: number): T {
  return arr[idx % arr.length];
}

export function createDefaultSettings(): BusinessSettings {
  return {
    companyName: 'DIVINE PROPERTIES',
    managingDirector: 'Abuzar Aneeq',
    officeAddress: 'Plaza No. 10, Street No. 19, Sector J, DHA Phase 2, Islamabad, Pakistan',
    contactPhone: '+92 339 9113500',
    establishedYear: 2018,
    businessHours: 'Mon – Sat · 10:00 AM – 7:30 PM PKT',
    currency: 'PKR',
    timezone: 'Asia/Karachi',
    theme: 'light',
    introMode: 'every_launch',
    motionPreset: 'premium',
    privacyMode: false,
    numberDisplayMode: 'compact',
    assignmentMode: 'Manual',
    defaultFollowUpHours: 24,
    reservationDurationDays: 7,
    verificationReminderDays: 14,
    defaultCommissionRatePercent: 1,
    defaultAgentSplitPercent: 40,
    defaultAgencySharePercent: 60,
    requireTokenApproval: true,
    paymentReminderDaysBefore: 3,
    expenseCategories: [...DEFAULT_EXPENSE_CATEGORIES],
    permissions: {
      'Managing Director': {
        viewSellerContact: true,
        viewMinPrices: true,
        accessFinancialReports: true,
        assignLeads: true,
        approveDiscounts: true,
        approveTokens: true,
        approveCommissions: true,
        closeDeals: true,
        exportCustomerData: true,
      },
      'Sales Manager': {
        viewSellerContact: true,
        viewMinPrices: true,
        accessFinancialReports: true,
        assignLeads: true,
        approveDiscounts: false,
        approveTokens: false,
        approveCommissions: false,
        closeDeals: true,
        exportCustomerData: true,
      },
      'Sales Agent': {
        viewSellerContact: false,
        viewMinPrices: false,
        accessFinancialReports: false,
        assignLeads: false,
        approveDiscounts: false,
        approveTokens: false,
        approveCommissions: false,
        closeDeals: false,
        exportCustomerData: false,
      },
    },
  };
}

export function createSeedDatabase(): CRMDatabase {
  const settings = createDefaultSettings();

  const employees: Employee[] = [
    {
      id: 'EMP-01',
      name: 'Abuzar Aneeq',
      role: 'Managing Director',
      designation: 'Managing Director',
      phone: '+92 339 9113500',
      email: 'abuzar@divineproperties.pk',
      joinedDate: '2018-03-01',
      monthlyTargetVolume: 120_000_000,
      monthlyTargetDeals: 5,
      defaultSplitPercent: 100,
      active: true,
      specialties: ['Commercial', 'Land Acquisition', 'High-Value Advisory'],
    },
    {
      id: 'EMP-02',
      name: 'Hamza Tariq',
      role: 'Sales Manager',
      designation: 'Head of Sales & Operations',
      phone: '+92 300 5184210',
      email: 'hamza.tariq@divineproperties.pk',
      joinedDate: '2019-06-15',
      monthlyTargetVolume: 85_000_000,
      monthlyTargetDeals: 4,
      defaultSplitPercent: 45,
      active: true,
      specialties: ['DHA Phase 2', 'DHA Phase 3', 'Negotiations'],
    },
    {
      id: 'EMP-03',
      name: 'Ayesha Siddiqui',
      role: 'Sales Agent',
      designation: 'Senior Property Advisor',
      phone: '+92 321 5401928',
      email: 'ayesha.s@divineproperties.pk',
      joinedDate: '2020-09-01',
      monthlyTargetVolume: 55_000_000,
      monthlyTargetDeals: 4,
      defaultSplitPercent: 40,
      active: true,
      specialties: ['DHA Phase 3', 'Residential Plots', 'Investment Advisory'],
    },
    {
      id: 'EMP-04',
      name: 'Bilal Qureshi',
      role: 'Sales Agent',
      designation: 'Investment Consultant',
      phone: '+92 333 9104472',
      email: 'bilal.q@divineproperties.pk',
      joinedDate: '2021-02-10',
      monthlyTargetVolume: 50_000_000,
      monthlyTargetDeals: 3,
      defaultSplitPercent: 40,
      active: true,
      specialties: ['Plot Trading', 'Commercial Plots', 'DHA Phase 2'],
    },
    {
      id: 'EMP-05',
      name: 'Zainab Raza',
      role: 'Sales Agent',
      designation: 'Overseas Client Advisor',
      phone: '+92 345 5528819',
      email: 'zainab.r@divineproperties.pk',
      joinedDate: '2021-11-04',
      monthlyTargetVolume: 48_000_000,
      monthlyTargetDeals: 3,
      defaultSplitPercent: 40,
      active: true,
      specialties: ['Overseas Clients', 'DHA Valley', 'Virtual Tours'],
    },
    {
      id: 'EMP-06',
      name: 'Usman Farooq',
      role: 'Sales Agent',
      designation: 'Plot Portfolio Executive',
      phone: '+92 312 8893104',
      email: 'usman.f@divineproperties.pk',
      joinedDate: '2022-05-19',
      monthlyTargetVolume: 42_000_000,
      monthlyTargetDeals: 3,
      defaultSplitPercent: 40,
      active: true,
      specialties: ['DHA Phase 3', 'CBR Town', 'Soan Garden'],
    },
    {
      id: 'EMP-07',
      name: 'Sanaullah Khan',
      role: 'Sales Agent',
      designation: 'Field Acquisition & Sales Executive',
      phone: '+92 301 7742095',
      email: 'sanaullah@divineproperties.pk',
      joinedDate: '2023-01-12',
      monthlyTargetVolume: 35_000_000,
      monthlyTargetDeals: 3,
      defaultSplitPercent: 40,
      active: true,
      specialties: ['AGOCHS', 'DHA Valley', 'Site Visits'],
    },
  ];

  const agentIds = ['EMP-02', 'EMP-03', 'EMP-04', 'EMP-05', 'EMP-06', 'EMP-07'];

  // 1. PROPERTIES (~255 properties, ~92% plots)
  const properties: Property[] = [];

  const makeProperty = (
    idx: number,
    overrides: Partial<Property> & { id: string; title: string; askingPrice: number }
  ): Property => {
    const soc = overrides.society
      ? SOCIETIES.find((s) => s.phase === overrides.phase) || SOCIETIES[0]
      : SOCIETIES[idx % SOCIETIES.length];
    const phase = overrides.phase || soc.phase;
    const society = overrides.society || soc.society;
    const sector = overrides.sector || pick(soc.sectors, idx);
    const marla = overrides.areaMarla ?? (idx % 4 === 0 ? 20 : idx % 3 === 0 ? 10 : idx % 2 === 0 ? 5 : 8);
    const askingPrice = overrides.askingPrice;
    const minPrice = overrides.minAcceptablePrice ?? Math.round(askingPrice * 0.94);
    const ownerName = overrides.ownerName || `${pick(FIRST_NAMES, idx + 3)} ${pick(LAST_NAMES, idx + 7)}`;
    const col = idx % 18;
    const row = Math.floor(idx / 18);

    return {
      id: overrides.id,
      title: overrides.title,
      category: overrides.category || 'Residential Plot',
      purpose: overrides.purpose || 'Sale',
      description:
        overrides.description ||
        `Well-located ${marla} Marla ${overrides.category || 'Residential Plot'} in ${phase}, Sector ${sector}. Clear approach with strong capital appreciation outlook.`,
      listingDate: overrides.listingDate || getISODateOffset(-(idx % 85)),
      assignedAgentId: overrides.assignedAgentId || pick(agentIds, idx),
      status: overrides.status || 'Available',
      city: 'Islamabad',
      society,
      phase,
      sector,
      block: overrides.block || `Block ${String.fromCharCode(65 + (idx % 4))}`,
      streetNumber: overrides.streetNumber || String((idx % 28) + 1),
      plotNumber: overrides.plotNumber || String(101 + idx),
      mapCoords: overrides.mapCoords || { x: 60 + col * 52, y: 70 + row * 48 },
      dimensions: overrides.dimensions || (marla === 10 ? '35 x 70 ft' : marla === 5 ? '25 x 50 ft' : marla === 20 ? '50 x 90 ft' : '30 x 60 ft'),
      landmarks: overrides.landmarks || `Near Sector ${sector} Mosque & Central Park`,
      areaMarla: marla,
      areaKanal: Number((marla / 20).toFixed(2)),
      sqYards: Math.round(marla * 25),
      streetWidth: overrides.streetWidth || (marla >= 20 ? '50 ft' : '40 ft'),
      corner: overrides.corner ?? idx % 7 === 0,
      parkFacing: overrides.parkFacing ?? idx % 6 === 0,
      mainBoulevard: overrides.mainBoulevard ?? idx % 11 === 0,
      heighted: overrides.heighted ?? idx % 5 === 0,
      possessionStatus: overrides.possessionStatus || (idx % 3 === 0 ? 'Possession Ready' : 'Developing'),
      developmentStatus: overrides.developmentStatus || (idx % 4 === 0 ? 'Partially Developed' : 'Developed'),
      ballotingStatus: overrides.ballotingStatus || 'Balloted',
      transferAvailable: overrides.transferAvailable ?? true,
      outstandingDues: overrides.outstandingDues ?? 0,
      askingPrice,
      ownerExpectedPrice: overrides.ownerExpectedPrice ?? Math.round(askingPrice * 1.02),
      minAcceptablePrice: minPrice,
      negotiableAmount: askingPrice - minPrice,
      priceHistory: overrides.priceHistory || [
        {
          date: getISODateOffset(-(idx % 85)),
          price: askingPrice,
          note: 'Initial advertised listing price',
          changedBy: 'Abuzar Aneeq',
        },
      ],
      commissionArrangement: overrides.commissionArrangement || '1% Standard Agency Commission',
      paymentTerms: overrides.paymentTerms || 'Token + Full Payment within 30 Days',
      ownerId: overrides.ownerId || `OWN-${String((idx % 35) + 1).padStart(3, '0')}`,
      ownerName,
      ownerPhone: overrides.ownerPhone || `+92 300 ${String(1000000 + ((idx * 7919) % 8999999)).slice(0, 7)}`,
      ownershipNotes: overrides.ownershipNotes || 'Allotment letter & NDC verification available upon token confirmation (Demo Record).',
      verificationStatus: overrides.verificationStatus || (idx % 14 === 0 ? 'Pending Verification' : 'Verified'),
      documents: ['Sample Allotment Letter', 'Demo NDC Status Sheet'],
      hasVideoWalkthrough: idx % 3 === 0,
      hasDroneFootage: idx % 4 === 0,
      featuredExample: overrides.featuredExample ?? false,
      archived: false,
    };
  };

  // Realistic Featured Property Examples (Section 10)
  properties.push(
    makeProperty(0, {
      id: 'PROP-001',
      title: '1 Kanal Lake View Residential Plot — Sector F',
      category: 'Residential Plot',
      purpose: 'Sale',
      society: 'DHA Islamabad',
      phase: 'DHA Phase 3',
      sector: 'F',
      streetNumber: '7',
      plotNumber: '112',
      areaMarla: 20,
      askingPrice: 26_500_000,
      minAcceptablePrice: 25_500_000,
      landmarks: 'Direct Lake View · Sector F Boulevard',
      possessionStatus: 'Possession Ready',
      heighted: true,
      parkFacing: true,
      assignedAgentId: 'EMP-03',
      featuredExample: true,
      mapCoords: { x: 140, y: 120 },
      description: 'Prime 1 Kanal residential plot overlooking the Sector F lake corridor in DHA Phase 3 Islamabad. Ideal for luxury residence or long-term capital preservation.',
    }),
    makeProperty(1, {
      id: 'PROP-002',
      title: '5 Marla Possession Ready Plot — Sector K',
      category: 'Residential Plot',
      purpose: 'Sale',
      society: 'DHA Islamabad',
      phase: 'DHA Phase 3',
      sector: 'K',
      streetNumber: '11',
      plotNumber: '204',
      areaMarla: 5,
      askingPrice: 10_000_000,
      minAcceptablePrice: 9_600_000,
      possessionStatus: 'Possession Ready',
      developmentStatus: 'Developed',
      assignedAgentId: 'EMP-06',
      featuredExample: true,
      mapCoords: { x: 240, y: 120 },
      description: 'Ready-for-construction 5 Marla residential plot in developed Sector K, DHA Phase 3 with immediate possession and utility access.',
    }),
    // PROP-003: Exact match for Sara Malik demo (PKR 92 Lakh, 10 Marla, DHA Phase 3 Sector L)
    makeProperty(2, {
      id: 'PROP-003',
      title: '10 Marla Prime Investment Plot — Sector L',
      category: 'Residential Plot',
      purpose: 'Investment',
      society: 'DHA Islamabad',
      phase: 'DHA Phase 3',
      sector: 'L',
      streetNumber: '14',
      plotNumber: '418',
      areaMarla: 10,
      dimensions: '35 x 70 ft',
      askingPrice: 9_200_000,
      ownerExpectedPrice: 9_300_000,
      minAcceptablePrice: 8_950_000,
      possessionStatus: 'Developing',
      developmentStatus: 'Developed',
      assignedAgentId: 'EMP-03',
      status: 'Available',
      featuredExample: true,
      mapCoords: { x: 340, y: 120 },
      landmarks: '40ft Wide Street · 2 mins from Sector L Commercial & Park',
      description: 'High-potential 10 Marla residential plot in DHA Phase 3 Sector L. Solid level ground, smooth approach from main artery, and attractively priced at PKR 92 Lakh for immediate investors.',
    }),
    // 5 consecutive residential plots in DHA Phase 3 Sector B (Property 04)
    ...[0, 1, 2, 3, 4].map((offset) =>
      makeProperty(3 + offset, {
        id: `PROP-00${4 + offset}`,
        title: `1 Kanal Consecutive Plot #${301 + offset} — Sector B`,
        category: 'Residential Plot',
        purpose: 'Investment',
        society: 'DHA Islamabad',
        phase: 'DHA Phase 3',
        sector: 'B',
        streetNumber: '4',
        plotNumber: String(301 + offset),
        areaMarla: 20,
        askingPrice: 31_500_000,
        minAcceptablePrice: 30_500_000,
        possessionStatus: 'Possession Ready',
        assignedAgentId: 'EMP-02',
        featuredExample: true,
        mapCoords: { x: 440 + offset * 48, y: 120 },
        description: `Plot ${offset + 1} of 5 consecutive 1 Kanal residential plots in DHA Phase 3 Sector B. Available individually or as a joint compound parcel.`,
      })
    ),
    // Property 05
    makeProperty(8, {
      id: 'PROP-009',
      title: '8 Marla Residential Plot — Bougainvillea',
      category: 'Residential Plot',
      purpose: 'Investment',
      society: 'DHA Valley',
      phase: 'DHA Valley',
      sector: 'Bougainvillea',
      streetNumber: '9',
      plotNumber: '512',
      areaMarla: 8,
      askingPrice: 5_500_000,
      minAcceptablePrice: 5_200_000,
      possessionStatus: 'Developing',
      assignedAgentId: 'EMP-05',
      featuredExample: true,
      mapCoords: { x: 140, y: 200 },
      description: '8 Marla balloted residential plot in DHA Valley Bougainvillea block offering strong entry-level investment value.',
    }),
    // Property 06
    makeProperty(9, {
      id: 'PROP-010',
      title: '4 Marla Commercial Plot — Sector D',
      category: 'Commercial Plot',
      purpose: 'Investment',
      society: 'DHA Islamabad',
      phase: 'DHA Phase 3',
      sector: 'D',
      streetNumber: '2',
      plotNumber: 'C-19',
      areaMarla: 4,
      askingPrice: 25_000_000,
      minAcceptablePrice: 24_200_000,
      mainBoulevard: true,
      possessionStatus: 'Possession Ready',
      assignedAgentId: 'EMP-04',
      featuredExample: true,
      mapCoords: { x: 240, y: 200 },
      description: 'Prime 4 Marla commercial plot in DHA Phase 3 Sector D commercial hub with high retail and office rental demand.',
    }),
    // Property 07
    makeProperty(10, {
      id: 'PROP-011',
      title: '4 Kanal Flagship Commercial Plot — Main Boulevard 2',
      category: 'Commercial Plot',
      purpose: 'Investment',
      society: 'DHA Islamabad',
      phase: 'DHA Phase 3',
      sector: 'Main Boulevard 2',
      streetNumber: 'MB-2',
      plotNumber: 'MB-04',
      areaMarla: 80,
      askingPrice: 320_000_000,
      minAcceptablePrice: 310_000_000,
      mainBoulevard: true,
      corner: true,
      possessionStatus: 'Possession Ready',
      assignedAgentId: 'EMP-01',
      featuredExample: true,
      mapCoords: { x: 340, y: 200 },
      description: 'Trophy 4 Kanal commercial land parcel on DHA Phase 3 Main Boulevard 2 suitable for corporate headquarters or mixed-use tower.',
    }),
    // Two strong 10 Marla DHA Phase 3 comparison alternatives for Sara Malik
    makeProperty(11, {
      id: 'PROP-012',
      title: '10 Marla Corner Plot — Sector K',
      category: 'Residential Plot',
      purpose: 'Investment',
      society: 'DHA Islamabad',
      phase: 'DHA Phase 3',
      sector: 'K',
      streetNumber: '16',
      plotNumber: '287',
      areaMarla: 10,
      askingPrice: 9_600_000,
      minAcceptablePrice: 9_300_000,
      corner: true,
      possessionStatus: 'Possession Ready',
      assignedAgentId: 'EMP-03',
      mapCoords: { x: 440, y: 200 },
      landmarks: 'Corner Plot · 50ft Road Approach · Sector K',
      description: 'Possession-ready 10 Marla corner residential plot in Sector K, slightly above PKR 95 Lakh ceiling at PKR 96 Lakh.',
    }),
    makeProperty(12, {
      id: 'PROP-013',
      title: '10 Marla Park-Adjacent Plot — Sector M',
      category: 'Residential Plot',
      purpose: 'Investment',
      society: 'DHA Islamabad',
      phase: 'DHA Phase 3',
      sector: 'M',
      streetNumber: '6',
      plotNumber: '619',
      areaMarla: 10,
      askingPrice: 8_900_000,
      minAcceptablePrice: 8_700_000,
      parkFacing: true,
      possessionStatus: 'Developing',
      assignedAgentId: 'EMP-06',
      mapCoords: { x: 540, y: 200 },
      landmarks: 'Facing Neighbourhood Green Belt · Sector M',
      description: 'Attractively priced 10 Marla residential plot in Sector M at PKR 89 Lakh with park-adjacent frontage.',
    })
  );

  // Remaining 242 properties to total 255 properties (~92% plots)
  for (let i = 13; i < 255; i++) {
    const isPlot = i % 13 !== 0; // ~92.3% plots
    const socRoll = i % 100;
    const soc =
      socRoll < 42
        ? SOCIETIES[0]
        : socRoll < 70
        ? SOCIETIES[1]
        : socRoll < 82
        ? SOCIETIES[2]
        : socRoll < 89
        ? SOCIETIES[3]
        : socRoll < 95
        ? SOCIETIES[4]
        : SOCIETIES[5];
    const sector = pick(soc.sectors, i);
    const marlaOptions = [5, 8, 10, 10, 20, 4];
    const marla = pick(marlaOptions, i);

    let category: PropertyCategory = 'Residential Plot';
    if (!isPlot) {
      const builtCats: PropertyCategory[] = ['House', 'Apartment', 'Shop', 'Office', 'Farmhouse'];
      category = pick(builtCats, i);
    } else if (i % 9 === 0) {
      category = 'Commercial Plot';
    } else if (soc.phase === 'DHA Valley' && i % 4 === 0) {
      category = 'Plot File';
    }

    // Realistic price calculation by phase & marla
    let basePerMarla = 950_000;
    if (soc.phase === 'DHA Phase 2') basePerMarla = 1_650_000;
    else if (soc.phase === 'DHA Phase 3') basePerMarla = 920_000;
    else if (soc.phase === 'DHA Valley') basePerMarla = 650_000;
    else if (soc.phase === 'AGOCHS Phase 1') basePerMarla = 720_000;
    else if (soc.phase === 'CBR Phase 1') basePerMarla = 850_000;
    else basePerMarla = 780_000;

    if (category === 'Commercial Plot') basePerMarla *= 4.2;
    if (category === 'House') basePerMarla *= 2.4;

    const rawPrice = Math.round((marla * basePerMarla * (0.9 + (i % 5) * 0.06)) / 100_000) * 100_000;
    const statusPool: PropertyStatus[] = [
      'Available', 'Available', 'Available', 'Available', 'Available', 'Available',
      'Reserved', 'Under Negotiation', 'On Hold', 'Verification Required',
    ];
    const status = pick(statusPool, i);

    const id = `PROP-${String(i + 1).padStart(3, '0')}`;
    const sizeLabel = marla >= 20 ? `${marla / 20} Kanal` : `${marla} Marla`;

    properties.push(
      makeProperty(i, {
        id,
        title: `${sizeLabel} ${category} — ${soc.phase === 'DHA Valley' ? sector : `Sector ${sector}`}`,
        category,
        society: soc.society,
        phase: soc.phase,
        sector,
        areaMarla: marla,
        askingPrice: rawPrice,
        status,
        listingDate: getISODateOffset(-((i * 3) % 110)),
      })
    );
  }

  // 2. LEADS (~150 leads, starting with Sara Malik)
  const leads: Lead[] = [];

  leads.push({
    id: 'LEAD-SARA',
    fullName: 'Sara Malik',
    phone: '+92 321 5550194',
    whatsapp: '+92 321 5550194',
    email: 'sara.malik@example.pk',
    city: 'Islamabad',
    country: 'Pakistan',
    residencyType: 'Local',
    category: 'Buyer',
    source: 'Instagram',
    sourceDetail: 'Instagram Reel — DHA Phase 3 Investment Walkthrough',
    preferredArea: 'DHA Islamabad',
    preferredPhase: 'DHA Phase 3',
    preferredSector: 'L',
    minBudget: 8_000_000,
    maxBudget: 9_500_000,
    requiredPlotSize: '10 Marla',
    propertyType: 'Residential Plot',
    purpose: 'Investment',
    possessionPreference: 'Flexible',
    timeline: 'Immediate',
    priority: 'Hot',
    assignedAgentId: '', // Ready for Step 7 assignment (or assigned during demo)
    lastContact: getISOTimestampOffset(0, -3),
    nextFollowUp: getISODateOffset(0),
    stage: 'Qualified',
    status: 'Active',
    notes:
      'Enquired via Instagram Reel on DHA Phase 3 investment plots. Seeking a solid 10 Marla residential plot in Sector L within PKR 95 Lakh ceiling. Flexible on possession; decisive cash buyer ready for immediate site visit.',
    shortlistedPropertyIds: [],
    sharedPropertyIds: [],
    archived: false,
    createdAt: getISOTimestampOffset(-2, 0),
    stageUpdatedAt: getISOTimestampOffset(0, -3),
    campaignId: 'CMP-001',
  });

  const stagePool: PipelineStage[] = [
    'New Enquiry', 'Contacted', 'Qualified', 'Property Shared', 'Visit Scheduled',
    'Visit Completed', 'Negotiation', 'Token Pending', 'Token Received', 'Transfer Pending',
    'Deal Closed', 'Lost',
  ];
  const sourcePool: LeadSource[] = [
    'WhatsApp', 'Instagram', 'Facebook', 'Zameen.com', 'YouTube', 'Website',
    'Referral', 'Walk-in', 'Cold Calling', 'Phone Enquiry',
  ];
  const categoryPool: LeadCategory[] = [
    'Buyer', 'Buyer', 'Buyer', 'Seller', 'Investor', 'Property Owner', 'Buyer', 'Tenant', 'Builder',
  ];

  for (let i = 1; i < 150; i++) {
    const id = `LEAD-${String(i + 1).padStart(3, '0')}`;
    const fullName = `${pick(FIRST_NAMES, i * 3)} ${pick(LAST_NAMES, i * 5)}`;
    const isOverseas = i % 10 === 0;
    const overseasLoc = pick(OVERSEAS_LOCATIONS, i);
    const cat: LeadCategory = i <= 35 ? 'Seller' : i <= 55 ? 'Investor' : pick(categoryPool, i);
    const soc = SOCIETIES[i % 4];
    const sector = pick(soc.sectors, i);
    const marla = pick([5, 8, 10, 20], i);
    const maxBudget =
      marla === 5 ? 10_500_000 : marla === 8 ? 7_500_000 : marla === 10 ? 12_500_000 : 32_000_000;
    const minBudget = Math.round(maxBudget * 0.78);

    // Keep first 12 closed deals aligned with leads 2..13, next 20 active negotiations aligned with leads 14..33
    let stage: PipelineStage = pick(stagePool, i);
    if (i >= 1 && i <= 12) stage = 'Deal Closed';
    else if (i >= 13 && i <= 32) stage = i % 3 === 0 ? 'Token Received' : i % 2 === 0 ? 'Token Pending' : 'Negotiation';
    else if (stage === 'Deal Closed') stage = 'Property Shared';

    const priority: LeadPriority = i % 4 === 0 ? 'Hot' : i % 3 === 0 ? 'Cold' : 'Warm';
    const isUnassigned = i >= 145; // 5 unassigned leads for "Requires Your Attention"

    leads.push({
      id,
      fullName,
      phone: isOverseas
        ? `+44 7700 ${String(900000 + i * 31).slice(0, 6)}`
        : `+92 3${(i % 4) + 1}${i % 9} ${String(4100000 + i * 1731).slice(0, 7)}`,
      whatsapp: isOverseas
        ? `+44 7700 ${String(900000 + i * 31).slice(0, 6)}`
        : `+92 3${(i % 4) + 1}${i % 9} ${String(4100000 + i * 1731).slice(0, 7)}`,
      email: `${fullName.toLowerCase().replace(/\s+/g, '.')}@example.pk`,
      city: isOverseas ? overseasLoc.city : pick(PAK_CITIES, i),
      country: isOverseas ? overseasLoc.country : 'Pakistan',
      residencyType: isOverseas ? 'Overseas' : 'Local',
      timezone: isOverseas ? overseasLoc.tz : 'Asia/Karachi',
      preferredCallbackTime: isOverseas ? overseasLoc.callback : '11:00 AM - 6:00 PM PKT',
      virtualViewingPreference: isOverseas,
      localRepresentative: isOverseas ? `Mr. ${pick(LAST_NAMES, i + 9)} (Islamabad)` : undefined,
      category: cat,
      source: pick(sourcePool, i),
      preferredArea: soc.society,
      preferredPhase: soc.phase,
      preferredSector: sector,
      minBudget,
      maxBudget,
      requiredPlotSize: marla === 20 ? '1 Kanal' : `${marla} Marla`,
      propertyType: i % 11 === 0 ? 'Commercial Plot' : 'Residential Plot',
      purpose: cat === 'Investor' ? 'Investment' : i % 2 === 0 ? 'End-Use' : 'Investment',
      possessionPreference: i % 3 === 0 ? 'Possession Ready' : 'Flexible',
      timeline: i % 3 === 0 ? 'Immediate' : '1-3 Months',
      priority,
      assignedAgentId: isUnassigned ? '' : pick(agentIds, i),
      lastContact: getISOTimestampOffset(-(i % 9), -(i % 6)),
      nextFollowUp: getISODateOffset((i % 7) - 2),
      stage,
      status: stage === 'Deal Closed' ? 'Converted' : stage === 'Lost' ? 'Lost' : 'Active',
      lostReason: stage === 'Lost' ? 'Selected alternative sector outside DHA budget' : undefined,
      notes: `${cat} profile interested in ${soc.phase} Sector ${sector}.`,
      shortlistedPropertyIds: [properties[(i % 150) + 13].id],
      sharedPropertyIds: [properties[(i % 150) + 13].id],
      doNotContact: i === 144,
      archived: false,
      createdAt: getISOTimestampOffset(-(15 + (i % 60)), 0),
      stageUpdatedAt: getISOTimestampOffset(-(i % 6), 0),
      campaignId: `CMP-${String((i % 15) + 1).padStart(3, '0')}`,
      portfolioItems:
        cat === 'Investor'
          ? [
              {
                propertyTitle: `10 Marla Plot — ${soc.phase} Sector ${sector}`,
                society: soc.phase,
                acquisitionCost: Math.round(minBudget * 0.85),
                estimatedCurrentValue: Math.round(minBudget * 1.08),
                acquiredYear: '2024',
              },
            ]
          : undefined,
      valuationRequest:
        cat === 'Seller'
          ? {
              requested: i % 2 === 0,
              expectedValue: maxBudget,
              notes: 'Seller requested comparative market valuation before formal listing.',
            }
          : undefined,
    });
  }

  // 3. DEALS (12 closed deals + 20 active negotiations = 32 deals)
  const deals: Deal[] = [];
  const payments: Payment[] = [];
  const commissions: CommissionRecord[] = [];

  for (let d = 0; d < 32; d++) {
    const isClosed = d < 12;
    const lead = leads[d + 1]; // leads 1..32
    const prop = properties[13 + d]; // don't touch featured PROP-001..013!
    const agentId = lead.assignedAgentId || 'EMP-03';
    const askingPrice = prop.askingPrice;
    const agreedPrice = Math.round(askingPrice * (isClosed ? 0.97 : 0.98));
    const tokenAmount = isClosed || d % 3 === 0 ? 500_000 : 0;
    const paidTotal = isClosed ? agreedPrice : tokenAmount;
    const remaining = Math.max(0, agreedPrice - paidTotal);
    const dealId = `DEAL-${String(d + 1).padStart(3, '0')}`;

    if (isClosed) {
      prop.status = 'Sold';
    } else if (tokenAmount > 0) {
      prop.status = 'Reserved';
    } else {
      prop.status = 'Under Negotiation';
    }

    const ratePercent = settings.defaultCommissionRatePercent;
    const splitPercent = settings.defaultAgentSplitPercent;
    const calc = calculateCommissionBreakdown({
      finalPrice: agreedPrice,
      commissionType: 'Percentage',
      commissionRatePercent: ratePercent,
      fixedCommissionAmount: 0,
      agentSplitPercent: splitPercent,
    });

    const stage: Deal['stage'] = isClosed
      ? 'Closed'
      : d % 4 === 0
      ? 'Transfer Pending'
      : d % 3 === 0
      ? 'Token Received'
      : d % 2 === 0
      ? 'Token Pending'
      : 'Negotiation';

    const deal: Deal = {
      id: dealId,
      leadId: lead.id,
      propertyId: prop.id,
      agentId,
      askingPrice,
      buyerOffer: Math.round(askingPrice * 0.95),
      sellerCounterOffer: Math.round(askingPrice * 0.98),
      finalAgreedPrice: agreedPrice,
      negotiationHistory: [
        {
          id: `NEG-${d}-1`,
          date: getISOTimestampOffset(-(20 - (d % 15)), 0),
          by: 'Buyer',
          authorName: lead.fullName,
          amount: Math.round(askingPrice * 0.95),
          note: 'Initial formal offer submitted after site inspection.',
        },
        {
          id: `NEG-${d}-2`,
          date: getISOTimestampOffset(-(18 - (d % 14)), 0),
          by: 'Seller',
          authorName: prop.ownerName,
          amount: Math.round(askingPrice * 0.98),
          note: 'Seller counter-offer with 30-day transfer timeline.',
        },
      ],
      tokenAmount,
      tokenApproved: isClosed || d % 3 === 0,
      tokenApprovedBy: isClosed || d % 3 === 0 ? 'Abuzar Aneeq' : undefined,
      discountApproved: true,
      remainingBalance: remaining,
      expectedTransferDate: getISODateOffset(isClosed ? -(d + 2) : 14 + d),
      stage,
      commissionSide: 'Buyer',
      commissionType: 'Percentage',
      commissionRatePercent: ratePercent,
      fixedCommissionAmount: 0,
      agentSplitPercent: splitPercent,
      grossCommission: calc.grossCommission,
      agentCommission: calc.agentCommission,
      agencyNetShare: calc.agencyNetShare,
      commissionApproved: isClosed || d % 2 === 0,
      transferChecklist: [
        {
          id: `CHK-${d}-1`,
          label: 'Allotment / Ownership Verification (Demo)',
          status: isClosed ? 'Completed' : 'Completed',
          responsiblePerson: 'Hamza Tariq',
          approvedBy: 'Abuzar Aneeq',
          completedDate: getISODateOffset(-5),
        },
        {
          id: `CHK-${d}-2`,
          label: 'No Demand Certificate (NDC) Application',
          status: isClosed ? 'Completed' : d % 4 === 0 ? 'In Progress' : 'Pending',
          responsiblePerson: 'Usman Farooq',
          completedDate: isClosed ? getISODateOffset(-3) : undefined,
        },
        {
          id: `CHK-${d}-3`,
          label: 'Bayana & Final Settlement Clearance',
          status: isClosed ? 'Completed' : 'Pending',
          responsiblePerson: 'Abuzar Aneeq',
          completedDate: isClosed ? getISODateOffset(-2) : undefined,
        },
        {
          id: `CHK-${d}-4`,
          label: 'DHA Transfer Appointment & Handover',
          status: isClosed ? 'Completed' : 'Pending',
          responsiblePerson: 'Ayesha Siddiqui',
          completedDate: isClosed ? getISODateOffset(-1) : undefined,
        },
      ],
      createdAt: getISOTimestampOffset(-(22 + d), 0),
      closedAt: isClosed ? getISOTimestampOffset(-(d * 4 + 1), 0) : undefined,
      notes: isClosed
        ? 'Completed transaction — inventory marked Sold and commission reconciled.'
        : 'Active deal progression under supervision.',
    };
    deals.push(deal);

    if (tokenAmount > 0) {
      payments.push({
        id: `PAY-${String(payments.length + 1).padStart(3, '0')}`,
        dealId,
        leadId: lead.id,
        propertyId: prop.id,
        type: 'Token',
        amount: tokenAmount,
        dueDate: getISODateOffset(-(10 + d)),
        paidDate: getISODateOffset(-(10 + d)),
        status: deal.tokenApproved ? 'Approved' : 'Pending Approval',
        method: 'Pay Order',
        referenceNo: `PO-DP-${202600 + d}`,
        recordedBy: agentId,
        approvedBy: deal.tokenApproved ? 'Abuzar Aneeq' : undefined,
        notes: 'Demo token payment recorded against bayana.',
      });
    }

    if (isClosed) {
      payments.push({
        id: `PAY-${String(payments.length + 1).padStart(3, '0')}`,
        dealId,
        leadId: lead.id,
        propertyId: prop.id,
        type: 'Final Settlement',
        amount: agreedPrice - tokenAmount,
        dueDate: getISODateOffset(-(d * 4 + 2)),
        paidDate: getISODateOffset(-(d * 4 + 2)),
        status: 'Approved',
        method: 'Bank Transfer',
        referenceNo: `IBFT-DP-${302600 + d}`,
        recordedBy: agentId,
        approvedBy: 'Abuzar Aneeq',
        notes: 'Demo final transfer settlement.',
      });
    } else if (d % 5 === 0) {
      payments.push({
        id: `PAY-${String(payments.length + 1).padStart(3, '0')}`,
        dealId,
        leadId: lead.id,
        propertyId: prop.id,
        type: 'Token',
        amount: 500_000,
        dueDate: getISODateOffset(-1),
        status: 'Pending Approval',
        method: 'Bank Transfer',
        referenceNo: `TOK-PEND-${d}`,
        recordedBy: agentId,
        notes: 'Awaiting MD approval.',
      });
    }

    const collectedAmt = isClosed ? calc.grossCommission : d % 4 === 0 ? Math.round(calc.grossCommission * 0.5) : 0;
    commissions.push({
      id: `COM-${String(d + 1).padStart(3, '0')}`,
      dealId,
      propertyId: prop.id,
      leadId: lead.id,
      agentId,
      dealValue: agreedPrice,
      ratePercent,
      grossCommission: calc.grossCommission,
      agentSharePercent: splitPercent,
      agentCommission: calc.agentCommission,
      agencyNetShare: calc.agencyNetShare,
      collectedAmount: collectedAmt,
      agentPaidOut: isClosed && d % 2 === 0 ? calc.agentCommission : 0,
      status: isClosed ? (d % 2 === 0 ? 'Paid Out' : 'Collected') : collectedAmt > 0 ? 'Partially Collected' : 'Pending',
      approved: isClosed || d % 2 === 0,
      createdAt: deal.createdAt,
    });
  }

  // 4. APPOINTMENTS (~30 appointments)
  const appointments: Appointment[] = [];
  const timeSlots = ['10:30', '11:30', '12:30', '14:30', '15:30', '16:30', '17:30'];
  const apptTypes: Appointment['type'][] = [
    'Physical Property Visit',
    'Virtual Property Tour',
    'Office Meeting',
    'Investment Consultation',
    'Seller Meeting',
    'Transfer Appointment',
  ];

  for (let a = 0; a < 30; a++) {
    const dayOffset = (a % 14) - 5;
    const agentId = pick(agentIds, a);
    const time = pick(timeSlots, Math.floor(a / 6) + a);
    const status: Appointment['status'] =
      dayOffset < 0 ? 'Completed' : a % 5 === 0 ? 'Scheduled' : 'Confirmed';

    appointments.push({
      id: `APT-${String(a + 1).padStart(3, '0')}`,
      leadId: leads[35 + a].id,
      propertyId: properties[50 + a].id,
      agentId,
      type: pick(apptTypes, a),
      date: getISODateOffset(dayOffset),
      time,
      durationMinutes: 45,
      location: `${properties[50 + a].phase}, Sector ${properties[50 + a].sector}`,
      status,
      notes: 'Client scheduled viewing with Divine Properties field team.',
      feedback: status === 'Completed' ? 'Client appreciated street width and surroundings.' : undefined,
      interestLevel: status === 'Completed' ? (a % 2 === 0 ? 'High' : 'Medium') : undefined,
      createdAt: getISOTimestampOffset(-3, 0),
    });
  }

  // 5. CALL LOGS (105 call activities)
  const callLogs: CallLog[] = [];
  const outcomes: CallOutcome[] = [
    'Connected', 'Interested', 'Callback Requested', 'Meeting Booked', 'Busy', 'No Answer', 'Connected',
  ];
  for (let c = 0; c < 105; c++) {
    const lead = leads[1 + (c % 120)];
    const outcome = pick(outcomes, c);
    callLogs.push({
      id: `CALL-${String(c + 1).padStart(3, '0')}`,
      leadId: lead.id,
      agentId: lead.assignedAgentId || 'EMP-03',
      timestamp: getISOTimestampOffset(-(c % 21), -(c % 8)),
      durationSeconds: outcome === 'No Answer' || outcome === 'Busy' ? 18 : 145 + (c % 280),
      outcome,
      notes: `Discussed ${lead.requiredPlotSize} options in ${lead.preferredPhase}.`,
      nextAction: outcome === 'Callback Requested' ? 'Call back tomorrow afternoon' : 'Share updated plot options on WhatsApp',
      nextFollowUpDate: getISODateOffset((c % 4) + 1),
    });
  }

  // 6. FOLLOW-UP TASKS (45 tasks)
  const tasks: FollowUpTask[] = [];
  for (let t = 0; t < 45; t++) {
    const lead = leads[1 + (t % 90)];
    const dueOffset = (t % 9) - 3;
    const status: FollowUpTask['status'] =
      t % 4 === 0 ? 'Completed' : dueOffset < 0 ? 'Overdue' : 'Pending';
    tasks.push({
      id: `TSK-${String(t + 1).padStart(3, '0')}`,
      leadId: lead.id,
      propertyId: properties[(t % 40) + 1].id,
      agentId: lead.assignedAgentId || 'EMP-03',
      title:
        t % 3 === 0
          ? `Follow up with ${lead.fullName} on ${lead.preferredPhase} shortlist`
          : t % 3 === 1
          ? `Confirm site visit schedule with ${lead.fullName}`
          : `Send updated pricing sheet to ${lead.fullName}`,
      dueDate: getISODateOffset(dueOffset),
      priority: lead.priority,
      status,
      type: t % 2 === 0 ? 'Follow-up' : 'Callback',
    });
  }

  // 7. MARKETING CAMPAIGNS (15 campaigns including Creative A vs B and Sara's IG Reel)
  const campaigns: MarketingCampaign[] = [
    {
      id: 'CMP-001',
      name: 'DHA Phase 3 Sector L — 10 Marla Investor Reel',
      channel: 'Instagram',
      propertyId: 'PROP-003',
      creativeVariant: 'Creative A',
      creativeTitle: 'DHA Property Layout Walkthrough',
      creativeSubtitle: 'Drone & street-level tour of Sector L investment plots under 1 Crore',
      spend: 145_000,
      views: 128_400,
      enquiries: 42,
      qualifiedCount: 24,
      siteVisits: 14,
      convertedDeals: 3,
      attributedCommission: 285_000,
      status: 'Active',
      startDate: getISODateOffset(-28),
    },
    {
      id: 'CMP-002',
      name: 'DHA Phase 3 Investment Potential Spotlight',
      channel: 'Instagram',
      propertyId: 'PROP-003',
      creativeVariant: 'Creative B',
      creativeTitle: 'DHA Location and Investment Potential',
      creativeSubtitle: 'Price growth comparison & possession timeline breakdown',
      spend: 140_000,
      views: 112_900,
      enquiries: 31,
      qualifiedCount: 15,
      siteVisits: 8,
      convertedDeals: 1,
      attributedCommission: 95_000,
      status: 'Active',
      startDate: getISODateOffset(-28),
    },
    {
      id: 'CMP-003',
      name: 'DHA Phase 3 Lake View 1 Kanal Showcase',
      channel: 'YouTube',
      propertyId: 'PROP-001',
      creativeVariant: 'Standard',
      creativeTitle: 'Sector F Lake View Executive Walkthrough',
      creativeSubtitle: '4K aerial & boulevard overview',
      spend: 220_000,
      views: 84_500,
      enquiries: 26,
      qualifiedCount: 16,
      siteVisits: 11,
      convertedDeals: 2,
      attributedCommission: 530_000,
      status: 'Active',
      startDate: getISODateOffset(-40),
    },
    {
      id: 'CMP-004',
      name: 'Sector K 5 Marla Possession Ready Campaign',
      channel: 'Zameen.com',
      propertyId: 'PROP-002',
      creativeVariant: 'Standard',
      creativeTitle: 'Featured Super Hot Listing — 5 Marla Sector K',
      creativeSubtitle: 'Ready-to-build residential plot',
      spend: 180_000,
      views: 64_200,
      enquiries: 38,
      qualifiedCount: 21,
      siteVisits: 12,
      convertedDeals: 2,
      attributedCommission: 200_000,
      status: 'Active',
      startDate: getISODateOffset(-35),
    },
    {
      id: 'CMP-005',
      name: 'Overseas Pakistani DHA Investment Desk (UK/UAE)',
      channel: 'Facebook',
      propertyId: 'PROP-004',
      creativeVariant: 'Standard',
      creativeTitle: 'Safe DHA Islamabad Plot Acquisition for Overseas Families',
      creativeSubtitle: 'End-to-end verified advisory',
      spend: 310_000,
      views: 194_000,
      enquiries: 54,
      qualifiedCount: 28,
      siteVisits: 9,
      convertedDeals: 2,
      attributedCommission: 630_000,
      status: 'Active',
      startDate: getISODateOffset(-45),
    },
  ];

  const extraChannels: MarketingCampaign['channel'][] = [
    'WhatsApp', 'Google Ads', 'Organic', 'Referrals', 'Facebook', 'YouTube', 'Zameen.com', 'Instagram', 'Google Ads', 'WhatsApp',
  ];
  for (let m = 5; m < 15; m++) {
    const ch = extraChannels[m - 5];
    const prop = properties[10 + m];
    campaigns.push({
      id: `CMP-${String(m + 1).padStart(3, '0')}`,
      name: `${prop.phase} ${prop.areaMarla} Marla — ${ch} Lead Drive`,
      channel: ch,
      propertyId: prop.id,
      creativeVariant: 'Standard',
      creativeTitle: prop.title,
      creativeSubtitle: `${prop.phase} · Sector ${prop.sector}`,
      spend: ch === 'Organic' || ch === 'Referrals' ? 0 : 75_000 + m * 12_000,
      views: 22_000 + m * 5_400,
      enquiries: 12 + (m % 18),
      qualifiedCount: 6 + (m % 10),
      siteVisits: 3 + (m % 7),
      convertedDeals: m % 3 === 0 ? 1 : 0,
      attributedCommission: m % 3 === 0 ? 140_000 : 0,
      status: m % 4 === 0 ? 'Paused' : 'Active',
      startDate: getISODateOffset(-(15 + m * 3)),
    });
  }

  // 8. CONVERSATIONS & TEMPLATES
  const conversations: ConversationThread[] = [
    {
      id: 'CONV-SARA',
      leadId: 'LEAD-SARA',
      agentId: 'EMP-03',
      language: 'English',
      unreadCount: 1,
      messages: [
        {
          id: 'MSG-S1',
          sender: 'Customer',
          text: 'Assalam-o-Alaikum, I saw your Instagram Reel about 10 Marla plots in DHA Phase 3. Looking for Sector L around 90-95 Lakh for investment.',
          timestamp: getISOTimestampOffset(-2, -4),
        },
        {
          id: 'MSG-S2',
          sender: 'Agent',
          text: 'Wa Alaikum Assalam Sara! Thank you for reaching out to Divine Properties. We have strong options in DHA Phase 3 Sector L matching your PKR 95 Lakh budget. Would you prefer possession-ready or is developing fine for investment?',
          timestamp: getISOTimestampOffset(-2, -3),
        },
        {
          id: 'MSG-S3',
          sender: 'Customer',
          text: 'Possession is flexible since this is a 2-3 year investment hold. Please share your best matching plot and alternatives.',
          timestamp: getISOTimestampOffset(0, -3),
        },
      ],
    },
    {
      id: 'CONV-002',
      leadId: leads[1].id,
      agentId: 'EMP-04',
      language: 'Roman Urdu',
      unreadCount: 0,
      messages: [
        {
          id: 'MSG-21',
          sender: 'Customer',
          text: 'Salam Bilal bhai, DHA Phase 2 ya 3 mein 1 Kanal plot ka kya rate chal raha hai aaj kal?',
          timestamp: getISOTimestampOffset(-1, -5),
        },
        {
          id: 'MSG-22',
          sender: 'Agent',
          text: 'Wa Alaikum Assalam! Sir DHA Phase 3 Sector F mein Lake View 1 Kanal plot PKR 2.65 Crore mein available hai, aur Sector B mein consecutive options bhi hain. Visit kab plan karein?',
          timestamp: getISOTimestampOffset(-1, -4),
          attachedPropertyId: 'PROP-001',
        },
      ],
    },
  ];

  const templates: MessageTemplate[] = [
    {
      id: 'TPL-01',
      name: 'New Enquiry Welcome',
      category: 'New Enquiry',
      language: 'English',
      content: 'Assalam-o-Alaikum {{name}}, thank you for contacting Divine Properties (DHA Phase 2, Islamabad). An advisor is reviewing your requirement for {{requirement}} in {{location}}.',
    },
    {
      id: 'TPL-02',
      name: 'Buyer Qualification (Roman Urdu)',
      category: 'Buyer qualification',
      language: 'Roman Urdu',
      content: 'Assalam-o-Alaikum {{name}}, Divine Properties se baat kar rahe hain. Aap ki {{location}} query ke hawale se budget range aur possession preference confirm kar dein taa ke best options share karein.',
    },
    {
      id: 'TPL-03',
      name: 'Budget Confirmation',
      category: 'Budget confirmation',
      language: 'English',
      content: 'Dear {{name}}, confirming your target budget ceiling of {{budget}} for {{requirement}}. We are curating verified plots that align cleanly with your investment goal.',
    },
    {
      id: 'TPL-04',
      name: 'Divine Match Property Recommendation',
      category: 'Property recommendation',
      language: 'English',
      content: 'Dear {{name}}, based on your {{location}} requirement, our top match is {{propertyTitle}} priced at {{price}}. Let us know a convenient time for a site visit.',
    },
    {
      id: 'TPL-05',
      name: 'Site Visit Confirmation',
      category: 'Site visit confirmation',
      language: 'English',
      content: 'Your site visit with Divine Properties is confirmed for {{date}} at {{time}} for {{propertyTitle}} ({{location}}). Your advisor {{agentName}} will meet you on site.',
    },
    {
      id: 'TPL-06',
      name: 'Appointment Reminder',
      category: 'Appointment reminder',
      language: 'Roman Urdu',
      content: 'Reminder: Aap ki Divine Properties ke sath site visit {{date}} ko {{time}} baje {{location}} par scheduled hai. Kisi tabdeeli ki surat mein humein aagah kar dein.',
    },
    {
      id: 'TPL-07',
      name: 'Post-Visit Follow-up',
      category: 'Post-visit follow-up',
      language: 'English',
      content: 'Thank you for visiting {{propertyTitle}} today, {{name}}. Please share your feedback so we can prepare an offer or arrange additional comparisons.',
    },
    {
      id: 'TPL-08',
      name: 'Seller Valuation Follow-up',
      category: 'Seller enquiry',
      language: 'English',
      content: 'Dear {{name}}, our DHA desk has completed an initial market review for your property. We have active qualified buyers in this bracket — let us connect.',
    },
    {
      id: 'TPL-09',
      name: 'Overseas Investment Consultation',
      category: 'Overseas investment consultation',
      language: 'English',
      content: 'Dear {{name}}, our Overseas Advisory Desk can arrange a live HD video walkthrough of {{propertyTitle}} according to your local time zone.',
    },
    {
      id: 'TPL-10',
      name: 'Payment Schedule Reminder',
      category: 'Payment reminder',
      language: 'English',
      content: 'Dear {{name}}, gentle reminder regarding the upcoming settlement milestone of {{amount}} due on {{date}} for {{propertyTitle}}.',
    },
  ];

  // 9. AUTOMATIONS
  const automations: AutomationRule[] = [
    {
      id: 'AUTO-01',
      name: 'New Enquiry Onboarding',
      trigger: 'New enquiry received',
      steps: ['Create lead record', 'Assign sales agent', 'Create first follow-up task'],
      enabled: true,
      executionsCount: 148,
      lastExecutedAt: getISOTimestampOffset(0, -3),
    },
    {
      id: 'AUTO-02',
      name: 'Site Visit Orchestration',
      trigger: 'Site visit booked',
      steps: ['Update customer timeline', 'Prepare WhatsApp confirmation message', 'Schedule internal reminder'],
      enabled: true,
      executionsCount: 42,
      lastExecutedAt: getISOTimestampOffset(0, -1),
    },
    {
      id: 'AUTO-03',
      name: 'Post-Visit Feedback Loop',
      trigger: 'Visit completed',
      steps: ['Record feedback & interest level', 'Create follow-up task', 'Advance pipeline stage'],
      enabled: true,
      executionsCount: 29,
      lastExecutedAt: getISOTimestampOffset(-1, 0),
    },
    {
      id: 'AUTO-04',
      name: 'Divine Match Inventory Alert',
      trigger: 'New property added',
      steps: ['Run Divine Match scoring', 'Identify matching buyers (≥75%)', 'Notify assigned agents'],
      enabled: true,
      executionsCount: 36,
      lastExecutedAt: getISOTimestampOffset(-1, -4),
    },
    {
      id: 'AUTO-05',
      name: 'Overdue Payment Escalation',
      trigger: 'Payment overdue',
      steps: ['Generate management alert', 'Prepare WhatsApp payment reminder'],
      enabled: true,
      executionsCount: 6,
      lastExecutedAt: getISOTimestampOffset(-2, 0),
    },
    {
      id: 'AUTO-06',
      name: 'Deal Closing & Commission Ledger',
      trigger: 'Deal completed',
      steps: ['Mark property Sold', 'Calculate & post commission', 'Update executive dashboard KPIs'],
      enabled: true,
      executionsCount: 12,
      lastExecutedAt: getISOTimestampOffset(-3, 0),
    },
  ];

  const automationLogs: AutomationLog[] = [
    {
      id: 'ALOG-01',
      ruleId: 'AUTO-01',
      ruleName: 'New Enquiry Onboarding',
      triggerEvent: 'Instagram Reel enquiry from Sara Malik',
      actionSummary: 'Created lead LEAD-SARA and scheduled initial qualification follow-up.',
      result: 'Success',
      timestamp: getISOTimestampOffset(-2, 0),
    },
    {
      id: 'ALOG-02',
      ruleId: 'AUTO-04',
      ruleName: 'Divine Match Inventory Alert',
      triggerEvent: 'Property PROP-003 verified in DHA Phase 3 Sector L',
      actionSummary: 'Matched 4 active buyers including Sara Malik (98% Match).',
      result: 'Success',
      timestamp: getISOTimestampOffset(-1, -2),
    },
  ];

  // 10. SAMPLE DOCUMENTS
  const documents: SampleDocument[] = [
    {
      id: 'DOC-001',
      title: 'Sample Property Proposal — Sector L 10 Marla (PROP-003)',
      category: 'Property Proposal',
      propertyId: 'PROP-003',
      uploadedBy: 'Ayesha Siddiqui',
      date: getISODateOffset(-1),
      status: 'Verified',
      summary: 'Demonstration investment summary & comparable pricing sheet (non-legal demo).',
    },
    {
      id: 'DOC-002',
      title: 'Demo Allotment Verification — Sector F 1 Kanal (PROP-001)',
      category: 'Allotment Letter',
      propertyId: 'PROP-001',
      uploadedBy: 'Hamza Tariq',
      date: getISODateOffset(-4),
      status: 'Verified',
      summary: 'Sample allotment reference record for client presentation.',
    },
    {
      id: 'DOC-003',
      title: 'Sample Bayana & Transfer Checklist — DEAL-001',
      category: 'Transfer Checklist',
      dealId: 'DEAL-001',
      uploadedBy: 'Abuzar Aneeq',
      date: getISODateOffset(-6),
      status: 'Verified',
      summary: 'Demonstration transfer compliance & receipt log.',
    },
  ];

  // 11. NOTIFICATIONS & ACTIVITIES
  const notifications: NotificationItem[] = [
    {
      id: 'NOTIF-01',
      title: '98% Divine Match Found',
      message: 'Sara Malik matches 10 Marla Plot PROP-003 in DHA Phase 3 Sector L (PKR 92 Lakh).',
      category: 'Match',
      timestamp: getISOTimestampOffset(0, -2),
      read: false,
      targetNav: 'divine-match',
      targetEntityId: 'LEAD-SARA',
    },
    {
      id: 'NOTIF-02',
      title: 'Token Payment Awaiting Approval',
      message: 'PKR 5 Lakh token payment pending MD sign-off for DEAL-001.',
      category: 'Approval',
      timestamp: getISOTimestampOffset(0, -5),
      read: false,
      targetNav: 'payments',
    },
    {
      id: 'NOTIF-03',
      title: '5 Unassigned Leads Require Routing',
      message: 'New inbound enquiries are awaiting agent assignment.',
      category: 'Lead',
      timestamp: getISOTimestampOffset(0, -7),
      read: false,
      targetNav: 'leads',
    },
  ];

  const activities: ActivityEntry[] = [
    {
      id: 'ACT-01',
      timestamp: getISOTimestampOffset(0, -3),
      agentId: 'EMP-03',
      agentName: 'Ayesha Siddiqui',
      entityType: 'lead',
      entityId: 'LEAD-SARA',
      title: 'Sara Malik qualified via Instagram Reel',
      description: 'Confirmed PKR 95 Lakh budget for 10 Marla plot in DHA Phase 3 Sector L.',
    },
    {
      id: 'ACT-02',
      timestamp: getISOTimestampOffset(-1, -2),
      agentId: 'EMP-02',
      agentName: 'Hamza Tariq',
      entityType: 'deal',
      entityId: 'DEAL-013',
      title: 'Seller counter-offer logged',
      description: 'Updated active negotiation for DHA Phase 3 residential plot.',
    },
    {
      id: 'ACT-03',
      timestamp: getISOTimestampOffset(-2, 0),
      agentId: 'EMP-01',
      agentName: 'Abuzar Aneeq',
      entityType: 'commission',
      entityId: 'COM-001',
      title: 'Deal commission reconciled',
      description: 'Verified 1% gross commission and 40/60 agent-agency split.',
    },
  ];

  const baseDb: CRMDatabase = {
    seeded: true,
    version: 2,
    leads,
    properties,
    employees,
    appointments,
    deals,
    payments,
    commissions,
    callLogs,
    tasks,
    campaigns,
    conversations,
    templates,
    automations,
    automationLogs,
    documents,
    notifications,
    activities,
    settings,
    ledgerAccounts: [],
    parties: [],
    vouchers: [],
    recurringExpenses: [],
    dailyClosings: [],
    propertyFinancials: [],
    installmentSchedules: [],
  };

  const v2State = createV2AccountingState(baseDb);
  return {
    ...baseDb,
    ...v2State,
  };
}
