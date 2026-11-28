/**
 * Reach International Operations - Daily Meeting Sync (22 to 27 Nov 2026)
 *
 * Implements strict Reach International standards:
 * - 100% Cloud-Native ingestion (zero static JSON files in src/data/)
 * - Strictly ONE machine per breakdown card
 * - No duplicate breakdown entries; only new breakdowns added
 * - Concise, single-line informative fields across all sections
 * - Accurate English translation and distillation of raw Hindi meeting transcripts
 * - Direct Supabase ingestion with automated verification check (Step A, B, C)
 */

import path from 'path';
import { fileURLToPath } from 'url';
import { syncDailyMeeting, supabaseAdmin } from './sync-daily-meeting.js';

const __filename = fileURLToPath(import.meta.url);

// ============================================================================
// 1. MEETING: 22-11-2026 (Sunday) - Weekly Off
// ============================================================================
export const meeting22Nov = {
    id: "meet-2026-11-22",
    title: "22-11-2026",
    date: "2026-11-22",
    dateFormatted: "22-11-2026",
    focus: "Weekly Official Holiday (Sunday) – Corporate Offices & Fleet Operations Closed",
    isHoliday: true,
    holidayName: "Sunday (Weekly Off)",
    noMeetingHeld: false,
    notRecorded: false,
    breakdowns: [],
    parts: [],
    directives: [],
    actionItems: []
};

