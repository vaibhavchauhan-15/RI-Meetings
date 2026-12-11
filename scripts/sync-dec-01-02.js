/**
 * Reach International Operations - Daily Meeting Sync (01 to 02 Dec 2026)
 *
 * Implements strict Reach International standards:
 * - 100% Cloud-Native ingestion (zero static JSON files in src/data/)
 * - Strictly ONE machine per breakdown card
 * - Concise, single-line informative fields across all sections
 * - Accurate English translation and distillation of raw Hindi meeting transcripts & notes
 * - Direct Supabase ingestion with automated verification check (Step A, B, C)
 */

import { fileURLToPath } from 'url';
import { syncToSupabase, verifyMeetingInSupabase, supabaseAdmin } from './sync-supabase.js';
import { validateMeetingData } from '../src/features/meeting-reports/schemas/meetingSchemas.js';

// ============================================================================
// 1. MEETING: 01-12-2026 (Tuesday)
// ============================================================================
export const meeting01Dec = {
    id: "meet-2026-12-01",
    title: "01-12-2026",
    date: "2026-12-01",
    dateFormatted: "01-12-2026",
    focus: "Sanand E-450 extraction and logsheet dispute, Ahmedabad charger pickup, Korba 600S leak and 1200SJP cranking, Guwahati 1200SJP TPI failure, Jammu-Bhatinda 6034 pump move, Bhadrak 150HX plate fix, and Hyderabad battery release.",
    isHoliday: false,
    holidayName: "",
    noMeetingHeld: false,
    notRecorded: false,
    breakdowns: [
        {
            site: "Guwahati Project Site",
            model: "JLG 1200SJP Telescopic Boom Lift",
            serialNumber: "Unit 1200SJP-Guwahati",
            issue: "Defective engine actuator coil causes engine to race continuously without decelerating, failing TPI inspection.",
            action: "Pravesh Yadav logged actuator coil in Google Sheet yesterday and was instructed to log CRM breakdown.",
            logistics: "Workable traction battery temporarily shifted from Unit 1200SJP into Unit 135; replacement coil pending.",
            clarification: "Engine holds high RPM after releasing hydraulic functions; machine grounded following TPI rejection.",
            pendingIssue: "Enter Unit 1200SJP breakdown into CRM immediately and expedite replacement actuator coil.",
            status: "Breakdown — Actuator coil defect failed TPI; battery temporarily shifted to Unit 135."
        },
        {
            site: "Sanand / CG Power Project Site",
            model: "Genie GS-4047 Electric Scissor Lift",
            serialNumber: "Unit 4047-Sanand",
            issue: "Machine standing idle awaiting replacement 4047 battery charger and DLA tool misrouted to Ahmedabad.",
            action: "Jitendra Budhauliya instructed Satendra Kumar and Pardeep Suthar to send an operator to Ahmedabad for pickup.",
            logistics: "Charger, DLA diagnostic tool, and spares sent Saturday under Pardeep's name are held at Manish's Ahmedabad hub.",
            clarification: "Transporter dropped consignment in Ahmedabad instead of Sanand; Pardeep Tomar sharing contact details.",
            pendingIssue: "Collect charger and DLA from Ahmedabad today and fit onto GS-4047 to resume service.",
            status: "Breakdown — Charger and DLA held at Ahmedabad hub; operator pickup dispatched today."
        },
        {
            site: "Sanand / CG Power Project Site",
            model: "Electric Scissor Lift (Hold Guard)",
            serialNumber: "Unit Scissor-HoldGuard-Sanand",
            issue: "Machine grounded awaiting brief client Hydra crane lift to install scissor pothole hold guards.",
            action: "Satendra Kumar and Khemchand coordinating with plant supervisors to arrange Hydra crane window.",
            logistics: "Hold-guard kit already on site; only brief Hydra elevation required to complete installation.",
            clarification: "Repeatedly flagged to Khemchand and Satendra; unit returns to work immediately once guards fit.",
            pendingIssue: "Secure Hydra availability on site, elevate machine briefly, and fit scissor hold guards.",
            status: "Breakdown — Awaiting brief Hydra crane access on site to install hold guards."
        },
        {
            site: "Sanand / Johnson Plant Project Site",
            model: "JLG E-450 Electric Boom Lift",
            serialNumber: "Unit E-450-Sanand",
            issue: "Hydraulic seal leakage and noise halted inside plant; not pulled outside for over a week since seal arrival.",
            action: "Dhruv Sharma ordered Imran Khan to log active breakdown, extract unit via Vinesh, and reconcile logsheets.",
            logistics: "Seal kit dispatched 21 Nov by Pardeep Tomar; technician Dhirendra sustained hot-oil eye injury yesterday.",
            clarification: "Conflicting reports: Imran cited breakdown since 1st/14th Nov while Pardeep Suthar noted brief 10-min runs.",
            pendingIssue: "Pull E-450 outside plant today, complete cylinder seal repair, and collect 1-month logsheet signatures.",
            status: "Breakdown — Seal arrived 21 Nov; awaiting plant extraction and logsheet reconciliation."
        },
        {
            site: "Sanand / Johnson Plant Project Site",
            model: "JCB 4046 Electric Scissor Lift",
            serialNumber: "Unit 4046-Sanand",
            issue: "Overload sensor calibration requires full-height extension outside bay; emergency partial fix will not hold.",
            action: "Jitendra Budhauliya conferred with JCB engineer Anil and directed supervisor slot check to move unit out.",
            logistics: "Full-height calibration requires open overhead clearance outside current indoor plant bay.",
            clarification: "Anil clarified emergency calibration only enables basic egress; full-height load calibration is mandatory.",
            pendingIssue: "Obtain supervisor approval to pull machine out and complete full-height JCB load calibration.",
            status: "Running with Issue — Awaiting outside extraction for full-height OEM overload calibration."
        },
        {
            site: "Korba Project Site",
            model: "JLG 600S Telescopic Boom Lift",
            serialNumber: "0300117731",
            issue: "Hydraulic oil leakage persists after temporary ring adjustment, risking severe repeat leakage under duty.",
            action: "Dhruv Sharma ordered Imran Khan to update CRM ticket for SN 0300117731 while Babu Lal prepares inspection.",
            logistics: "Technician Babu Lal mobilized to Korba to inspect oil seepage and complete hydraulic seal rectification.",
            clarification: "Machine temporarily operating after ring adjustment, but ongoing oil loss requires permanent seal repair.",
            pendingIssue: "Update CRM breakdown record under SN 0300117731 and execute Babu Lal's leak inspection.",
            status: "Running with Issue — Oil leakage persists post ring adjustment; CRM update and Babu Lal check pending."
        },
        {
            site: "Korba Project Site",
            model: "JLG 1200SJP Telescopic Boom Lift",
            serialNumber: "Unit 1200SJP-Korba",
            issue: "Engine taking excessively long starter cranking cycles, indicating underlying fuel injector pump wear.",
            action: "Jitendra Budhauliya deferring injector pump dismantling for 8-10 days until current Korba run concludes.",
            logistics: "Ram Babu Patel travel ticket booked Korba to Bina; pump overhaul deferred to prevent mid-task halt.",
            clarification: "Machine continues running short term; full injector pump overhaul planned after 8-10 day window.",
            pendingIssue: "Monitor cranking behavior over remaining 8-10 days before scheduling injector pump dismantling.",
            status: "Running with Issue — Long starter cranking; injector pump work deferred 8-10 days."
        },
        {
            site: "Jammu Project Site (Next: Bhatinda)",
            model: "Genie Z-60/34 Articulating Boom Lift",
            serialNumber: "6034",
            issue: "Hydraulic pump malfunction requires on-site servicing by Durvesh in Jammu prior to Bhatinda mobilization.",
            action: "Vaibhav Chauhan flagged pump issue; Jitendra Budhauliya confirmed Durvesh will complete Jammu repair first.",
            logistics: "Jammu spare parcel (starter and filters) arriving tomorrow; unit scheduled for Bhatinda transfer day after.",
            clarification: "Machine mobilization to Bhatinda is contingent on Durvesh clearing the hydraulic pump defect in Jammu.",
            pendingIssue: "Have technician Durvesh rectify pump issue in Jammu tomorrow and clear Bhatinda dispatch.",
            status: "Under Maintenance — Pump repair by Durvesh in Jammu pending before Bhatinda transfer."
        },
        {
            site: "Haldia / East Region (Metal Craft)",
            model: "Cross-Rental Boom Lift",
            serialNumber: "Unit MetalCraft-CR",
            issue: "Tower boom cylinder dismantled on Day 3 of cross-rental overhaul with extensive pending work remaining.",
            action: "Vinod Pal executing repairs on site while Jitendra Budhauliya pushed for same-day job completion.",
            logistics: "Vendor providing spares only and declined mechanic support, authorizing Reach to repair and bill costs.",
            clarification: "All Reach technician labor and repair expenses on Metal Craft unit are chargeable back to vendor.",
            pendingIssue: "Complete pending mechanical repairs post tower boom cylinder work and submit billable report.",
            status: "Under Repair — Day 3 on site; tower boom cylinder opened and vendor-billable work active."
        },
        {
            site: "Bhadrak Project Site",
            model: "JLG 1500SJ (150HX) Boom Lift",
            serialNumber: "Unit 150HX-Bhadrak",
            issue: "Client safety officer flagged 5 points (2-3 closed) and rejected misprinted serial plate showing lbs instead of kg.",
            action: "Vinod Pal forwarding plate error details to Pardeep Tomar and Imran Khan to issue corrected plate today.",
            logistics: "Safety officer inspection underway on site; revised 150HX serial plate under urgent fabrication.",
            clarification: "Plate mistakenly printed 'lbs' instead of 'kg', distorting weight rating; Dhruv ordered mistake audit.",
            pendingIssue: "Deliver corrected kg serial plate today and close remaining safety inspection points with client.",
            status: "Safety Hold — 2-3 safety points closed; awaiting corrected kg/lbs serial plate."
        },
        {
            site: "Patna Project Site",
            model: "MHE Forklift / Telehandler #510",
            serialNumber: "Unit 510-Patna",
            issue: "Machine seal warranty claim pending with TVH alongside overdue revised annual Toyota AMC quotation.",
            action: "Dhruv Sharma ordered Shiv Uniyal and Hari to coordinate with Sushil Mishra for revised AMC quote by lunch.",
            logistics: "Prior AMC rate (Rs 20,000-25,000) shared with Mishra; written yearly revised quote overdue.",
            clarification: "Management rebuked avoidable delays on AMC closure and directed proactive daily follow-up.",
            pendingIssue: "Process TVH seal warranty claim and deliver revised yearly Toyota AMC quote by lunch today.",
            status: "Awaiting Commercials — Seal warranty and revised Toyota AMC quote escalated for lunch deadline."
        },
        {
            site: "Hyderabad Project Site",
            model: "Electric Access Platform",
            serialNumber: "Unit Hyderabad-Battery",
            issue: "Machine grounded in breakdown awaiting traction batteries held by Surya Battery over pending September invoice.",
            action: "Dhruv Sharma requested Surya's phone number from Shiv Uniyal to call directly and force battery packing.",
            logistics: "Partial payment cleared yesterday, but Surya refuses to release batteries until September bill settles.",
            clarification: "Hyderabad unit downtime directly tied to September billing hold with Surya Battery.",
            pendingIssue: "Dhruv Sharma to contact Surya directly today to authorize immediate battery packing and dispatch.",
            status: "Breakdown — Grounded awaiting battery release held by Surya over September invoice."
        }
    ],
    parts: [
        {
            part: "GS-4047 Battery Charger & DLA Diagnostic Tool",
            context: "Sanand CG Power (Unit 4047)",
            statusNextSteps: "Misrouted Saturday to Manish's Ahmedabad hub; operator dispatched today for immediate pickup."
        },
        {
            part: "Starter Motor, Filters & 150-kg Battery Parcel",
            context: "Jammu Site / Next: Bhatinda (Pardeep Tomar)",
            statusNextSteps: "Dispatched from central stores today; arriving tomorrow ahead of Bhatinda shift day after."
        },
        {
            part: "Battery Payment File #1942 (Rs 10,900 / 10,978)",
            context: "Guwahati / Kaushal Accounts (Pravesh Yadav)",
            statusNextSteps: "File #1942 sent to Jitendra for approval; Rs 7,440 and Jammu fuel payment checks also pending."
        },
        {
            part: "JLG 150HX Corrected Serial Plate",
            context: "Bhadrak Project Site (Unit 150HX)",
            statusNextSteps: "Original plate misprinted 'lbs' for 'kg'; Vinod Pal sending specs to Pardeep & Imran for correction today."
        },
        {
            part: "S-65 Hydraulic Manifold (Bombay vs China)",
            context: "Kharkhoda Site / Fleet Spares (Shiv Uniyal)",
            statusNextSteps: "Shiv submitting Bombay vs China price comparison today; repaired manifold keeping Kharkhoda running."
        },
        {
            part: "Master Cylinders (2 Units) & Battery Serial Check",
            context: "Mundra Project Site (Pardeep Tomar & Sanjeev Gupta)",
            statusNextSteps: "Pardeep posted machine serial in Parts group to confirm owner and requested Sanjeev Gupta's number."
        },
        {
            part: "Two New LTMG Machines Servicing & CRM Onboarding",
            context: "Jamnagar Reliance Site (Vaibhav Chauhan)",
            statusNextSteps: "Two new LTMG units missing from CRM with first servicing pending; following up with Sushil Mishra & Kishan."
        },
        {
            part: "Toyota Forklift Annual AMC Revised Quotation",
            context: "Patna / MHE Fleet (Shiv Uniyal & Sushil Mishra)",
            statusNextSteps: "Old Rs 20,000-25,000 reference sent; revised yearly AMC quote mandated by lunch with Hari tracking."
        }
    ],
    directives: [
        {
            title: "CRM Complaint Logging & Full-Month Logsheet Discipline",
            points: [
                "Log every active defect in CRM immediately (Guwahati 1200SJP and Korba 600S SN 0300117731) instead of relying solely on Google Sheets.",
                "Obtain signed client logsheets covering the full month (1st to 30th) and never allow machines to sit unverified without client sign-off."
            ]
        },
        {
            title: "Vendor Quotation Speed & Procurement Accountability",
            points: [
                "Eliminate multi-day delays on vendor quotes (Toyota AMC and S-65 manifold) by setting hard same-day lunch deadlines and daily diary tracking.",
                "Proactively coordinate with travelling senior staff (Sushil Mishra) and clear payment files promptly so dispatches never stall."
            ]
        },
        {
            title: "Technical Quality Control & Plant Extraction Protocol",
            points: [
                "Audit fabricated identification plates before dispatch to prevent kg/lbs unit errors that trigger safety rejections on site.",
                "Extract defective units (E-450 and JCB 4046) cleanly outside plants for proper seal work and full-height calibration rather than partial workarounds."
            ]
        }
    ],
    actionItems: [
        {
            person: "Jitendra Budhauliya",
            task: "Approve battery payment file #1942, verify Jammu fuel payment with Kaushal, track 6034 Jammu-to-Bhatinda move, and audit Sanand 5-ton load issue."
        },
        {
            person: "Satendra Kumar",
            task: "Dispatch an operator/technician to Ahmedabad today to collect GS-4047 charger, battery, and DLA, and arrange Hydra crane for hold guards."
        },
        {
            person: "Pardeep Tomar",
            task: "Dispatch Jammu starter, filters, and 150-kg battery shipment today, share Ahmedabad contact for 4047 pickup, and issue corrected 150HX plate."
        },
        {
            person: "Imran Khan",
            task: "Log E-450 as active breakdown, move outside via Vinesh for seal repair, obtain 1-month logsheet signatures, and update 600S (0300117731) in CRM."
        },
        {
            person: "Pravesh Yadav",
            task: "Enter Guwahati 1200SJP actuator coil breakdown in CRM immediately and follow up with Kaushal on battery payment clearance."
        },
        {
            person: "Vinod Pal",
            task: "Complete Metal Craft cross-rental boom lift overhaul today, close Bhadrak 150HX safety points, and send plate specs to Pardeep Tomar."
        },
        {
            person: "Shiv Uniyal",
            task: "Deliver revised yearly Toyota AMC quote with Sushil Mishra by lunch, submit S-65 manifold Bombay vs China comparison, and send Surya contact to Dhruv."
        },
        {
            person: "Dhruv Sharma",
            task: "Call Surya Battery directly today to release pending Hyderabad battery shipment and finalize S-65 manifold supplier selection."
        },
        {
            person: "Sushil Mishra",
            task: "Coordinate first servicing and CRM onboarding for 2 new LTMG machines at Jamnagar Reliance and finalize Patna 510 warranty and AMC quote."
        },
        {
            person: "Vaibhav Chauhan",
            task: "Track Jamnagar LTMG CRM registration and coordinate Deepak Jangra (Bangalore-Kochi) and Ram Babu Patel (Korba-Bina) travel bookings."
        }
    ]
};

