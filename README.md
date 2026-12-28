# car
Car

Proceed
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.style import WD_STYLE_TYPE
from pathlib import Path

out = Path("/mnt/data")
out.mkdir(exist_ok=True)

def shade(cell, fill="EAF0F6"):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:fill'), fill)
    tcPr.append(shd)

def setup(doc, title, subtitle):
    sec = doc.sections[0]
    sec.top_margin = Inches(.7); sec.bottom_margin = Inches(.7)
    sec.left_margin = Inches(.8); sec.right_margin = Inches(.8)
    styles = doc.styles
    styles['Normal'].font.name = 'Aptos'
    styles['Normal'].font.size = Pt(9.5)
    styles['Normal'].paragraph_format.space_after = Pt(5)
    for s, size, color in [('Title', 25, '17324D'), ('Heading 1', 16, '17324D'), ('Heading 2', 12, '245B83'), ('Heading 3', 10, '245B83')]:
        styles[s].font.name = 'Aptos Display'
        styles[s].font.size = Pt(size)
        styles[s].font.bold = True
        styles[s].font.color.rgb = RGBColor.from_string(color)
    p=doc.add_paragraph()
    p.alignment=WD_ALIGN_PARAGRAPH.CENTER
    r=p.add_run(title); r.bold=True; r.font.size=Pt(25); r.font.color.rgb=RGBColor(23,50,77)
    p=doc.add_paragraph()
    p.alignment=WD_ALIGN_PARAGRAPH.CENTER
    r=p.add_run(subtitle); r.italic=True; r.font.size=Pt(11); r.font.color.rgb=RGBColor(90,105,120)
    p=doc.add_paragraph()
    p.alignment=WD_ALIGN_PARAGRAPH.CENTER
    r=p.add_run("WORKING MASTER DOCUMENT • 28 DECEMBER 2026"); r.bold=True; r.font.size=Pt(8); r.font.color.rgb=RGBColor(90,105,120)
    doc.add_page_break()

def bullet(doc, text, level=0):
    p=doc.add_paragraph(style='List Bullet' if level==0 else 'List Bullet 2')
    p.add_run(text)
    return p

def numbered(doc, text):
    p=doc.add_paragraph(style='List Number')
    p.add_run(text)
    return p

def table(doc, headers, rows, widths=None):
    t=doc.add_table(rows=1, cols=len(headers))
    t.alignment=WD_TABLE_ALIGNMENT.CENTER
    t.style='Table Grid'
    for i,h in enumerate(headers):
        c=t.rows[0].cells[i]; c.text=h; shade(c, "17324D")
        for r in c.paragraphs[0].runs:
            r.font.bold=True; r.font.color.rgb=RGBColor(255,255,255); r.font.size=Pt(8)
    for row in rows:
        cells=t.add_row().cells
        for i,val in enumerate(row):
            cells[i].text=str(val)
            cells[i].vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.TOP
            for p in cells[i].paragraphs:
                for r in p.runs: r.font.size=Pt(8)
    doc.add_paragraph()
    return t

# MASTER BUSINESS PLAN
d=Document()
setup(d, "MASTER BUSINESS PLAN", "Nationwide Managed Vehicle Marketplace & Digital Dealership")
d.add_heading("Document purpose and status", 1)
d.add_paragraph("This is the strategic working plan for a new independent Nigerian automotive marketplace that combines verified third-party vehicle listings with genuine dealership-owned inventory. It is designed to guide partner decisions, legal review, operational setup, fundraising conversations and the subsequent software build. It is not a legal opinion, a regulator approval, or a validated financial forecast.")
d.add_paragraph("Planning principle: nationwide digital reach does not mean claiming nationwide physical inspection coverage on day one. Listings become publicly purchasable only after an inspection and document review appropriate to the declared service zone.")
d.add_heading("1. Executive summary",1)
d.add_paragraph("The proposed business is a managed, inspection-first vehicle marketplace. Unlike an open classifieds site, the company controls listing approval, buyer qualification, stock reconfirmation, enquiries, viewings, offer records and transaction coordination. Vendors do not receive unrestricted access to buyer contact details, and buyers are not exposed to vendor private contact information by default.")
bullet(d,"Customer promise: clearer vehicle information, documented inspection evidence, verified counterparties, current availability and a guided transaction process.")
bullet(d,"Supply model: a blend of company-owned stock and third-party vehicles sold under written consignment or brokerage authority.")
bullet(d,"Demand model: nationwide online discovery, buyer verification before high-intent enquiries, centrally managed lead handling and scheduled viewings.")
bullet(d,"Commercial model: trading margin on owned stock; agreed commission or authorised price spread on third-party stock; optional inspection, sourcing and delivery-coordination services.")
bullet(d,"Payment principle: the company should control transaction approvals and commercial workflow, but must not casually hold third-party buyer money as an unlicensed escrow operator.")
d.add_heading("2. Business concept, positioning and value proposition",1)
d.add_paragraph("Position the brand as a managed vehicle purchasing service and digital dealership—not simply a listing directory. The company earns trust by making its inspection scope, vehicle disclosures, stock-confirmation timestamp, fees and transaction stages visible.")
table(d,["Stakeholder","Problem addressed","Value delivered"],[
("Buyer","Uncertain vehicle condition, stale listings, hidden defects, fraud and fragmented negotiation","Inspection report, availability reconfirmation, qualified support, controlled viewing and documented purchase trail"),
("Private owner","Difficulty finding serious buyers and handling repeated enquiries","Managed listing, screening, viewing coordination and a defined payout/commission agreement"),
("Dealer/vendor","Low-quality leads, time-wasting and inconsistent follow-up","Qualified leads, central coordination, performance reporting and optional inspection support"),
("Company","Low trust and weak control in ordinary classifieds","Differentiated service, repeatable process, transaction records and multiple revenue streams")])
d.add_heading("3. Business model and inventory structure",1)
d.add_heading("3.1 Company-owned inventory",2)
d.add_paragraph("The company acquires a vehicle, records acquisition and reconditioning costs, becomes the seller/principal where legally and factually appropriate, and sells through its business merchant account. It bears the corresponding seller obligations, title/authority checks, accurate description duties, consumer-facing commitments, accounting and tax treatment.")
d.add_heading("3.2 Third-party inventory",2)
d.add_paragraph("The vehicle remains owned by a vendor. The company acts only within a documented authority—brokerage, agency or consignment as advised by counsel. The agreement must define the vendor's net payout, company fee/commission or authorised spread, price authority, inspection permission, lead protection, availability duties, withdrawal process, responsibility for representations, settlement conditions and dispute handling.")
d.add_heading("3.3 Never blur the two models",2)
bullet(d,"Every vehicle record must have an explicit ownership model: company-owned or third-party.")
bullet(d,"Show buyers who the contractual seller is and who is providing the marketplace/inspection/coordination service.")
bullet(d,"Keep acquisition cost, vendor payout, gross margin, commission, direct expenses and taxes in separate ledger fields.")
bullet(d,"Do not advertise the company as the seller of a third-party vehicle unless the legal structure and actual transaction support that representation.")
d.add_heading("4. Customers, supply and market entry",1)
d.add_paragraph("Primary supply segments: established dealers, independent dealers, private owners, importers, fleet owners and vetted sourcing agents. Primary demand segments: private buyers, families, SMEs, corporate fleets and buyers sourcing a specific make/model/budget. A buyer-sourcing service should be available for customers who cannot find a suitable vehicle in live stock.")
d.add_paragraph("Nationwide access should be supported from the platform, while physical operations are deployed by zones. Each state/city/LGA should carry a service capability status rather than a misleading blanket promise.")
table(d,["Coverage tier","Operational meaning","Publication rule"],[
("Active inspection zone","In-house inspection capability and operational oversight","Publish after completed inspection and admin approval"),
("Partner inspection zone","Approved independent/contracted inspectors with evidence and quality review","Publish after approved partner report and internal review"),
("Listing-only zone","Vendor can register and submit details, but inspection capability is not yet confirmed","Keep private/unpublished until inspection is arranged and passed")])
d.add_heading("5. Vehicle onboarding and inspection standard",1)
d.add_paragraph("No vendor may self-certify a vehicle as inspected. Vendor submissions remain private until identity, authority to sell, documents, vehicle identity and physical condition checks are reviewed.")
d.add_heading("5.1 Vendor submission data",2)
bullet(d,"Vehicle identity: make, model, year, trim, VIN/chassis, engine number, engine size, body type, seating, drivetrain, fuel and transmission.")
bullet(d,"Use/history: mileage and evidence source, Nigerian-used/foreign-used, import origin, first registration, known owners, service history, accident/flood history, repainting, repairs, known faults and spare key.")
bullet(d,"Documents: registration, proof of ownership, customs/import documents where applicable, finance/encumbrance declarations and seller authority.")
bullet(d,"Commercial: asking price, negotiability, confidential minimum acceptable payout, agreed commission/payout and price-change history.")
bullet(d,"Location and media: state, city, LGA, inspection location, exterior/interior/engine/dashboard/tyre images and walkaround video.")
d.add_heading("5.2 Inspection workflow",2)
numbered(d,"Verify vendor identity and authority to present/sell the vehicle.")
numbered(d,"Capture VIN/chassis and engine identifiers; compare with available vehicle documents.")
numbered(d,"Review ownership, registration, customs/import and any disclosed finance/encumbrance records; use authoritative checks where accessible.")
numbered(d,"Inspect engine, transmission, electrical systems, body, interior, tyres, brakes, steering, suspension and road-test items within the inspector's competence.")
numbered(d,"Record odometer reading, diagnostic results where available, date, location, inspector, limitations, photos and findings.")
numbered(d,"Classify outcome as Pass, Pass with observations, Further inspection required or Fail.")
numbered(d,"Require listing-manager approval before publication; preserve the original report and every later amendment.")
d.add_paragraph("Inspection language must be precise. A report records the checks performed and observed condition at a point in time; it must not be described as a guarantee that a vehicle is defect-free or a manufacturer certification.")
d.add_heading("6. Vendor, buyer and inspector operating policies",1)
d.add_heading("6.1 Vendor management",2)
bullet(d,"Onboard individual owners and dealer businesses separately; allow a dealer account to have multiple staff users.")
bullet(d,"Verify identity/business details and verify settlement account ownership before any payout.")
bullet(d,"Require vendor agreement acceptance and declarations of ownership/authority, truthful disclosure and notification of changes.")
bullet(d,"Keep private vendor contact details, bank details and minimum payout visible only to authorised staff.")
bullet(d,"Require weekly availability confirmation; warn after missed confirmation and automatically hide stale listings after a defined grace period.")
bullet(d,"Separately reconfirm availability for every serious enquiry, viewing, offer and payment event. Weekly confirmation alone is insufficient.")
d.add_heading("6.2 Buyer verification",2)
bullet(d,"Browsing and general discovery may remain open.")
bullet(d,"Level 1: phone/email OTP for account creation, saving vehicles and basic communication.")
bullet(d,"Level 2: identity verification through an appropriately authorised provider before high-intent enquiries or viewing requests, subject to a documented lawful basis and privacy notice.")
bullet(d,"Level 3: additional identity, source-of-funds or transaction checks only where proportionate, legally justified and supported by the provider and counsel.")
bullet(d,"Prefer storing provider reference, verification outcome, timestamp and minimal audit evidence rather than retaining raw NIN or biometric material.")
d.add_heading("6.3 Inspector network",2)
bullet(d,"Approve inspectors by identity, experience, service area, equipment, references, training and conflict-of-interest declaration.")
bullet(d,"Use assignment records, standard checklists, photo evidence, report review and performance monitoring.")
bullet(d,"Do not allow vendors to choose or pay inspectors directly in a way that compromises independence.")
bullet(d,"For higher-value or disputed vehicles, require a second review or independent inspection.")
d.add_heading("7. Buyer journey and deal operations",1)
numbered(d,"Buyer browses public approved inventory and reads the inspection summary, disclosures and last availability confirmation.")
numbered(d,"Buyer creates an account and completes the required verification level.")
numbered(d,"Buyer submits an enquiry, viewing request, sourcing brief or offer; system creates a traceable Deal Record.")
numbered(d,"Operations reconfirms vehicle availability, asking price, seller authority and any material changes with vendor.")
numbered(d,"Staff qualifies the buyer and coordinates a viewing without disclosing private vendor details prematurely.")
numbered(d,"Viewing attendance and buyer observations are recorded; buyer may request an independent second inspection.")
numbered(d,"Offer and counter-offer are recorded with expiry, inclusions, fees and approval history.")
numbered(d,"Before payment, the parties receive the correct seller identity, final vehicle description, final price, fees, payout/commission arrangement and sale terms.")
numbered(d,"Payment is made through the approved payment route; payment is confirmed through provider/bank records, not screenshots.")
numbered(d,"Documentation, ownership transfer, handover, delivery (if any), settlement and post-sale support are recorded.")
d.add_heading("8. Payment, settlement and refund architecture",1)
d.add_paragraph("The commercial goal is to prevent a vendor from changing the agreed payout after the buyer commits. The safe design is to lock the agreed commercial terms and control transaction approvals while using a bank or appropriately licensed payment provider for the actual handling and settlement of third-party funds.")
d.add_heading("8.1 Critical regulatory boundary",2)
d.add_paragraph("Do not create an internal wallet or describe the company's ordinary bank account as escrow for third-party vehicle proceeds without specialist Nigerian legal and regulatory advice. The CBN's published PSP categorisation states that only Mobile Money Operators are permitted to hold customer funds; other PSP categories are not. This is a significant design constraint, not a minor payment integration detail. The precise legal treatment of this marketplace's agency/consignment flow and any proposed provider arrangement must be confirmed in writing before launch. See the CBN circular: https://www.cbn.gov.ng/out/2020/ccd/categorization%20of%20psps.pdf")
d.add_paragraph("A split-payment feature is not automatically conditional escrow. Select a provider only after it confirms in writing that its licensed structure supports the intended marketplace collection, conditional settlement, refunds, reconciliation and vendor payout flow.")
d.add_heading("8.2 Recommended transaction structure",2)
table(d,["Inventory type","Collection route","Settlement control"],[
("Company-owned","Buyer pays the company as actual seller through its approved business merchant account","Company completes seller-side checks and fulfils seller obligations; proceeds are company revenue subject to accounting"),
("Third-party","Use a provider/bank arrangement explicitly approved for the marketplace's agency/consignment structure","Company approves commercial milestones; regulated provider/bank handles funds and settlement under documented instructions"),
("Fallback","Direct buyer-to-vendor payment only if the agreed model/provider cannot be implemented and the parties accept the weaker control","Record proof, agreement, commission invoice and post-sale reconciliation; do not imply funds are protected by the platform")])
d.add_heading("8.3 Proposed settlement sequence",2)
numbered(d,"Agree buyer price, vendor payout, company commission/spread, direct expenses and expiry.")
numbered(d,"Generate the appropriate sale/agency/consignment documents and obtain required acceptance/signatures.")
numbered(d,"Create a payment instruction with unique transaction reference and correct beneficiary/settlement rules.")
numbered(d,"Verify payment independently through provider API/webhook and settlement reconciliation.")
numbered(d,"Lock transaction terms; any change requires a recorded variation approved by authorised parties.")
numbered(d,"Complete title/document checks, handover conditions and any agreed inspection contingency.")
numbered(d,"Authorised staff approve settlement; provider/bank releases funds according to the approved arrangement.")
numbered(d,"Reconcile vendor payout, company earnings, taxes, fees, refunds and transaction costs; issue statements and receipts.")
d.add_heading("8.4 Refund and cancellation policy design",2)
d.add_paragraph("Create scenario-specific rules for vendor withdrawal, unavailable vehicle, title/document failure, material mismatch, failed inspection, duplicate payment, buyer cancellation, reservation cancellation and provider failure. State when full or partial refunds apply, the approval path, expected processing method and any lawful/transparent charge. Do not use a blanket non-refundable deposit or contractual disclaimer to remove statutory consumer rights. Have Nigerian counsel review all rules.")
d.add_heading("9. Revenue model, pricing and profit allocation",1)
table(d,["Revenue stream","How it works","Launch priority"],[
("Owned-stock trading margin","Selling price less acquisition, reconditioning and direct deal costs","Core, if adequately capitalised"),
("Third-party commission","Agreed fixed or percentage commission paid by vendor or otherwise disclosed","Core"),
("Authorised price spread","Buyer price less fixed vendor payout, only where clearly authorised and documented","Core option"),
("Inspection service","Fee for inspection, with payer and scope disclosed","Selective"),
("Buyer sourcing","Fee or commission for sourcing, screening and presenting vehicles","High potential"),
("Delivery coordination","Transparent coordination fee or disclosed third-party charge","Optional"),
("Subscriptions/promoted listings","Dealer tools or visibility upgrades","Later, after trust and demand")])
d.add_heading("9.1 Deal-level accounting",2)
d.add_paragraph("Owned stock: Deal contribution = sale proceeds – acquisition cost – reconditioning – inspection/document costs – direct transaction expenses. Third-party stock: Deal contribution = agreed company commission/spread – direct transaction expenses attributable to the deal. These are management formulas; the accountant must determine statutory revenue recognition, taxes and treatment.")
d.add_heading("9.2 Combined 20% allocation",2)
d.add_paragraph("The currently agreed commercial intention is a combined 20% allocation to the two partners from a precisely defined distributable profit pool. It is not 20% of vehicle selling price and should not be treated as 20% of gross transaction value. The internal split between the two partners remains undecided. The 20% allocation also does not automatically establish shareholding/equity.")
bullet(d,"Define whether 20% applies to company-wide distributable profit, a particular business unit or a deal-level pool.")
bullet(d,"Define allowable direct costs, shared overhead, salaries, taxes, debt service, reserves and loss carry-forwards.")
bullet(d,"Distribute only after reconciliation, statutory obligations and agreed reserves.")
bullet(d,"Specify whether allocation is paid monthly, quarterly or annually; include approval, audit and dispute processes.")
bullet(d,"Document equity, capital contributions, salaries, voting, responsibilities, IP ownership, exits and deadlock separately in a shareholders'/partnership agreement.")
d.add_heading("10. Governance, legal and compliance workstream",1)
d.add_paragraph("Before trading, engage a Nigerian corporate/commercial lawyer and accountant to confirm the corporate structure, principal-versus-agent model, vehicle dealer and state-level operating requirements, tax treatment, consumer terms, payment settlement model, data protection obligations and dispute process.")
bullet(d,"Incorporation and governance: select a name and incorporate through the Corporate Affairs Commission; define directors, shareholding, beneficial ownership, statutory books and annual compliance. CAC company registration information: https://www.cac.gov.ng/services/company-registration")
bullet(d,"Consumer protection: disclose used/reconditioned status, material vehicle facts, seller identity, full price and terms in clear language; maintain complaint handling and written transaction records. FCCPC consumer guidance: https://fccpc.gov.ng/consumers/consumer-rights-responsibilities/rights-responsibilities/")
bullet(d,"Data protection: map personal data, purposes, lawful bases, recipients, retention, transfers, security and data-subject rights; assess whether the business is a controller/processor of major importance and whether registration, DPO and audit duties apply. NDPC guidance: https://ndpc.gov.ng/")
bullet(d,"Payments: obtain written provider confirmation and independent advice on who receives, holds, controls and settles buyer money; do not build unlicensed custody functionality.")
bullet(d,"Vehicle operations: confirm applicable state motor-vehicle administration, dealer, trade, tax and consumer rules in every operating location.")
bullet(d,"Contracts: vendor/consignment, buyer terms, privacy notice, inspection consent, inspector agreement, viewing acknowledgement, offer/acceptance, sale agreement, payment/settlement, refund/cancellation, complaints, delivery and staff confidentiality.")
d.add_heading("11. Risk register and controls",1)
table(d,["Risk","Control","Owner"],[
("Fake/stolen/cloned vehicle","Identity, VIN/document checks, authority-to-sell evidence, inspection and escalation","Operations + compliance"),
("Undisclosed defects","Structured disclosures, evidence-based inspection, clear limitations, complaint process","Inspection lead"),
("Stale/sold listing","Weekly confirmation plus enquiry-time reconfirmation and auto-hide","Inventory manager"),
("Vendor changes price/payout","Signed commercial terms, price lock, variation workflow and vendor sanctions","Deal manager"),
("Buyer/vendor impersonation","OTP, proportionate KYC, account risk checks and staff verification","Compliance"),
("Payment screenshot fraud","Provider-side verification, signed webhooks, idempotency and reconciliation","Finance + engineering"),
("Settlement diversion","Verified beneficiary ownership, dual approval for bank changes","Finance"),
("Inspector collusion","Random assignment, evidence, independent review and performance analytics","Inspection lead"),
("Staff misuse/collusion","Least privilege, separation of duties, audit trails and dual controls","Management"),
("Privacy breach","Data minimisation, encryption, restricted access, retention/deletion and incident plan","Privacy lead"),
("Regulatory misclassification","Legal review of agency, custody, payments, dealer and consumer obligations","Board + counsel")])
d.add_heading("12. Organisation and operating model",1)
table(d,["Role","Initial responsibility"],[
("Managing partners","Strategy, capital, partnerships, governance and major approvals"),
("Operations / sales coordinator","Buyer enquiries, vendor confirmation, viewing and deal progression"),
("Inventory/listing manager","Vendor onboarding, vehicle records, disclosures, publication and stock freshness"),
("Inspector(s)","Physical inspection, evidence capture and report submission"),
("Finance/admin","Invoices, payment reconciliation, approved settlements, expenses and statements"),
("Customer support","Buyer/vendor communication, complaints and after-sales follow-up"),
("External professionals","Legal counsel, accountant/tax adviser, privacy adviser and specialist inspectors")])
d.add_heading("13. Marketing and customer acquisition",1)
bullet(d,"Build trust-led content: inspection explainers, vehicle walkarounds, used-car buying guides, document-fraud awareness and transparent comparison videos.")
bullet(d,"Acquire supply through dealer visits, private-owner referrals, importers, fleet operators and dealer associations.")
bullet(d,"Acquire demand through search-optimised vehicle pages, social video, referrals, WhatsApp Business with consent and buyer sourcing campaigns.")
bullet(d,"Publish only vehicles with approved inspection status; use clear condition labels and avoid exaggerated claims.")
bullet(d,"Build a repeatable referral programme with written terms and fraud controls.")
d.add_heading("14. Launch strategy and milestones",1)
table(d,["Phase","Focus","Exit criteria"],[
("0. Foundation","Incorporation, partner agreement, legal model, payment-provider validation, policies, inspection SOP","No unresolved critical legal/payment design blocker"),
("1. Controlled pilot","One operating hub, 5–10 vetted vendors, 20–30 inspected vehicles, small buyer cohort","Successful end-to-end transactions; accurate inventory; measured customer feedback"),
("2. Regional expansion","Add partner inspectors and vetted vendors in selected cities","Service quality and unit economics proven in each new zone"),
("3. Nationwide network","Coverage across six geopolitical zones with clear service tiers","Auditable inspector quality, support capacity and reliable settlement"),
("4. Scale","Dealer subscriptions, sourcing, fleet, delivery and advanced analytics","Core transaction engine profitable and compliance processes mature")])
d.add_heading("15. Key performance indicators",1)
table(d,["Area","Measures"],[
("Supply quality","Active approved vehicles, inspection pass rate, stale listing rate, vendor response time"),
("Buyer funnel","Verified buyers, enquiry-to-viewing, viewing-to-offer, offer-to-sale conversion"),
("Operations","Days to publish, days to close, cancellation rate, inspection turnaround"),
("Financial","Gross margin/commission per deal, direct cost per deal, net contribution, refund exposure, cash conversion"),
("Trust","Complaint rate, dispute rate, material discrepancy rate, repeat buyer/vendor rate"),
("Network","Inspector coverage, report rework rate, geographic service-level performance")])
d.add_heading("16. Financial planning framework",1)
d.add_paragraph("Do not present illustrative deal counts as a forecast. Build a 12–24 month model with separate scenarios for owned inventory and third-party transactions. Model startup capital, working capital, vehicle acquisition cash, inspection costs, staff, marketing, insurance, legal/compliance, software, payment fees, refunds, taxes and reserves.")
d.add_paragraph("Break-even deals per month = monthly fixed operating costs ÷ average net contribution per completed deal. Calculate separate contribution margins for owned and third-party stock, then use a realistic blended mix. Include a downside case with slower sales, vendor withdrawal, inspection failure and refund delays.")
d.add_heading("17. Decisions still required",1)
table(d,["Decision","Current position","Required next action"],[
("Brand name","New independent brand; name not selected","Shortlist, CAC name search and trademark clearance"),
("Equity/shareholding","Not determined","Agree ownership, capital and voting rights separately from profit allocation"),
("Combined partner allocation","20% combined; individual split undecided","Define profit pool, split, timing and reserves in signed agreement"),
("Startup capital","Not supplied","Prepare startup budget and capital commitments"),
("Owned-stock budget","Not supplied","Set acquisition cap and per-vehicle approval thresholds"),
("Vendor commission/spread","Not fixed","Choose percentage/fixed fee or authorised spread by price band"),
("Inspection pricing","Not fixed","Cost by vehicle type, geography and inspector model"),
("Payment provider","Not selected","Obtain written confirmation of lawful conditional settlement capability"),
("Refund/cancellation rules","To be legally reviewed","Draft scenario matrix and counsel approval"),
("Initial hub and zones","Nationwide ambition; operational hub not confirmed","Choose pilot hub and first service zones"),
("Inspector network","In-house + contracted model selected","Recruit, qualify, train and contract first inspectors"),
("State-level licensing","Not yet validated","Obtain state-by-state legal checklist before operating")])
d.add_heading("18. Recommended immediate actions",1)
for x in [
"Hold a partner decision meeting and sign a term sheet covering equity, capital, responsibilities, the combined 20% allocation and decision rights.",
"Engage Nigerian counsel to validate the principal/agent model, vehicle sale documentation, consumer rules, state dealer requirements and payment flow.",
"Approach at least three regulated banks/payment providers with a written flow diagram and ask whether they can support the exact third-party settlement conditions.",
"Select the pilot operating hub and define the first inspection coverage zone.",
"Write the vendor agreement, buyer terms, inspection SOP, refund matrix and staff access policy.",
"Only then finalise the MVP scope and begin implementation."
]: numbered(d,x)
d.add_heading("19. Reference sources and limitations",1)
for x in [
"Central Bank of Nigeria, New Licence Categorizations for the Nigerian Payments System (9 December 2020): https://www.cbn.gov.ng/out/2020/ccd/categorization%20of%20psps.pdf",
"Corporate Affairs Commission, Company Registration: https://www.cac.gov.ng/services/company-registration",
"Federal Competition and Consumer Protection Commission, Consumer Rights & Responsibilities: https://fccpc.gov.ng/consumers/consumer-rights-responsibilities/rights-responsibilities/",
"Nigeria Data Protection Commission: https://ndpc.gov.ng/ (including Nigeria Data Protection Act and GAID guidance)"
]: bullet(d,x)
d.add_paragraph("Important: this plan is a business and product-planning document. It does not establish that any particular payment flow, vehicle-dealer licence, inspection claim or contract is legally sufficient. Obtain written professional advice and provider confirmation before accepting customer funds or representing the platform as an escrow service.")
bp=out/"Managed_Vehicle_Marketplace_Master_Business_Plan.docx"
d.save(bp)