// ============================================================================
// 2. MEETING: 23-11-2026 (Monday)
// ============================================================================
export const meeting23Nov = {
    id: "meet-2026-11-23",
    title: "23-11-2026",
    date: "2026-11-23",
    dateFormatted: "23-11-2026",
    focus: "Sonipat Star 10 boom breakdown response, East region 800 broken cable drag chain review, JK Paper 3T forklift rear axle bearing replacement, Debari 510 overhaul handover to Kota team, JCB 45 recurring battery failure OEM inspection, and post-Diwali service team return.",
    isHoliday: false,
    holidayName: "",
    noMeetingHeld: false,
    notRecorded: false,
    breakdowns: [
        {
            site: "Sonipat Project Site (Khemchand & Pardeep Tomar)",
            model: "Haulotte Star 10 Electric Boom Lift",
            serialNumber: "Unit Star-10-Sonipat",
            issue: "Machine suffered electrical and control breakdown halting lift and boom travel operations on site.",
            action: "Dulheram Pawan and technician Pardeep attending; Jitendra Budhauliya to deploy Manish if site workload exceeds capacity.",
            logistics: "Electrical diagnostic kit and emergency control fuses staged for technician deployment.",
            clarification: "Pardeep is currently the sole attending technician on site managing Star 10 and boom lift maintenance.",
            pendingIssue: "Evaluate electrical fault severity and confirm whether additional technician Manish is required.",
            status: "Breakdown — Star 10 down at Sonipat; Pardeep attending with Manish on standby for backup."
        },
        {
            site: "East Region / Haldia Project Site (Banarasi Yadav & Jitendra Budhauliya)",
            model: "JLG / Genie 800 Telescopic Boom Lift",
            serialNumber: "Unit 800-CableTray",
            issue: "Boom internal cable drag chain tray broken and cracked, halting telescoping functions to prevent cable damage.",
            action: "Banarasi Yadav recording video and photo evidence of damaged tray links to determine repair feasibility.",
            logistics: "Replacement cable drag chain links and tray requested via Google Form for urgent warehouse dispatch.",
            clarification: "Machine must be mobilized outside work bay for safe tray replacement; supervisor Anil logged formal form.",
            pendingIssue: "Review inspection video to decide between link repair or complete drag chain tray replacement.",
            status: "Breakdown — Cable drag chain tray broken; video submitted and replacement tray requisition logged."
        },
        {
            site: "JK Paper Project Site (Sushil Mishra & Jitendra Budhauliya)",
            model: "Hyundai 3-Ton Heavy Industrial Forklift",
            serialNumber: "Unit 3T-JKPaper",
            issue: "Rear drive axle bearing shattered on Friday, causing wheel lockup and completely idling the forklift.",
            action: "Sushil Mishra coordinating emergency procurement and local sourcing of replacement rear axle bearing.",
            logistics: "Rear axle bearing assembly sourced for direct courier dispatch to JK Paper facility.",
            clarification: "Forklift steering snag on 5-ton unit was resolved; 3-ton rear bearing failure is a new separate breakdown.",
            pendingIssue: "Receive replacement bearing, press onto rear axle shaft, and test drive under rated load.",
            status: "Breakdown — Rear drive axle bearing shattered; emergency replacement bearing procurement in progress."
        }
    ],
    parts: [
        {
            part: "Battery Terminal Covers and Seals",
            context: "Central Stores / Workshop (Vinod Pal)",
            statusNextSteps: "Packing at 11:30 AM today for urgent site dispatch."
        },
        {
            part: "Boom Cable Drag Chain Tray",
            context: "East Region 800 Boom Lift (Banarasi Yadav)",
            statusNextSteps: "Requisition submitted in Google Form; awaiting central inventory stock check."
        },
        {
            part: "Replacement Traction Battery",
            context: "Noida Project Site (Sushil Mishra & Pardeep Tomar)",
            statusNextSteps: "Staged for transit to Noida site with technician Pardeep."
        },
        {
            part: "6V / 12V Traction Battery Bank",
            context: "JCB 45 Boom Lift (Sushil Mishra & Jitendra Budhauliya)",
            statusNextSteps: "OEM JCB team engaged to investigate root cause after 6 batteries failed in 23 months."
        },
        {
            part: "Rear Drive Axle Bearing",
            context: "JK Paper 3-Ton Forklift (Sushil Mishra)",
            statusNextSteps: "Procurement initiated for urgent courier dispatch to site."
        },
        {
            part: "Forklift Clamp Rubber Gripping Pads",
            context: "NR Agarwal 8-Ton Forklift (Sushil Mishra)",
            statusNextSteps: "Pads sent for specialized fabrication; awaiting workshop completion and dispatch."
        }
    ],
    directives: [
        {
            title: "Mandatory Google Form Requisition Protocol",
            points: [
                "Supervisors must strictly submit material requests through official Google Forms before asking in group chats.",
                "Stores will reject verbal and informal chat requests that bypass official requisition documentation."
            ]
        },
        {
            title: "Long-Standing Breakdown Resolution Escalation",
            points: [
                "Hand over Debari 510 to Kota engineering team after internal part replacements failed to achieve lasting reliability.",
                "Close company liability on cross-rent equipment and hold OEM teams accountable for recurring battery burnouts."
            ]
        },
        {
            title: "Post-Holiday Workforce Mobilization",
            points: [
                "Confirm return dates and site redeployment schedules for all technicians returning from Diwali vacations.",
                "Ensure single-mechanic sites like Sonipat receive immediate reinforcement when dual breakdowns occur."
            ]
        }
    ],
    actionItems: [
        {
            person: "Pravesh Yadav",
            task: "Prepare revised service schedule after Wednesday once weather clears and machine 23 becomes available."
        },
        {
            person: "Vinod Pal",
            task: "Pack battery terminal covers and seals by 11:30 AM and arrange immediate site dispatch."
        },
        {
            person: "Banarasi Yadav",
            task: "Record detailed video and photos of broken 800 cable tray and share in group for engineering review."
        },
        {
            person: "Jitendra Budhauliya",
            task: "Verify central warehouse stock for 800 cable tray and coordinate JCB OEM inspection for recurring battery failures."
        },
        {
            person: "Khemchand",
            task: "Monitor Sonipat Star 10 repairs with Pardeep and notify Jitendra if backup technician Manish is needed."
        },
        {
            person: "Sushil Mishra",
            task: "Coordinate Kota team deployment for Debari 510 overhaul and expedite 3T forklift rear axle bearing procurement."
        }
    ]
};

// ============================================================================
// 3. MEETING: 24-11-2026 (Tuesday) - Unrecorded Meeting
// ============================================================================
export const meeting24Nov = {
    id: "meet-2026-11-24",
    title: "24-11-2026",
    date: "2026-11-24",
    dateFormatted: "24-11-2026",
    focus: "Daily Operations Meeting Conducted – No Meeting Recording Available",
    isHoliday: false,
    holidayName: "",
    noMeetingHeld: false,
    notRecorded: true,
    breakdowns: [],
    parts: [],
    directives: [],
    actionItems: []
};