// ============================================================================
// 2. MEETING: 02-12-2026 (Wednesday)
// ============================================================================
export const meeting02Dec = {
    id: "meet-2026-12-02",
    title: "02-12-2026",
    date: "2026-12-02",
    dateFormatted: "02-12-2026",
    focus: "Sanand E-450 extraction and reporting accountability, SX-125 D2908 and CG Power breakdowns, Haldia 800 hoses and Assam analyzer recovery, Mundra 45ft battery delivery and 4390/5390 swap, Jammu S-125 voltage drop and 12409 oil consumption, and Bhiwadi MHE leave coverage.",
    isHoliday: false,
    holidayName: "",
    noMeetingHeld: false,
    notRecorded: false,
    breakdowns: [
        {
            site: "Sandila Project Site",
            model: "Electric Access Platform (Sandila)",
            serialNumber: "Unit Sandila-Battery",
            issue: "Traction battery failed and removed from site; client objecting to temporary diesel replacement machine.",
            action: "Jitendra Budhauliya verifying yesterday's battery payment clearance and checking diesel backup leakage status.",
            logistics: "Battery payment reportedly processed yesterday; diesel machine deployed temporarily pending battery arrival.",
            clarification: "Praveen Kumar reported client prohibition on diesel operation inside plant, creating urgent battery priority.",
            pendingIssue: "Confirm payment release today and expedite replacement battery delivery to retire diesel backup.",
            status: "Breakdown — Battery removed; temporary diesel backup operating despite client objection."
        },
        {
            site: "Sanand / Johnson Plant Project Site",
            model: "JLG E-450 Electric Boom Lift",
            serialNumber: "Unit E-450-Sanand",
            issue: "Machine finally pulled outside plant after month-long indoor hold; hydraulic cylinder seal repair pending.",
            action: "Banarasi Yadav and service team scheduled to fit cylinder seal outside plant even on Sunday if required.",
            logistics: "Cylinder seal dispatched 21 Nov (3-day transit); pathway obstructions cleared today to move unit out.",
            clarification: "Heated accountability dispute over 1-month missing logsheet signatures (only 10 days signed) and delayed CRM logging.",
            pendingIssue: "Complete outside cylinder seal replacement immediately and reconcile missing client logsheet signatures.",
            status: "Under Repair — Moved outside plant today; seal replacement and logsheet audit pending."
        },
        {
            site: "Sanand Project Site",
            model: "Genie SX-125 Telescopic Boom Lift",
            serialNumber: "D2908",
            issue: "Repeat morning battery failure after brief restart two days ago; machine down and missing from CRM.",
            action: "Jitendra Budhauliya instructed Imran Khan to submit battery date for warranty verification or replacement.",
            logistics: "Replacement battery contingent on manufacturing date check; asset onboarding and job card required in CRM.",
            clarification: "Dheeraj flagged missing CRM record this morning; Dhruv Sharma ordered immediate CRM verification.",
            pendingIssue: "Register SX-125 (SN D2908) in CRM, check battery warranty age, and install replacement if expired.",
            status: "Breakdown — Morning battery failure; absent from CRM and awaiting battery date check."
        },
        {
            site: "Sanand / CG Power Project Site",
            model: "Genie GS-4047 Electric Scissor Lift",
            serialNumber: "C14047",
            issue: "Machine grounded with failed battery charger while replacement charger and control unit await Ahmedabad pickup.",
            action: "Khemchand confirmed Satendra dispatched to Ahmedabad today to collect replacement charger and control box.",
            logistics: "Replacement charger and control unit awaiting retrieval from Ahmedabad transport hub since Saturday.",
            clarification: "Confirmed as one of two active breakdowns at CG Power alongside hold-guard scissor lift.",
            pendingIssue: "Retrieve charger from Ahmedabad today, install on C14047, and restore unit to service.",
            status: "Breakdown — Awaiting charger pickup from Ahmedabad by Satendra today."
        },
        {
            site: "Sanand / CG Power Project Site",
            model: "JCB 2040 Electric Scissor Lift",
            serialNumber: "Unit 2040-CGPower",
            issue: "Machine idle for 13 days awaiting 5-minute client Hydra crane lift and permit to fit scissor hold guards.",
            action: "Khemchand following up daily at lunch for Hydra window while Dhruv Sharma confirmed zero service fault.",
            logistics: "Hold-guard kit on site; client unable to free Hydra or obtain safety permit before shift end.",
            clarification: "Client safety officer prohibits lifting without formal permit; lunch-hour Hydra access requested again today.",
            pendingIssue: "Secure 5-minute client Hydra crane and safety permit at lunch to install scissor hold guards.",
            status: "Breakdown — Down 13 days solely due to client Hydra crane and permit delay."
        },
        {
            site: "Sanand / CG Power Project Site",
            model: "JLG 800 Series Boom Lift",
            serialNumber: "Unit 800-CGPower",
            issue: "Battery health defect reported on site requiring voltage and charging check.",
            action: "Jitendra Budhauliya directed Khemchand to inspect battery condition today and confirm status update.",
            logistics: "On-site battery load and terminal inspection assigned to Khemchand.",
            clarification: "Flagged separately from the two main CG Power breakdowns (C14047 and 2040).",
            pendingIssue: "Verify battery voltage today and report whether battery replacement is required.",
            status: "Running with Issue — Battery issue flagged by Khemchand; inspection pending today."
        },
        {
            site: "Sanand / Fleet Site",
            model: "Boom Lift #150",
            serialNumber: "Unit 150-Start",
            issue: "Morning engine starting failure persisting despite new battery installed 1-2 months ago.",
            action: "Dhruv Sharma directed Pardeep Tomar to inspect the machine and verify battery condition.",
            logistics: "On-site electrical and battery load check scheduled by Pardeep Tomar.",
            clarification: "Vinay Singh noted unit broke down two days ago after previous inspection by Pardeep.",
            pendingIssue: "Re-test battery voltage and starting circuit to resolve morning starting delay.",
            status: "Breakdown — Recurring morning starting defect despite recent battery; Pardeep re-checking."
        },
        {
            site: "Haldia Project Site",
            model: "JLG 800AJ Telescopic Boom Lift",
            serialNumber: "405103000 / 5827",
            issue: "Cable drag chain tray arrived, but 2 jammed hydraulic hoses and pending operator gate pass stall fitment.",
            action: "Banarasi Yadav opening and fabricating 2 stuck hoses with Vinod and Rohit finishing other jobs today.",
            logistics: "3 hoses already removed; 2 remain jammed inside boom; temporary backup stopped 30 Nov on expired gate pass.",
            clarification: "Complaint logged in CRM; Haldia Unit 125 maintenance queued immediately after 800 tray installation.",
            pendingIssue: "Extract and fabricate 2 jammed hoses, clear operator gate pass, install cable tray, and attend Unit 125.",
            status: "Breakdown — Tray on site; 2 jammed hoses and operator gate pass delaying installation."
        },
        {
            site: "Durgapur Project Site",
            model: "Boom Lift (Durgapur Mobilized)",
            serialNumber: "Unit Durgapur-Boom",
            issue: "Platform boom failed to lower during night site inspection on one of three recently deployed units.",
            action: "Banarasi Yadav confirmed technician Anil returned to plant this morning after failing to enter overnight.",
            logistics: "Technician Anil temporarily diverted from Haldia to Durgapur to attend boom lowering failure.",
            clarification: "Three machines recently mobilized to Durgapur; overnight entry blockade delayed initial check.",
            pendingIssue: "Technician Anil to diagnose boom descent lockout today and resume Haldia cable tray schedule.",
            status: "Breakdown — Boom failed to lower; technician Anil re-attending this morning."
        },
        {
            site: "Mahipalpur Project Site",
            model: "JLG 660SJ Telescopic Boom Lift",
            serialNumber: "78996",
            issue: "Machine emitting heavy exhaust smoke since yesterday; shut down by Umesh Kumar to protect engine.",
            action: "Dhruv Sharma ordered Vaibhav Chauhan to close stale Govind Kumar hub-motor ticket and log new smoke ticket.",
            logistics: "Video shared in group; technician Babu Lal mobilized as backup while Dadu is on 1-week leave.",
            clarification: "Previous CRM ticket remained open under Govind Kumar because he was unfamiliar with CRM closure steps.",
            pendingIssue: "Close old CRM ticket, train Govind Kumar on CRM workflow, and inspect engine smoke cause.",
            status: "Breakdown — Halted over heavy smoke; CRM ticket re-opening and Babu Lal assigned."
        },
        {
            site: "Site 143 (Noida)",
            model: "Electric Scissor Lift",
            serialNumber: "Unit 143-Battery",
            issue: "One traction battery failing on 14th-15th floor while building service lift is out of order.",
            action: "Umesh Kumar requested battery dispatch; Dhruv Sharma ordered live conference call to align helper support.",
            logistics: "Video shared yesterday; replacement battery and tools must be carried manually up 14-15 flights of stairs.",
            clarification: "Escalation over helper Pushpender refusing stair carry; Dhruv rebuked passive reporting instead of live calls.",
            pendingIssue: "Dispatch replacement battery to Site 143 and arrange helper support for stair transport.",
            status: "Breakdown — Battery draining on 14th/15th floor; battery dispatch and stair-carry support pending."
        },
        {
            site: "Noida Project Site",
            model: "Genie GS-1930/1932 Electric Scissor Lift",
            serialNumber: "10832",
            issue: "One traction battery dropping charge rapidly, requiring load testing and age verification.",
            action: "Umesh Kumar logged ticket in CRM and assigned battery inspection to technician Lochan.",
            logistics: "Battery date sticker missing on casing; video shared in group and directly with Jitendra.",
            clarification: "Older fleet unit; battery age unknown prior to determining replacement eligibility.",
            pendingIssue: "Technician Lochan to load-test battery bank and confirm replacement requirement.",
            status: "Breakdown — One battery dropping charge; assigned to Lochan with video shared."
        },
        {
            site: "Noida Project Site",
            model: "Genie GS-1930/1932 Electric Scissor Lift",
            serialNumber: "27206",
            issue: "Electrical power supply fault interrupting machine operation and platform controls.",
            action: "Umesh Kumar logged breakdown complaint in CRM yesterday and handed task to technician Lochan.",
            logistics: "Technician Lochan mobilized with multimeter and electrical spares.",
            clarification: "Tracked in CRM separately from Noida SN 10832 battery issue.",
            pendingIssue: "Technician Lochan to trace power supply interruption and restore machine operation.",
            status: "Breakdown — Power supply fault logged in CRM; assigned to Lochan."
        },
        {
            site: "Jammu Airport Project Site",
            model: "Genie S-125 Telescopic Boom Lift",
            serialNumber: "2707",
            issue: "Fails to restart from upper basket once switched off due to voltage drop across spliced drag-chain cable.",
            action: "Praveen Kumar identified cable voltage drop (starts via bottom emergency reset) and checking cable stock/price.",
            logistics: "Drag-chain cable previously repaired in 2-3 spots and platform card replaced; spare lower card also checked.",
            clarification: "Client rejected elevated bay deployment and issued off-hire warning after operator Dharmender refused risk.",
            pendingIssue: "Praveen Kumar to check replacement cable price/stock, verify lower card, and revisit Jammu for permanent fix.",
            status: "Breakdown — Upper restart fails via cable voltage drop; cable stock check and revisit planned."
        },
        {
            site: "Jammu Project Site",
            model: "Genie S-125 / Access Platform",
            serialNumber: "12409",
            issue: "Excessive engine oil consumption developed after machine was operated through standing water.",
            action: "Operations team reviewed prior repair history noting engine overhaul was performed roughly one year ago.",
            logistics: "Internal engine inspection and oil consumption check scheduled following water exposure.",
            clarification: "Prior engine repair completed approximately one year earlier before recent water ingress incident.",
            pendingIssue: "Inspect engine rings, seals, and lubrication system to determine corrective repair scope.",
            status: "Running with Issue — High engine oil consumption after running in water; engine check pending."
        },
        {
            site: "Mundra Project Site",
            model: "JLG 800AJ Telescopic Boom Lift",
            serialNumber: "Unit 800AJ-Mundra",
            issue: "Daily cold-morning engine starting failure; unit starts normally when boosted with external jumper battery.",
            action: "Jitendra Budhauliya instructed Sandip to test installed battery ampere rating against cranking load.",
            logistics: "On-site ampere capacity check ordered before procuring higher-rating winter replacement battery.",
            clarification: "Chunnilal Patel confirmed machine cranks immediately using higher-amp spare battery.",
            pendingIssue: "Sandip to check installed battery ampere capacity and swap under-rated unit if needed.",
            status: "Running with Issue — Morning cold-start trouble; Sandip verifying battery ampere rating."
        },
        {
            site: "Mundra Project Site",
            model: "Zoomlion Z-34/22N Articulating Boom Lift",
            serialNumber: "Unit Z-34-Mundra",
            issue: "Machine remains grounded in active Mundra breakdown list due to defective electronic control card.",
            action: "Jitendra Budhauliya and Umesh Kumar logged Unit Z-34 during comprehensive Mundra breakdown count.",
            logistics: "Replacement/repaired electronic control card awaited for fitment.",
            clarification: "Counted among active Mundra breakdowns alongside JCB 45ft, 2256228, Genie 4047, and JCB 4046.",
            pendingIssue: "Install verified control card and clear boom functions on site.",
            status: "Breakdown — Defective electronic control card; awaiting replacement installation."
        },
        {
            site: "Mundra Project Site",
            model: "JCB 45ft Electric Boom Lift",
            serialNumber: "Unit 45ft-Mundra",
            issue: "Machine awaiting battery fitment; Mumbai consignment arrived in Mundra today amid client fleet off-hire threat.",
            action: "Chunnilal Patel travelling in company vehicle to collect batteries from Mundra hub by lunch today.",
            logistics: "Mumbai transport parcel arrived at Mundra; personal pickup saves Rs 1,600-1,800 carrier surcharge.",
            clarification: "Client threatening to demobilize entire site fleet after 3-4 days of downtime unless restored immediately.",
            pendingIssue: "Collect batteries by lunch today, install on 45ft boom lift, and prevent client off-hire.",
            status: "Awaiting Installation — Batteries reached Mundra; Chunnilal picking up by lunch."
        },
        {
            site: "Mundra Project Site",
            model: "Boom / Access Platform",
            serialNumber: "2256228",
            issue: "Active hydraulic oil leakage logged in CRM keeping machine in Mundra breakdown tally.",
            action: "Vaibhav Chauhan confirmed SN 2256228 active in CRM during Mundra breakdown verification.",
            logistics: "Site hydraulic hose and seal leak inspection assigned to Mundra mechanic team.",
            clarification: "Registered in CRM; awaiting hydraulic seal/fitting rectification on site.",
            pendingIssue: "Trace hydraulic leak point on SN 2256228 and replace damaged seal or hose.",
            status: "Breakdown — Active oil leakage logged in CRM under SN 2256228."
        },
        {
            site: "Mundra Project Site",
            model: "Genie GS-4047 Electric Scissor Lift",
            serialNumber: "25812 / 258212",
            issue: "Wiring harness fault started yesterday at 7:30 PM, stopping platform elevation above 15 feet from ground.",
            action: "Umesh Kumar and Chunnilal Patel reported harness defect and flagged missing CRM entry to Vaibhav.",
            logistics: "Wiring harness inspection and upper/lower control continuity test scheduled on site.",
            clarification: "Machine rises smoothly up to 15 feet before losing up/down control; unit not visible in CRM.",
            pendingIssue: "Add GS-4047 to CRM, repair defective wiring harness, and verify full elevation.",
            status: "Breakdown — Harness fault limits elevation to 15 ft; absent from CRM."
        },
        {
            site: "Mundra Project Site",
            model: "JCB 4046 Electric Scissor Lift",
            serialNumber: "302997",
            issue: "Second cross-rent/SBR unit grounded with two dead traction batteries and absent from Reach CRM.",
            action: "Dhruv Sharma directed Dinesh to check owner/warranty status immediately and email vendor for batteries.",
            logistics: "Two replacement traction batteries required; SBR cross-rent vendor responsible for battery supply.",
            clarification: "Chunnilal confirmed SN 302997 is the second JCB 4046 unit distinct from Ashapura SN 3082997.",
            pendingIssue: "Dinesh to verify ownership/warranty and send immediate email to vendor for 2 batteries.",
            status: "Breakdown — Two dead batteries on 2nd SBR cross-rent unit; vendor email pending."
        },
        {
            site: "Mundra Project Site (CS/ACS)",
            model: "Genie GS-4390 Cross-Rental Lift",
            serialNumber: "4390",
            issue: "Chronic breakdown issues draining site technician bandwidth daily; client demanding reliable machine.",
            action: "Umesh Kumar and Dhruv Sharma decided to park/release 4390 and deploy own 5390 freeing from ITD on 5 Dec.",
            logistics: "Reach-owned 5390 releases from ITD site in 2-3 days (5 Dec) for direct client replacement.",
            clarification: "Client site has 15-20 days of active work remaining; swap stops daily manpower loss.",
            pendingIssue: "Coordinate ITD release with Vinay, mobilize own 5390 on 5 Dec, and park cross-rent 4390.",
            status: "Swap Scheduled — Troubling cross-rent 4390 to be replaced by Reach 5390 on 5 Dec."
        },
        {
            site: "Jaipur Airport Project Site",
            model: "Boom / Access Platform",
            serialNumber: "Unit Jaipur-Cylinder",
            issue: "Hydraulic cylinder seal leakage reported last night inside high-security airport perimeter.",
            action: "Umesh Kumar mobilizing specialized hydraulic technician immediately to repack leaking cylinder seal.",
            logistics: "Urgent technician dispatch underway to prevent airport safety penalties over oil spills.",
            clarification: "Airport operations strictly penalize visible oil leaks or uncertified boom interventions.",
            pendingIssue: "Deploy hydraulic technician urgently to replace cylinder seal and clear airport safety compliance.",
            status: "Breakdown — Cylinder seal leak since last night; urgent airport repair dispatched."
        },
        {
            site: "Bhiwadi Project Site (MHE)",
            model: "Forklift / MHE #505",
            serialNumber: "Unit 505-Bhiwadi",
            issue: "Weak one-side braking recurred just one day after bearing replacement, stalling unit without helper support.",
            action: "Shiv Uniyal scheduling Arun post-Flipkart and setting 10-min conference call with Ajit Tiwari and Mishra.",
            logistics: "Single mechanic unable to service heavy brakes alone; second technician on leave post earlier bike accident.",
            clarification: "Toyota assignments (Praveen & Mukesh) take priority before Hyundai; Arun & Nitin currently at Flipkart.",
            pendingIssue: "Hold 10-min diagnostic call with Ajit Tiwari and deploy Arun with helper after Flipkart completion.",
            status: "Breakdown — Weak brakes post bearing repair; helper and Ajit Tiwari review pending."
        },
        {
            site: "Bhiwadi Project Site (MHE)",
            model: "Hyundai 5-Ton Forklift #510",
            serialNumber: "Unit 510-Bhiwadi",
            issue: "Equipment remains standing down alongside #505 amidst severe MHE technician leave shortage.",
            action: "Sushil Mishra confirmed #510 idle while Shiv Uniyal sequences Arun's post-Flipkart deployment.",
            logistics: "Bandwidth compressed by Amit (15-day wedding leave), Anoop (on leave), and 1-month Patna coverage.",
            clarification: "Transloader breakdown at Bhiwadi is resolved; #505 and #510 remain the two active Bhiwadi breakdowns.",
            pendingIssue: "Clear Flipkart card repair today and mobilize MHE technicians to resolve #510 and #505.",
            status: "Breakdown — Standing idle at Bhiwadi; awaiting MHE technician reallocation."
        },
        {
            site: "Flipkart Project Site (MHE)",
            model: "MHE Access / Forklift Unit",
            serialNumber: "Unit Flipkart-Card",
            issue: "Electronic card failure active for over a week/month, triggering severe client escalation.",
            action: "Shiv Uniyal deployed technicians Arun and Nitin to Flipkart today to close the escalated card repair.",
            logistics: "Arun and Nitin executing card repair on site; Bhiwadi MHE support queued sequentially next.",
            clarification: "Highest immediate MHE priority today before shifting Arun to Toyota and Bhiwadi Hyundai units.",
            pendingIssue: "Complete electronic card rectification at Flipkart today to unlock Arun for Bhiwadi.",
            status: "Under Repair — Arun and Nitin attending escalated card breakdown on site today."
        }
    ],
    parts: [
        {
            part: "GS-4047 Replacement Charger & Control Box",
            context: "Sanand CG Power (C14047)",
            statusNextSteps: "Satendra dispatched to Ahmedabad hub today to retrieve charger and control spares for immediate fitment."
        },
        {
            part: "800AJ Boom Cable Drag Chain Tray & 2 Hydraulic Hoses",
            context: "Haldia Project Site (405103000 / 5827)",
            statusNextSteps: "Tray arrived on site; 3 hoses out, 2 jammed hoses awaiting extraction, fabrication, and gate pass."
        },
        {
            part: "Genie Diagnostic Analyzer Tool",
            context: "Haldia Site / Assam Transfer",
            statusNextSteps: "Currently held with Vinod Yadav at Assam site; Jitendra calling Vinod to return analyzer immediately."
        },
        {
            part: "45ft Boom Lift Traction Battery Bank",
            context: "Mundra Project Site (45ft Boom)",
            statusNextSteps: "Mumbai consignment reached Mundra; Chunnilal collecting personally by lunch to save Rs 1,600-1,800 transit fee."
        },
        {
            part: "S-125 Replacement Drag-Chain Cable & Lower Control Card",
            context: "Jammu Airport (Unit 2707)",
            statusNextSteps: "Praveen checking replacement cable stock/price and available lower card ahead of Jammu site re-check."
        },
        {
            part: "JCB Cross-Rent Batteries (4046 SN 302997 / 4047 / 4550)",
            context: "Mundra & Cross-Rent Fleet (Dinesh)",
            statusNextSteps: "Dinesh verifying 3G8/warranty coverage and emailing vendor for 2 dead batteries on 4046 (302997) and sister units."
        },
        {
            part: "Mundra Hydraulic Oil Stock & Maruti Replacement Battery",
            context: "Mundra Fleet & Maruti Site (Chunnilal / Praveen)",
            statusNextSteps: "Chunnilal flagged hydraulic oil need across Mundra units; Praveen confirmed 1 Maruti battery ordered per Ravi."
        },
        {
            part: "Hyderabad Traction Battery Shipment",
            context: "Hyderabad Project Site (Shiv Uniyal)",
            statusNextSteps: "Battery currently in supplier production pipeline; Shiv Uniyal following up tomorrow on dispatch schedule."
        },
        {
            part: "150HX Corrected Serial Plate (Welded Spec)",
            context: "Bhadrak Project Site (Imran Khan & Praveen)",
            statusNextSteps: "Safety officer requested new welded plate specification; Imran and Praveen coordinating combined dispatch today."
        }
    ],
    directives: [
        {
            title: "Daily CRM Auditing, Asset Onboarding & Ticket Closure",
            points: [
                "Operations leads (Vaibhav) must check active breakdown status in CRM daily rather than relying on informal WhatsApp group messages.",
                "Onboard missing assets immediately (SX-125 D2908 and Mundra GS-4047), close stale tickets (78996 and Lakhimpur via Sudesh Pal), and train Govind Kumar on CRM closure."
            ]
        },
        {
            title: "Logsheet Reconciliation & Real-Time Conference Escalation",
            points: [
                "Reconcile full-month client logsheet signatures actively; letting a machine sit inside a plant for a month with only 10 signed days is unacceptable.",
                "Resolve site helper disputes (Site 143) immediately via live conference calls with supervisors instead of reporting complaints passively later."
            ]
        },
        {
            title: "Planned Leave Governance & Regional MHE Rotation",
            points: [
                "Enforce strict approval discipline on extended leaves (15-day unplanned leave by Amit alongside Anoop's absence and 1-month Patna deployment).",
                "Sequence MHE technicians strictly by priority: clear Flipkart today, assign Toyota jobs to Praveen/Mukesh, then deploy Arun to Bhiwadi #505/#510."
            ]
        },
        {
            title: "Guwahati Maintenance Benchmark & Operator Discipline",
            points: [
                "Replicate Pravesh Yadav's hands-on care managing 60-62 machines solo in Guwahati with near-zero breakdowns across Sanand and Mundra.",
                "Enforce operator cleaning and inspection habits across Gujarat sites, recognizing that 70% of breakdowns stem from operator negligence."
            ]
        }
    ],
    actionItems: [
        {
            person: "Chunnilal Patel",
            task: "Collect arrived 45ft batteries from Mundra transport hub by lunch, source hydraulic oil for Mundra fleet, and plan 4390-to-5390 swap on 5 Dec."
        },
        {
            person: "Praveen Kumar",
            task: "Check Jammu S-125 (2707) drag-chain cable price/stock and spare lower card, revisit Jammu for voltage-drop fix, and bundle 150HX plate dispatch."
        },
        {
            person: "Banarasi Yadav",
            task: "Extract and fabricate 2 jammed hoses on Haldia 800, clear operator gate pass, install cable tray, and shift focus to Haldia 125 next."
        },
        {
            person: "Imran Khan",
            task: "Complete Sanand E-450 cylinder seal outside plant, recover pending 10-12 days of logsheet signatures, send SX-125 D2908 battery date, and dispatch 150HX plate."
        },
        {
            person: "Khemchand",
            task: "Secure lunch-hour Hydra crane and permit for CG Power 2040 hold guards, fit C14047 charger post-pickup, and verify JLG 800 battery."
        },
        {
            person: "Umesh Kumar",
            task: "Arrange stair-carry helper support for Site 143 battery, dispatch hydraulic mechanic to Jaipur Airport leak, track Lochan on Noida 10832/27206, and coordinate 4390 swap."
        },
        {
            person: "Vaibhav Chauhan",
            task: "Verify CRM daily, close stale Mahipalpur 78996 ticket and train Govind Kumar, add missing SX-125 D2908, and trigger Sudesh Pal to close Lakhimpur."
        },
        {
            person: "Dinesh",
            task: "Verify warranty and vendor ownership for cross-rent JCB 4046 (SN 302997), 4047, and 4550 batteries and send immediate vendor claim emails."
        },
        {
            person: "Shiv Uniyal",
            task: "Close Flipkart card repair with Arun/Nitin today, deploy Arun to Bhiwadi #505/#510, host 10-min Ajit Tiwari brake call, and check Hyderabad battery production."
        },
        {
            person: "Sushil Mishra",
            task: "Join 10-min diagnostic call with Ajit Tiwari on Bhiwadi #505 brakes, coordinate Bhiwadi #510 repair, and escalate 2-month pending Salim LTMG payment."
        },
        {
            person: "Jitendra Budhauliya",
            task: "Verify Sandila battery payment clearance, recall Genie analyzer from Vinod Yadav in Assam, monitor Babu Lal's dispatch, and manage Dadu's 1-week leave cover."
        },
        {
            person: "Sandip",
            task: "Check Mundra 800AJ battery ampere capacity for morning starts and support active Mundra hydraulic leak repairs (2256228 and Z-34)."
        },
        {
            person: "Pardeep Tomar",
            task: "Inspect Unit 150 morning starting battery condition as directed by Dhruv Sharma."
        }
    ]
};

const meetingsDec01To02 = [meeting01Dec, meeting02Dec];
export default meetingsDec01To02;

// ============================================================================
// Execution & Verification Runner (Step A + Step B)
// ============================================================================
export async function runIngestionAndVerification() {
    console.log(`================================================================`);
    console.log(`INGESTING & VERIFYING DAILY MEETINGS: 01 TO 02 DEC 2026`);
    console.log(`================================================================\n`);

    const results = [];

    for (const rawMeeting of meetingsDec01To02) {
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
    console.log(`ALL 2 MEETINGS (01-02 DEC 2026) PERSISTED & VERIFIED IN SUPABASE!`);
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