# PRD
pdoc=Document()
setup(pdoc, "SOFTWARE PRODUCT REQUIREMENTS DOCUMENT", "Managed Vehicle Marketplace & Digital Dealership Platform")
pdoc.add_heading("1. Document overview",1)
pdoc.add_paragraph("Product objective: build a secure, mobile-first platform that manages the full vehicle lifecycle—from vendor onboarding and vehicle submission through inspection, publication, buyer verification, enquiries, viewings, offers, payment coordination, settlement, handover and post-sale support.")
pdoc.add_paragraph("The product supports two inventory ownership types: company-owned and third-party. It must never confuse a listing with an approved vehicle, an enquiry with a deal, a payment notification with cleared funds, or a platform approval with a legal guarantee.")
pdoc.add_heading("2. Product principles",1)
for x in [
"Trust before volume: no public listing before inspection and approval.",
"One operational record: every enquiry and transaction has a traceable Deal ID.",
"Privacy by default: private vendor and buyer data are revealed only when necessary and authorised.",
"Explicit ownership model: owned stock and consignment follow different commercial/accounting workflows.",
"Payment safety: platform coordinates approvals; regulated provider/bank handles third-party funds under a validated arrangement.",
"Nationwide-ready, capability-aware: geography is global in the data model, but actual services are limited by approved coverage.",
"Auditability: important changes are timestamped, attributable and reviewable.",
"Progressive delivery: build the core transaction engine before advanced growth features."
]: bullet(pdoc,x)
pdoc.add_heading("3. Users, roles and permissions",1)
table(pdoc,["Role","Primary capabilities","Restrictions / controls"],[
("Public visitor","Browse approved listings, search/filter, view public inspection summaries and guides","No private vendor/buyer data; no deal actions without account"),
("Buyer","Profile, verification, saved vehicles, enquiries, viewings, offers, deal tracking, complaints","Can access only own records; identity data masked"),
("Individual vendor","Profile, submit vehicles, upload documents/media, confirm availability, respond to assigned deal questions","Cannot publish, inspect, approve own listing or view other vendors"),
("Dealer owner/admin","Manage dealer profile, staff, stock, authorised responses and statements","Staff permissions scoped to dealer organisation"),
("Dealer staff","Perform assigned inventory or enquiry tasks","No access to owner banking/financial data unless granted"),
("Inspector","View assigned inspections, complete checklist, upload evidence and submit report","Cannot approve own report or edit after final submission without revision trail"),
("Listing manager","Review submissions, disclosures, photos, approve publication","Cannot alter inspection evidence"),
("Operations/sales","Manage enquiries, vendor confirmations, viewings, offers and deal stages","Cannot approve settlements or change vendor bank details"),
("Finance officer","Invoices, payment reconciliation, settlement proposals, refunds and statements","High-value actions require second approval"),
("Support","Customer communication, complaints and case tracking","Limited financial and identity-data access"),
("Auditor","Read-only access to audit and financial records","No operational mutation"),
("Super admin / partner","Configuration, role assignment, oversight and approvals","Critical actions require dual control where configured")])
pdoc.add_heading("4. Product surfaces",1)
table(pdoc,["Surface","Purpose","Key screens"],[
("Public website","Discovery, trust and lead capture","Home, vehicle search, listing detail, inspection standard, how it works, vendor registration, FAQs, guides, contact"),
("Buyer portal","Manage buyer identity and purchase journey","Dashboard, verification, saved cars, enquiries, appointments, offers, deals, notifications, complaints"),
("Vendor portal","Manage vendor stock and deals","Dashboard, profile, team, vehicle submissions, inventory, availability, inspection status, assigned enquiries, settlement statements"),
("Inspector portal","Execute and evidence inspections","Assignments, schedule, vehicle identity, checklist, photo capture, findings, submit report"),
("Admin console","Run the marketplace","Overview, buyers, vendors, vehicles, inspections, approvals, leads, deals, messages, viewings, payments, settlements, refunds, complaints, users, zones, reports, audit")])
pdoc.add_heading("5. Functional requirements",1)
modules=[
("5.1 Authentication and account security",[
"Phone and email registration with OTP; secure password or passwordless sign-in; session expiry and device/session management.",
"Role-based access control (RBAC), organisation-scoped permissions and least-privilege defaults.",
"MFA for staff, finance, inspectors and privileged accounts.",
"Account recovery with step-up verification and audit record.",
"Rate limiting, bot protection, login anomaly monitoring and lockout/risk challenges."
]),
("5.2 Buyer identity verification",[
"Support configurable verification levels: basic OTP; identity verification via approved KYC provider; transaction-stage re-verification where justified.",
"Store provider reference, status, timestamps, result codes and minimum necessary evidence; avoid raw biometric/NIN retention unless counsel and provider establish necessity and lawful basis.",
"Expose verification state to staff without exposing full identity payload by default.",
"Support manual review, rejection reason, retry and appeal workflow."
]),
("5.3 Vendor and dealer onboarding",[
"Support individual-owner and dealer-business profiles; dealer organisations may invite staff with scoped roles.",
"Capture legal identity/business details, contact, location, proof documents, declarations and contract acceptance.",
"Verify vendor bank account ownership before first settlement; bank detail changes require step-up checks and dual approval.",
"Track onboarding state: Draft, Submitted, Under Review, Approved, Rejected, Suspended."
]),
("5.4 Vehicle submission and inventory",[
"Capture structured vehicle specifications, history, disclosures, documents, images/video, asking price, negotiability and inspection location.",
"Store confidential vendor minimum payout separately from public listing price and restrict to authorised roles.",
"Ownership type required: Company-Owned or Third-Party. Third-party records require vendor relationship and active authority/consignment agreement.",
"Track status history and price history; no hard delete after a vehicle enters review or a deal.",
"Support draft save, validation, submission, correction request and withdrawal."
]),
("5.5 Inspection management",[
"Schedule in-house or approved contractor inspection by geographic service zone.",
"Checklist covers VIN/chassis/engine, documents, engine, transmission, electrical, body, interior, tyres, brakes, steering, suspension and road test where safe/appropriate.",
"Capture inspector, date/time, location, odometer, evidence photos, diagnostic results, notes, limitations and recommendation.",
"Outcome: Pass, Pass with Observations, Further Inspection Required, Fail.",
"Inspector submits; separate authorised reviewer approves. Report amendments preserve prior versions.",
"Public listing shows concise report summary, scope, limitations and inspection date—not private documents."
]),
("5.6 Listing publication and availability",[
"Only approved inspections and listing reviews can publish a vehicle.",
"Public page shows last stock confirmation date/time and relevant disclosed status.",
"Weekly vendor availability reminder; configurable warning and auto-hide after missed deadline.",
"Mandatory enquiry-time reconfirmation before confirming viewing, accepting offer or requesting payment.",
"Statuses include Draft, Submitted, Inspection Scheduled, Inspection Failed, Under Review, Approved, Published, Confirmation Due, Reserved, Negotiation, Sold, Withdrawn, Suspended."
]),
("5.7 Search and discovery",[
"Search by make, model, year range, price, body type, transmission, fuel, mileage, location, usage category and inspection status.",
"Filter only on verified/available fields; label seller-provided versus inspected values.",
"Sort by relevance, newest approved, price, year and mileage.",
"SEO-friendly public listing pages with canonical URLs, structured metadata and sitemap.",
"Do not expose vendor private address, phone, email, minimum payout or internal notes."
]),
("5.8 Enquiries, messaging and lead protection",[
"Buyer actions: ask a question, request availability, request viewing, submit offer, request sourcing and request callback.",
"Every enquiry creates a Deal/Lead record with Buyer ID, Vehicle ID, Vendor ID, timestamp, channel, verification state and assigned staff.",
"Admin inbox supports assignment, priority, SLA, status, tags and internal notes.",
"Internal buyer/vendor communication is mediated by staff; sensitive contact details remain masked until authorised.",
"Support internal messaging and optional WhatsApp Business integration; material commercial terms and decisions must be copied into the deal record.",
"Log all outbound/inbound messages and consent/communication preferences."
]),
("5.9 Viewings and reservations",[
"Schedule viewing with time, authorised location, assigned staff and buyer/vendor confirmation.",
"Keep private vendor address hidden until approved for the appointment.",
"Record attendance, reschedule/cancellation, notes and buyer feedback.",
"Soft reservation blocks conflicting appointments temporarily but is not a sale guarantee.",
"Paid reservation is configurable only after legal approval; record amount, duration, terms, refund/forfeiture conditions and provider reference."
]),
("5.10 Offers and negotiation",[
"Create offers with amount, expiry, conditions, inclusions, fees and submitted-by identity.",
"Vendor counter-offer must be mediated or logged; staff cannot silently edit a party's offer.",
"Acceptance creates a commercial term lock containing buyer price, vendor payout, company fee/spread and expiry.",
"Any variation requires a versioned amendment and acceptance by relevant parties.",
"Keep internal vendor minimum price confidential."
]),
("5.11 Payments and settlement orchestration",[
"Integrate only with a bank/payment provider after written confirmation of support for the validated third-party marketplace structure.",
"Payment intent records purpose, payer, amount, currency, transaction reference, provider, intended beneficiary and expiry.",
"Verify signed webhooks, idempotency keys, provider-side status and bank reconciliation; screenshots/SMS are not proof.",
"Payment states: Created, Pending, Succeeded/Confirmed, Failed, Expired, Reversed, Partially Refunded, Refunded, Disputed, Reconciliation Required.",
"Owned-stock payments and third-party vendor proceeds must be segregated in accounting and workflow.",
"Settlement requires approved commercial lock, transaction milestone checks and authorised approval; provider/bank performs regulated money movement.",
"Vendor payout bank changes require step-up verification and dual approval.",
"Never implement an internal customer-money wallet or unlicensed escrow ledger."
]),
("5.12 Refunds, disputes and complaints",[
"Create case types for unavailable vehicle, vendor withdrawal, title/document failure, material mismatch, failed inspection, buyer cancellation, duplicate payment and payment-provider error.",
"Capture evidence, timeline, owner, severity, response SLA, proposed resolution, approvals and final outcome.",
"Refund eligibility and charges are policy-configurable only within legal review; no blanket waiver of statutory rights.",
"Refund execution uses provider/bank API or approved process and is reconciled to original payment reference.",
"Preserve immutable case and financial event history."
]),
("5.13 Handover and delivery",[
"Checklist for identity, vehicle, keys, documents, agreed accessories, odometer and condition at handover.",
"Buyer/vendor/company sign-off or authenticated acknowledgement.",
"Optional delivery coordination with transporter profile, quote, insurance/responsibility disclosures, pickup/delivery evidence and incident record.",
"Deal closes only after required handover and settlement milestones are complete."
]),
("5.14 Finance, commission and partner allocation",[
"Separate deal-level gross transaction value, company revenue, vendor proceeds, acquisition cost, direct expenses, provider fees, taxes and refunds.",
"Owned-stock contribution and third-party commission/spread use separate accounting rules.",
"Generate vendor statements and company deal profitability reports.",
"Combined partner allocation configured as a business rule against a defined distributable profit pool; individual split and equity remain configurable pending signed agreement.",
"Partner distributions require approved period close, reconciliation and dual authorisation."
]),
("5.15 Notifications and automation",[
"Email/SMS/WhatsApp notifications for OTP, submission status, inspection scheduling, availability reminders, enquiries, viewing, offers, payment status, settlement and complaint updates.",
"Scheduled vendor availability reminders and stale listing auto-hide.",
"Escalations for overdue leads, inspection reports, payment reconciliation and complaints.",
"Template management, delivery logs, retry policy and opt-out preferences where applicable."
]),
("5.16 Reporting and audit",[
"Dashboards for inventory, inspection, sales funnel, vendor performance, inspector quality, geography, revenue, deal contribution, refunds and disputes.",
"Audit events for login, data access to sensitive records, edits, approvals, role changes, bank changes, payment actions and exports.",
"Audit log must be append-only from application perspective; privileged corrections use compensating events rather than silent overwrite.",
"CSV export permission controlled and logged; sensitive fields excluded by default."
])
]
for title, items in modules:
    pdoc.add_heading(title,2)
    for x in items: bullet(pdoc,x)