// ============================================================================
// 4. MEETING: 25-11-2026 (Wednesday)
// ============================================================================
export const meeting25Nov = {
    id: "meet-2026-11-25",
    title: "25-11-2026",
    date: "2026-11-25",
    dateFormatted: "25-11-2026",
    focus: "Sanand GBG-40 cross-rent fault code resolution, Mundra night breakdown alternator charging failure, diesel forklift starting restoration, CK-2 site tire and battery transfers to Delhi, central spare parts payment clearance, and service deployment CRM alignment.",
    isHoliday: false,
    holidayName: "",
    noMeetingHeld: false,
    notRecorded: false,
    breakdowns: [
        {
            site: "Sanand Project Site (Satendra Kumar & Pardeep Tomar)",
            model: "Cross-Rental Scissor Lift / Platform GBG-40",
            serialNumber: "Unit GBG-40-Sanand",
            issue: "Equipment displaying active system fault codes on display panel, restricting machine movement and functions.",
            action: "Satendra Kumar logged parts requisition via Google Form; Pardeep Tomar coordinating part numbers with store.",
            logistics: "Electronic control components and sensors requested; dispatch pending central vendor payment release.",
            clarification: "Cross-rent equipment requires expedited repair to avoid client penalty deductions.",
            pendingIssue: "Clear vendor payment to unlock spare parts dispatch from central stock to Sanand.",
            status: "Breakdown — Fault codes displayed; parts requested via Google Form awaiting purchase payment clearance."
        },
        {
            site: "Mundra Project Site (Chunnilal Patel & Dhruv Sharma)",
            model: "Cross-Rental Telescopic Boom Lift",
            serialNumber: "Unit Cross-Mundra-01",
            issue: "Machine broke down at 2:48 AM due to failed alternator unable to charge battery, cutting off power intermittently.",
            action: "Chunnilal Patel obtaining cross-rental client approval and raising formal invoice before installing new components.",
            logistics: "Alternator assembly and heavy charging cables staged for site repair.",
            clarification: "Dhruv Sharma mandated that client permission and invoice generation must precede any cross-rent repair.",
            pendingIssue: "Obtain formal cross-rent authorization and fit replacement alternator to sustain continuous battery charging.",
            status: "Breakdown — Alternator charging failure caused 2:48 AM breakdown; awaiting cross-rent invoicing approval."
        }
    ],
    parts: [
        {
            part: "Heavy Industrial Tires (2 Units) and Traction Batteries (10-12 Units)",
            context: "CK-2 Site / Delhi Transit (Pravesh Yadav & Imran Khan)",
            statusNextSteps: "Removed from site storage and packed for urgent transit to Delhi central operations."
        },
        {
            part: "Sanand Boom Lift Limit Switches",
            context: "Sanand CG Power Project Site (Jitendra Budhauliya & Dhruv Sharma)",
            statusNextSteps: "Gamma vendor payment processed today to release limit switches and prevent tomorrow's breakdown."
        },
        {
            part: "AX Load Cell Assembly",
            context: "Kochi Project Site (Jitendra Budhauliya & Dhruv Sharma)",
            statusNextSteps: "Payment file submitted to finance for immediate courier dispatch to Kochi project."
        },
        {
            part: "Sanand Fleet Spares and Part Numbers",
            context: "Sanand Workshop (Dinesh & Pardeep Tomar)",
            statusNextSteps: "Dinesh instructed to provide comprehensive part number mapping to ensure accurate procurement."
        }
    ],
    directives: [
        {
            title: "Cross-Rental Equipment Authorization Protocol",
            points: [
                "Never install spare parts on cross-rent machines without prior written permission and an approved client invoice.",
                "Coordinate with cross-rental owners immediately upon failure to validate repair scope and commercial billing."
            ]
        },
        {
            title: "Spares Payment and Supply Continuity",
            points: [
                "Finance and management must prioritize critical vendor payments for Gamma and FX files to keep inventory flowing.",
                "Unblock pending stock payments immediately to eliminate supply chain bottlenecks affecting site fleets."
            ]
        },
        {
            title: "CRM Service Deployment Synchronization",
            points: [
                "Ensure daily field team deployment plans exactly match real-time site logging in CRM.",
                "Track technicians returning from post-Diwali leave such as Nitin and immediately record assignments in CRM."
            ]
        }
    ],
    actionItems: [
        {
            person: "Pravesh Yadav",
            task: "Extract 2 tires and 10-12 batteries from CK-2 site storage room and arrange immediate dispatch to Delhi."
        },
        {
            person: "Dinesh",
            task: "Share complete Sanand part numbers with Pardeep Tomar and re-forward safety certificates to Jitendra."
        },
        {
            person: "Chunnilal Patel",
            task: "Submit written WhatsApp list of required uniform T-shirt sizes and obtain serial numbers for Mundra machines."
        },
        {
            person: "Pardeep Tomar",
            task: "Obtain breakdown serial numbers and secure client permission for cross-rent machine repairs."
        },
        {
            person: "Jitendra Budhauliya",
            task: "Release urgent Gamma payment for Sanand limit switches and forward FX payment file for Kochi load cell dispatch."
        },
        {
            person: "Dhruv Sharma",
            task: "Verify service team deployment plan against CRM records and confirm post-Diwali workforce attendance."
        }
    ]
};

