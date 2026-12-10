/**
 * Reach International Operations - Daily Meeting Sync (28 to 30 Nov 2026)
 *
 * Implements strict Reach International standards:
 * - 100% Cloud-Native ingestion (zero static JSON files in src/data/)
 * - Strictly ONE machine per breakdown card
 * - Concise, single-line informative fields across all sections
 * - Accurate English translation and distillation of raw Hindi meeting transcripts
 * - Direct Supabase ingestion with automated verification check (Step A, B, C)
 */

import { fileURLToPath } from 'url';
import { syncToSupabase, verifyMeetingInSupabase, supabaseAdmin } from './sync-supabase.js';
import { validateMeetingData } from '../src/features/meeting-reports/schemas/meetingSchemas.js';

// ============================================================================
// 1. MEETING: 28-11-2026 (Saturday)
// ============================================================================
const meeting28Nov = {
    id: "meet-2026-11-28",
    title: "28-11-2026",
    date: "2026-11-28",
    dateFormatted: "28-11-2026",
    focus: "Sanand zero-breakdown drive and Johnson permit clearance, Haldia cable tray and Mumbai battery dispatch, Haldiram 3-card cross-check, cross-rent billing policy, and MHE 510 quote revision.",
    isHoliday: false,
    holidayName: "",
    noMeetingHeld: false,
    notRecorded: false,
    breakdowns: [
        {
            site: "Sanand / Johnson Plant Project Site",
            model: "JLG E-450 Electric Boom Lift",
            serialNumber: "Unit E-450-Sanand",
            issue: "Main hydraulic cylinder seal replacement halted after night maintenance permit was denied.",
            action: "Pandit Dhirendra Dubey stationed at Johnson office securing plant-perimeter road permit with Pradeep and Sitaram supporting.",
            logistics: "Replacement hydraulic cylinder seal kit currently in technician possession on site.",
            clarification: "Machine cannot be moved 1 km outside main gate due to battery discharge and re-entry hurdles.",
            pendingIssue: "Obtain plant road permit today and complete seal replacement by tomorrow under zero-breakdown mandate.",
            status: "Breakdown — Night permit denied; awaiting Johnson perimeter road clearance for repair."
        },
        {
            site: "Sanand / Johnson Plant Project Site",
            model: "JCB 4046 Electric Scissor Lift",
            serialNumber: "Unit 4046-Sanand",
            issue: "Platform overload alarm triggers falsely with two personnel onboard on first floor.",
            action: "Dinesh consulting JCB OEM engineer Anil and Ambarish on low-height software calibration while Pardeep assists.",
            logistics: "Machine currently positioned on 1st floor inside 7-meter ceiling bay preventing 16-meter full extension.",
            clarification: "Unit under JCB warranty; active in fleet for 3 months and newly recurring over last 2 days.",
            pendingIssue: "Verify partial-height calibration option via Anil or execute lunch-hour load test or machine swap.",
            status: "Running with Issue — Overload alarm at 7m ceiling; OEM calibration confirmation pending."
        },
        {
            site: "Sanand / Johnson Plant Project Site",
            model: "JCB 4550 Electric Scissor Lift",
            serialNumber: "3083093",
            issue: "Persistent operator display and hydraulic pressure sensor malfunction since initial deployment 2-3 months ago.",
            action: "Vinay Singh directed Pandit Dhirendra Dubey to immediately install replacement display and sensor already in his bag.",
            logistics: "Replacement operator display unit and pressure sensor physically available on site in technician kit.",
            clarification: "Out-of-warranty 2024 unit; required parts originally identified by Pardeep Tomar during prior audit.",
            pendingIssue: "Fit carried display and pressure sensor inside plant today and verify normal elevation operation.",
            status: "Running with Issue — Chronic display and sensor defect; replacement parts on site ready to install."
        },
        {
            site: "Sanand / CG Power Project Site",
            model: "Genie GS-4047 Lithium Scissor Lift",
            serialNumber: "Unit 4047-Sanand",
            issue: "Replacement battery charger failed prematurely within 18-20 days of installation, idling machine.",
            action: "Jitendra Budhauliya and Pardeep Tomar coordinating charger replacement with Sitaram assisting from tomorrow.",
            logistics: "New charger unit pending verification; charger serial and failure photo missing from Google Form log.",
            clarification: "Issue open for 8-10 days since Satendra Kumar logged requisition; motor issue resolved separately.",
            pendingIssue: "Upload charger photo to Google Form, install verified charger, and close ticket today.",
            status: "Breakdown — Replacement charger failed after 18-20 days; closure targeted today."
        },
        {
            site: "Sanand / CG Power Blue Star Site",
            model: "Electric Scissor Lift (Pothole Hold Guard)",
            serialNumber: "Unit Scissor-BB-Sanand",
            issue: "BB fault active and machine requires slight lifting to install scissor pothole hold guards.",
            action: "Satendra Kumar contacting Ajit Pandey to arrange Hydra crane after Blue Star and mechanical teams declined.",
            logistics: "Hydra crane required briefly inside plant area without taking machine outside main gate.",
            clarification: "Vinay Singh flagged 5 days of daily follow-up delay due to lack of Hydra crane support on site.",
            pendingIssue: "Secure Hydra availability via Ajit Pandey, elevate base slightly, fit hold guards, and clear BB fault.",
            status: "Breakdown — Awaiting Hydra crane access to install scissor hold guards and clear BB fault."
        },
        {
            site: "Sanand / Pandey Paper Project Site",
            model: "15-Ton Heavy Industrial Forklift",
            serialNumber: "Unit 15T-Sanand-Swap",
            issue: "Heavy transmission failure cannot be repaired inside client plant, requiring equipment extraction.",
            action: "Ravi Tiwari and Vinay Singh arranging replacement machine freeing from Bijnor on 1st December before TPI swap.",
            logistics: "Flatbed transport required to move Bijnor unit in first and extract defective unit to yard or JK Paper.",
            clarification: "Pandit Dhirendra Dubey will perform TPI on incoming unit before releasing defective forklift outside.",
            pendingIssue: "Share Bijnor replacement machine details with Vinay and Dhirendra and finalize 1st December swap.",
            status: "Breakdown — On-site transmission repair unfeasible; awaiting Bijnor swap on 1st Dec."
        },
        {
            site: "Jamnagar Project Site",
            model: "Access Platform Unit 3007",
            serialNumber: "Unit 3007-Jamnagar",
            issue: "Machine remained unattended for 9-10 days and was prematurely closed in CRM without resolution.",
            action: "Satendra Kumar re-logging complaint in CRM while Jitendra deploys Darvinder and returning technician Pritam.",
            logistics: "Deepak and Pritam returning from leave to bolster regional strength to 7-8 technicians across Jamnagar and Dulhera.",
            clarification: "Machine briefly resumed running earlier, causing premature CRM closure before defect recurred.",
            pendingIssue: "Attend unit today via Darvinder and station dedicated technician coverage at Jamnagar.",
            status: "Breakdown — Unattended 9-10 days after premature CRM closure; attending today."
        },
        {
            site: "Haldia / East Region (Metal Craft)",
            model: "Cross-Rental Boom Lift",
            serialNumber: "Unit MetalCraft-CR",
            issue: "Cross-rental unit pulled out yesterday into breakdown requiring seal replacement and Hydra support.",
            action: "Dhruv Sharma instructed Jitendra to open job card marked CR and log all labor hours and parts for billing.",
            logistics: "Hydra crane arrangement and operator coordination managed by Vinod Pal on site.",
            clarification: "Machine belongs to Metal Craft cross-rental; Reach International will bill service labor and Hydra charges.",
            pendingIssue: "Vinod Pal to share exact serial number with Jitendra and mobilize operator for Monday work.",
            status: "Breakdown — Pulled out for seal repair; CR job card opened for service billing."
        },
        {
            site: "Mundra Project Site",
            model: "Genie GS-4390 Cross-Rental Lift",
            serialNumber: "Unit 4390-Mundra",
            issue: "Machine in breakdown for 5-7 days due to defective diesel engine alternator failing to charge batteries.",
            action: "Jitendra Budhauliya tracking replacement alternator dispatched from Delhi to Mundra for immediate installation.",
            logistics: "Alternator assembly shipped from Delhi store; technician to share location and collect upon arrival.",
            clarification: "Dry-lease cross-rent unit; all out-of-warranty repair expenses to be logged for owner billing on 30th.",
            pendingIssue: "Collect Delhi alternator parcel using site location and fit onto machine to restore charging.",
            status: "Breakdown — Down 5-7 days with alternator failure; Delhi spare in transit."
        },
        {
            site: "Mundra Project Site",
            model: "JCB 45ft Electric Boom Lift",
            serialNumber: "Unit JCB-45-Mundra",
            issue: "Machine standing idle since the 1st of the month due to depleted traction battery bank.",
            action: "Shiv Uniyal issued PO from Mumbai yesterday evening to dispatch 6 traction batteries today.",
            logistics: "Six replacement batteries scheduled for dispatch from Mumbai today to cover two affected Mundra units.",
            clarification: "Unit is under JCB warranty; earlier 3 goodwill batteries were supplemented by interchanging 1 unit to revive sister machine.",
            pendingIssue: "Confirm same-day Mumbai battery dispatch and install bank upon arrival to restart unit.",
            status: "Breakdown — Standing idle since 1st; 6-battery shipment scheduled from Mumbai today."
        },
        {
            site: "Rajkot Project Site",
            model: "Cross-Rental Access Platform",
            serialNumber: "Unit Rajkot-CR",
            issue: "Cross-rental machine owned by Manish reported broken down at Rajkot project site.",
            action: "Vinay Singh directed Jitendra to confirm with Manish whether owner technician or Reach team will attend.",
            logistics: "Service technician deployment contingent on owner repair authorization and billing agreement.",
            clarification: "Imran Khan previously discussed unit liability with Manish; Reach attendance requires chargeable approval.",
            pendingIssue: "Contact Manish today to finalize technician dispatch and cross-rental cost recovery.",
            status: "Breakdown — Cross-rental unit down; awaiting owner Manish confirmation on repair scope."
        },
        {
            site: "Haldiram / Sandila Project Site",
            model: "Genie Z-45 Electric Boom Lift",
            serialNumber: "Z45-Haldiram",
            issue: "Machine continues jerking during operation despite Rs 45,000 in battery, pump, harness, and card replacements.",
            action: "Jitendra consulted Shankar; team decided to swap 3 installed electronic cards into another unit to isolate fault.",
            logistics: "Raj Kishore called in for site inspection; Pardeep identified matching machine at Sanand for card testing.",
            clarification: "Old card was 2 years old (out of warranty); newly supplied card carries dated Reach sticker.",
            pendingIssue: "Confirm card interchange compatibility with Shankar and Patel and test 3 cards in alternate machine.",
            status: "Breakdown — Jerking persists post Rs 45,000 parts swap; 3-card cross-check scheduled."
        },
        {
            site: "Korba Project Site",
            model: "JLG 800G Telescopic Boom Lift",
            serialNumber: "Unit 800G-Korba",
            issue: "New equipment breakdown reported this evening halting operations at Korba site.",
            action: "Jitendra Budhauliya confirmed technician Vinod Yadav will reach Korba tomorrow to attend and diagnose.",
            logistics: "Vinod Yadav scheduled for immediate arrival tomorrow alongside Ram Babu covering 1200SJP.",
            clarification: "Separate from ongoing Korba 1200SJP troubleshooting where Ram Babu was instructed to avoid guesswork.",
            pendingIssue: "Technician Vinod Yadav to inspect Unit 800G tomorrow morning and identify root cause.",
            status: "Breakdown — Reported this evening; technician Vinod Yadav arriving tomorrow."
        },
        {
            site: "Bhiwadi Project Site (MHE)",
            model: "Hyundai 5-Ton Forklift #510",
            serialNumber: "Unit 510-Bhiwadi",
            issue: "Sole active MHE breakdown; vendor repair quotation inflated and mapped to wrong machine serial number.",
            action: "Sushil Mishra sent correct serial number to register unit and get revised quote; Hari assigned 2-hourly follow-up.",
            logistics: "Vendor registration update and revised repair quotation pending before component work begins.",
            clarification: "Bhiwadi MHE Units 508 and 505 snags are resolved; Unit 510 lacked vendor serial registration.",
            pendingIssue: "Hari to follow up every 2 hours with vendor and Dinesh to secure registration and revised quote.",
            status: "Breakdown — Awaiting unit serial registration and revised vendor quotation."
        }
    ],
    parts: [
        {
            part: "Boom Cable Drag Chain Tray",
            context: "Haldia Project Site (Unit 800)",
            statusNextSteps: "Sent 23 Nov via Inter Cargo; vehicle broke down (6 days delayed); Pardeep tracing urgently."
        },
        {
            part: "Traction Battery Bank (6 Units)",
            context: "Mundra Project Site (JCB 45 & Cross-Rent Unit)",
            statusNextSteps: "PO placed from Mumbai by Shiv Uniyal; dispatch scheduled today to clear 2 battery issues."
        },
        {
            part: "Replacement Electronic Control Card",
            context: "Mundra Project Site (TVH Order)",
            statusNextSteps: "Received 3-4 days ago and ordered via TVH; new card due Monday and repaired card by Mon-Tue."
        },
        {
            part: "Diesel Engine Alternator Assembly",
            context: "Mundra Project Site (Units 4390 & 5390)",
            statusNextSteps: "Dispatched from Delhi central stores; site team to share location for pickup and fitment."
        },
        {
            part: "Display Unit & Pressure Sensor",
            context: "Sanand Johnson Plant (Unit 4550 / SN 3083093)",
            statusNextSteps: "Parts already carried in Dhirendra Dubey's bag; authorized for immediate installation inside plant."
        },
        {
            part: "AX Load Cell Assembly",
            context: "Kochi Project Site",
            statusNextSteps: "Apex vendor payment pending clearance; Dhruv Sharma escalating release today."
        },
        {
            part: "8-Ton Forklift Tyre & Clamp Inspection",
            context: "Bangalore / Regional MHE Fleet",
            statusNextSteps: "8-ton tyre inspection photo to be emailed to management; Bangalore idle 2T unit has 2 clamps."
        }
    ],
    directives: [
        {
            title: "Zero-Breakdown Target & Sanand Permit Protocol",
            points: [
                "Mandate zero active breakdowns at Sanand by tomorrow with Pardeep and Sitaram supporting Dhirendra 24 hours.",
                "Never move machines 1 km outside plant gates without permits; execute repairs inside plant road perimeter to prevent battery drain.",
                "Report operator-induced issues separately after verification (CG Power 1930 30-minute video check showed no machine fault)."
            ]
        },
        {
            title: "Railway Express Preference & Urgent Dispatch Accountability",
            points: [
                "Prioritize Indian Railways parcel cargo over Inter Cargo road transport for urgent breakdown spares to save 3+ transit days.",
                "Supervisors must personally call delivery drivers and site contacts directly instead of delegating basic tracking follow-ups.",
                "Maintain 24-hour phone availability and active video presence during daily coordination calls."
            ]
        },
        {
            title: "Cross-Rental Billing, Warranty Claims & Job Card Discipline",
            points: [
                "Open formal Job Cards for every cross-rent repair, logging all labor and parts with a visible CR mark for billing.",
                "Claim in-warranty defects from JCB OEM via Dinesh while billing out-of-warranty cross-rent repairs directly to owners.",
                "Submit complete machine-wise sheet of out-of-warranty cross-rent expenses by 30th November for billing recovery."
            ]
        },
        {
            title: "New Equipment Commissioning & Monday Dispatch Quality",
            points: [
                "Complete full commissioning report and walkaround video for incoming new lithium machine prior to dispatch.",
                "Touch up all body scratches and dents and verify clamp operation before Monday loading."
            ]
        }
    ],
    actionItems: [
        {
            person: "Pandit Dhirendra Dubey",
            task: "Secure Johnson road permit for E-450, fit carried display/sensor on 4550 (3083093), and achieve zero breakdowns by tomorrow."
        },
        {
            person: "Pardeep Tomar",
            task: "Support Dhirendra 24 hours at Sanand, close Unit 4047 charger issue today, and trace delayed Haldia cable tray via Inter Cargo."
        },
        {
            person: "Sitaram",
            task: "Join Dhirendra Dubey and Pardeep Tomar at Sanand to resolve open breakdown machines by tomorrow."
        },
        {
            person: "Banarasi Yadav",
            task: "Call Anil Rai immediately regarding Haldia cable tray handover, complete Unit 150 safety/TPI check, and enforce 24-hour phone availability."
        },
        {
            person: "Vinod Pal",
            task: "Finish Unit 150 testing and TPI handover today and send Metal Craft cross-rent serial number to Jitendra for job card."
        },
        {
            person: "Jitendra Budhauliya",
            task: "Open CR job card for Metal Craft, confirm Anil low-height calibration for 4046, coordinate Shankar on Haldiram 3-card swap, and submit out-of-warranty sheet on 30th."
        },
        {
            person: "Satendra Kumar",
            task: "Arrange Hydra crane via Ajit Pandey for Sanand scissor hold guards, re-log Jamnagar 3007 in CRM, and dispatch Darvinder today."
        },
        {
            person: "Dinesh",
            task: "Consult JCB engineer Anil on 4046 partial-height calibration, process warranty claims for in-warranty parts, and submit out-of-warranty list by 30th."
        },
        {
            person: "Hari",
            task: "Follow up every 2 hours on Bhiwadi 510 revised quote, trace old 510 AMC rates, and compel Mukesh to install 2nd AI camera before payment."
        },
        {
            person: "Dhruv Sharma",
            task: "Clear Kochi AX load cell vendor payment and review forwarded scratch video of new lithium machine before dispatch touch-up."
        },
        {
            person: "Ravi Tiwari",
            task: "Send Bijnor replacement machine details to Vinay and Dhirendra for 1st Dec swap and email 8-ton tyre photo."
        },
        {
            person: "Sushil Mishra",
            task: "Confirm TVH Mundra control card arrival on Monday, finalize Rs 30,000 written Toyota AMC quote, and oversee Bhiwadi 510 overhaul."
        }
    ]
};