pdoc.add_heading("6. Core workflows and state machines",1)
pdoc.add_heading("6.1 Vehicle lifecycle",2)
pdoc.add_paragraph("Draft → Submitted → Inspection Scheduled → Inspection Submitted → Under Review → Approved → Published → Confirmation Due / Reserved / Negotiation → Sold or Withdrawn. Rejection, inspection failure and suspension are explicit branches. A sold or withdrawn vehicle remains in history and cannot be silently republished without a fresh status review.")
pdoc.add_heading("6.2 Deal lifecycle",2)
pdoc.add_paragraph("New Enquiry → Stock Confirmation → Qualified → Viewing Scheduled → Viewed → Offer Submitted → Negotiation → Offer Accepted → Payment Pending → Payment Confirmed → Documentation → Handover → Completed. Cancellation, Dispute and Reconciliation Required are controlled branches, not free-text statuses.")
pdoc.add_heading("6.3 Payment and settlement lifecycle",2)
pdoc.add_paragraph("Payment Intent Created → Pending → Provider Confirmed → Reconciled → Settlement Eligible → Approval Pending → Settlement Submitted → Settled. Failed, Expired, Reversed, Refund Pending, Refunded and Disputed are separate states. A payment can be provider-confirmed but not yet settlement-eligible.")
pdoc.add_heading("7. Data model and principal entities",1)
table(pdoc,["Entity","Important fields / relationships"],[
("User","ID, login identifiers, status, role assignments, MFA, created/updated timestamps"),
("Organisation","Dealer/company profile, verification state, staff membership"),
("BuyerProfile","User ID, contact, verification level/status, consent and preferences"),
("VendorProfile","User/org ID, identity/business evidence, agreement, settlement verification"),
("VerificationRecord","Provider, reference, level, result, timestamp, reviewer, minimal evidence"),
("Vehicle","Ownership type, vendor/owner, specs, VIN, disclosures, price, location, status"),
("VehicleDocument / Media","Vehicle ID, file reference, type, visibility, checksum, access policy"),
("Inspection","Vehicle ID, inspector, assignment, checklist version, outcome, evidence, limitations"),
("AvailabilityConfirmation","Vehicle ID, vendor, confirmation timestamp, result, source"),
("Enquiry / Deal","Buyer, vehicle, vendor, assigned staff, channel, status, SLA and history"),
("Conversation / Message","Deal ID, participants, channel, content reference, delivery state, audit metadata"),
("Viewing / Reservation","Deal ID, schedule, location access, attendance, terms and status"),
("Offer / OfferVersion","Deal ID, author, amount, expiry, terms, acceptance and version"),
("CommercialAgreement","Ownership model, buyer price, vendor payout, commission/spread, acceptance and expiry"),
("Payment / Settlement","Provider, references, amount, beneficiary, status, reconciliation and approvals"),
("Refund / Dispute","Original payment, reason, evidence, approval, provider reference and outcome"),
("Expense / LedgerEntry","Deal ID, category, amount, tax treatment, account mapping and approval"),
("PartnerAllocation","Period/deal, profit base, combined percentage, allocation, approvals and distributions"),
("GeographicZone","Country/state/city/LGA, coverage tier, operational capacity"),
("InspectorProfile","Identity, qualifications, zones, equipment, performance and conflicts"),
("Delivery / Handover","Deal ID, transporter, milestones, documents, condition and acknowledgements"),
("Notification","Recipient, template, channel, consent, status, retry and timestamp"),
("AuditEvent","Actor, action, entity, before/after reference, timestamp, IP/device metadata")])
pdoc.add_heading("8. Non-functional requirements",1)
table(pdoc,["Area","Requirement"],[
("Performance","Mobile-first; fast first contentful render; paginate large lists; image resizing and lazy loading; cache public catalogue safely"),
("Availability","Graceful degradation if SMS, KYC, payment or WhatsApp provider is unavailable; queues and retries for non-blocking tasks"),
("Security","TLS, encryption at rest, secrets manager, RBAC, MFA, secure cookies/sessions, CSRF protection where applicable, rate limits and audit"),
("Privacy","Data minimisation, purpose limitation, retention schedules, access/export controls, deletion workflows where lawful, processor agreements"),
("Reliability","Idempotent payment and webhook handling, retry-safe jobs, backups, restore tests and monitoring"),
("Scalability","Relational schema, indexes, cursor pagination, background queues, object storage for media, stateless API workers"),
("Accessibility","Keyboard support, semantic forms, labels, contrast, error messages and responsive layouts"),
("Maintainability","Modular services, typed contracts, migrations, automated tests, documented integrations and environment separation"),
("Observability","Structured logs, metrics, traces, error reporting, payment reconciliation dashboard and alerting")])
pdoc.add_heading("9. Recommended technical architecture",1)
pdoc.add_paragraph("Recommended initial architecture: React + Vite + MUI + Framer Motion frontend as a responsive PWA; Cloudflare Workers for API and background orchestration; D1 relational database for transactional entities; R2 for inspection evidence and vehicle media; Queues for notifications, webhook processing and scheduled jobs; CDN/cache for public catalogue assets. Keep the system modular and avoid adding infrastructure products without a demonstrated need.")
bullet(pdoc,"Frontend: public storefront, buyer portal, vendor portal, inspector portal and admin console can share a design system but use role-aware route groups.")
bullet(pdoc,"Backend: versioned API, domain services for inventory, inspections, deals, payments, settlement, identity and notifications.")
bullet(pdoc,"Database: relational constraints and explicit ownership relationships; use migrations and indexed queries.")
bullet(pdoc,"Files: private bucket for identity/document evidence; public/derivative bucket for approved vehicle media; signed access URLs and retention policies.")
bullet(pdoc,"Integrations: payment provider/bank, KYC provider, SMS/email, WhatsApp Business, maps/geocoding and optional vehicle-history checks.")
bullet(pdoc,"Operations: separate development/staging/production, managed secrets, backups, alerting and tested rollback.")
pdoc.add_paragraph("Technology selection is a recommendation, not a hard dependency. If the selected payment/KYC provider or scale profile requires a different deployment arrangement, preserve the domain boundaries and data contracts.")
pdoc.add_heading("10. API and integration requirements",1)
table(pdoc,["Integration","Required behaviour","Selection gate"],[
("Payment/bank","Payment intent, signed webhook, status lookup, refund, settlement instruction, reconciliation","Written confirmation of licensed model and conditional settlement support"),
("KYC","Identity match, liveness where needed, provider reference, review status","Lawful basis, data location, security, retention and contract review"),
("SMS/email","OTP and transactional messages with delivery status","Reliability, cost and Nigerian delivery quality"),
("WhatsApp Business","Template messaging and customer support channel","Consent, approved templates and record synchronisation"),
("Maps/geocoding","State/city/LGA, inspection and viewing coordinates, route/delivery estimates","Privacy and operational accuracy"),
("Vehicle checks","Document/VIN/history checks where authoritative sources exist","Source authority, coverage and evidential limitations")])
pdoc.add_heading("11. Security and privacy controls",1)
for x in [
"Enforce least-privilege RBAC and organisation-level data isolation.",
"Use MFA and step-up approval for finance, bank changes, refunds, role changes and privileged exports.",
"Encrypt identity documents and sensitive evidence; use short-lived signed URLs and access logging.",
"Do not place NIN, full identity documents, bank details or sensitive notes in logs, analytics or public APIs.",
"Verify payment webhooks cryptographically; use idempotency and replay protection.",
"Maintain secure backups, tested restoration, incident response and breach escalation procedures.",
"Define retention and deletion periods for KYC data, inspection evidence, messages and financial records with legal/accounting advice.",
"Complete privacy impact assessment and processor due diligence before identity/liveness integration."
]: bullet(pdoc,x)
pdoc.add_heading("12. MVP scope and release plan",1)
table(pdoc,["Release","Included","Not included / defer"],[
("MVP 1: Controlled marketplace","Public catalogue, vendor onboarding, vehicle submission, inspection scheduling/reporting, admin approval, buyer OTP, enquiry inbox, availability confirmation, basic viewing management, audit","Automated conditional settlement, advanced CRM, subscriptions, auctions, native mobile apps"),
("MVP 2: Deal execution","Offers, negotiation versions, commercial term lock, buyer KYC integration, payment-provider integration after validation, finance reconciliation, settlement approval, refunds, handover","Complex lending/credit underwriting, internal wallet, multi-currency"),
("Release 3: Network expansion","Inspector network, zones, vendor team management, delivery coordination, advanced analytics, WhatsApp automation","Unvalidated nationwide physical guarantees"),
("Release 4: Growth","Buyer sourcing workflows, dealer subscription tools, promoted listings, fleet tools, trade-ins where legally reviewed","High-risk features without proven unit economics/compliance")])
pdoc.add_heading("13. Acceptance criteria for critical workflows",1)
table(pdoc,["Workflow","Acceptance criteria"],[
("Publish vehicle","Cannot publish unless vendor is approved, authority docs are present, inspection outcome is acceptable, reviewer approves and public fields pass validation."),
("Enquiry","Verified buyer requirement is enforced by policy; unique Deal ID is created; staff assignment and audit event are recorded."),
("Availability","A vehicle cannot progress to confirmed viewing/offer/payment without a fresh availability confirmation within configured freshness window."),
("Offer acceptance","Buyer price, vendor payout, company fee, expiry and conditions are versioned and accepted by required parties."),
("Payment","A transaction is not marked paid from client-side input; provider confirmation and reconciliation reference are required."),
("Settlement","Only eligible, reconciled transactions can enter settlement approval; dual approval rules apply; provider/bank result is stored."),
("Refund","Refund links to original payment, has reason/evidence/approval, is sent through approved route and is reconciled."),
("Role security","A user cannot access another buyer/vendor's restricted records by changing an ID or URL."),
("Audit","Sensitive changes and approvals are attributable and cannot be silently overwritten.")])
pdoc.add_heading("14. Test strategy",1)
bullet(pdoc,"Unit tests for pricing, commissions, status transitions, permissions and settlement eligibility.")
bullet(pdoc,"Integration tests for payment webhooks, idempotency, provider timeouts, refunds and reconciliation.")
bullet(pdoc,"End-to-end tests for vendor submission, inspection, publication, enquiry, viewing, offer, payment and handover.")
bullet(pdoc,"Security tests for privilege escalation, IDOR, session security, file access, webhook forgery and sensitive data leakage.")
bullet(pdoc,"Load tests for search, listing pages, image delivery and admin inventory views.")
bullet(pdoc,"Operational tests for provider outage, queue retry, database restore, stale listing automation and staff offboarding.")
pdoc.add_heading("15. Analytics and event tracking",1)
pdoc.add_paragraph("Track business events rather than collecting unnecessary personal data: listing submitted/approved/published, availability confirmed/expired, enquiry created/qualified, viewing booked/completed, offer submitted/accepted, payment confirmed, settlement completed, refund initiated/completed, deal completed/cancelled and complaint opened/resolved. Use pseudonymous identifiers in analytics and role-restrict exports.")
pdoc.add_heading("16. Open product decisions",1)
table(pdoc,["Decision","Status / dependency"],[
("Brand and domain","Pending brand shortlist and legal name/trademark checks"),
("Operating hub and first zones","Pending partner decision"),
("Buyer KYC provider and threshold","Pending privacy/legal assessment and provider due diligence"),
("Payment provider/settlement route","Critical blocker; must be legally validated before third-party funds flow"),
("Vendor commission rules","Pending commercial policy"),
("Inspection checklist and fee schedule","Pending operations/technical review"),
("Reservation/deposit rules","Pending legal review"),
("Refund policy","Pending legal and provider review"),
("Partner allocation implementation","Pending signed definition of profit pool and individual split"),
("Accounting integration","Choose after accountant defines chart of accounts and reconciliation needs"),
("Delivery partners","Optional post-MVP")])
pdoc.add_heading("17. Delivery governance and definition of done",1)
pdoc.add_paragraph("Each feature must have a product owner, workflow description, permission matrix, data model, acceptance tests, failure states, audit requirements and operational owner. A feature is not done when the screen looks complete; it is done when permissions, validation, error handling, logs, tests, accessibility and support procedures are complete.")
pdoc.add_paragraph("Recommended delivery order: business/legal decisions → domain model and permissions → inventory/inspection → buyer/vendor workflows → deal management → payment integration → settlement and refunds → reporting and scale.")
pdoc.add_heading("18. Regulatory and business references",1)
for x in [
"CBN PSP categorisation circular: https://www.cbn.gov.ng/out/2020/ccd/categorization%20of%20psps.pdf",
"NDPC and Nigeria Data Protection Act guidance: https://ndpc.gov.ng/",
"FCCPC consumer rights and responsibilities: https://fccpc.gov.ng/consumers/consumer-rights-responsibilities/rights-responsibilities/",
"CAC company registration: https://www.cac.gov.ng/services/company-registration"
]: bullet(pdoc,x)
pdoc.add_paragraph("This PRD specifies product behaviour, not legal permission. Payment custody, conditional settlement, KYC/biometrics, vehicle-dealer operations and consumer remedies must be validated by qualified Nigerian professionals and the selected regulated providers before production use.")
prd=out/"Managed_Vehicle_Marketplace_Software_PRD.docx"
pdoc.save(prd)

print(f"Created:\n{bp}\n{prd}")
Created:
/mnt/data/Managed_Vehicle_Marketplace_Master_Business_Plan.docx
/mnt/data/Managed_Vehicle_Marketplace_Software_PRD.docx
I’ll develop this into two coordinated working documents:

Master Business Plan — the business model, operations, revenue and profit structure, governance, legal and regulatory considerations, risk controls, launch strategy and financial planning framework.

Software Product Requirements Document (PRD) — the complete platform scope, user roles, workflows, modules, data architecture, security, integrations, payment and settlement processes, and phased implementation plan.

I’ll treat the nationwide, inspection-first marketplace as the core business; distinguish company-owned vehicles from third-party consignment; and preserve the combined 20% partner profit allocation without assuming an ownership split. Where decisions or legal validations are still outstanding, I’ll identify them rather than invent answers.

1. Master Business Plan

Business strategy, operations, revenue, governance, risks and launch plan

Download Master Business Plan
2. Software Product Requirements Document

Platform modules, user journeys, permissions, architecture, data model and implementation phases

Download Software PRD
Important decisions carried into both documents
Nationwide digital marketplace, with physical inspection coverage expanded in stages.

Company-owned and third-party inventory handled as separate business models.

Centralised buyer enquiries and vendor communication.

Mandatory physical inspection and availability reconfirmation.

Controlled transaction and settlement workflows.

Combined 20% partner profit allocation, without assuming equal equity or an individual partner split.

React, Vite, MUI, Cloudflare Workers, D1 and R2 as the proposed initial technology foundation.

One critical issue before accepting payments
The payment arrangement needs professional validation. The CBN's published payment-provider categorisation restricts which licensed providers may hold customer funds. The business should not assume that a normal merchant account or split-payment API provides lawful conditional escrow. 

Central Bank of Nigeria

The plan also flags consumer protection and data protection requirements for legal review. 

FCCPC
+2

My recommendation for the next stage: settle the remaining business decisions, then create the financial model and implementation blueprint before writing application code. The two documents provide the foundation for that work.


Managed_Vehicle_Marketplace_Master_Business_Plan.docx

Managed_Vehicle_Marketplace_Software_PRD.docx
Proceed
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Border, Side, Alignment
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from pathlib import Path

base=Path("/mnt/data")
# ---------- Financial model workbook ----------
wb=Workbook()
ws=wb.active; ws.title="Read Me"
ws["A1"]="MANAGED VEHICLE MARKETPLACE — FINANCIAL MODEL"
ws["A1"].font=Font(size=16,bold=True,color="17324D")
ws["A3"]="Purpose"
ws["A3"].font=Font(bold=True,color="245B83")
ws["A4"]="Editable planning model. Replace yellow input cells with quotes, partner decisions and actual pilot data. All figures are illustrative placeholders until populated."
ws["A6"]="Workbook flow"
for c in ["A6"]: ws[c].font=Font(bold=True,color="245B83")
notes=[
"1. Assumptions: enter currency, volumes, rates, operating costs and capital inputs.",
"2. Unit Economics: calculate contribution per owned-stock and third-party deal.",
"3. Scenarios: compare conservative, base and upside monthly deal volumes.",
"4. 24-Month Forecast: enter monthly deal volumes; formulas calculate contribution, fixed costs and cash movement.",
"5. Startup Budget: enter one-off setup costs and initial working capital needs.",
"6. Partner Allocation: model the combined 20% allocation only after the profit pool and individual split are contractually defined."
]
for i,n in enumerate(notes,7): ws.cell(i,1,n)
ws["A15"]="Important"
ws["A15"].font=Font(bold=True,color="C00000")
ws["A16"]="This is a planning tool, not an investment recommendation, accounting opinion or forecast. It does not model statutory tax in detail or assume that all sales cash is company revenue."
ws.column_dimensions["A"].width=115
ws.freeze_panes="A3"

ass=wb.create_sheet("Assumptions")
ass.append(["INPUT","VALUE","NOTES"])
inputs=[
("Currency","NGN","Model currency"),
("Owned-stock share of completed deals",0.25,"Editable assumption; proportion of completed deals"),
("Third-party share of completed deals",0.75,"Should total 100% with owned-stock share"),
("Average owned vehicle selling price",0,"Enter realistic average sale price"),
("Average owned vehicle acquisition cost",0,"Enter actual average purchase cost"),
("Average owned reconditioning cost",0,"Per owned deal"),
("Average owned inspection/document cost",0,"Per owned deal"),
("Average owned other direct costs",0,"Transport, transfer, payment fees, etc."),
("Average third-party buyer price",0,"Not automatically company revenue"),
("Average third-party vendor payout",0,"Agreed vendor net payout"),
("Average third-party direct deal costs",0,"Company-borne direct costs"),
("Monthly fixed operating costs",0,"Staff, rent, internet, software, utilities, admin"),
("Combined partner allocation rate",0.20,"Currently proposed combined allocation; define profit pool in signed agreement"),
("Monthly reserve rate",0.10,"Planning placeholder against eligible positive contribution"),
("Monthly owned deals - base",0,"Enter achievable volume"),
("Monthly third-party deals - base",0,"Enter achievable volume"),
("Monthly owned deals - conservative",0,"Downside case"),
("Monthly third-party deals - conservative",0,"Downside case"),
("Monthly owned deals - upside",0,"Upside case"),
("Monthly third-party deals - upside",0,"Upside case"),
("Opening unrestricted business cash",0,"Do not include vendor proceeds held for settlement"),
("Initial capital available",0,"Partner/investor capital actually committed"),
]
for r in inputs: ass.append(list(r))
for row in range(2,ass.max_row+1):
    ass.cell(row,2).fill=PatternFill("solid",fgColor="FFF2CC")
    ass.cell(row,2).font=Font(color="7F6000")
ass.column_dimensions["A"].width=43; ass.column_dimensions["B"].width=20; ass.column_dimensions["C"].width=75
ass.freeze_panes="A2"
# format percentages
for r in [3,4,14,15]:
    ass.cell(r,2).number_format="0.0%"

ue=wb.create_sheet("Unit Economics")
ue.append(["METRIC","OWNED STOCK","THIRD-PARTY","NOTES"])
rows=[
("Company revenue per deal","=Assumptions!B5","=Assumptions!B10-Assumptions!B11","Owned sale revenue shown for management illustration; accounting recognition must be confirmed."),
("Vehicle/vendor cost","=Assumptions!B6","=Assumptions!B11","Acquisition cost vs vendor payout."),
("Reconditioning","=Assumptions!B7","=0","Owned-stock cost."),
("Inspection/document cost","=Assumptions!B8","=0","Enter third-party inspection cost in direct costs if company pays."),
("Other direct costs","=Assumptions!B9","=Assumptions!B12","Deal-specific costs."),
("Net contribution per deal","=B2-B3-B4-B5-B6","=C2-C3-C4-C5-C6","Before fixed overhead, tax and reserves.")
]
for r in rows: ue.append(list(r))
for col in range(2,4):
    for row in range(2,8): ue.cell(row,col).number_format='"₦"#,##0;[Red]-"₦"#,##0'
ue.column_dimensions["A"].width=36; ue.column_dimensions["B"].width=22; ue.column_dimensions["C"].width=22; ue.column_dimensions["D"].width=85

sc=wb.create_sheet("Scenarios")
sc.append(["SCENARIO","OWNED DEALS / MONTH","THIRD-PARTY DEALS / MONTH","TOTAL DEALS","MONTHLY CONTRIBUTION","FIXED COSTS","OPERATING RESULT BEFORE TAX","ILLUSTRATIVE 20% ALLOCATION*"])
for r, name, o, t in [
(2,"Conservative","=Assumptions!B18","=Assumptions!B19"),
(3,"Base","=Assumptions!B16","=Assumptions!B17"),
(4,"Upside","=Assumptions!B20","=Assumptions!B21")]:
    sc.cell(r,1,name); sc.cell(r,2,o); sc.cell(r,3,t)
    sc.cell(r,4,f"=B{r}+C{r}")
    sc.cell(r,5,f"=B{r}*'Unit Economics'!B7+C{r}*'Unit Economics'!C7")
    sc.cell(r,6,"=Assumptions!B13")
    sc.cell(r,7,f"=E{r}-F{r}")
    sc.cell(r,8,f"=MAX(0,G{r})*Assumptions!B14")
sc["A7"]="*Illustrative only: assumes allocation is applied to positive operating result before tax and reserves. Replace with the signed definition of distributable profit."
sc.merge_cells("A7:H7"); sc["A7"].alignment=Alignment(wrap_text=True)
for c in range(1,9): sc.column_dimensions[get_column_letter(c)].width=24
sc.column_dimensions["A"].width=22

fc=wb.create_sheet("24-Month Forecast")
headers=["MONTH","OWNED DEALS","THIRD-PARTY DEALS","TOTAL DEALS","CONTRIBUTION","FIXED COSTS","OPERATING RESULT","RESERVE*","CASH CHANGE BEFORE TAX/CAPEX"]
fc.append(headers)
for i in range(1,25):
    r=i+1
    fc.cell(r,1,f"Month {i}")
    fc.cell(r,2,"=Assumptions!B16")
    fc.cell(r,3,"=Assumptions!B17")
    fc.cell(r,4,f"=B{r}+C{r}")
    fc.cell(r,5,f"=B{r}*'Unit Economics'!B7+C{r}*'Unit Economics'!C7")
    fc.cell(r,6,"=Assumptions!B13")
    fc.cell(r,7,f"=E{r}-F{r}")
    fc.cell(r,8,f"=MAX(0,G{r})*Assumptions!B15")
    fc.cell(r,9,f"=G{r}-H{r}")
fc["A27"]="*Reserve rate is a planning assumption, not a legally prescribed reserve. Excludes tax, acquisition funding timing, capex, debt, refunds and distributions."
fc.merge_cells("A27:I27"); fc["A27"].alignment=Alignment(wrap_text=True)
for c in range(1,10): fc.column_dimensions[get_column_letter(c)].width=23

bud=wb.create_sheet("Startup Budget")
bud.append(["COST CATEGORY","ESTIMATED COST (NGN)","QUOTE / SOURCE","ONE-OFF OR RECURRING","NOTES"])
budget_items=[
"Company incorporation and professional fees","Legal review and contract drafting","Accounting and tax setup","Regulatory/licensing checks","Brand identity and domain","Website/product design and development","Cloud hosting and storage setup","KYC onboarding / integration","Payment integration and compliance review","Inspection tools and equipment","Inspector recruitment and training","Pilot inspection costs","Office/depot setup","Staff recruitment and initial payroll","Marketing and launch","Insurance","Transport and logistics setup","Customer support setup","Contingency","Initial working capital for owned inventory","Refund/dispute liquidity reserve"
]
for item in budget_items: bud.append([item,0,"","", ""])
for r in range(2,bud.max_row+1): bud.cell(r,2).fill=PatternFill("solid",fgColor="FFF2CC")
total=bud.max_row+1
bud.cell(total,1,"TOTAL STARTUP REQUIREMENT")
bud.cell(total,2,f"=SUM(B2:B{total-1})")
bud.cell(total,1).font=Font(bold=True); bud.cell(total,2).font=Font(bold=True)
for col,w in {"A":44,"B":22,"C":28,"D":22,"E":55}.items(): bud.column_dimensions[col].width=w
bud.freeze_panes="A2"

pa=wb.create_sheet("Partner Allocation")
pa.append(["PERIOD / DEAL","ELIGIBLE DISTRIBUTABLE PROFIT","COMBINED RATE","COMBINED ALLOCATION","PARTNER A SHARE %","PARTNER A AMOUNT","PARTNER B SHARE %","PARTNER B AMOUNT","APPROVED BY / DATE"])
for i in range(2,22):
    pa.cell(i,3,"=Assumptions!B14")
    pa.cell(i,4,f"=B{i}*C{i}")
    pa.cell(i,5,0.5); pa.cell(i,6,f"=D{i}*E{i}")
    pa.cell(i,7,0.5); pa.cell(i,8,f"=D{i}*G{i}")
    for c in [2,5,7]: pa.cell(i,c).fill=PatternFill("solid",fgColor="FFF2CC")
    for c in [3,5,7]: pa.cell(i,c).number_format="0.0%"
    for c in [2,4,6,8]: pa.cell(i,c).number_format='"₦"#,##0;[Red]-"₦"#,##0'