// ============================================================================
// 5. MEETING: 26-11-2026 (Thursday)
// ============================================================================
export const meeting26Nov = {
    id: "meet-2026-11-26",
    title: "26-11-2026",
    date: "2026-11-26",
    dateFormatted: "26-11-2026",
    focus: "Kharkhoda machine entry and gate compliance, incoming fleet TPI clearance, onsite technician task allocation between Dhirendra Dubey and Sitaram, and local consumable purchasing authorization.",
    isHoliday: false,
    holidayName: "",
    noMeetingHeld: false,
    notRecorded: false,
    breakdowns: [],
    parts: [
        {
            part: "Drinking Water (50 Liters) and Site Consumables",
            context: "Project Site Operations (Pandit Dhirendra Dubey & Jitendra Budhauliya)",
            statusNextSteps: "Authorized for immediate local purchase with reimbursement upon invoice submission."
        },
        {
            part: "Machine Limit Switches",
            context: "Sanand / Project Fleet (Pandit Dhirendra Dubey & Pardeep Suthar)",
            statusNextSteps: "Delivery pending from central inventory; local installation scheduled upon arrival."
        },
        {
            part: "Company Site Uniforms / T-Shirts",
            context: "Field Operations (Pandit Dhirendra Dubey & Pardeep Tomar)",
            statusNextSteps: "Requisition submitted for field staff to comply with client safety and identification standards."
        }
    ],
    directives: [
        {
            title: "Plant Boundary and Machine Gate Protocol",
            points: [
                "Under no circumstances should machines be taken outside the main plant boundary for maintenance without gate permits.",
                "Execute repairs along plant perimeter roadways to avoid losing battery charge and triggering complex re-entry procedures."
            ]
        },
        {
            title: "Segregated Technical Task Distribution",
            points: [
                "Divide daily repair tickets independently between Dhirendra Dubey and arriving technician Sitaram to double clearance speed.",
                "Prevent multiple mechanics from clustering on a single machine when concurrent fleet snags are open."
            ]
        },
        {
            title: "Local Procurement Expense Management",
            points: [
                "Site leads are authorized to procure essential consumables locally and submit valid GST receipts for immediate settlement."
            ]
        }
    ],
    actionItems: [
        {
            person: "Pandit Dhirendra Dubey",
            task: "Purchase 50 liters drinking water locally, submit invoice for reimbursement, and conduct TPI on 4 incoming machines."
        },
        {
            person: "Pandit Dhirendra Dubey",
            task: "Divide open maintenance tasks with Sitaram and submit written requisition for site staff uniforms."
        },
        {
            person: "Khemchand",
            task: "Guide 2 machines safely inside Kharkhoda plant before mobilizing to next regional assignment in 2 days."
        },
        {
            person: "Jitendra Budhauliya",
            task: "Approve local consumable expense claims and monitor Kharkhoda fleet intake and TPI clearance."
        }
    ]
};