// ============================================================================
// 2. MEETING: 29-11-2026 (Sunday) - Weekly Off
// ============================================================================
const meeting29Nov = {
    id: "meet-2026-11-29",
    title: "29-11-2026",
    date: "2026-11-29",
    dateFormatted: "29-11-2026",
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
// 3. MEETING: 30-11-2026 (Monday)
// ============================================================================
const meeting30Nov = {
    id: "meet-2026-11-30",
    title: "30-11-2026",
    date: "2026-11-30",
    dateFormatted: "30-11-2026",
    focus: "Mundra S-85 multi-point leak escalation, A100J and Ashapura 3082997 breakdowns, Mumbai 45ft battery transit payment hold, Bhadrak CR reporting and fitness certificate, and Sunday plant entry discipline.",
    isHoliday: false,
    holidayName: "",
    noMeetingHeld: false,
    notRecorded: false,
    breakdowns: [
        {
            site: "Mundra Project Site",
            model: "Genie S-85 Telescopic Boom Lift",
            serialNumber: "6228",
            issue: "Severe multi-point hydraulic oil leakage causing 2-3 day repeat breakdown; client refused operation until fully sealed.",
            action: "Sole site technician Sandip attending urgent leaks while Chunnilal Patel coordinates emergency escalation.",
            logistics: "Darvinder temporarily reassigned alone to Jamnagar, leaving single mechanic Sandip stretched across Mundra repairs.",
            clarification: "Client strictly prohibited operating S-85 until 100% of hydraulic leak points are permanently eliminated.",
            pendingIssue: "Trace all leaking hydraulic hoses and fittings across boom and chassis and execute full leak-free seal.",
            status: "Breakdown — Client halted unit due to multi-point oil leakage; sole technician Sandip repairing."
        },
        {
            site: "Mundra Project Site (Pocket 1)",
            model: "JLG A100J Articulating Boom Lift",
            serialNumber: "0300140327",
            issue: "Active hydraulic oil leakage reported at Pocket 1 requiring urgent serial logging and seal overhaul.",
            action: "Umesh Kumar and Chunnilal Patel verified serial number 0300140327 and assigned site technician review.",
            logistics: "Diagnostic seal inspection scheduled alongside ongoing Mundra hydraulic maintenance workload.",
            clarification: "Vaibhav Chauhan requested exact serial identification to differentiate leakage tickets in CRM.",
            pendingIssue: "Pinpoint hydraulic leakage source on A100J at Pocket 1 and schedule seal replacement.",
            status: "Breakdown — Active hydraulic leakage at Pocket 1; serial 0300140327 logged."
        },
        {
            site: "Mundra Project Site (Ashapura)",
            model: "JCB Cross-Rental Scissor Lift",
            serialNumber: "3082997",
            issue: "Two traction batteries failed after sitting idle for one month following Apr-May hydraulic pump replacement.",
            action: "Chunnilal Patel re-posting serial number 3082997 in the Cross-Rent group for battery replacement authorization.",
            logistics: "Two replacement traction batteries required; dispatch pending cross-rental billing and procurement approval.",
            clarification: "Cross-rental JCB unit stationed at Ashapura site; hydraulic pump was previously overhauled in April-May.",
            pendingIssue: "Confirm battery specifications in Cross-Rent group and arrange two replacement batteries.",
            status: "Breakdown — Two batteries failed after 1-month idle; serial re-posted in Cross-Rent group."
        },
        {
            site: "Mundra Project Site",
            model: "JCB 45ft Electric Boom Lift",
            serialNumber: "Unit 45ft-Mundra",
            issue: "Machine remains grounded awaiting 4 traction batteries delayed in Mumbai over pending transport payment.",
            action: "Imran Khan and Shiv Uniyal coordinating with Raju to verify Saturday transport payment and release dispatch.",
            logistics: "Battery consignment ready in Mumbai but held by transporter until Saturday freight payment is confirmed.",
            clarification: "Client aggressively demanding urgent battery restoration after over one month of equipment downtime.",
            pendingIssue: "Obtain dispatch confirmation from Raju today and verify freight payment release with finance.",
            status: "Breakdown — Grounded awaiting Mumbai battery dispatch held by transport payment."
        },
        {
            site: "Mundra Project Site",
            model: "Mundra Fleet Lift (Starting Issue)",
            serialNumber: "Unit Mundra-Start-02",
            issue: "Second active breakdown at Mundra experiencing engine starting failure alongside battery-down unit.",
            action: "Umesh Kumar flagged breakdown for immediate site diagnostic and serial verification by Mundra field team.",
            logistics: "Site mechanic Sandip covering starting circuit diagnostics amid concurrent Mundra leakage tickets.",
            clarification: "Reported by Umesh Kumar as distinct second active Mundra breakdown requiring electrical/fuel start check.",
            pendingIssue: "Verify starter motor, battery voltage, and ignition relay on site to restore starting.",
            status: "Breakdown — Engine starting failure reported at Mundra; technician diagnosis pending."
        },
        {
            site: "Mundra / Transit Dispatch",
            model: "JLG 800AJ Telescopic Boom Lift",
            serialNumber: "Unit 800-Transit-Leak",
            issue: "Machine dispatched hurriedly without accessory kit while newly fitted wheel-hub seal leaks oil actively.",
            action: "Chunnilal Patel sending leakage photo from tyre hub area to Shiv Uniyal and clarifying accessory destination.",
            logistics: "Machine accessories left behind during rushed loading while unit already reached destination site.",
            clarification: "Loading rush compromised seal seating at tyre hub and created risk of client refusal upon arrival.",
            pendingIssue: "Confirm final destination for stranded 800 accessories and inspect leaked hub seal photo.",
            status: "Transit Defect — Hub seal leaking and accessories left behind after rushed loading."
        },
        {
            site: "Korba Project Site",
            model: "JLG 600S Telescopic Boom Lift",
            serialNumber: "Unit 600S-Korba",
            issue: "Hydraulic oil leakage reported on Unit 600S requiring technician deployment and breakdown logging.",
            action: "Imran Khan logged formal breakdown and scheduled technician Babu Lal to attend Korba site.",
            logistics: "Technician Babu Lal mobilized to inspect leak points and complete hydraulic seal rectification.",
            clarification: "Sushil Mishra confirmed breakdown status logged in CRM ahead of Babu Lal's arrival.",
            pendingIssue: "Technician Babu Lal to diagnose leak origin on 600S and install replacement seals.",
            status: "Breakdown — Hydraulic leakage logged; technician Babu Lal en route."
        },
        {
            site: "Sanand / Project Site",
            model: "JLG E-450 Electric Boom Lift",
            serialNumber: "Unit 450-Seal",
            issue: "Unit brought outside plant for hydraulic seal replacement and exhibits minor engine starting snag.",
            action: "Imran Khan and Vinod Pal scheduling joint hydraulic seal fitting and starting circuit check outside plant.",
            logistics: "Staff mobilized unit outside restricted plant zone to enable uninterrupted hydraulic seal work.",
            clarification: "Starting snag assessed as minor and will be resolved concurrently during the scheduled seal overhaul.",
            pendingIssue: "Complete hydraulic seal installation outside plant and rectify minor starting defect.",
            status: "Under Repair — Outside plant for seal replacement and concurrent starting check."
        }
    ],
    parts: [
        {
            part: "150ft Hydraulic Seal & Part Mapping",
            context: "Jajpur Metal Craft Project Site (Unit 150)",
            statusNextSteps: "Seal job completed; Vinod Pal preparing physical report with seal and part numbers."
        },
        {
            part: "Traction Batteries (4 Units)",
            context: "Mundra 45ft Boom Lift (Mumbai Dispatch)",
            statusNextSteps: "Held in Mumbai pending Saturday transport payment; Raju providing exact dispatch update."
        },
        {
            part: "AGM 47 Battery Charger",
            context: "Mundra / Satendra Project Site (Chunnilal Store)",
            statusNextSteps: "New Delhi-supplied AGM 47 charger available with Chunnilal; Pardeep checking compatibility for courier tonight."
        },
        {
            part: "JLG 800 Machine Accessories & Hub Seal",
            context: "Mundra / Transit Dispatch (Unit 800)",
            statusNextSteps: "Accessories separated during rushed loading; hub leak photo sent to Shiv Uniyal to finalize routing."
        },
        {
            part: "45ft Boom Lift Traction Battery",
            context: "Mundra Project Site (Sushil Mishra)",
            statusNextSteps: "Separate Mundra 45ft battery shipment confirmed dispatched from Mumbai by Sushil Mishra."
        },
        {
            part: "Bhadrak 150ft Fitness Certificate Updates",
            context: "Bhadrak Project Site (Banarasi Yadav)",
            statusNextSteps: "Banarasi sharing 6 new work and technician points with Vaibhav Chauhan to replace old points and issue certificate."
        }
    ],
    directives: [
        {
            title: "Physical Reporting & Cross-Rental Documentation Standard",
            points: [
                "Create physical service reports for external paid jobs (Metal Craft 150) and cross-rental units (Bhadrak Samriddhi) rather than CRM.",
                "Record exact seal specifications and part numbers on reports, circle CR clearly, and post cross-rental updates in the OCR group.",
                "Update equipment fitness certificates by removing obsolete points and appending verified repair and technician details."
            ]
        },
        {
            title: "Plant Entry Discipline & Communication Accountability",
            points: [
                "Strictly adhere to approved entry dates; Ram Babu's unauthorized Sunday entry instead of scheduled Monday arrival violates protocol.",
                "Supervisors and technicians must immediately reply to operational queries in group chats to prevent management escalations.",
                "Maintain full pre-loading checklist discipline so machine accessories and seal inspections are never skipped under loading pressure."
            ]
        },
        {
            title: "Vendor Payment Advice & Dispatch Verification",
            points: [
                "Follow up directly on conference calls with accounts (Kaushal) to issue missing payment advices immediately after Friday settlements.",
                "Verify transport freight payment clearance directly with dispatch coordinators (Raju) rather than assuming batteries have departed."
            ]
        }
    ],
    actionItems: [
        {
            person: "Vinod Pal",
            task: "Prepare physical report for Metal Craft 150 seal/part numbers and OCR-group CR physical report for Bhadrak Samriddhi machine."
        },
        {
            person: "Banarasi Yadav",
            task: "Send 6 updated repair and technician points to Vaibhav Chauhan for Bhadrak 150ft fitness certificate generation."
        },
        {
            person: "Vaibhav Chauhan",
            task: "Remove obsolete points, append 6 new points from Banarasi, and issue updated Bhadrak 150ft fitness certificate."
        },
        {
            person: "Shiv Uniyal",
            task: "Patch Kaushal onto immediate conference call with Dhruv for Friday payment advice and verify Pardeep compatibility for Chunnilal's AGM charger."
        },
        {
            person: "Chunnilal Patel",
            task: "Re-post Ashapura S/N 3082997 in Cross-Rent group, send 800 hub seal leak photo to Shiv, and courier AGM 47 charger tonight if confirmed."
        },
        {
            person: "Imran Khan",
            task: "Get Mumbai 45ft battery dispatch status directly from Raju, oversee Babu Lal on Korba 600S, and coordinate 450 seal/start repair."
        },
        {
            person: "Umesh Kumar",
            task: "Enforce communication discipline on Ram Babu's unauthorized Sunday entry and track Mundra A100J, S-85, and starting breakdowns."
        },
        {
            person: "Sushil Mishra",
            task: "Coordinate team coverage around brother's wedding schedule (available Dec 2, 3, and 6; on wedding leave Dec 5 and 8 in Lucknow/Bahraich)."
        }
    ]
};

const meetingsNov28To30 = [meeting28Nov, meeting29Nov, meeting30Nov];
export default meetingsNov28To30;

// ============================================================================
// Execution & Verification Runner (Step A + Step B)
// ============================================================================
export async function runIngestionAndVerification() {
    console.log(`================================================================`);
    console.log(`INGESTING & VERIFYING DAILY MEETINGS: 28 TO 30 NOV 2026`);
    console.log(`================================================================\n`);

    const results = [];

    for (const rawMeeting of meetingsNov28To30) {
        const validated = validateMeetingData(rawMeeting);
        console.log(`----------------------------------------------------------------`);
        console.log(`STEP A: Validating & Ingesting ${validated.date} [${validated.id}] into Supabase...`);
        console.log(`----------------------------------------------------------------`);

        const syncResult = await syncToSupabase(rawMeeting, { verify: false });
        console.log(`Step A Ingestion Successful for ${syncResult.meetingId}`);

        console.log(`\nSTEP B: Running Explicit Verification Query for ${validated.id}...`);
        const { master, actualCounts } = await verifyMeetingInSupabase(validated.id, syncResult.counts);

        const [bCheck, pCheck, dCheck, aCheck] = await Promise.all([
            supabaseAdmin.from('breakdown_machines').select('id', { count: 'exact', head: true }).eq('meeting_id', validated.id),
            supabaseAdmin.from('meeting_parts').select('id', { count: 'exact', head: true }).eq('meeting_id', validated.id),
            supabaseAdmin.from('meeting_directives').select('id', { count: 'exact', head: true }).eq('meeting_id', validated.id),
            supabaseAdmin.from('meeting_action_items').select('id', { count: 'exact', head: true }).eq('meeting_id', validated.id)
        ]);

        if (bCheck.error || pCheck.error || dCheck.error || aCheck.error) {
            throw new Error(`Step B verification query failed for ${validated.id}`);
        }

        console.log(`  Master Record:  EXISTS (Date: ${master.date}, Holiday: ${master.is_holiday}, NoMeeting: ${master.no_meeting_held}, NotRecorded: ${master.not_recorded})`);
        console.log(`  Breakdowns:     Actual = ${actualCounts.breakdowns} | Expected = ${rawMeeting.breakdowns.length}`);
        console.log(`  Parts:          Actual = ${actualCounts.parts} | Expected = ${rawMeeting.parts.length}`);
        console.log(`  Directives:     Actual = ${actualCounts.directives} | Expected = ${rawMeeting.directives.length}`);
        console.log(`  Action Items:   Actual = ${actualCounts.actionItems} | Expected = ${rawMeeting.actionItems.length}`);
        console.log(`VERIFICATION PASSED for ${validated.id}\n`);

        results.push({
            id: validated.id,
            date: master.date,
            isHoliday: master.is_holiday,
            breakdowns: actualCounts.breakdowns,
            parts: actualCounts.parts,
            directives: actualCounts.directives,
            actionItems: actualCounts.actionItems
        });
    }

    console.log(`================================================================`);
    console.log(`ALL 3 MEETINGS (28-30 NOV 2026) PERSISTED & VERIFIED IN SUPABASE!`);
    console.log(`================================================================`);
    console.table(results);
    return results;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
    runIngestionAndVerification()
        .then(() => process.exit(0))
        .catch((err) => {
            console.error('Ingestion pipeline failed:', err);
            process.exit(1);
        });
}