pa["A23"]="Default 50/50 split is a modelling placeholder only—not an agreed partner split. Replace after written agreement. Profit base must be formally defined."
pa.merge_cells("A23:I23"); pa["A23"].alignment=Alignment(wrap_text=True)
for c,w in enumerate([25,26,15,24,18,23,18,23,28],1): pa.column_dimensions[get_column_letter(c)].width=w

# common styles
for sheet in wb.worksheets:
    sheet.sheet_view.showGridLines=False
    for cell in sheet[1]:
        cell.fill=PatternFill("solid",fgColor="17324D")
        cell.font=Font(color="FFFFFF",bold=True,size=9)
        cell.alignment=Alignment(wrap_text=True,vertical="center")
    sheet.row_dimensions[1].height=30
    for row in sheet.iter_rows(min_row=2):
        for cell in row:
            cell.alignment=Alignment(vertical="top",wrap_text=True)
    sheet.freeze_panes = sheet.freeze_panes or "A2"

xlsx=base/"Managed_Vehicle_Marketplace_Financial_Model.xlsx"
wb.save(xlsx)

# ---------- Implementation blueprint ----------
doc=Document()
sec=doc.sections[0]; sec.top_margin=Inches(.7); sec.bottom_margin=Inches(.7); sec.left_margin=Inches(.8); sec.right_margin=Inches(.8)
styles=doc.styles
styles["Normal"].font.name="Aptos"; styles["Normal"].font.size=Pt(9.5)
for st,size,color in [("Title",24,"17324D"),("Heading 1",16,"17324D"),("Heading 2",12,"245B83"),("Heading 3",10,"245B83")]:
    styles[st].font.name="Aptos Display"; styles[st].font.size=Pt(size); styles[st].font.bold=True; styles[st].font.color.rgb=RGBColor.from_string(color)
p=doc.add_paragraph(); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
r=p.add_run("IMPLEMENTATION BLUEPRINT"); r.bold=True; r.font.size=Pt(24); r.font.color.rgb=RGBColor(23,50,77)
p=doc.add_paragraph(); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
r=p.add_run("Managed Vehicle Marketplace & Digital Dealership"); r.italic=True
p=doc.add_paragraph(); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
p.add_run("Architecture • Delivery sequence • Data boundaries • Security • Operations").font.size=Pt(9)
doc.add_page_break()

def H(t,l=1): doc.add_heading(t,l)
def P(t): doc.add_paragraph(t)
def B(t): doc.add_paragraph(t,style="List Bullet")
def N(t): doc.add_paragraph(t,style="List Number")
def T(headers,rows):
    tb=doc.add_table(rows=1,cols=len(headers)); tb.style="Table Grid"
    for i,h in enumerate(headers):
        c=tb.rows[0].cells[i]; c.text=h
        sh=OxmlElement("w:shd"); sh.set(qn("w:fill"),"17324D"); c._tc.get_or_add_tcPr().append(sh)
        for rr in c.paragraphs[0].runs: rr.font.bold=True; rr.font.color.rgb=RGBColor(255,255,255); rr.font.size=Pt(8)
    for row in rows:
        cells=tb.add_row().cells
        for i,v in enumerate(row):
            cells[i].text=str(v)
            for pp in cells[i].paragraphs:
                for rr in pp.runs: rr.font.size=Pt(8)
    doc.add_paragraph()
H("1. Architecture decision summary")
P("Build a modular, mobile-first Progressive Web App (PWA) with a shared design system and distinct role-based workspaces. Keep the initial architecture deliberately small: React + Vite + MUI + Framer Motion; Cloudflare Workers for API/domain services; D1 for relational data; R2 for media and private evidence; Queues for asynchronous work; scheduled Workers for reminders and stale-listing automation.")
T(["Layer","Recommended responsibility","Boundary"],[
("Web client","Public marketplace, buyer, vendor, inspector and admin experiences","No secrets, no payment truth, no privileged policy decisions"),
("API / domain services","Authentication, permissions, inventory, inspection, deals, payment orchestration, reporting","All business rules enforced server-side"),
("Relational data","Users, organisations, vehicles, inspections, deals, offers, ledger and audit","Transactional constraints and migration-managed schema"),
("Object storage","Vehicle images, inspection evidence and restricted identity documents","Private-by-default; signed access; separate public derivatives"),
("Queues / schedules","Notifications, webhooks, reminders, retries and background reports","Idempotent consumers and dead-letter handling"),
("External providers","KYC, payment/bank, SMS/email, WhatsApp, maps and vehicle checks","Adapter layer; provider-specific details isolated")])
H("2. Application domains and service boundaries")
T(["Domain","Owns","Must not own"],[
("Identity & Access","Users, sessions, MFA, roles, organisation memberships","Vehicle deal logic"),
("Vendor Management","Vendor verification, agreements, bank verification status, dealer teams","Payment custody"),
("Inventory","Vehicle records, specs, ownership model, documents, price and status history","Inspection outcome approval"),
("Inspection","Assignments, checklists, findings, evidence and report versions","Listing publication authority"),
("Publication/Search","Approved public listing projection, search filters and SEO metadata","Private vendor data"),
("Buyer & CRM","Buyer profile, verification state, enquiry, communication preferences","Unrestricted KYC payloads"),
("Deal Management","Viewing, offers, negotiation, commercial terms, deal state","Provider's custody of funds"),
("Payments & Settlement","Payment intents, provider events, reconciliation and settlement requests","Unlicensed holding of third-party funds"),
("Finance","Revenue, vendor payable, direct costs, fees, refunds and partner allocation","Silent manual balance changes"),
("Support & Disputes","Cases, evidence, SLA and resolution","Unreviewed refund execution"),
("Audit & Reporting","Audit events, metrics, exports and period-close snapshots","Mutation of source transactions")])
H("3. Suggested repository structure")
P("Use a monorepo or a carefully separated repository with shared types and domain contracts. Avoid a single giant component or one oversized API handler.")
code="""vehicle-marketplace/
  apps/
    web/
      src/
        app/                 # routing, providers, layouts
        design-system/       # tokens, components, form patterns
        features/
          public/
          buyer/
          vendor/
          inspector/
          admin/
        lib/                 # API client, validation, analytics
    worker/
      src/
        routes/
        middleware/
        domains/
          identity/
          vendors/
          inventory/
          inspections/
          deals/
          payments/
          finance/
          support/
          notifications/
        jobs/
        adapters/
        db/
  packages/
    contracts/               # shared request/response schemas
    validation/              # shared schema definitions
    permissions/             # role and capability definitions
    domain-types/
  migrations/
  tests/
    unit/
    integration/
    e2e/
  docs/
    architecture/
    operations/
    security/
"""
pp=doc.add_paragraph()
rr=pp.add_run(code); rr.font.name="Consolas"; rr.font.size=Pt(8)
H("4. Data design rules")
for x in [
"Use stable UUID/ULID identifiers; never expose sequential database IDs as authorisation.",
"Every business record should include created_at, updated_at, created_by and status/history where applicable.",
"Use explicit ownership_type and seller_of_record fields on vehicles/deals; do not infer ownership from whether vendor_id is null.",
"Store money as integer minor units (kobo) with explicit currency and rounding rules; never use floating point for financial calculations.",
"Store confidential asking floors and vendor payouts in restricted tables or columns with server-side field-level access controls.",
"Represent state changes as events or append-only history rows; do not rely only on a mutable status column.",
"Use database constraints for uniqueness, foreign keys and valid relationships; validate again at API boundaries.",
"Keep uploaded object metadata, content hash, MIME type, size, owner, visibility and retention classification.",
"Use separate financial records for buyer payment, vendor payable, company fee, provider fee, refund and settlement."
]: B(x)
H("5. Core relational model — first-pass table set")
T(["Table family","Initial tables"],[
("Access","users, sessions, roles, permissions, user_roles, organisations, organisation_members"),
("Verification","verification_cases, verification_events, consent_records"),
("Vendor","vendor_profiles, vendor_documents, vendor_agreements, settlement_accounts, settlement_account_changes"),
("Inventory","vehicles, vehicle_specs, vehicle_disclosures, vehicle_documents, vehicle_media, vehicle_status_events, vehicle_price_events"),
("Inspection","inspectors, inspector_zones, inspection_assignments, inspection_checklist_templates, inspection_reports, inspection_items, inspection_evidence, inspection_reviews"),
("Availability","availability_requests, availability_confirmations"),
("Buyer & CRM","buyer_profiles, saved_vehicles, enquiries, deals, deal_assignments, conversations, messages"),
("Sales","viewings, reservations, offers, offer_versions, commercial_agreements, agreement_acceptances"),
("Money","payment_intents, provider_events, payment_reconciliations, vendor_payables, settlements, refunds, ledger_entries, expenses, partner_allocations"),
("Operations","geographic_zones, delivery_jobs, handover_records, support_cases, complaints, notifications, audit_events")])
H("6. Security architecture")
H("6.1 Authentication and authorisation",2)
for x in [
"Use secure, HTTP-only, SameSite cookies for browser sessions; rotate session identifiers after authentication and privilege changes.",
"Apply RBAC plus resource ownership checks. A buyer can access only their own deals; a vendor can access only its organisation's vehicles and assigned deal data.",
"Use MFA for all staff and step-up authentication for financial actions, identity exports, bank changes and role administration.",
"Keep privileged service credentials server-side in managed secrets; never ship API keys in the Vite bundle.",
"Use CSRF protection for cookie-authenticated state-changing requests and strict CORS allowlists."
]: B(x)
H("6.2 Sensitive files and privacy",2)
for x in [
"Separate public vehicle media from private identity, title and inspection evidence.",
"Use short-lived signed URLs, content-type/size validation, malware scanning where available and access audit.",
"Do not expose raw NIN, full identity documents, bank account numbers or biometric payloads to general admin roles.",
"Set data retention and deletion schedules with counsel; keep only what is necessary for legal, accounting, dispute and safety purposes.",
"Complete a privacy impact assessment before integrating liveness/biometric KYC."
]: B(x)
H("6.3 Payment security",2)
for x in [
"All payment state transitions originate from verified provider callbacks or provider-side status checks.",
"Verify webhook signatures, timestamp/replay constraints and idempotency; store raw provider event references and processing outcome.",
"Never trust browser redirects, screenshots, SMS or a buyer-supplied transaction reference as final payment proof.",
"Use maker-checker approvals for high-value settlement, refunds and settlement-account changes.",
"Do not represent an internal ledger as escrow or store customer balances as a wallet unless the legal/payment structure explicitly authorises it."
]: B(x)
H("7. API conventions")
P("Use versioned REST endpoints initially; use consistent resource naming, pagination, validation errors, request IDs and idempotency for money-moving operations.")
T(["Example endpoint","Purpose","Key permission"],[
("POST /v1/vendor/vehicles","Create a vehicle submission","Approved vendor"),
("POST /v1/vehicles/{id}/submit","Submit for review","Vehicle owner/vendor staff"),
("POST /v1/inspections/{id}/submit","Submit inspection report","Assigned inspector"),
("POST /v1/vehicles/{id}/availability-confirmations","Confirm current stock","Authorised vendor staff / operations"),
("POST /v1/enquiries","Create buyer enquiry","Verified buyer per policy"),
("POST /v1/deals/{id}/offers","Create offer/counter-offer","Deal participant / authorised staff"),
("POST /v1/deals/{id}/commercial-lock","Lock accepted terms","Operations with required approvals"),
("POST /v1/payment-intents","Create provider payment intent","Finance/deal service"),
("POST /v1/webhooks/{provider}","Receive provider events","Provider signature validation"),
("POST /v1/settlements/{id}/approve","Approve eligible settlement","Finance approver + checker")])
H("8. Transaction integrity and finance")
for x in [
"Use a double-entry or otherwise accountant-approved ledger design for company accounting; do not use a mutable 'balance' field as the source of truth.",
"Keep marketplace operational status separate from financial status. A deal may be commercially accepted while payment is pending.",
"Track gross vehicle price, vendor payout, company commission/spread, taxes, provider charges, direct expenses and refund liabilities separately.",
"Do not count third-party vendor proceeds as company revenue merely because a buyer pays through an approved provider.",
"Define when the 20% combined partner allocation becomes eligible and how losses, reserves, tax and shared overhead affect the base.",
"Close each accounting period with reconciliation, review, approval and a locked snapshot; corrections should be journalled."
]: B(x)
H("9. UX and design system")
P("Use a clean, confidence-building automotive commerce interface. Prioritise clear vehicle photography, transparent price and condition information, strong filter usability, legible inspection summaries and obvious next steps. Admin interfaces should optimise throughput and error prevention rather than decorative visuals.")
for x in [
"Design mobile-first; vendor and inspector workflows must work reliably on mid-range Android devices and variable connectivity.",
"Use accessible form labels, clear validation, keyboard navigation, adequate contrast and plain-language status descriptions.",
"Use progressive disclosure for long vehicle forms; save drafts and support upload retry.",
"Make public and private fields visually and technically distinct.",
"Display freshness labels such as 'Availability confirmed on…' and inspection scope/date.",
"Provide loading, empty, offline/poor-network, retry, permission-denied and provider-outage states."
]: B(x)
H("10. Build sequence and dependency gates")
T(["Sprint group","Build outcome","Dependency / exit gate"],[
("0. Product foundation","Repo, environments, CI, design system, schema/migrations, audit framework, auth/RBAC","Role matrix and data classification approved"),
("1. Vendor + inventory","Vendor onboarding, dealer teams, vehicle forms, media upload, document access","Vendor terms and data fields agreed"),
("2. Inspection + publication","Inspector assignment, checklist, evidence, review, listing approval and public catalogue","Inspection SOP and publication rules approved"),
("3. Buyer + enquiry","Buyer accounts, OTP, verification adapter, saved vehicles, enquiry inbox and assignments","KYC threshold and privacy basis confirmed"),
("4. Deal workflow","Availability confirmation, viewing, offers, negotiation, commercial term lock","Vendor payout/commission contract fields finalised"),
("5. Payment + finance","Provider adapter, webhooks, reconciliation, settlement, refunds, ledger and partner allocation","Written legal/provider approval for payment structure"),
("6. Operations + expansion","Notifications, reports, zones, inspector network, delivery, monitoring","Pilot operational metrics and controls proven")])
H("11. Test and release gates")
for x in [
"Unit tests: pricing calculations, ownership branching, permissions, state transitions and partner allocation.",
"Integration tests: database constraints, file access, KYC adapter, payment webhooks, idempotency, refunds and provider outage.",
"E2E tests: vendor submission through inspection/publication; buyer enquiry through handover; vendor settlement statement.",
"Security tests: IDOR, cross-tenant access, privilege escalation, session fixation, file URL leakage, webhook forgery and secret leakage.",
"Operational tests: backup restore, queue retry, notification failure, stale listing auto-hide and staff offboarding.",
"Release gate: no unresolved critical security issues, no failed payment reconciliation tests, approved legal terms, tested backup restore and named operational owner."
]: B(x)
H("12. Deployment and environments")
T(["Environment","Purpose","Controls"],[
("Local","Developer work and seeded test data","No production data or production secrets"),
("Staging","Provider sandbox, UAT and release candidate","Separate database/buckets/secrets; test accounts"),
("Production","Live users and transactions","Restricted deploy access, approvals, monitoring, backups and incident plan")])
P("Deploy frontend and Worker API with environment-specific bindings. Use database migrations in a controlled release step. Maintain rollback instructions for code and forward-fix procedures for schema changes. Never roll back financial records by destructive database restore without reconciliation.")
H("13. Operational dashboards and alerts")
for x in [
"Payment events received but not reconciled; settlement stuck; refund overdue.",
"Vendor availability confirmation overdue; listing automatically hidden; enquiry response SLA breached.",
"Inspection assignment overdue; report pending review; unusually high inspector failure/rework rate.",
"Repeated failed logins, MFA reset, privileged role change, suspicious export or bank-account modification.",
"Queue backlog, webhook errors, elevated API latency, database saturation, storage growth and backup failure."
]: B(x)
H("14. Launch readiness checklist")
for x in [
"Legal entity, partner agreement, ownership and combined profit allocation documented.",
"Vendor, buyer, inspector and privacy documents reviewed by Nigerian counsel.",
"Payment provider confirms exact marketplace settlement/refund arrangement in writing.",
"Inspection checklist, inspector contracts, service zones and report limitations approved.",
"Buyer verification provider, privacy impact assessment and retention policy approved.",
"Role matrix, MFA, audit logs, backup/restore and incident response tested.",
"Pilot vendor cohort and inspected inventory secured; customer support and complaint process staffed.",
"Unit economics and startup cash budget populated with real quotations and signed capital commitments."
]: B("☐ "+x)
H("15. Decisions required before implementation is locked")
T(["Decision","Why it affects the build"],[
("Initial operating hub and first service zones","Determines inspector scheduling, location taxonomy and service promises"),
("Brand and domain","Affects identity, SEO, email, public copy and CAC/trademark checks"),
("Equity, capital and partner authority","Determines privileged approval model and reporting visibility"),
("Definition of combined 20% profit pool","Determines finance ledger and partner allocation logic"),
("Commission/payout rules","Determines commercial agreement and deal lock fields"),
("KYC level and provider","Determines identity flow, data storage, privacy and cost"),
("Payment provider and legal structure","Critical dependency for payment, settlement and refund design"),
("Inspection fees and quality standard","Determines inspector workflow, cost model and buyer disclosure"),
("Reservation and cancellation rules","Determines payment/refund and deal state machines")])
H("16. Final implementation recommendation")
P("Do not start by building every portal and feature simultaneously. First prove the operating loop: onboard a trustworthy vendor → submit a vehicle → inspect and approve it → keep stock current → receive a verified buyer enquiry → coordinate a viewing → record an offer → complete a legally valid sale and handover → reconcile the economics. The MVP should make this loop reliable, auditable and measurable. Expand only after the pilot demonstrates trust, conversion and positive contribution per completed deal.")
P("The payment/settlement component is a gated workstream. Build a provider adapter and payment-state model, but do not activate third-party fund collection or conditional settlement until the chosen structure has written provider confirmation and independent Nigerian legal review.")
blue=base/"Managed_Vehicle_Marketplace_Implementation_Blueprint.docx"
doc.save(blue)

print("Created files:")
print(xlsx)
print(bp if 'bp' in globals() else '')
print(blue)
Created files:
/mnt/data/Managed_Vehicle_Marketplace_Financial_Model.xlsx
/mnt/data/Managed_Vehicle_Marketplace_Master_Business_Plan.docx
/mnt/data/Managed_Vehicle_Marketplace_Implementation_Blueprint.docx
The next stage is ready. I've prepared the financial planning model and technical implementation blueprint to complement the two documents already produced.

New documents
3. Financial Model (Excel)

Editable assumptions, unit economics, scenarios, 24-month forecast, startup budget and partner allocation.

Download Financial Model
4. Technical Implementation Blueprint

System architecture, database structure, API boundaries, security, development sequence and release requirements.

Download Implementation Blueprint
How the financial model works
The workbook separates:

Company-owned vehicle trading margins.

Third-party vendor commissions or authorised price spreads.

Monthly operating costs.

Conservative, base and upside scenarios.

Startup costs and working capital.

The proposed combined 20% partner allocation.

Important: Yellow cells are editable assumptions. The default partner split in the workbook is only a modelling placeholder, not an agreed arrangement. Enter actual quotations and decisions before relying on its outputs.

Recommended order of work now
Business decisions: settle equity, capital, partner responsibilities, profit allocation and commercial terms.

Legal and payment validation: confirm the company structure, dealership obligations, KYC requirements and third-party settlement arrangement.

Financial validation: populate the workbook with real costs, vendor terms and expected transaction volumes.

Product specification: finalise the PRD and implementation blueprint.

Development: build and test the operational workflow before expanding into advanced features.

The next decision I need
Which location should we use as the initial physical operating hub, even though the platform will serve customers nationwide?

This determines the first inspection network, logistics assumptions, staffing budget and pilot launch plan.


Managed_Vehicle_Marketplace_Financial_Model.xlsx

Managed_Vehicle_Marketplace_Implementation_Blueprint.docx
Port Harcourt
Port Harcourt, Rivers State, will be the initial physical operating hub. The business will retain nationwide digital reach, with inspection and operational coverage expanding progressively from Port Harcourt.

This gives us a practical launch structure:

Initial operating model
Area

Initial approach

Headquarters / operations

Port Harcourt

Initial inspection network

Port Harcourt and surrounding areas

Initial vendor acquisition

Rivers State dealers, private owners and importers

Buyer coverage

Nationwide

Viewing coordination

Port Harcourt initially, with approved partner locations elsewhere

Vehicle delivery

Third-party transport partners where required

Expansion

Other South-South states, then the remaining geopolitical zones

Recommended first expansion sequence
Port Harcourt / Rivers State

Bayelsa and Akwa Ibom

Delta and Cross River

Lagos and Abuja

Other states through vetted inspection partners

This is an operational rollout sequence, not a restriction on buyers or vendors registering from other states.