// ============================================================================
// 6. MEETING: 27-11-2026 (Friday)
// ============================================================================
export const meeting27Nov = {
    id: "meet-2026-11-27",
    title: "27-11-2026",
    date: "2026-11-27",
    dateFormatted: "27-11-2026",
    focus: "Jaipur Airport drive trip troubleshooting, Purba 5815 repeat electrical failure, Renukoot 800 morning cold starting snag, Sanand JCB 3246 overload sensor false alarm, Jajpur 150 cylinder piston lathe fabrication, Mundra 4390 alternator repair, and Sanand multi-unit sprint.",
    isHoliday: false,
    holidayName: "",
    noMeetingHeld: false,
    notRecorded: false,
    breakdowns: [
        {
            site: "Jaipur Airport Project Site (Umesh Kumar & Krishan)",
            model: "Genie Articulating Boom Lift",
            serialNumber: "Unit 34-60-34-Jaipur",
            issue: "Machine drive marching cuts off intermittently after short operating intervals, disrupting airport maintenance work.",
            action: "Umesh Kumar scheduling deployment of technician Krishan to inspect drive controller circuits and wiring harness.",
            logistics: "Electrical diagnostic meter and control relays allocated for Krishan's site visit.",
            clarification: "Intermittent marching failure prevents contractor from completing scheduled airport runway maintenance tasks.",
            pendingIssue: "Technician Krishan to travel to Jaipur Airport, diagnose drive controller, and eliminate intermittent tripping.",
            status: "Breakdown — Intermittent drive travel cutoff; technician Krishan mobilization scheduled."
        },
        {
            site: "East Region / Purba Project Site (Vinod Pal & Umesh Kumar)",
            model: "Industrial Access Platform Carrier 18",
            serialNumber: "Unit 5815-Purba",
            issue: "Machine suffered a repeat electrical cutoff breakdown this morning after temporary adjustment yesterday.",
            action: "Vinod Pal and Umesh Kumar evaluating electrical supply circuit and power cutoff relays on site.",
            logistics: "Replacement electrical relays and power switches staged for installation.",
            clarification: "Unit operated briefly yesterday but suffered complete recurring electrical tripping again this morning.",
            pendingIssue: "Diagnose electrical supply circuitry, replace faulty relays, and verify steady operation under continuous load.",
            status: "Breakdown — Repeat morning electrical cutoff breakdown; circuit and relay overhaul underway."
        },
        {
            site: "Renukoot Project Site (Imran Khan & Jitendra Budhauliya)",
            model: "JLG / Genie 800 Telescopic Boom Lift",
            serialNumber: "Unit 800-Renukoot",
            issue: "Operator reports severe cold cranking and engine starting failure every morning on site.",
            action: "Imran Khan logged formal breakdown complaint; Jitendra Budhauliya ordering fuel line and glow plug inspection.",
            logistics: "Fuel filters and heavy-duty battery booster staged for delivery.",
            clarification: "Machine operates once engine reaches temperature, but failure to start in morning severely delays site work.",
            pendingIssue: "Inspect glow plugs, starter motor draw, and fuel lift pump to resolve cold-start failure permanently.",
            status: "Breakdown — Severe morning cold starting failure; fuel system and glow plug inspection underway."
        },
        {
            site: "Sanand / CG Power Project Site (Pandit Dhirendra Dubey & Pardeep Tomar)",
            model: "JCB 3246 Electric Scissor Lift",
            serialNumber: "Unit JCB-3246-Sanand (SN 3534036)",
            issue: "Platform overload safety sensor triggering continuous false alarm, preventing elevation on first-floor work area.",
            action: "Dhirendra Dubey and Pardeep Tomar testing pressure sensor on site to avoid complex Hydra crane lowering to ground.",
            logistics: "Replacement hydraulic pressure sensor requested in Google Form for immediate courier dispatch.",
            clarification: "Unit is 2025 manufacture out of warranty; ground lowering for calibration is blocked by first-floor layout.",
            pendingIssue: "Install replacement pressure sensor directly on floor to clear false overload alarm without ground crane lowering.",
            status: "Breakdown — Overload sensor false alarm locking platform; pressure sensor replacement underway on first floor."
        }
    ],
    parts: [
        {
            part: "Leveling Cylinder Piston & Hydraulic Seals",
            context: "Jajpur JLG 1500SJ (Unit 150) (Vinod Pal)",
            statusNextSteps: "Piston under fabrication at local lathe shop; OEM seals to be dispatched directly from central stores."
        },
        {
            part: "Alternator Assembly and 38/40mm Spanners",
            context: "Mundra Cross-Rental Boom Lift 4390 (Chunnilal Patel)",
            statusNextSteps: "Alternator being dispatched today; Chunnilal collecting specialized 38mm & 40mm spanners from Mundra."
        },
        {
            part: "Platform Overload Pressure Sensor",
            context: "Sanand JCB 3246 Scissor Lift (Pandit Dhirendra Dubey)",
            statusNextSteps: "Requisition logged in Google Form for urgent site delivery to clear elevation lock."
        },
        {
            part: "Boom Lift Control Relays",
            context: "Sanand Genie S-65 Boom Lift (Pardeep Tomar & Jitendra Budhauliya)",
            statusNextSteps: "Relays delivered to technician Pardeep Tomar; installation planned today to restore machine to service."
        },
        {
            part: "Main Boom Hydraulic Cylinder Seal Kit",
            context: "Sanand Zoomlion 450 Boom Lift (Jitendra Budhauliya & Pandit Dhirendra Dubey)",
            statusNextSteps: "Seals delivered 3 days ago; machine to be moved outside for night shift installation."
        },
        {
            part: "Boom Internal Cable Drag Chain Tray",
            context: "East Region 800 Boom Lift (Banarasi Yadav & Anil Kumar)",
            statusNextSteps: "Supplier delivery delayed; machine to run with existing snag for 1.5 months to maintain operations."
        }
    ],
    directives: [
        {
            title: "Hydraulic Seal Quality and Procurement Standard",
            points: [
                "Do not purchase sub-standard local hydraulic seals (e.g. ₹3,000 local quotes); always dispatch verified OEM seals directly.",
                "Ensure lathe machining of hydraulic cylinder pistons is strictly checked for surface finish before fitting packings."
            ]
        },
        {
            title: "Targeted Sanand Multi-Unit Clearance Priority",
            points: [
                "Focus technician resources immediately on high-readiness machines: install S-65 relays and complete 450 cylinder seal replacement in night shift.",
                "Clear Unit 5390 cleaning, washing, and mechanical overhaul by day after tomorrow for site re-commissioning."
            ]
        },
        {
            title: "Operational Workaround Acceptance (\"Working with Problem\")",
            points: [
                "When non-safety-critical parts (such as external cable trays) are delayed by suppliers, clear machines to operate temporarily under close monitoring.",
                "Prevent fleet paralysis by prioritizing critical safety and mobility repairs while tracking secondary snags."
            ]
        }
    ],
    actionItems: [
        {
            person: "Chunnilal Patel",
            task: "Collect 38mm and 40mm spanners from Mundra, dispatch alternator for 4390, and complete undercarriage assembly."
        },
        {
            person: "Umesh Kumar",
            task: "Deploy technician Krishan to Jaipur Airport and coordinate Anil Rai's site entry clearance at Korba."
        },
        {
            person: "Vinod Pal",
            task: "Collect fabricated cylinder piston from lathe workshop, assemble JLG 1500SJ leveling cylinder, and test for leaks."
        },
        {
            person: "Pandit Dhirendra Dubey",
            task: "Move Zoomlion 450 outside for night shift seal fitting and install replacement pressure sensor on JCB 3246."
        },
        {
            person: "Pardeep Tomar",
            task: "Install received relays on Genie S-65 today and resolve charger mismatch on lithium scissor lift 4047."
        },
        {
            person: "Jitendra Budhauliya",
            task: "Dispatch quality OEM seal directly to Vinod Pal, track Korba entry tickets, and inspect 5390 wash completion."
        }
    ]
};