Next, we should establish the Port Harcourt pilot budget and operating capacity, including the initial team, inspection equipment, office requirements, vendor acquisition, marketing and working capital for owned inventory.

MANAGED VEHICLE MARKETPLACE — FINANCIAL MODEL

Purpose
Editable planning model. Replace yellow input cells with quotes, partner decisions and actual pilot data. All figures are illustrative placeholders until populated.

Workbook flow
1. Assumptions: enter currency, volumes, rates, operating costs and capital inputs.
2. Unit Economics: calculate contribution per owned-stock and third-party deal.
3. Scenarios: compare conservative, base and upside monthly deal volumes.
4. 24-Month Forecast: enter monthly deal volumes; formulas calculate contribution, fixed costs and cash movement.
5. Startup Budget: enter one-off setup costs and initial working capital needs.
6. Partner Allocation: model the combined 20% allocation only after the profit pool and individual split are contractually defined.


Important
This is a planning tool, not an investment recommendation, accounting opinion or forecast. It does not model statutory tax in detail or assume that all sales cash is company revenue.


INPUT	VALUE	NOTES
Currency	NGN	Model currency
Owned-stock share of completed deals	25.0%	Editable assumption; proportion of completed deals
Third-party share of completed deals	75.0%	Should total 100% with owned-stock share
Average owned vehicle selling price	0	Enter realistic average sale price
Average owned vehicle acquisition cost	0	Enter actual average purchase cost
Average owned reconditioning cost	0	Per owned deal
Average owned inspection/document cost	0	Per owned deal
Average owned other direct costs	0	Transport, transfer, payment fees, etc.
Average third-party buyer price	0	Not automatically company revenue
Average third-party vendor payout	0	Agreed vendor net payout
Average third-party direct deal costs	0	Company-borne direct costs
Monthly fixed operating costs	0	Staff, rent, internet, software, utilities, admin
Combined partner allocation rate	20.0%	Currently proposed combined allocation; define profit pool in signed agreement
Monthly reserve rate	10.0%	Planning placeholder against eligible positive contribution
Monthly owned deals - base	0	Enter achievable volume
Monthly third-party deals - base	0	Enter achievable volume
Monthly owned deals - conservative	0	Downside case
Monthly third-party deals - conservative	0	Downside case
Monthly owned deals - upside	0	Upside case
Monthly third-party deals - upside	0	Upside case
Opening unrestricted business cash	0	Do not include vendor proceeds held for settlement
Initial capital available	0	Partner/investor capital actually committed


METRIC	OWNED STOCK	THIRD-PARTY	NOTES
Company revenue per deal	₦0	₦0	Owned sale revenue shown for management illustration; accounting recognition must be confirmed.
Vehicle/vendor cost	₦0	₦0	Acquisition cost vs vendor payout.
Reconditioning	₦0	₦0	Owned-stock cost.
Inspection/document cost	₦0	₦0	Enter third-party inspection cost in direct costs if company pays.
Other direct costs	₦0	₦0	Deal-specific costs.
Net contribution per deal	₦0	₦0	Before fixed overhead, tax and reserves.


SCENARIO	OWNED DEALS / MONTH	THIRD-PARTY DEALS / MONTH	TOTAL DEALS	MONTHLY CONTRIBUTION	FIXED COSTS	OPERATING RESULT BEFORE TAX	ILLUSTRATIVE 20% ALLOCATION*
Conservative	0	0	0	0	0	0	0
Base	0	0	0	0	0	0	0
Upside	0	0	0	0	0	0	0
							
							
*Illustrative only: assumes allocation is applied to positive operating result before tax and reserves. Replace with the signed definition of distributable profit.							

MONTH	OWNED DEALS	THIRD-PARTY DEALS	TOTAL DEALS	CONTRIBUTION	FIXED COSTS	OPERATING RESULT	RESERVE*	CASH CHANGE BEFORE TAX/CAPEX
Month 1	0	0	0	0	0	0	0	0
Month 2	0	0	0	0	0	0	0	0
Month 3	0	0	0	0	0	0	0	0
Month 4	0	0	0	0	0	0	0	0
Month 5	0	0	0	0	0	0	0	0
Month 6	0	0	0	0	0	0	0	0
Month 7	0	0	0	0	0	0	0	0
Month 8	0	0	0	0	0	0	0	0
Month 9	0	0	0	0	0	0	0	0
Month 10	0	0	0	0	0	0	0	0
Month 11	0	0	0	0	0	0	0	0
Month 12	0	0	0	0	0	0	0	0
Month 13	0	0	0	0	0	0	0	0
Month 14	0	0	0	0	0	0	0	0
Month 15	0	0	0	0	0	0	0	0
Month 16	0	0	0	0	0	0	0	0
Month 17	0	0	0	0	0	0	0	0
Month 18	0	0	0	0	0	0	0	0
Month 19	0	0	0	0	0	0	0	0
Month 20	0	0	0	0	0	0	0	0
Month 21	0	0	0	0	0	0	0	0
Month 22	0	0	0	0	0	0	0	0
Month 23	0	0	0	0	0	0	0	0
Month 24	0	0	0	0	0	0	0	0

COST CATEGORY	ESTIMATED COST (NGN)	QUOTE / SOURCE	ONE-OFF OR RECURRING	NOTES
Company incorporation and professional fees	0			
Legal review and contract drafting	0			
Accounting and tax setup	0			
Regulatory/licensing checks	0			
Brand identity and domain	0			
Website/product design and development	0			
Cloud hosting and storage setup	0			
KYC onboarding / integration	0			
Payment integration and compliance review	0			
Inspection tools and equipment	0			
Inspector recruitment and training	0			
Pilot inspection costs	0			
Office/depot setup	0			
Staff recruitment and initial payroll	0			
Marketing and launch	0			
Insurance	0			
Transport and logistics setup	0			
Customer support setup	0			
Contingency	0			
Initial working capital for owned inventory	0			
Refund/dispute liquidity reserve	0			
TOTAL STARTUP REQUIREMENT	0			


PERIOD / DEAL	ELIGIBLE DISTRIBUTABLE PROFIT	COMBINED RATE	COMBINED ALLOCATION	PARTNER A SHARE %	PARTNER A AMOUNT	PARTNER B SHARE %	PARTNER B AMOUNT	APPROVED BY / DATE
		20.0%	₦0	50.0%	₦0	50.0%	₦0	
		20.0%	₦0	50.0%	₦0	50.0%	₦0	
		20.0%	₦0	50.0%	₦0	50.0%	₦0	
		20.0%	₦0	50.0%	₦0	50.0%	₦0	
		20.0%	₦0	50.0%	₦0	50.0%	₦0	
		20.0%	₦0	50.0%	₦0	50.0%	₦0	
		20.0%	₦0	50.0%	₦0	50.0%	₦0	
		20.0%	₦0	50.0%	₦0	50.0%	₦0	
		20.0%	₦0	50.0%	₦0	50.0%	₦0	
		20.0%	₦0	50.0%	₦0	50.0%	₦0	
		20.0%	₦0	50.0%	₦0	50.0%	₦0	
		20.0%	₦0	50.0%	₦0	50.0%	₦0	
		20.0%	₦0	50.0%	₦0	50.0%	₦0	
		20.0%	₦0	50.0%	₦0	50.0%	₦0	
		20.0%	₦0	50.0%	₦0	50.0%	₦0	
		20.0%	₦0	50.0%	₦0	50.0%	₦0	
		20.0%	₦0	50.0%	₦0	50.0%	₦0	
		20.0%	₦0	50.0%	₦0	50.0%	₦0	
		20.0%	₦0	50.0%	₦0	50.0%	₦0	
		20.0%	₦0	50.0%	₦0	50.0%	₦0	



IMPLEMENTATION BLUEPRINT
Managed Vehicle Marketplace & Digital Dealership
Architecture • Delivery sequence • Data boundaries • Security • Operations

 1. Architecture decision summary
Build a modular, mobile-first Progressive Web App (PWA) with a shared design system and distinct role-based workspaces. Keep the initial architecture deliberately small: React + Vite + MUI + Framer Motion; Cloudflare Workers for API/domain services; D1 for relational data; R2 for media and private evidence; Queues for asynchronous work; scheduled Workers for reminders and stale-listing automation.
Layer	Recommended responsibility	Boundary
Web client	Public marketplace, buyer, vendor, inspector and admin experiences	No secrets, no payment truth, no privileged policy decisions
API / domain services	Authentication, permissions, inventory, inspection, deals, payment orchestration, reporting	All business rules enforced server-side
Relational data	Users, organisations, vehicles, inspections, deals, offers, ledger and audit	Transactional constraints and migration-managed schema
Object storage	Vehicle images, inspection evidence and restricted identity documents	Private-by-default; signed access; separate public derivatives
Queues / schedules	Notifications, webhooks, reminders, retries and background reports	Idempotent consumers and dead-letter handling
External providers	KYC, payment/bank, SMS/email, WhatsApp, maps and vehicle checks	Adapter layer; provider-specific details isolated

2. Application domains and service boundaries
Domain	Owns	Must not own
Identity & Access	Users, sessions, MFA, roles, organisation memberships	Vehicle deal logic
Vendor Management	Vendor verification, agreements, bank verification status, dealer teams	Payment custody
Inventory	Vehicle records, specs, ownership model, documents, price and status history	Inspection outcome approval
Inspection	Assignments, checklists, findings, evidence and report versions	Listing publication authority
Publication/Search	Approved public listing projection, search filters and SEO metadata	Private vendor data
Buyer & CRM	Buyer profile, verification state, enquiry, communication preferences	Unrestricted KYC payloads
Deal Management	Viewing, offers, negotiation, commercial terms, deal state	Provider's custody of funds
Payments & Settlement	Payment intents, provider events, reconciliation and settlement requests	Unlicensed holding of third-party funds
Finance	Revenue, vendor payable, direct costs, fees, refunds and partner allocation	Silent manual balance changes
Support & Disputes	Cases, evidence, SLA and resolution	Unreviewed refund execution
Audit & Reporting	Audit events, metrics, exports and period-close snapshots	Mutation of source transactions

3. Suggested repository structure
Use a monorepo or a carefully separated repository with shared types and domain contracts. Avoid a single giant component or one oversized API handler.
vehicle-marketplace/
  apps/
    web/
      src/
        app/                 # routing, providers, layouts
        design-system/       # tokens, components, form patterns
        features/
          public/
          buyer/
          vendor/
          inspector/
          admin/
        lib/                 # API client, validation, analytics
    worker/
      src/
        routes/
        middleware/
        domains/
          identity/
          vendors/
          inventory/
          inspections/
          deals/
          payments/
          finance/
          support/
          notifications/
        jobs/
        adapters/
        db/
  packages/
    contracts/               # shared request/response schemas
    validation/              # shared schema definitions
    permissions/             # role and capability definitions
    domain-types/
  migrations/
  tests/
    unit/
    integration/
    e2e/
  docs/
    architecture/
    operations/
    security/

4. Data design rules
•	Use stable UUID/ULID identifiers; never expose sequential database IDs as authorisation.
•	Every business record should include created_at, updated_at, created_by and status/history where applicable.
•	Use explicit ownership_type and seller_of_record fields on vehicles/deals; do not infer ownership from whether vendor_id is null.
•	Store money as integer minor units (kobo) with explicit currency and rounding rules; never use floating point for financial calculations.
•	Store confidential asking floors and vendor payouts in restricted tables or columns with server-side field-level access controls.
•	Represent state changes as events or append-only history rows; do not rely only on a mutable status column.
•	Use database constraints for uniqueness, foreign keys and valid relationships; validate again at API boundaries.
•	Keep uploaded object metadata, content hash, MIME type, size, owner, visibility and retention classification.
•	Use separate financial records for buyer payment, vendor payable, company fee, provider fee, refund and settlement.
5. Core relational model — first-pass table set
Table family	Initial tables
Access	users, sessions, roles, permissions, user_roles, organisations, organisation_members
Verification	verification_cases, verification_events, consent_records
Vendor	vendor_profiles, vendor_documents, vendor_agreements, settlement_accounts, settlement_account_changes
Inventory	vehicles, vehicle_specs, vehicle_disclosures, vehicle_documents, vehicle_media, vehicle_status_events, vehicle_price_events
Inspection	inspectors, inspector_zones, inspection_assignments, inspection_checklist_templates, inspection_reports, inspection_items, inspection_evidence, inspection_reviews
Availability	availability_requests, availability_confirmations
Buyer & CRM	buyer_profiles, saved_vehicles, enquiries, deals, deal_assignments, conversations, messages
Sales	viewings, reservations, offers, offer_versions, commercial_agreements, agreement_acceptances
Money	payment_intents, provider_events, payment_reconciliations, vendor_payables, settlements, refunds, ledger_entries, expenses, partner_allocations
Operations	geographic_zones, delivery_jobs, handover_records, support_cases, complaints, notifications, audit_events

6. Security architecture
6.1 Authentication and authorisation
•	Use secure, HTTP-only, SameSite cookies for browser sessions; rotate session identifiers after authentication and privilege changes.
•	Apply RBAC plus resource ownership checks. A buyer can access only their own deals; a vendor can access only its organisation's vehicles and assigned deal data.
•	Use MFA for all staff and step-up authentication for financial actions, identity exports, bank changes and role administration.
•	Keep privileged service credentials server-side in managed secrets; never ship API keys in the Vite bundle.
•	Use CSRF protection for cookie-authenticated state-changing requests and strict CORS allowlists.
6.2 Sensitive files and privacy
•	Separate public vehicle media from private identity, title and inspection evidence.
•	Use short-lived signed URLs, content-type/size validation, malware scanning where available and access audit.
•	Do not expose raw NIN, full identity documents, bank account numbers or biometric payloads to general admin roles.
•	Set data retention and deletion schedules with counsel; keep only what is necessary for legal, accounting, dispute and safety purposes.
•	Complete a privacy impact assessment before integrating liveness/biometric KYC.
6.3 Payment security
•	All payment state transitions originate from verified provider callbacks or provider-side status checks.
•	Verify webhook signatures, timestamp/replay constraints and idempotency; store raw provider event references and processing outcome.
•	Never trust browser redirects, screenshots, SMS or a buyer-supplied transaction reference as final payment proof.
•	Use maker-checker approvals for high-value settlement, refunds and settlement-account changes.
•	Do not represent an internal ledger as escrow or store customer balances as a wallet unless the legal/payment structure explicitly authorises it.
7. API conventions
Use versioned REST endpoints initially; use consistent resource naming, pagination, validation errors, request IDs and idempotency for money-moving operations.
Example endpoint	Purpose	Key permission
POST /v1/vendor/vehicles	Create a vehicle submission	Approved vendor
POST /v1/vehicles/{id}/submit	Submit for review	Vehicle owner/vendor staff
POST /v1/inspections/{id}/submit	Submit inspection report	Assigned inspector
POST /v1/vehicles/{id}/availability-confirmations	Confirm current stock	Authorised vendor staff / operations
POST /v1/enquiries	Create buyer enquiry	Verified buyer per policy
POST /v1/deals/{id}/offers	Create offer/counter-offer	Deal participant / authorised staff
POST /v1/deals/{id}/commercial-lock	Lock accepted terms	Operations with required approvals
POST /v1/payment-intents	Create provider payment intent	Finance/deal service
POST /v1/webhooks/{provider}	Receive provider events	Provider signature validation
POST /v1/settlements/{id}/approve	Approve eligible settlement	Finance approver + checker

8. Transaction integrity and finance
•	Use a double-entry or otherwise accountant-approved ledger design for company accounting; do not use a mutable 'balance' field as the source of truth.
•	Keep marketplace operational status separate from financial status. A deal may be commercially accepted while payment is pending.
•	Track gross vehicle price, vendor payout, company commission/spread, taxes, provider charges, direct expenses and refund liabilities separately.
•	Do not count third-party vendor proceeds as company revenue merely because a buyer pays through an approved provider.
•	Define when the 20% combined partner allocation becomes eligible and how losses, reserves, tax and shared overhead affect the base.
•	Close each accounting period with reconciliation, review, approval and a locked snapshot; corrections should be journalled.
9. UX and design system
Use a clean, confidence-building automotive commerce interface. Prioritise clear vehicle photography, transparent price and condition information, strong filter usability, legible inspection summaries and obvious next steps. Admin interfaces should optimise throughput and error prevention rather than decorative visuals.
•	Design mobile-first; vendor and inspector workflows must work reliably on mid-range Android devices and variable connectivity.
•	Use accessible form labels, clear validation, keyboard navigation, adequate contrast and plain-language status descriptions.
•	Use progressive disclosure for long vehicle forms; save drafts and support upload retry.
•	Make public and private fields visually and technically distinct.
•	Display freshness labels such as 'Availability confirmed on…' and inspection scope/date.
•	Provide loading, empty, offline/poor-network, retry, permission-denied and provider-outage states.
10. Build sequence and dependency gates
Sprint group	Build outcome	Dependency / exit gate
0. Product foundation	Repo, environments, CI, design system, schema/migrations, audit framework, auth/RBAC	Role matrix and data classification approved
1. Vendor + inventory	Vendor onboarding, dealer teams, vehicle forms, media upload, document access	Vendor terms and data fields agreed
2. Inspection + publication	Inspector assignment, checklist, evidence, review, listing approval and public catalogue	Inspection SOP and publication rules approved
3. Buyer + enquiry	Buyer accounts, OTP, verification adapter, saved vehicles, enquiry inbox and assignments	KYC threshold and privacy basis confirmed
4. Deal workflow	Availability confirmation, viewing, offers, negotiation, commercial term lock	Vendor payout/commission contract fields finalised
5. Payment + finance	Provider adapter, webhooks, reconciliation, settlement, refunds, ledger and partner allocation	Written legal/provider approval for payment structure
6. Operations + expansion	Notifications, reports, zones, inspector network, delivery, monitoring	Pilot operational metrics and controls proven

11. Test and release gates
•	Unit tests: pricing calculations, ownership branching, permissions, state transitions and partner allocation.
•	Integration tests: database constraints, file access, KYC adapter, payment webhooks, idempotency, refunds and provider outage.
•	E2E tests: vendor submission through inspection/publication; buyer enquiry through handover; vendor settlement statement.
•	Security tests: IDOR, cross-tenant access, privilege escalation, session fixation, file URL leakage, webhook forgery and secret leakage.
•	Operational tests: backup restore, queue retry, notification failure, stale listing auto-hide and staff offboarding.
•	Release gate: no unresolved critical security issues, no failed payment reconciliation tests, approved legal terms, tested backup restore and named operational owner.
12. Deployment and environments
Environment	Purpose	Controls
Local	Developer work and seeded test data	No production data or production secrets
Staging	Provider sandbox, UAT and release candidate	Separate database/buckets/secrets; test accounts
Production	Live users and transactions	Restricted deploy access, approvals, monitoring, backups and incident plan

Deploy frontend and Worker API with environment-specific bindings. Use database migrations in a controlled release step. Maintain rollback instructions for code and forward-fix procedures for schema changes. Never roll back financial records by destructive database restore without reconciliation.
13. Operational dashboards and alerts
•	Payment events received but not reconciled; settlement stuck; refund overdue.
•	Vendor availability confirmation overdue; listing automatically hidden; enquiry response SLA breached.
•	Inspection assignment overdue; report pending review; unusually high inspector failure/rework rate.
•	Repeated failed logins, MFA reset, privileged role change, suspicious export or bank-account modification.
•	Queue backlog, webhook errors, elevated API latency, database saturation, storage growth and backup failure.
14. Launch readiness checklist
•	☐ Legal entity, partner agreement, ownership and combined profit allocation documented.
•	☐ Vendor, buyer, inspector and privacy documents reviewed by Nigerian counsel.
•	☐ Payment provider confirms exact marketplace settlement/refund arrangement in writing.
•	☐ Inspection checklist, inspector contracts, service zones and report limitations approved.
•	☐ Buyer verification provider, privacy impact assessment and retention policy approved.
•	☐ Role matrix, MFA, audit logs, backup/restore and incident response tested.
•	☐ Pilot vendor cohort and inspected inventory secured; customer support and complaint process staffed.
•	☐ Unit economics and startup cash budget populated with real quotations and signed capital commitments.
15. Decisions required before implementation is locked
Decision	Why it affects the build
Initial operating hub and first service zones	Determines inspector scheduling, location taxonomy and service promises
Brand and domain	Affects identity, SEO, email, public copy and CAC/trademark checks
Equity, capital and partner authority	Determines privileged approval model and reporting visibility
Definition of combined 20% profit pool	Determines finance ledger and partner allocation logic
Commission/payout rules	Determines commercial agreement and deal lock fields
KYC level and provider	Determines identity flow, data storage, privacy and cost
Payment provider and legal structure	Critical dependency for payment, settlement and refund design
Inspection fees and quality standard	Determines inspector workflow, cost model and buyer disclosure
Reservation and cancellation rules	Determines payment/refund and deal state machines

16. Final implementation recommendation
Do not start by building every portal and feature simultaneously. First prove the operating loop: onboard a trustworthy vendor → submit a vehicle → inspect and approve it → keep stock current → receive a verified buyer enquiry → coordinate a viewing → record an offer → complete a legally valid sale and handover → reconcile the economics. The MVP should make this loop reliable, auditable and measurable. Expand only after the pilot demonstrates trust, conversion and positive contribution per completed deal.
The payment/settlement component is a gated workstream. Build a provider adapter and payment-state model, but do not activate third-party fund collection or conditional settlement until the chosen structure has written provider confirmation and independent Nigerian legal review.




IMPLEMENTATION BLUEPRINT
Managed Vehicle Marketplace & Digital Dealership
Architecture • Delivery sequence • Data boundaries • Security • Operations

 1. Architecture decision summary
Build a modular, mobile-first Progressive Web App (PWA) with a shared design system and distinct role-based workspaces. Keep the initial architecture deliberately small: React + Vite + MUI + Framer Motion; Cloudflare Workers for API/domain services; D1 for relational data; R2 for media and private evidence; Queues for asynchronous work; scheduled Workers for reminders and stale-listing automation.
Layer	Recommended responsibility	Boundary
Web client	Public marketplace, buyer, vendor, inspector and admin experiences	No secrets, no payment truth, no privileged policy decisions
API / domain services	Authentication, permissions, inventory, inspection, deals, payment orchestration, reporting	All business rules enforced server-side
Relational data	Users, organisations, vehicles, inspections, deals, offers, ledger and audit	Transactional constraints and migration-managed schema
Object storage	Vehicle images, inspection evidence and restricted identity documents	Private-by-default; signed access; separate public derivatives
Queues / schedules	Notifications, webhooks, reminders, retries and background reports	Idempotent consumers and dead-letter handling
External providers	KYC, payment/bank, SMS/email, WhatsApp, maps and vehicle checks	Adapter layer; provider-specific details isolated

2. Application domains and service boundaries
Domain	Owns	Must not own
Identity & Access	Users, sessions, MFA, roles, organisation memberships	Vehicle deal logic
Vendor Management	Vendor verification, agreements, bank verification status, dealer teams	Payment custody
Inventory	Vehicle records, specs, ownership model, documents, price and status history	Inspection outcome approval
Inspection	Assignments, checklists, findings, evidence and report versions	Listing publication authority
Publication/Search	Approved public listing projection, search filters and SEO metadata	Private vendor data
Buyer & CRM	Buyer profile, verification state, enquiry, communication preferences	Unrestricted KYC payloads
Deal Management	Viewing, offers, negotiation, commercial terms, deal state	Provider's custody of funds
Payments & Settlement	Payment intents, provider events, reconciliation and settlement requests	Unlicensed holding of third-party funds
Finance	Revenue, vendor payable, direct costs, fees, refunds and partner allocation	Silent manual balance changes
Support & Disputes	Cases, evidence, SLA and resolution	Unreviewed refund execution
Audit & Reporting	Audit events, metrics, exports and period-close snapshots	Mutation of source transactions

3. Suggested repository structure
Use a monorepo or a carefully separated repository with shared types and domain contracts. Avoid a single giant component or one oversized API handler.
vehicle-marketplace/
  apps/
    web/
      src/
        app/                 # routing, providers, layouts
        design-system/       # tokens, components, form patterns
        features/
          public/
          buyer/
          vendor/
          inspector/
          admin/
        lib/                 # API client, validation, analytics
    worker/
      src/
        routes/
        middleware/
        domains/
          identity/
          vendors/
          inventory/
          inspections/
          deals/
          payments/
          finance/
          support/
          notifications/
        jobs/
        adapters/
        db/
  packages/
    contracts/               # shared request/response schemas
    validation/              # shared schema definitions
    permissions/             # role and capability definitions
    domain-types/
  migrations/
  tests/
    unit/
    integration/
    e2e/
  docs/
    architecture/
    operations/
    security/

4. Data design rules
•	Use stable UUID/ULID identifiers; never expose sequential database IDs as authorisation.
•	Every business record should include created_at, updated_at, created_by and status/history where applicable.
•	Use explicit ownership_type and seller_of_record fields on vehicles/deals; do not infer ownership from whether vendor_id is null.
•	Store money as integer minor units (kobo) with explicit currency and rounding rules; never use floating point for financial calculations.
•	Store confidential asking floors and vendor payouts in restricted tables or columns with server-side field-level access controls.
•	Represent state changes as events or append-only history rows; do not rely only on a mutable status column.
•	Use database constraints for uniqueness, foreign keys and valid relationships; validate again at API boundaries.
•	Keep uploaded object metadata, content hash, MIME type, size, owner, visibility and retention classification.
•	Use separate financial records for buyer payment, vendor payable, company fee, provider fee, refund and settlement.
5. Core relational model — first-pass table set
Table family	Initial tables
Access	users, sessions, roles, permissions, user_roles, organisations, organisation_members
Verification	verification_cases, verification_events, consent_records
Vendor	vendor_profiles, vendor_documents, vendor_agreements, settlement_accounts, settlement_account_changes
Inventory	vehicles, vehicle_specs, vehicle_disclosures, vehicle_documents, vehicle_media, vehicle_status_events, vehicle_price_events
Inspection	inspectors, inspector_zones, inspection_assignments, inspection_checklist_templates, inspection_reports, inspection_items, inspection_evidence, inspection_reviews
Availability	availability_requests, availability_confirmations
Buyer & CRM	buyer_profiles, saved_vehicles, enquiries, deals, deal_assignments, conversations, messages
Sales	viewings, reservations, offers, offer_versions, commercial_agreements, agreement_acceptances
Money	payment_intents, provider_events, payment_reconciliations, vendor_payables, settlements, refunds, ledger_entries, expenses, partner_allocations
Operations	geographic_zones, delivery_jobs, handover_records, support_cases, complaints, notifications, audit_events

6. Security architecture
6.1 Authentication and authorisation
•	Use secure, HTTP-only, SameSite cookies for browser sessions; rotate session identifiers after authentication and privilege changes.
•	Apply RBAC plus resource ownership checks. A buyer can access only their own deals; a vendor can access only its organisation's vehicles and assigned deal data.
•	Use MFA for all staff and step-up authentication for financial actions, identity exports, bank changes and role administration.
•	Keep privileged service credentials server-side in managed secrets; never ship API keys in the Vite bundle.
•	Use CSRF protection for cookie-authenticated state-changing requests and strict CORS allowlists.
6.2 Sensitive files and privacy
•	Separate public vehicle media from private identity, title and inspection evidence.
•	Use short-lived signed URLs, content-type/size validation, malware scanning where available and access audit.
•	Do not expose raw NIN, full identity documents, bank account numbers or biometric payloads to general admin roles.
•	Set data retention and deletion schedules with counsel; keep only what is necessary for legal, accounting, dispute and safety purposes.
•	Complete a privacy impact assessment before integrating liveness/biometric KYC.
6.3 Payment security
•	All payment state transitions originate from verified provider callbacks or provider-side status checks.
•	Verify webhook signatures, timestamp/replay constraints and idempotency; store raw provider event references and processing outcome.
•	Never trust browser redirects, screenshots, SMS or a buyer-supplied transaction reference as final payment proof.
•	Use maker-checker approvals for high-value settlement, refunds and settlement-account changes.
•	Do not represent an internal ledger as escrow or store customer balances as a wallet unless the legal/payment structure explicitly authorises it.
7. API conventions
Use versioned REST endpoints initially; use consistent resource naming, pagination, validation errors, request IDs and idempotency for money-moving operations.
Example endpoint	Purpose	Key permission
POST /v1/vendor/vehicles	Create a vehicle submission	Approved vendor
POST /v1/vehicles/{id}/submit	Submit for review	Vehicle owner/vendor staff
POST /v1/inspections/{id}/submit	Submit inspection report	Assigned inspector
POST /v1/vehicles/{id}/availability-confirmations	Confirm current stock	Authorised vendor staff / operations
POST /v1/enquiries	Create buyer enquiry	Verified buyer per policy
POST /v1/deals/{id}/offers	Create offer/counter-offer	Deal participant / authorised staff
POST /v1/deals/{id}/commercial-lock	Lock accepted terms	Operations with required approvals
POST /v1/payment-intents	Create provider payment intent	Finance/deal service
POST /v1/webhooks/{provider}	Receive provider events	Provider signature validation
POST /v1/settlements/{id}/approve	Approve eligible settlement	Finance approver + checker

8. Transaction integrity and finance
•	Use a double-entry or otherwise accountant-approved ledger design for company accounting; do not use a mutable 'balance' field as the source of truth.
•	Keep marketplace operational status separate from financial status. A deal may be commercially accepted while payment is pending.
•	Track gross vehicle price, vendor payout, company commission/spread, taxes, provider charges, direct expenses and refund liabilities separately.
•	Do not count third-party vendor proceeds as company revenue merely because a buyer pays through an approved provider.
•	Define when the 20% combined partner allocation becomes eligible and how losses, reserves, tax and shared overhead affect the base.
•	Close each accounting period with reconciliation, review, approval and a locked snapshot; corrections should be journalled.
9. UX and design system
Use a clean, confidence-building automotive commerce interface. Prioritise clear vehicle photography, transparent price and condition information, strong filter usability, legible inspection summaries and obvious next steps. Admin interfaces should optimise throughput and error prevention rather than decorative visuals.
•	Design mobile-first; vendor and inspector workflows must work reliably on mid-range Android devices and variable connectivity.
•	Use accessible form labels, clear validation, keyboard navigation, adequate contrast and plain-language status descriptions.
•	Use progressive disclosure for long vehicle forms; save drafts and support upload retry.
•	Make public and private fields visually and technically distinct.
•	Display freshness labels such as 'Availability confirmed on…' and inspection scope/date.
•	Provide loading, empty, offline/poor-network, retry, permission-denied and provider-outage states.
10. Build sequence and dependency gates
Sprint group	Build outcome	Dependency / exit gate
0. Product foundation	Repo, environments, CI, design system, schema/migrations, audit framework, auth/RBAC	Role matrix and data classification approved
1. Vendor + inventory	Vendor onboarding, dealer teams, vehicle forms, media upload, document access	Vendor terms and data fields agreed
2. Inspection + publication	Inspector assignment, checklist, evidence, review, listing approval and public catalogue	Inspection SOP and publication rules approved
3. Buyer + enquiry	Buyer accounts, OTP, verification adapter, saved vehicles, enquiry inbox and assignments	KYC threshold and privacy basis confirmed
4. Deal workflow	Availability confirmation, viewing, offers, negotiation, commercial term lock	Vendor payout/commission contract fields finalised
5. Payment + finance	Provider adapter, webhooks, reconciliation, settlement, refunds, ledger and partner allocation	Written legal/provider approval for payment structure
6. Operations + expansion	Notifications, reports, zones, inspector network, delivery, monitoring	Pilot operational metrics and controls proven

11. Test and release gates
•	Unit tests: pricing calculations, ownership branching, permissions, state transitions and partner allocation.
•	Integration tests: database constraints, file access, KYC adapter, payment webhooks, idempotency, refunds and provider outage.
•	E2E tests: vendor submission through inspection/publication; buyer enquiry through handover; vendor settlement statement.
•	Security tests: IDOR, cross-tenant access, privilege escalation, session fixation, file URL leakage, webhook forgery and secret leakage.
•	Operational tests: backup restore, queue retry, notification failure, stale listing auto-hide and staff offboarding.
•	Release gate: no unresolved critical security issues, no failed payment reconciliation tests, approved legal terms, tested backup restore and named operational owner.
12. Deployment and environments
Environment	Purpose	Controls
Local	Developer work and seeded test data	No production data or production secrets
Staging	Provider sandbox, UAT and release candidate	Separate database/buckets/secrets; test accounts
Production	Live users and transactions	Restricted deploy access, approvals, monitoring, backups and incident plan

Deploy frontend and Worker API with environment-specific bindings. Use database migrations in a controlled release step. Maintain rollback instructions for code and forward-fix procedures for schema changes. Never roll back financial records by destructive database restore without reconciliation.
13. Operational dashboards and alerts
•	Payment events received but not reconciled; settlement stuck; refund overdue.
•	Vendor availability confirmation overdue; listing automatically hidden; enquiry response SLA breached.
•	Inspection assignment overdue; report pending review; unusually high inspector failure/rework rate.
•	Repeated failed logins, MFA reset, privileged role change, suspicious export or bank-account modification.
•	Queue backlog, webhook errors, elevated API latency, database saturation, storage growth and backup failure.
14. Launch readiness checklist
•	☐ Legal entity, partner agreement, ownership and combined profit allocation documented.
•	☐ Vendor, buyer, inspector and privacy documents reviewed by Nigerian counsel.
•	☐ Payment provider confirms exact marketplace settlement/refund arrangement in writing.
•	☐ Inspection checklist, inspector contracts, service zones and report limitations approved.
•	☐ Buyer verification provider, privacy impact assessment and retention policy approved.
•	☐ Role matrix, MFA, audit logs, backup/restore and incident response tested.
•	☐ Pilot vendor cohort and inspected inventory secured; customer support and complaint process staffed.
•	☐ Unit economics and startup cash budget populated with real quotations and signed capital commitments.
15. Decisions required before implementation is locked
Decision	Why it affects the build
Initial operating hub and first service zones	Determines inspector scheduling, location taxonomy and service promises
Brand and domain	Affects identity, SEO, email, public copy and CAC/trademark checks
Equity, capital and partner authority	Determines privileged approval model and reporting visibility
Definition of combined 20% profit pool	Determines finance ledger and partner allocation logic
Commission/payout rules	Determines commercial agreement and deal lock fields
KYC level and provider	Determines identity flow, data storage, privacy and cost
Payment provider and legal structure	Critical dependency for payment, settlement and refund design
Inspection fees and quality standard	Determines inspector workflow, cost model and buyer disclosure
Reservation and cancellation rules	Determines payment/refund and deal state machines

16. Final implementation recommendation
Do not start by building every portal and feature simultaneously. First prove the operating loop: onboard a trustworthy vendor → submit a vehicle → inspect and approve it → keep stock current → receive a verified buyer enquiry → coordinate a viewing → record an offer → complete a legally valid sale and handover → reconcile the economics. The MVP should make this loop reliable, auditable and measurable. Expand only after the pilot demonstrates trust, conversion and positive contribution per completed deal.
The payment/settlement component is a gated workstream. Build a provider adapter and payment-state model, but do not activate third-party fund collection or conditional settlement until the chosen structure has written provider confirmation and independent Nigerian legal review.


MANAGED VEHICLE MARKETPLACE — FINANCIAL MODEL

Purpose
Editable planning model. Replace yellow input cells with quotes, partner decisions and actual pilot data. All figures are illustrative placeholders until populated.

Workbook flow
1. Assumptions: enter currency, volumes, rates, operating costs and capital inputs.
2. Unit Economics: calculate contribution per owned-stock and third-party deal.
3. Scenarios: compare conservative, base and upside monthly deal volumes.
4. 24-Month Forecast: enter monthly deal volumes; formulas calculate contribution, fixed costs and cash movement.
5. Startup Budget: enter one-off setup costs and initial working capital needs.
6. Partner Allocation: model the combined 20% allocation only after the profit pool and individual split are contractually defined.


Important
This is a planning tool, not an investment recommendation, accounting opinion or forecast. It does not model statutory tax in detail or assume that all sales cash is company revenue.

INPUT	VALUE	NOTES
Currency	NGN	Model currency
Owned-stock share of completed deals	25.0%	Editable assumption; proportion of completed deals
Third-party share of completed deals	75.0%	Should total 100% with owned-stock share
Average owned vehicle selling price	0	Enter realistic average sale price
Average owned vehicle acquisition cost	0	Enter actual average purchase cost
Average owned reconditioning cost	0	Per owned deal
Average owned inspection/document cost	0	Per owned deal
Average owned other direct costs	0	Transport, transfer, payment fees, etc.
Average third-party buyer price	0	Not automatically company revenue
Average third-party vendor payout	0	Agreed vendor net payout
Average third-party direct deal costs	0	Company-borne direct costs
Monthly fixed operating costs	0	Staff, rent, internet, software, utilities, admin
Combined partner allocation rate	20.0%	Currently proposed combined allocation; define profit pool in signed agreement
Monthly reserve rate	10.0%	Planning placeholder against eligible positive contribution
Monthly owned deals - base	0	Enter achievable volume
Monthly third-party deals - base	0	Enter achievable volume
Monthly owned deals - conservative	0	Downside case
Monthly third-party deals - conservative	0	Downside case
Monthly owned deals - upside	0	Upside case
Monthly third-party deals - upside	0	Upside case
Opening unrestricted business cash	0	Do not include vendor proceeds held for settlement
Initial capital available	0	Partner/investor capital actually committed



<img width="967" height="481" alt="image" src="https://github.com/user-attachments/assets/8f470a26-a071-4a4a-83b9-8d73a55ff73e" />


METRIC	OWNED STOCK	THIRD-PARTY	NOTES
Company revenue per deal			Owned sale revenue shown for management illustration; accounting recognition must be confirmed.
Vehicle/vendor cost			Acquisition cost vs vendor payout.
Reconditioning			Owned-stock cost.
Inspection/document cost			Enter third-party inspection cost in direct costs if company pays.
Other direct costs			Deal-specific costs.
Net contribution per deal			Before fixed overhead, tax and reserves.

SCENARIO	OWNED DEALS / MONTH	THIRD-PARTY DEALS / MONTH	TOTAL DEALS	MONTHLY CONTRIBUTION	FIXED COSTS	OPERATING RESULT BEFORE TAX	ILLUSTRATIVE 20% ALLOCATION*
Conservative							
Base							
Upside							
							
							
*Illustrative only: assumes allocation is applied to positive operating result before tax and reserves. Replace with the signed definition of distributable profit.							

MONTH	OWNED DEALS	THIRD-PARTY DEALS	TOTAL DEALS	CONTRIBUTION	FIXED COSTS	OPERATING RESULT	RESERVE*	CASH CHANGE BEFORE TAX/CAPEX
Month 1								
Month 2								
Month 3								
Month 4								
Month 5								
Month 6								
Month 7								
Month 8								
Month 9								
Month 10								
Month 11								
Month 12								
Month 13								
Month 14								
Month 15								
Month 16								
Month 17								
Month 18								
Month 19								
Month 20								
Month 21								
Month 22								
Month 23								
Month 24								


<img width="1450" height="521" alt="image" src="https://github.com/user-attachments/assets/c2e83225-84f8-4ec4-a499-0315e3ceff4c" />
COST CATEGORY	ESTIMATED COST (NGN)	QUOTE / SOURCE	ONE-OFF OR RECURRING	NOTES
Company incorporation and professional fees	0			
Legal review and contract drafting	0			
Accounting and tax setup	0			
Regulatory/licensing checks	0			
Brand identity and domain	0			
Website/product design and development	0			
Cloud hosting and storage setup	0			
KYC onboarding / integration	0			
Payment integration and compliance review	0			
Inspection tools and equipment	0			
Inspector recruitment and training	0			
Pilot inspection costs	0			
Office/depot setup	0			
Staff recruitment and initial payroll	0			
Marketing and launch	0			
Insurance	0			
Transport and logistics setup	0			
Customer support setup	0			
Contingency	0			
Initial working capital for owned inventory	0			
Refund/dispute liquidity reserve	0			
TOTAL STARTUP REQUIREMENT				

PERIOD / DEAL	ELIGIBLE DISTRIBUTABLE PROFIT	COMBINED RATE	COMBINED ALLOCATION	PARTNER A SHARE %	PARTNER A AMOUNT	PARTNER B SHARE %	PARTNER B AMOUNT	APPROVED BY / DATE
				50.0%		50.0%		
				50.0%		50.0%		
				50.0%		50.0%		
				50.0%		50.0%		
				50.0%		50.0%		
				50.0%		50.0%		
				50.0%		50.0%		
				50.0%		50.0%		
				50.0%		50.0%		
				50.0%		50.0%		
				50.0%		50.0%		
				50.0%		50.0%		
				50.0%		50.0%		
				50.0%		50.0%		
				50.0%		50.0%		
				50.0%		50.0%		
				50.0%		50.0%		
				50.0%		50.0%		
				50.0%		50.0%		
				50.0%		50.0%		
								
Default 50/50 split is a modelling placeholder only—not an agreed partner split. Replace after written agreement. Profit base must be formally defined.								



MASTER BUSINESS PLAN
Nationwide Managed Vehicle Marketplace & Digital Dealership
WORKING MASTER DOCUMENT • 28 DECEMBER 2026

 Document purpose and status
This is the strategic working plan for a new independent Nigerian automotive marketplace that combines verified third-party vehicle listings with genuine dealership-owned inventory. It is designed to guide partner decisions, legal review, operational setup, fundraising conversations and the subsequent software build. It is not a legal opinion, a regulator approval, or a validated financial forecast.
Planning principle: nationwide digital reach does not mean claiming nationwide physical inspection coverage on day one. Listings become publicly purchasable only after an inspection and document review appropriate to the declared service zone.
1. Executive summary
The proposed business is a managed, inspection-first vehicle marketplace. Unlike an open classifieds site, the company controls listing approval, buyer qualification, stock reconfirmation, enquiries, viewings, offer records and transaction coordination. Vendors do not receive unrestricted access to buyer contact details, and buyers are not exposed to vendor private contact information by default.
•	Customer promise: clearer vehicle information, documented inspection evidence, verified counterparties, current availability and a guided transaction process.
•	Supply model: a blend of company-owned stock and third-party vehicles sold under written consignment or brokerage authority.
•	Demand model: nationwide online discovery, buyer verification before high-intent enquiries, centrally managed lead handling and scheduled viewings.
•	Commercial model: trading margin on owned stock; agreed commission or authorised price spread on third-party stock; optional inspection, sourcing and delivery-coordination services.
•	Payment principle: the company should control transaction approvals and commercial workflow, but must not casually hold third-party buyer money as an unlicensed escrow operator.
2. Business concept, positioning and value proposition
Position the brand as a managed vehicle purchasing service and digital dealership—not simply a listing directory. The company earns trust by making its inspection scope, vehicle disclosures, stock-confirmation timestamp, fees and transaction stages visible.
Stakeholder	Problem addressed	Value delivered
Buyer	Uncertain vehicle condition, stale listings, hidden defects, fraud and fragmented negotiation	Inspection report, availability reconfirmation, qualified support, controlled viewing and documented purchase trail
Private owner	Difficulty finding serious buyers and handling repeated enquiries	Managed listing, screening, viewing coordination and a defined payout/commission agreement
Dealer/vendor	Low-quality leads, time-wasting and inconsistent follow-up	Qualified leads, central coordination, performance reporting and optional inspection support
Company	Low trust and weak control in ordinary classifieds	Differentiated service, repeatable process, transaction records and multiple revenue streams