// ============================================================================
// Execution & Verification Runner
// ============================================================================
export async function runIngestionAndVerification() {
    console.log(`================================================================`);
    console.log(`🚀 INGESTING & VERIFYING DAILY MEETINGS: 22 TO 27 NOV 2026`);
    console.log(`================================================================\n`);

    const meetingsToSync = [
        { name: "22 Nov 2026 (Sunday)", data: meeting22Nov },
        { name: "23 Nov 2026 (Monday)", data: meeting23Nov },
        { name: "24 Nov 2026 (Tuesday)", data: meeting24Nov },
        { name: "25 Nov 2026 (Wednesday)", data: meeting25Nov },
        { name: "26 Nov 2026 (Thursday)", data: meeting26Nov },
        { name: "27 Nov 2026 (Friday)", data: meeting27Nov }
    ];

    const results = [];

    for (const { name, data } of meetingsToSync) {
        console.log(`----------------------------------------------------------------`);
        console.log(`🚀 STEP A: Ingesting ${name} [${data.id}] into Supabase...`);
        console.log(`----------------------------------------------------------------`);

        const syncResult = await syncDailyMeeting(data);
        if (!syncResult || !syncResult.meetingId) {
            throw new Error(`❌ Step A FAILED for ${data.id}: Ingestion returned invalid result`);
        }
        console.log(`✅ Step A Ingestion Successful for ${data.id}`);

        console.log(`\n🔍 STEP B: Running Explicit Verification Query for ${data.id}...`);

        // 1. Verify master meeting record
        const { data: meetingRow, error: mErr } = await supabaseAdmin
            .from('meetings')
            .select('*')
            .eq('id', data.id)
            .single();

        if (mErr || !meetingRow) {
            throw new Error(`❌ Step B FAILED: Master meeting record ${data.id} not found: ${mErr?.message}`);
        }

        // 2. Verify breakdown machines
        const { count: breakdownCount, error: bErr } = await supabaseAdmin
            .from('breakdown_machines')
            .select('*', { count: 'exact', head: true })
            .eq('meeting_id', data.id);

        if (bErr) throw new Error(`❌ Step B FAILED querying breakdown_machines: ${bErr.message}`);

        // 3. Verify meeting parts
        const { count: partsCount, error: pErr } = await supabaseAdmin
            .from('meeting_parts')
            .select('*', { count: 'exact', head: true })
            .eq('meeting_id', data.id);

        if (pErr) throw new Error(`❌ Step B FAILED querying meeting_parts: ${pErr.message}`);

        // 4. Verify directives
        const { count: directivesCount, error: dErr } = await supabaseAdmin
            .from('meeting_directives')
            .select('*', { count: 'exact', head: true })
            .eq('meeting_id', data.id);

        if (dErr) throw new Error(`❌ Step B FAILED querying meeting_directives: ${dErr.message}`);

        // 5. Verify action items
        const { count: actionsCount, error: aErr } = await supabaseAdmin
            .from('meeting_action_items')
            .select('*', { count: 'exact', head: true })
            .eq('meeting_id', data.id);

        if (aErr) throw new Error(`❌ Step B FAILED querying meeting_action_items: ${aErr.message}`);

        const expectedBreakdowns = data.breakdowns.length;
        const expectedParts = data.parts.length;
        const expectedDirectives = data.directives.length;
        const expectedActions = data.actionItems.length;

        console.log(`  Master Record:  EXISTS (Date: ${meetingRow.date}, Holiday: ${meetingRow.is_holiday}, NoMeeting: ${meetingRow.no_meeting_held}, NotRecorded: ${meetingRow.not_recorded})`);
        console.log(`  Breakdowns:     Actual = ${breakdownCount} | Expected = ${expectedBreakdowns} -> ${breakdownCount === expectedBreakdowns ? 'MATCH ✅' : 'MISMATCH ❌'}`);
        console.log(`  Parts:          Actual = ${partsCount} | Expected = ${expectedParts} -> ${partsCount === expectedParts ? 'MATCH ✅' : 'MISMATCH ❌'}`);
        console.log(`  Directives:     Actual = ${directivesCount} | Expected = ${expectedDirectives} -> ${directivesCount === expectedDirectives ? 'MATCH ✅' : 'MISMATCH ❌'}`);
        console.log(`  Action Items:   Actual = ${actionsCount} | Expected = ${expectedActions} -> ${actionsCount === expectedActions ? 'MATCH ✅' : 'MISMATCH ❌'}`);

        if (breakdownCount !== expectedBreakdowns || partsCount !== expectedParts ||
            directivesCount !== expectedDirectives || actionsCount !== expectedActions) {
            throw new Error(`❌ Step B Verification count mismatch for ${data.id}!`);
        }

        console.log(`✅ VERIFICATION PASSED for ${name}\n`);
        results.push({
            id: data.id,
            date: data.date,
            isHoliday: data.isHoliday,
            noMeetingHeld: data.noMeetingHeld,
            notRecorded: data.notRecorded,
            breakdowns: breakdownCount,
            parts: partsCount,
            directives: directivesCount,
            actionItems: actionsCount
        });
    }

    console.log(`================================================================`);
    console.log(`🎉 ALL 6 MEETINGS SUCCESSFULLY INGESTED & VERIFIED IN SUPABASE!`);
    console.log(`================================================================`);
    console.table(results);
    return results;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    runIngestionAndVerification()
        .then(() => {
            console.log('\nPipeline finished successfully.');
            process.exit(0);
        })
        .catch((err) => {
            console.error('\n❌ Ingestion pipeline failed:', err);
            process.exit(1);
        });
}