3. Business model and inventory structure
3.1 Company-owned inventory
The company acquires a vehicle, records acquisition and reconditioning costs, becomes the seller/principal where legally and factually appropriate, and sells through its business merchant account. It bears the corresponding seller obligations, title/authority checks, accurate description duties, consumer-facing commitments, accounting and tax treatment.
3.2 Third-party inventory
The vehicle remains owned by a vendor. The company acts only within a documented authority—brokerage, agency or consignment as advised by counsel. The agreement must define the vendor's net payout, company fee/commission or authorised spread, price authority, inspection permission, lead protection, availability duties, withdrawal process, responsibility for representations, settlement conditions and dispute handling.
3.3 Never blur the two models
•	Every vehicle record must have an explicit ownership model: company-owned or third-party.
•	Show buyers who the contractual seller is and who is providing the marketplace/inspection/coordination service.
•	Keep acquisition cost, vendor payout, gross margin, commission, direct expenses and taxes in separate ledger fields.
•	Do not advertise the company as the seller of a third-party vehicle unless the legal structure and actual transaction support that representation.
4. Customers, supply and market entry
Primary supply segments: established dealers, independent dealers, private owners, importers, fleet owners and vetted sourcing agents. Primary demand segments: private buyers, families, SMEs, corporate fleets and buyers sourcing a specific make/model/budget. A buyer-sourcing service should be available for customers who cannot find a suitable vehicle in live stock.
Nationwide access should be supported from the platform, while physical operations are deployed by zones. Each state/city/LGA should carry a service capability status rather than a misleading blanket promise.
Coverage tier	Operational meaning	Publication rule
Active inspection zone	In-house inspection capability and operational oversight	Publish after completed inspection and admin approval
Partner inspection zone	Approved independent/contracted inspectors with evidence and quality review	Publish after approved partner report and internal review
Listing-only zone	Vendor can register and submit details, but inspection capability is not yet confirmed	Keep private/unpublished until inspection is arranged and passed

5. Vehicle onboarding and inspection standard
No vendor may self-certify a vehicle as inspected. Vendor submissions remain private until identity, authority to sell, documents, vehicle identity and physical condition checks are reviewed.
5.1 Vendor submission data
•	Vehicle identity: make, model, year, trim, VIN/chassis, engine number, engine size, body type, seating, drivetrain, fuel and transmission.
•	Use/history: mileage and evidence source, Nigerian-used/foreign-used, import origin, first registration, known owners, service history, accident/flood history, repainting, repairs, known faults and spare key.
•	Documents: registration, proof of ownership, customs/import documents where applicable, finance/encumbrance declarations and seller authority.
•	Commercial: asking price, negotiability, confidential minimum acceptable payout, agreed commission/payout and price-change history.
•	Location and media: state, city, LGA, inspection location, exterior/interior/engine/dashboard/tyre images and walkaround video.
5.2 Inspection workflow
1.	Verify vendor identity and authority to present/sell the vehicle.
2.	Capture VIN/chassis and engine identifiers; compare with available vehicle documents.
3.	Review ownership, registration, customs/import and any disclosed finance/encumbrance records; use authoritative checks where accessible.
4.	Inspect engine, transmission, electrical systems, body, interior, tyres, brakes, steering, suspension and road-test items within the inspector's competence.
5.	Record odometer reading, diagnostic results where available, date, location, inspector, limitations, photos and findings.
6.	Classify outcome as Pass, Pass with observations, Further inspection required or Fail.
7.	Require listing-manager approval before publication; preserve the original report and every later amendment.
Inspection language must be precise. A report records the checks performed and observed condition at a point in time; it must not be described as a guarantee that a vehicle is defect-free or a manufacturer certification.
6. Vendor, buyer and inspector operating policies
6.1 Vendor management
•	Onboard individual owners and dealer businesses separately; allow a dealer account to have multiple staff users.
•	Verify identity/business details and verify settlement account ownership before any payout.
•	Require vendor agreement acceptance and declarations of ownership/authority, truthful disclosure and notification of changes.
•	Keep private vendor contact details, bank details and minimum payout visible only to authorised staff.
•	Require weekly availability confirmation; warn after missed confirmation and automatically hide stale listings after a defined grace period.
•	Separately reconfirm availability for every serious enquiry, viewing, offer and payment event. Weekly confirmation alone is insufficient.
6.2 Buyer verification
•	Browsing and general discovery may remain open.
•	Level 1: phone/email OTP for account creation, saving vehicles and basic communication.
•	Level 2: identity verification through an appropriately authorised provider before high-intent enquiries or viewing requests, subject to a documented lawful basis and privacy notice.
•	Level 3: additional identity, source-of-funds or transaction checks only where proportionate, legally justified and supported by the provider and counsel.
•	Prefer storing provider reference, verification outcome, timestamp and minimal audit evidence rather than retaining raw NIN or biometric material.
6.3 Inspector network
•	Approve inspectors by identity, experience, service area, equipment, references, training and conflict-of-interest declaration.
•	Use assignment records, standard checklists, photo evidence, report review and performance monitoring.
•	Do not allow vendors to choose or pay inspectors directly in a way that compromises independence.
•	For higher-value or disputed vehicles, require a second review or independent inspection.
7. Buyer journey and deal operations
8.	Buyer browses public approved inventory and reads the inspection summary, disclosures and last availability confirmation.
9.	Buyer creates an account and completes the required verification level.
10.	Buyer submits an enquiry, viewing request, sourcing brief or offer; system creates a traceable Deal Record.
11.	Operations reconfirms vehicle availability, asking price, seller authority and any material changes with vendor.
12.	Staff qualifies the buyer and coordinates a viewing without disclosing private vendor details prematurely.
13.	Viewing attendance and buyer observations are recorded; buyer may request an independent second inspection.
14.	Offer and counter-offer are recorded with expiry, inclusions, fees and approval history.
15.	Before payment, the parties receive the correct seller identity, final vehicle description, final price, fees, payout/commission arrangement and sale terms.
16.	Payment is made through the approved payment route; payment is confirmed through provider/bank records, not screenshots.
17.	Documentation, ownership transfer, handover, delivery (if any), settlement and post-sale support are recorded.
8. Payment, settlement and refund architecture
The commercial goal is to prevent a vendor from changing the agreed payout after the buyer commits. The safe design is to lock the agreed commercial terms and control transaction approvals while using a bank or appropriately licensed payment provider for the actual handling and settlement of third-party funds.
8.1 Critical regulatory boundary
Do not create an internal wallet or describe the company's ordinary bank account as escrow for third-party vehicle proceeds without specialist Nigerian legal and regulatory advice. The CBN's published PSP categorisation states that only Mobile Money Operators are permitted to hold customer funds; other PSP categories are not. This is a significant design constraint, not a minor payment integration detail. The precise legal treatment of this marketplace's agency/consignment flow and any proposed provider arrangement must be confirmed in writing before launch. See the CBN circular: https://www.cbn.gov.ng/out/2020/ccd/categorization%20of%20psps.pdf
A split-payment feature is not automatically conditional escrow. Select a provider only after it confirms in writing that its licensed structure supports the intended marketplace collection, conditional settlement, refunds, reconciliation and vendor payout flow.
8.2 Recommended transaction structure
Inventory type	Collection route	Settlement control
Company-owned	Buyer pays the company as actual seller through its approved business merchant account	Company completes seller-side checks and fulfils seller obligations; proceeds are company revenue subject to accounting
Third-party	Use a provider/bank arrangement explicitly approved for the marketplace's agency/consignment structure	Company approves commercial milestones; regulated provider/bank handles funds and settlement under documented instructions
Fallback	Direct buyer-to-vendor payment only if the agreed model/provider cannot be implemented and the parties accept the weaker control	Record proof, agreement, commission invoice and post-sale reconciliation; do not imply funds are protected by the platform

8.3 Proposed settlement sequence
18.	Agree buyer price, vendor payout, company commission/spread, direct expenses and expiry.
19.	Generate the appropriate sale/agency/consignment documents and obtain required acceptance/signatures.
20.	Create a payment instruction with unique transaction reference and correct beneficiary/settlement rules.
21.	Verify payment independently through provider API/webhook and settlement reconciliation.
22.	Lock transaction terms; any change requires a recorded variation approved by authorised parties.
23.	Complete title/document checks, handover conditions and any agreed inspection contingency.
24.	Authorised staff approve settlement; provider/bank releases funds according to the approved arrangement.
25.	Reconcile vendor payout, company earnings, taxes, fees, refunds and transaction costs; issue statements and receipts.
8.4 Refund and cancellation policy design
Create scenario-specific rules for vendor withdrawal, unavailable vehicle, title/document failure, material mismatch, failed inspection, duplicate payment, buyer cancellation, reservation cancellation and provider failure. State when full or partial refunds apply, the approval path, expected processing method and any lawful/transparent charge. Do not use a blanket non-refundable deposit or contractual disclaimer to remove statutory consumer rights. Have Nigerian counsel review all rules.
9. Revenue model, pricing and profit allocation
Revenue stream	How it works	Launch priority
Owned-stock trading margin	Selling price less acquisition, reconditioning and direct deal costs	Core, if adequately capitalised
Third-party commission	Agreed fixed or percentage commission paid by vendor or otherwise disclosed	Core
Authorised price spread	Buyer price less fixed vendor payout, only where clearly authorised and documented	Core option
Inspection service	Fee for inspection, with payer and scope disclosed	Selective
Buyer sourcing	Fee or commission for sourcing, screening and presenting vehicles	High potential
Delivery coordination	Transparent coordination fee or disclosed third-party charge	Optional
Subscriptions/promoted listings	Dealer tools or visibility upgrades	Later, after trust and demand

9.1 Deal-level accounting
Owned stock: Deal contribution = sale proceeds – acquisition cost – reconditioning – inspection/document costs – direct transaction expenses. Third-party stock: Deal contribution = agreed company commission/spread – direct transaction expenses attributable to the deal. These are management formulas; the accountant must determine statutory revenue recognition, taxes and treatment.
9.2 Combined 20% allocation
The currently agreed commercial intention is a combined 20% allocation to the two partners from a precisely defined distributable profit pool. It is not 20% of vehicle selling price and should not be treated as 20% of gross transaction value. The internal split between the two partners remains undecided. The 20% allocation also does not automatically establish shareholding/equity.
•	Define whether 20% applies to company-wide distributable profit, a particular business unit or a deal-level pool.
•	Define allowable direct costs, shared overhead, salaries, taxes, debt service, reserves and loss carry-forwards.
•	Distribute only after reconciliation, statutory obligations and agreed reserves.
•	Specify whether allocation is paid monthly, quarterly or annually; include approval, audit and dispute processes.
•	Document equity, capital contributions, salaries, voting, responsibilities, IP ownership, exits and deadlock separately in a shareholders'/partnership agreement.
10. Governance, legal and compliance workstream
Before trading, engage a Nigerian corporate/commercial lawyer and accountant to confirm the corporate structure, principal-versus-agent model, vehicle dealer and state-level operating requirements, tax treatment, consumer terms, payment settlement model, data protection obligations and dispute process.
•	Incorporation and governance: select a name and incorporate through the Corporate Affairs Commission; define directors, shareholding, beneficial ownership, statutory books and annual compliance. CAC company registration information: https://www.cac.gov.ng/services/company-registration
•	Consumer protection: disclose used/reconditioned status, material vehicle facts, seller identity, full price and terms in clear language; maintain complaint handling and written transaction records. FCCPC consumer guidance: https://fccpc.gov.ng/consumers/consumer-rights-responsibilities/rights-responsibilities/
•	Data protection: map personal data, purposes, lawful bases, recipients, retention, transfers, security and data-subject rights; assess whether the business is a controller/processor of major importance and whether registration, DPO and audit duties apply. NDPC guidance: https://ndpc.gov.ng/
•	Payments: obtain written provider confirmation and independent advice on who receives, holds, controls and settles buyer money; do not build unlicensed custody functionality.
•	Vehicle operations: confirm applicable state motor-vehicle administration, dealer, trade, tax and consumer rules in every operating location.
•	Contracts: vendor/consignment, buyer terms, privacy notice, inspection consent, inspector agreement, viewing acknowledgement, offer/acceptance, sale agreement, payment/settlement, refund/cancellation, complaints, delivery and staff confidentiality.
11. Risk register and controls
Risk	Control	Owner
Fake/stolen/cloned vehicle	Identity, VIN/document checks, authority-to-sell evidence, inspection and escalation	Operations + compliance
Undisclosed defects	Structured disclosures, evidence-based inspection, clear limitations, complaint process	Inspection lead
Stale/sold listing	Weekly confirmation plus enquiry-time reconfirmation and auto-hide	Inventory manager
Vendor changes price/payout	Signed commercial terms, price lock, variation workflow and vendor sanctions	Deal manager
Buyer/vendor impersonation	OTP, proportionate KYC, account risk checks and staff verification	Compliance
Payment screenshot fraud	Provider-side verification, signed webhooks, idempotency and reconciliation	Finance + engineering
Settlement diversion	Verified beneficiary ownership, dual approval for bank changes	Finance
Inspector collusion	Random assignment, evidence, independent review and performance analytics	Inspection lead
Staff misuse/collusion	Least privilege, separation of duties, audit trails and dual controls	Management
Privacy breach	Data minimisation, encryption, restricted access, retention/deletion and incident plan	Privacy lead
Regulatory misclassification	Legal review of agency, custody, payments, dealer and consumer obligations	Board + counsel

12. Organisation and operating model
Role	Initial responsibility
Managing partners	Strategy, capital, partnerships, governance and major approvals
Operations / sales coordinator	Buyer enquiries, vendor confirmation, viewing and deal progression
Inventory/listing manager	Vendor onboarding, vehicle records, disclosures, publication and stock freshness
Inspector(s)	Physical inspection, evidence capture and report submission
Finance/admin	Invoices, payment reconciliation, approved settlements, expenses and statements
Customer support	Buyer/vendor communication, complaints and after-sales follow-up
External professionals	Legal counsel, accountant/tax adviser, privacy adviser and specialist inspectors

13. Marketing and customer acquisition
•	Build trust-led content: inspection explainers, vehicle walkarounds, used-car buying guides, document-fraud awareness and transparent comparison videos.
•	Acquire supply through dealer visits, private-owner referrals, importers, fleet operators and dealer associations.
•	Acquire demand through search-optimised vehicle pages, social video, referrals, WhatsApp Business with consent and buyer sourcing campaigns.
•	Publish only vehicles with approved inspection status; use clear condition labels and avoid exaggerated claims.
•	Build a repeatable referral programme with written terms and fraud controls.
14. Launch strategy and milestones
Phase	Focus	Exit criteria
0. Foundation	Incorporation, partner agreement, legal model, payment-provider validation, policies, inspection SOP	No unresolved critical legal/payment design blocker
1. Controlled pilot	One operating hub, 5–10 vetted vendors, 20–30 inspected vehicles, small buyer cohort	Successful end-to-end transactions; accurate inventory; measured customer feedback
2. Regional expansion	Add partner inspectors and vetted vendors in selected cities	Service quality and unit economics proven in each new zone
3. Nationwide network	Coverage across six geopolitical zones with clear service tiers	Auditable inspector quality, support capacity and reliable settlement
4. Scale	Dealer subscriptions, sourcing, fleet, delivery and advanced analytics	Core transaction engine profitable and compliance processes mature

15. Key performance indicators
Area	Measures
Supply quality	Active approved vehicles, inspection pass rate, stale listing rate, vendor response time
Buyer funnel	Verified buyers, enquiry-to-viewing, viewing-to-offer, offer-to-sale conversion
Operations	Days to publish, days to close, cancellation rate, inspection turnaround
Financial	Gross margin/commission per deal, direct cost per deal, net contribution, refund exposure, cash conversion
Trust	Complaint rate, dispute rate, material discrepancy rate, repeat buyer/vendor rate
Network	Inspector coverage, report rework rate, geographic service-level performance

16. Financial planning framework
Do not present illustrative deal counts as a forecast. Build a 12–24 month model with separate scenarios for owned inventory and third-party transactions. Model startup capital, working capital, vehicle acquisition cash, inspection costs, staff, marketing, insurance, legal/compliance, software, payment fees, refunds, taxes and reserves.
Break-even deals per month = monthly fixed operating costs ÷ average net contribution per completed deal. Calculate separate contribution margins for owned and third-party stock, then use a realistic blended mix. Include a downside case with slower sales, vendor withdrawal, inspection failure and refund delays.
17. Decisions still required
Decision	Current position	Required next action
Brand name	New independent brand; name not selected	Shortlist, CAC name search and trademark clearance
Equity/shareholding	Not determined	Agree ownership, capital and voting rights separately from profit allocation
Combined partner allocation	20% combined; individual split undecided	Define profit pool, split, timing and reserves in signed agreement
Startup capital	Not supplied	Prepare startup budget and capital commitments
Owned-stock budget	Not supplied	Set acquisition cap and per-vehicle approval thresholds
Vendor commission/spread	Not fixed	Choose percentage/fixed fee or authorised spread by price band
Inspection pricing	Not fixed	Cost by vehicle type, geography and inspector model
Payment provider	Not selected	Obtain written confirmation of lawful conditional settlement capability
Refund/cancellation rules	To be legally reviewed	Draft scenario matrix and counsel approval
Initial hub and zones	Nationwide ambition; operational hub not confirmed	Choose pilot hub and first service zones
Inspector network	In-house + contracted model selected	Recruit, qualify, train and contract first inspectors
State-level licensing	Not yet validated	Obtain state-by-state legal checklist before operating

18. Recommended immediate actions
26.	Hold a partner decision meeting and sign a term sheet covering equity, capital, responsibilities, the combined 20% allocation and decision rights.
27.	Engage Nigerian counsel to validate the principal/agent model, vehicle sale documentation, consumer rules, state dealer requirements and payment flow.
28.	Approach at least three regulated banks/payment providers with a written flow diagram and ask whether they can support the exact third-party settlement conditions.
29.	Select the pilot operating hub and define the first inspection coverage zone.
30.	Write the vendor agreement, buyer terms, inspection SOP, refund matrix and staff access policy.
31.	Only then finalise the MVP scope and begin implementation.
19. Reference sources and limitations
•	Central Bank of Nigeria, New Licence Categorizations for the Nigerian Payments System (9 December 2020): https://www.cbn.gov.ng/out/2020/ccd/categorization%20of%20psps.pdf
•	Corporate Affairs Commission, Company Registration: https://www.cac.gov.ng/services/company-registration
•	Federal Competition and Consumer Protection Commission, Consumer Rights & Responsibilities: https://fccpc.gov.ng/consumers/consumer-rights-responsibilities/rights-responsibilities/
•	Nigeria Data Protection Commission: https://ndpc.gov.ng/ (including Nigeria Data Protection Act and GAID guidance)
Important: this plan is a business and product-planning document. It does not establish that any particular payment flow, vehicle-dealer licence, inspection claim or contract is legally sufficient. Obtain written professional advice and provider confirmation before accepting customer funds or representing the platform as an escrow service.

SOFTWARE PRODUCT REQUIREMENTS DOCUMENT
Managed Vehicle Marketplace & Digital Dealership Platform
WORKING MASTER DOCUMENT • 28 DECEMBER 2026

 1. Document overview
Product objective: build a secure, mobile-first platform that manages the full vehicle lifecycle—from vendor onboarding and vehicle submission through inspection, publication, buyer verification, enquiries, viewings, offers, payment coordination, settlement, handover and post-sale support.
The product supports two inventory ownership types: company-owned and third-party. It must never confuse a listing with an approved vehicle, an enquiry with a deal, a payment notification with cleared funds, or a platform approval with a legal guarantee.
2. Product principles
•	Trust before volume: no public listing before inspection and approval.
•	One operational record: every enquiry and transaction has a traceable Deal ID.
•	Privacy by default: private vendor and buyer data are revealed only when necessary and authorised.
•	Explicit ownership model: owned stock and consignment follow different commercial/accounting workflows.
•	Payment safety: platform coordinates approvals; regulated provider/bank handles third-party funds under a validated arrangement.
•	Nationwide-ready, capability-aware: geography is global in the data model, but actual services are limited by approved coverage.
•	Auditability: important changes are timestamped, attributable and reviewable.
•	Progressive delivery: build the core transaction engine before advanced growth features.
3. Users, roles and permissions
Role	Primary capabilities	Restrictions / controls
Public visitor	Browse approved listings, search/filter, view public inspection summaries and guides	No private vendor/buyer data; no deal actions without account
Buyer	Profile, verification, saved vehicles, enquiries, viewings, offers, deal tracking, complaints	Can access only own records; identity data masked
Individual vendor	Profile, submit vehicles, upload documents/media, confirm availability, respond to assigned deal questions	Cannot publish, inspect, approve own listing or view other vendors
Dealer owner/admin	Manage dealer profile, staff, stock, authorised responses and statements	Staff permissions scoped to dealer organisation
Dealer staff	Perform assigned inventory or enquiry tasks	No access to owner banking/financial data unless granted
Inspector	View assigned inspections, complete checklist, upload evidence and submit report	Cannot approve own report or edit after final submission without revision trail
Listing manager	Review submissions, disclosures, photos, approve publication	Cannot alter inspection evidence
Operations/sales	Manage enquiries, vendor confirmations, viewings, offers and deal stages	Cannot approve settlements or change vendor bank details
Finance officer	Invoices, payment reconciliation, settlement proposals, refunds and statements	High-value actions require second approval
Support	Customer communication, complaints and case tracking	Limited financial and identity-data access
Auditor	Read-only access to audit and financial records	No operational mutation
Super admin / partner	Configuration, role assignment, oversight and approvals	Critical actions require dual control where configured

4. Product surfaces
Surface	Purpose	Key screens
Public website	Discovery, trust and lead capture	Home, vehicle search, listing detail, inspection standard, how it works, vendor registration, FAQs, guides, contact
Buyer portal	Manage buyer identity and purchase journey	Dashboard, verification, saved cars, enquiries, appointments, offers, deals, notifications, complaints
Vendor portal	Manage vendor stock and deals	Dashboard, profile, team, vehicle submissions, inventory, availability, inspection status, assigned enquiries, settlement statements
Inspector portal	Execute and evidence inspections	Assignments, schedule, vehicle identity, checklist, photo capture, findings, submit report
Admin console	Run the marketplace	Overview, buyers, vendors, vehicles, inspections, approvals, leads, deals, messages, viewings, payments, settlements, refunds, complaints, users, zones, reports, audit

5. Functional requirements
5.1 Authentication and account security
•	Phone and email registration with OTP; secure password or passwordless sign-in; session expiry and device/session management.
•	Role-based access control (RBAC), organisation-scoped permissions and least-privilege defaults.
•	MFA for staff, finance, inspectors and privileged accounts.
•	Account recovery with step-up verification and audit record.
•	Rate limiting, bot protection, login anomaly monitoring and lockout/risk challenges.
5.2 Buyer identity verification
•	Support configurable verification levels: basic OTP; identity verification via approved KYC provider; transaction-stage re-verification where justified.
•	Store provider reference, status, timestamps, result codes and minimum necessary evidence; avoid raw biometric/NIN retention unless counsel and provider establish necessity and lawful basis.
•	Expose verification state to staff without exposing full identity payload by default.
•	Support manual review, rejection reason, retry and appeal workflow.
5.3 Vendor and dealer onboarding
•	Support individual-owner and dealer-business profiles; dealer organisations may invite staff with scoped roles.
•	Capture legal identity/business details, contact, location, proof documents, declarations and contract acceptance.
•	Verify vendor bank account ownership before first settlement; bank detail changes require step-up checks and dual approval.
•	Track onboarding state: Draft, Submitted, Under Review, Approved, Rejected, Suspended.
5.4 Vehicle submission and inventory
•	Capture structured vehicle specifications, history, disclosures, documents, images/video, asking price, negotiability and inspection location.
•	Store confidential vendor minimum payout separately from public listing price and restrict to authorised roles.
•	Ownership type required: Company-Owned or Third-Party. Third-party records require vendor relationship and active authority/consignment agreement.
•	Track status history and price history; no hard delete after a vehicle enters review or a deal.
•	Support draft save, validation, submission, correction request and withdrawal.
5.5 Inspection management
•	Schedule in-house or approved contractor inspection by geographic service zone.
•	Checklist covers VIN/chassis/engine, documents, engine, transmission, electrical, body, interior, tyres, brakes, steering, suspension and road test where safe/appropriate.
•	Capture inspector, date/time, location, odometer, evidence photos, diagnostic results, notes, limitations and recommendation.
•	Outcome: Pass, Pass with Observations, Further Inspection Required, Fail.
•	Inspector submits; separate authorised reviewer approves. Report amendments preserve prior versions.
•	Public listing shows concise report summary, scope, limitations and inspection date—not private documents.
5.6 Listing publication and availability
•	Only approved inspections and listing reviews can publish a vehicle.
•	Public page shows last stock confirmation date/time and relevant disclosed status.
•	Weekly vendor availability reminder; configurable warning and auto-hide after missed deadline.
•	Mandatory enquiry-time reconfirmation before confirming viewing, accepting offer or requesting payment.
•	Statuses include Draft, Submitted, Inspection Scheduled, Inspection Failed, Under Review, Approved, Published, Confirmation Due, Reserved, Negotiation, Sold, Withdrawn, Suspended.
5.7 Search and discovery
•	Search by make, model, year range, price, body type, transmission, fuel, mileage, location, usage category and inspection status.
•	Filter only on verified/available fields; label seller-provided versus inspected values.
•	Sort by relevance, newest approved, price, year and mileage.
•	SEO-friendly public listing pages with canonical URLs, structured metadata and sitemap.
•	Do not expose vendor private address, phone, email, minimum payout or internal notes.
5.8 Enquiries, messaging and lead protection
•	Buyer actions: ask a question, request availability, request viewing, submit offer, request sourcing and request callback.
•	Every enquiry creates a Deal/Lead record with Buyer ID, Vehicle ID, Vendor ID, timestamp, channel, verification state and assigned staff.
•	Admin inbox supports assignment, priority, SLA, status, tags and internal notes.
•	Internal buyer/vendor communication is mediated by staff; sensitive contact details remain masked until authorised.
•	Support internal messaging and optional WhatsApp Business integration; material commercial terms and decisions must be copied into the deal record.
•	Log all outbound/inbound messages and consent/communication preferences.
5.9 Viewings and reservations
•	Schedule viewing with time, authorised location, assigned staff and buyer/vendor confirmation.
•	Keep private vendor address hidden until approved for the appointment.
•	Record attendance, reschedule/cancellation, notes and buyer feedback.
•	Soft reservation blocks conflicting appointments temporarily but is not a sale guarantee.
•	Paid reservation is configurable only after legal approval; record amount, duration, terms, refund/forfeiture conditions and provider reference.
5.10 Offers and negotiation
•	Create offers with amount, expiry, conditions, inclusions, fees and submitted-by identity.
•	Vendor counter-offer must be mediated or logged; staff cannot silently edit a party's offer.
•	Acceptance creates a commercial term lock containing buyer price, vendor payout, company fee/spread and expiry.
•	Any variation requires a versioned amendment and acceptance by relevant parties.
•	Keep internal vendor minimum price confidential.
5.11 Payments and settlement orchestration
•	Integrate only with a bank/payment provider after written confirmation of support for the validated third-party marketplace structure.
•	Payment intent records purpose, payer, amount, currency, transaction reference, provider, intended beneficiary and expiry.
•	Verify signed webhooks, idempotency keys, provider-side status and bank reconciliation; screenshots/SMS are not proof.
•	Payment states: Created, Pending, Succeeded/Confirmed, Failed, Expired, Reversed, Partially Refunded, Refunded, Disputed, Reconciliation Required.
•	Owned-stock payments and third-party vendor proceeds must be segregated in accounting and workflow.
•	Settlement requires approved commercial lock, transaction milestone checks and authorised approval; provider/bank performs regulated money movement.
•	Vendor payout bank changes require step-up verification and dual approval.
•	Never implement an internal customer-money wallet or unlicensed escrow ledger.
5.12 Refunds, disputes and complaints
•	Create case types for unavailable vehicle, vendor withdrawal, title/document failure, material mismatch, failed inspection, buyer cancellation, duplicate payment and payment-provider error.
•	Capture evidence, timeline, owner, severity, response SLA, proposed resolution, approvals and final outcome.
•	Refund eligibility and charges are policy-configurable only within legal review; no blanket waiver of statutory rights.
•	Refund execution uses provider/bank API or approved process and is reconciled to original payment reference.
•	Preserve immutable case and financial event history.
5.13 Handover and delivery
•	Checklist for identity, vehicle, keys, documents, agreed accessories, odometer and condition at handover.
•	Buyer/vendor/company sign-off or authenticated acknowledgement.
•	Optional delivery coordination with transporter profile, quote, insurance/responsibility disclosures, pickup/delivery evidence and incident record.
•	Deal closes only after required handover and settlement milestones are complete.
5.14 Finance, commission and partner allocation
•	Separate deal-level gross transaction value, company revenue, vendor proceeds, acquisition cost, direct expenses, provider fees, taxes and refunds.
•	Owned-stock contribution and third-party commission/spread use separate accounting rules.
•	Generate vendor statements and company deal profitability reports.
•	Combined partner allocation configured as a business rule against a defined distributable profit pool; individual split and equity remain configurable pending signed agreement.
•	Partner distributions require approved period close, reconciliation and dual authorisation.
5.15 Notifications and automation
•	Email/SMS/WhatsApp notifications for OTP, submission status, inspection scheduling, availability reminders, enquiries, viewing, offers, payment status, settlement and complaint updates.
•	Scheduled vendor availability reminders and stale listing auto-hide.
•	Escalations for overdue leads, inspection reports, payment reconciliation and complaints.
•	Template management, delivery logs, retry policy and opt-out preferences where applicable.
5.16 Reporting and audit
•	Dashboards for inventory, inspection, sales funnel, vendor performance, inspector quality, geography, revenue, deal contribution, refunds and disputes.
•	Audit events for login, data access to sensitive records, edits, approvals, role changes, bank changes, payment actions and exports.
•	Audit log must be append-only from application perspective; privileged corrections use compensating events rather than silent overwrite.
•	CSV export permission controlled and logged; sensitive fields excluded by default.
6. Core workflows and state machines
6.1 Vehicle lifecycle
Draft → Submitted → Inspection Scheduled → Inspection Submitted → Under Review → Approved → Published → Confirmation Due / Reserved / Negotiation → Sold or Withdrawn. Rejection, inspection failure and suspension are explicit branches. A sold or withdrawn vehicle remains in history and cannot be silently republished without a fresh status review.
6.2 Deal lifecycle
New Enquiry → Stock Confirmation → Qualified → Viewing Scheduled → Viewed → Offer Submitted → Negotiation → Offer Accepted → Payment Pending → Payment Confirmed → Documentation → Handover → Completed. Cancellation, Dispute and Reconciliation Required are controlled branches, not free-text statuses.
6.3 Payment and settlement lifecycle
Payment Intent Created → Pending → Provider Confirmed → Reconciled → Settlement Eligible → Approval Pending → Settlement Submitted → Settled. Failed, Expired, Reversed, Refund Pending, Refunded and Disputed are separate states. A payment can be provider-confirmed but not yet settlement-eligible.
7. Data model and principal entities
Entity	Important fields / relationships
User	ID, login identifiers, status, role assignments, MFA, created/updated timestamps
Organisation	Dealer/company profile, verification state, staff membership
BuyerProfile	User ID, contact, verification level/status, consent and preferences
VendorProfile	User/org ID, identity/business evidence, agreement, settlement verification
VerificationRecord	Provider, reference, level, result, timestamp, reviewer, minimal evidence
Vehicle	Ownership type, vendor/owner, specs, VIN, disclosures, price, location, status
VehicleDocument / Media	Vehicle ID, file reference, type, visibility, checksum, access policy
Inspection	Vehicle ID, inspector, assignment, checklist version, outcome, evidence, limitations
AvailabilityConfirmation	Vehicle ID, vendor, confirmation timestamp, result, source
Enquiry / Deal	Buyer, vehicle, vendor, assigned staff, channel, status, SLA and history
Conversation / Message	Deal ID, participants, channel, content reference, delivery state, audit metadata
Viewing / Reservation	Deal ID, schedule, location access, attendance, terms and status
Offer / OfferVersion	Deal ID, author, amount, expiry, terms, acceptance and version
CommercialAgreement	Ownership model, buyer price, vendor payout, commission/spread, acceptance and expiry
Payment / Settlement	Provider, references, amount, beneficiary, status, reconciliation and approvals
Refund / Dispute	Original payment, reason, evidence, approval, provider reference and outcome
Expense / LedgerEntry	Deal ID, category, amount, tax treatment, account mapping and approval
PartnerAllocation	Period/deal, profit base, combined percentage, allocation, approvals and distributions
GeographicZone	Country/state/city/LGA, coverage tier, operational capacity
InspectorProfile	Identity, qualifications, zones, equipment, performance and conflicts
Delivery / Handover	Deal ID, transporter, milestones, documents, condition and acknowledgements
Notification	Recipient, template, channel, consent, status, retry and timestamp
AuditEvent	Actor, action, entity, before/after reference, timestamp, IP/device metadata

8. Non-functional requirements
Area	Requirement
Performance	Mobile-first; fast first contentful render; paginate large lists; image resizing and lazy loading; cache public catalogue safely
Availability	Graceful degradation if SMS, KYC, payment or WhatsApp provider is unavailable; queues and retries for non-blocking tasks
Security	TLS, encryption at rest, secrets manager, RBAC, MFA, secure cookies/sessions, CSRF protection where applicable, rate limits and audit
Privacy	Data minimisation, purpose limitation, retention schedules, access/export controls, deletion workflows where lawful, processor agreements
Reliability	Idempotent payment and webhook handling, retry-safe jobs, backups, restore tests and monitoring
Scalability	Relational schema, indexes, cursor pagination, background queues, object storage for media, stateless API workers
Accessibility	Keyboard support, semantic forms, labels, contrast, error messages and responsive layouts
Maintainability	Modular services, typed contracts, migrations, automated tests, documented integrations and environment separation
Observability	Structured logs, metrics, traces, error reporting, payment reconciliation dashboard and alerting

9. Recommended technical architecture
Recommended initial architecture: React + Vite + MUI + Framer Motion frontend as a responsive PWA; Cloudflare Workers for API and background orchestration; D1 relational database for transactional entities; R2 for inspection evidence and vehicle media; Queues for notifications, webhook processing and scheduled jobs; CDN/cache for public catalogue assets. Keep the system modular and avoid adding infrastructure products without a demonstrated need.
•	Frontend: public storefront, buyer portal, vendor portal, inspector portal and admin console can share a design system but use role-aware route groups.
•	Backend: versioned API, domain services for inventory, inspections, deals, payments, settlement, identity and notifications.
•	Database: relational constraints and explicit ownership relationships; use migrations and indexed queries.
•	Files: private bucket for identity/document evidence; public/derivative bucket for approved vehicle media; signed access URLs and retention policies.
•	Integrations: payment provider/bank, KYC provider, SMS/email, WhatsApp Business, maps/geocoding and optional vehicle-history checks.
•	Operations: separate development/staging/production, managed secrets, backups, alerting and tested rollback.
Technology selection is a recommendation, not a hard dependency. If the selected payment/KYC provider or scale profile requires a different deployment arrangement, preserve the domain boundaries and data contracts.
10. API and integration requirements
Integration	Required behaviour	Selection gate
Payment/bank	Payment intent, signed webhook, status lookup, refund, settlement instruction, reconciliation	Written confirmation of licensed model and conditional settlement support
KYC	Identity match, liveness where needed, provider reference, review status	Lawful basis, data location, security, retention and contract review
SMS/email	OTP and transactional messages with delivery status	Reliability, cost and Nigerian delivery quality
WhatsApp Business	Template messaging and customer support channel	Consent, approved templates and record synchronisation
Maps/geocoding	State/city/LGA, inspection and viewing coordinates, route/delivery estimates	Privacy and operational accuracy
Vehicle checks	Document/VIN/history checks where authoritative sources exist	Source authority, coverage and evidential limitations

11. Security and privacy controls
•	Enforce least-privilege RBAC and organisation-level data isolation.
•	Use MFA and step-up approval for finance, bank changes, refunds, role changes and privileged exports.
•	Encrypt identity documents and sensitive evidence; use short-lived signed URLs and access logging.
•	Do not place NIN, full identity documents, bank details or sensitive notes in logs, analytics or public APIs.
•	Verify payment webhooks cryptographically; use idempotency and replay protection.
•	Maintain secure backups, tested restoration, incident response and breach escalation procedures.
•	Define retention and deletion periods for KYC data, inspection evidence, messages and financial records with legal/accounting advice.
•	Complete privacy impact assessment and processor due diligence before identity/liveness integration.
12. MVP scope and release plan
Release	Included	Not included / defer
MVP 1: Controlled marketplace	Public catalogue, vendor onboarding, vehicle submission, inspection scheduling/reporting, admin approval, buyer OTP, enquiry inbox, availability confirmation, basic viewing management, audit	Automated conditional settlement, advanced CRM, subscriptions, auctions, native mobile apps
MVP 2: Deal execution	Offers, negotiation versions, commercial term lock, buyer KYC integration, payment-provider integration after validation, finance reconciliation, settlement approval, refunds, handover	Complex lending/credit underwriting, internal wallet, multi-currency
Release 3: Network expansion	Inspector network, zones, vendor team management, delivery coordination, advanced analytics, WhatsApp automation	Unvalidated nationwide physical guarantees
Release 4: Growth	Buyer sourcing workflows, dealer subscription tools, promoted listings, fleet tools, trade-ins where legally reviewed	High-risk features without proven unit economics/compliance

13. Acceptance criteria for critical workflows
Workflow	Acceptance criteria
Publish vehicle	Cannot publish unless vendor is approved, authority docs are present, inspection outcome is acceptable, reviewer approves and public fields pass validation.
Enquiry	Verified buyer requirement is enforced by policy; unique Deal ID is created; staff assignment and audit event are recorded.
Availability	A vehicle cannot progress to confirmed viewing/offer/payment without a fresh availability confirmation within configured freshness window.
Offer acceptance	Buyer price, vendor payout, company fee, expiry and conditions are versioned and accepted by required parties.
Payment	A transaction is not marked paid from client-side input; provider confirmation and reconciliation reference are required.
Settlement	Only eligible, reconciled transactions can enter settlement approval; dual approval rules apply; provider/bank result is stored.
Refund	Refund links to original payment, has reason/evidence/approval, is sent through approved route and is reconciled.
Role security	A user cannot access another buyer/vendor's restricted records by changing an ID or URL.
Audit	Sensitive changes and approvals are attributable and cannot be silently overwritten.

14. Test strategy
•	Unit tests for pricing, commissions, status transitions, permissions and settlement eligibility.
•	Integration tests for payment webhooks, idempotency, provider timeouts, refunds and reconciliation.
•	End-to-end tests for vendor submission, inspection, publication, enquiry, viewing, offer, payment and handover.
•	Security tests for privilege escalation, IDOR, session security, file access, webhook forgery and sensitive data leakage.
•	Load tests for search, listing pages, image delivery and admin inventory views.
•	Operational tests for provider outage, queue retry, database restore, stale listing automation and staff offboarding.
15. Analytics and event tracking
Track business events rather than collecting unnecessary personal data: listing submitted/approved/published, availability confirmed/expired, enquiry created/qualified, viewing booked/completed, offer submitted/accepted, payment confirmed, settlement completed, refund initiated/completed, deal completed/cancelled and complaint opened/resolved. Use pseudonymous identifiers in analytics and role-restrict exports.
16. Open product decisions
Decision	Status / dependency
Brand and domain	Pending brand shortlist and legal name/trademark checks
Operating hub and first zones	Pending partner decision
Buyer KYC provider and threshold	Pending privacy/legal assessment and provider due diligence
Payment provider/settlement route	Critical blocker; must be legally validated before third-party funds flow
Vendor commission rules	Pending commercial policy
Inspection checklist and fee schedule	Pending operations/technical review
Reservation/deposit rules	Pending legal review
Refund policy	Pending legal and provider review
Partner allocation implementation	Pending signed definition of profit pool and individual split
Accounting integration	Choose after accountant defines chart of accounts and reconciliation needs
Delivery partners	Optional post-MVP

17. Delivery governance and definition of done
Each feature must have a product owner, workflow description, permission matrix, data model, acceptance tests, failure states, audit requirements and operational owner. A feature is not done when the screen looks complete; it is done when permissions, validation, error handling, logs, tests, accessibility and support procedures are complete.
Recommended delivery order: business/legal decisions → domain model and permissions → inventory/inspection → buyer/vendor workflows → deal management → payment integration → settlement and refunds → reporting and scale.
18. Regulatory and business references
•	CBN PSP categorisation circular: https://www.cbn.gov.ng/out/2020/ccd/categorization%20of%20psps.pdf
•	NDPC and Nigeria Data Protection Act guidance: https://ndpc.gov.ng/
•	FCCPC consumer rights and responsibilities: https://fccpc.gov.ng/consumers/consumer-rights-responsibilities/rights-responsibilities/
•	CAC company registration: https://www.cac.gov.ng/services/company-registration
This PRD specifies product behaviour, not legal permission. Payment custody, conditional settlement, KYC/biometrics, vehicle-dealer operations and consumer remedies must be validated by qualified Nigerian professionals and the selected regulated providers before production use.




It seems like I can’t do more advanced data analysis right now. Please try again later.

I was unable to invoke the file-generation tool, so I couldn't produce the updated financial workbook or launch-plan document. I also haven't modified the existing Partner Allocation sheet.

The intended plan is a lean Port Harcourt pilot: one modest operating base, 5–10 initial vendors, 20–30 inspected vehicles, a small inspection team, and a 90-day operating reserve. The budget will keep owned-vehicle acquisition capital separate from operating expenses and vendor settlement funds.
