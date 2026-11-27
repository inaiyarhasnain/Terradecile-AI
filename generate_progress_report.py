"""
TerraDecile AI - MCA 3rd Semester Project Progress Report Generator
Institution: Indian Institute of Technology Patna (IIT Patna)
Student: Naiyar Hasnain (Roll No: PA2508MCH128)
"""

import sys
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, HRFlowable
)
from reportlab.pdfgen import canvas
from reportlab.graphics.shapes import (
    Drawing, Rect, String, Line, Group, Polygon
)


class AcademicCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            if self._pageNumber > 1:
                self.draw_header_footer(num_pages)
            super().showPage()
        super().save()

    def draw_header_footer(self, page_count):
        self.saveState()
        # Running header
        self.setFont("Times-Italic", 8.5)
        self.setFillColor(colors.HexColor("#333333"))
        self.drawString(50, 754, "TerraDecile AI: Project Progress Report")
        self.drawRightString(562, 754, "MCA 3rd Semester | IIT Patna")

        self.setStrokeColor(colors.HexColor("#888888"))
        self.setLineWidth(0.5)
        self.line(50, 748, 562, 748)

        # Running footer
        self.line(50, 44, 562, 44)
        self.setFont("Times-Roman", 8.5)
        self.drawString(50, 32, "Naiyar Hasnain (PA2508MCH128)")
        self.drawRightString(562, 32, f"Page {self._pageNumber} of {page_count}")
        self.restoreState()


def create_architecture_diagram():
    """Clean monochrome/slate academic system architecture diagram."""
    d = Drawing(512, 175)
    d.add(Rect(0, 0, 512, 175, fillColor=colors.white, strokeColor=colors.HexColor("#444444"), strokeWidth=0.7))
    d.add(Line(0, 155, 512, 155, strokeColor=colors.HexColor("#444444"), strokeWidth=0.7))
    d.add(String(10, 162, "Figure 1: Four-Tier System Architecture of TerraDecile AI", fontName="Times-Bold", fontSize=9, fillColor=colors.black))

    tiers = [
        ("1. Client Tier", "Angular 22 SPA", [
            "- Standalone Components",
            "- Signals & RxJS State",
            "- Leaflet GeoJSON Map",
            "- Rx Attribution Simulator",
            "- CSV Upload Portal",
            "- Port 3000 (Vite)"
        ], 12),
        ("2. Security Layer", "Spring Security 6", [
            "- Stateless Session Policy",
            "- JwtAuthenticationFilter",
            "- HMAC-SHA256 Tokens",
            "- BCrypt Password Hasher",
            "- Role Access (RBAC)",
            "- CORS Configuration"
        ], 138),
        ("3. Application Tier", "Spring Boot 3.4", [
            "- TerritoryService",
            "  (K-Means + Local Search)",
            "- SalesImportService",
            "- AnalyticsService",
            "- AuthService",
            "- Port 8085 (Tomcat)"
        ], 264),
        ("4. Data Tier", "MySQL 8 (InnoDB)", [
            "- Schema: terradecile_db",
            "- Spring Data JPA",
            "- Composite B-Tree Index",
            "  (zip_code, sales_date)",
            "- 7 Normalized Tables",
            "- Port 3306"
        ], 390),
    ]

    for title, sub, lines, x in tiers:
        g = Group()
        g.add(Rect(x, 14, 110, 130, fillColor=colors.HexColor("#F9F9F9"), strokeColor=colors.HexColor("#333333"), strokeWidth=0.8))
        g.add(Rect(x, 124, 110, 20, fillColor=colors.HexColor("#E8ECEF"), strokeColor=colors.HexColor("#333333"), strokeWidth=0.8))
        g.add(String(x + 6, 130, title, fontName="Times-Bold", fontSize=8, fillColor=colors.black))
        g.add(String(x + 6, 111, sub, fontName="Times-Bold", fontSize=7.5, fillColor=colors.HexColor("#1E3A5F")))
        y = 97
        for ln in lines:
            g.add(String(x + 6, y, ln, fontName="Times-Roman", fontSize=6.8, fillColor=colors.HexColor("#222222")))
            y -= 12
        d.add(g)

        if x < 380:
            ax = x + 110
            d.add(Line(ax, 78, ax + 16, 78, strokeColor=colors.black, strokeWidth=1))
            d.add(Polygon([ax + 16, 78, ax + 11, 81, ax + 11, 75], fillColor=colors.black, strokeColor=None))

    return d


def create_optimization_diagram():
    """Clean academic flowchart of the two-stage territory balancing algorithm."""
    d = Drawing(512, 125)
    d.add(Rect(0, 0, 512, 125, fillColor=colors.white, strokeColor=colors.HexColor("#444444"), strokeWidth=0.7))
    d.add(Line(0, 105, 512, 105, strokeColor=colors.HexColor("#444444"), strokeWidth=0.7))
    d.add(String(10, 112, "Figure 3: Two-Stage Territory Optimization Pipeline (TerritoryService.java)", fontName="Times-Bold", fontSize=9, fillColor=colors.black))

    steps = [
        ("Input Data", ["ZIP Lat/Long", "Doctor Counts", "K Territories"], 12),
        ("Stage 1: K-Means", ["Compute Centroids", "Nearest Assignment", "Keep |T_i| >= 1"], 138),
        ("Stage 2: Multi-Start", ["60 Seeded Starts", "Fixed Seed (7)", "Avoid Local Minima"], 264),
        ("Local Search", ["Single-ZIP Moves", "2-ZIP Swaps", "Minimize Cost J(A)"], 390),
    ]

    for title, items, x in steps:
        g = Group()
        g.add(Rect(x, 14, 110, 80, fillColor=colors.HexColor("#F9F9F9"), strokeColor=colors.HexColor("#333333"), strokeWidth=0.8))
        g.add(Rect(x, 74, 110, 20, fillColor=colors.HexColor("#E8ECEF"), strokeColor=colors.HexColor("#333333"), strokeWidth=0.8))
        g.add(String(x + 6, 80, title, fontName="Times-Bold", fontSize=7.8, fillColor=colors.black))
        y = 58
        for it in items:
            g.add(String(x + 6, y, "- " + it, fontName="Times-Roman", fontSize=7, fillColor=colors.HexColor("#222222")))
            y -= 13
        d.add(g)

        if x < 380:
            ax = x + 110
            d.add(Line(ax, 54, ax + 16, 54, strokeColor=colors.black, strokeWidth=1))
            d.add(Polygon([ax + 16, 54, ax + 11, 57, ax + 11, 51], fillColor=colors.black, strokeColor=None))

    return d


def create_rx_flow_diagram():
    """Clean academic diagram of the 3-step prescription attribution flow."""
    d = Drawing(512, 115)
    d.add(Rect(0, 0, 512, 115, fillColor=colors.white, strokeColor=colors.HexColor("#444444"), strokeWidth=0.7))
    d.add(Line(0, 95, 512, 95, strokeColor=colors.HexColor("#444444"), strokeWidth=0.7))
    d.add(String(10, 102, "Figure 2: Prescription Attribution Flow (RxDebuggerComponent)", fontName="Times-Bold", fontSize=9, fillColor=colors.black))

    stages = [
        ("Step 1: Prescriber & Rx", ["HCP Profile & Decile", "Brand (e.g. Cardiozen)", "Weekly NRx / TRx Volume"], 14),
        ("Step 2: Spatial Mapping", ["ZIP Code Coordinates", "Cluster Assignment", "Haversine Proximity"], 182),
        ("Step 3: Rep Attribution", ["Active Territory Rep", "Workload Capacity Check", "Quota / Sales Credit"], 350),
    ]

    for title, items, x in stages:
        g = Group()
        g.add(Rect(x, 12, 148, 72, fillColor=colors.HexColor("#F9F9F9"), strokeColor=colors.HexColor("#333333"), strokeWidth=0.8))
        g.add(Rect(x, 66, 148, 18, fillColor=colors.HexColor("#E8ECEF"), strokeColor=colors.HexColor("#333333"), strokeWidth=0.8))
        g.add(String(x + 6, 71, title, fontName="Times-Bold", fontSize=7.8, fillColor=colors.black))
        y = 51
        for it in items:
            g.add(String(x + 6, y, "- " + it, fontName="Times-Roman", fontSize=7, fillColor=colors.HexColor("#222222")))
            y -= 13
        d.add(g)

        if x < 340:
            ax = x + 148
            d.add(Line(ax, 48, ax + 20, 48, strokeColor=colors.black, strokeWidth=1))
            d.add(Polygon([ax + 20, 48, ax + 15, 51, ax + 15, 45], fillColor=colors.black, strokeColor=None))

    return d


def generate_pdf(output_path):
    doc = SimpleDocTemplate(
        output_path,
        pagesize=letter,
        leftMargin=50,
        rightMargin=50,
        topMargin=56,
        bottomMargin=56
    )

    styles = getSampleStyleSheet()
    c_ink = colors.HexColor("#111111")
    c_navy = colors.HexColor("#1E3A5F")
    c_muted = colors.HexColor("#444444")

    s_title = ParagraphStyle(
        "Title", parent=styles["Normal"], fontName="Times-Bold", fontSize=17,
        leading=22, textColor=c_ink, alignment=1, spaceAfter=10
    )
    s_subtitle = ParagraphStyle(
        "SubTitle", parent=styles["Normal"], fontName="Times-Italic", fontSize=11,
        leading=15, textColor=c_muted, alignment=1, spaceAfter=16
    )
    s_center = ParagraphStyle(
        "Center", parent=styles["Normal"], fontName="Times-Roman", fontSize=10.5,
        leading=15, textColor=c_ink, alignment=1
    )
    s_center_bold = ParagraphStyle(
        "CenterBold", parent=styles["Normal"], fontName="Times-Bold", fontSize=11,
        leading=15, textColor=c_ink, alignment=1
    )
    s_h1 = ParagraphStyle(
        "H1", parent=styles["Normal"], fontName="Times-Bold", fontSize=12.5,
        leading=16, textColor=c_navy, spaceBefore=12, spaceAfter=6, keepWithNext=True
    )
    s_h2 = ParagraphStyle(
        "H2", parent=styles["Normal"], fontName="Times-Bold", fontSize=10.5,
        leading=14, textColor=c_ink, spaceBefore=8, spaceAfter=4, keepWithNext=True
    )
    s_body = ParagraphStyle(
        "Body", parent=styles["Normal"], fontName="Times-Roman", fontSize=9.5,
        leading=13.5, textColor=c_ink, alignment=4, spaceAfter=6
    )
    s_bullet = ParagraphStyle(
        "Bullet", parent=styles["Normal"], fontName="Times-Roman", fontSize=9.5,
        leading=13.0, textColor=c_ink, leftIndent=16, firstLineIndent=-10, spaceAfter=3.5
    )
    s_tbl_hdr = ParagraphStyle(
        "TblHdr", parent=styles["Normal"], fontName="Times-Bold", fontSize=8.5,
        leading=11, textColor=colors.black
    )
    s_tbl = ParagraphStyle(
        "Tbl", parent=styles["Normal"], fontName="Times-Roman", fontSize=8.3,
        leading=11, textColor=c_ink
    )
    s_eq = ParagraphStyle(
        "Eq", parent=styles["Normal"], fontName="Times-Italic", fontSize=9.5,
        leading=14, textColor=c_ink, alignment=1, spaceBefore=4, spaceAfter=6
    )

    story = []

    # ==================================================================
    # PAGE 1: FORMAL IIT PATNA COVER PAGE
    # ==================================================================
    story.append(Spacer(1, 24))
    story.append(Paragraph("PROJECT PROGRESS REPORT", ParagraphStyle(
        "RepType", fontName="Times-Bold", fontSize=13, leading=16, alignment=1, textColor=c_navy, spaceAfter=18
    )))
    story.append(HRFlowable(width="100%", thickness=1.2, color=c_ink, spaceAfter=28))

    story.append(Paragraph(
        "TerraDecile AI: Pharmaceutical Territory Optimization and Commercial Sales Analytics Platform",
        s_title
    ))
    story.append(Paragraph(
        "A progress report submitted in partial fulfillment of the requirements for the degree of<br/>"
        "Master of Computer Applications (MCA) — 3rd Semester",
        s_subtitle
    ))

    story.append(Spacer(1, 36))

    story.append(Paragraph("Submitted by", ParagraphStyle("SubBy", fontName="Times-Italic", fontSize=10, alignment=1, spaceAfter=6)))
    story.append(Paragraph("Naiyar Hasnain", ParagraphStyle("StuName", fontName="Times-Bold", fontSize=13, alignment=1, spaceAfter=4)))
    story.append(Paragraph("Roll No.: PA2508MCH128", ParagraphStyle("Roll", fontName="Times-Bold", fontSize=11, alignment=1, spaceAfter=4)))
    story.append(Paragraph("MCA, 3rd Semester", s_center))

    story.append(Spacer(1, 48))

    story.append(Paragraph("Department of Computer Science and Engineering", s_center_bold))
    story.append(Paragraph("Indian Institute of Technology Patna", ParagraphStyle("Inst", fontName="Times-Bold", fontSize=12, leading=16, alignment=1, textColor=c_navy)))
    story.append(Paragraph("Bihta, Patna - 801106, Bihar, India", s_center))

    story.append(Spacer(1, 42))
    story.append(HRFlowable(width="100%", thickness=0.8, color=c_muted, spaceAfter=14))
    story.append(Paragraph("November 2026", s_center_bold))

    story.append(Spacer(1, 50))

    # Simple academic metadata summary at bottom of cover
    cover_meta = [
        [Paragraph("<b>Project Repository</b>", s_tbl), Paragraph("terradecile-ai (v2 - Minor Scope)", s_tbl)],
        [Paragraph("<b>Technology Stack</b>", s_tbl), Paragraph("Spring Boot 3.4 (Java), Angular 22 (TypeScript), MySQL 8, Leaflet", s_tbl)],
        [Paragraph("<b>Current Phase</b>", s_tbl), Paragraph("3rd Semester Progress Review (Core Full-Stack & Optimization Complete)", s_tbl)],
    ]
    t_cmeta = Table(cover_meta, colWidths=[140, 372])
    t_cmeta.setStyle(TableStyle([
        ('BOX', (0, 0), (-1, -1), 0.6, colors.HexColor("#666666")),
        ('INNERGRID', (0, 0), (-1, -1), 0.4, colors.HexColor("#CCCCCC")),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    story.append(t_cmeta)

    story.append(PageBreak())

    # ==================================================================
    # PAGE 2: ABSTRACT & TABLE OF CONTENTS
    # ==================================================================
    story.append(Paragraph("ABSTRACT", s_h1))
    story.append(HRFlowable(width="100%", thickness=0.6, color=c_muted, spaceAfter=8))
    story.append(Paragraph(
        "In pharmaceutical commercial operations, field sales representatives promote therapies to licensed healthcare "
        "providers (HCPs) across assigned geographic territories, usually defined by postal ZIP codes. When territories "
        "are aligned manually using static spreadsheets, two practical problems arise: severe workload disparity among "
        "representatives (for instance, urban territories carrying far more doctors than suburban ones) and fragmented "
        "geographic patches that increase travel overhead. Furthermore, importing weekly syndicated prescription sales "
        "data requires strict validation so that malformed records do not corrupt reporting.",
        s_body
    ))
    story.append(Paragraph(
        "This report documents the design and implementation completed during the 3rd semester for <b>TerraDecile AI</b>, "
        "a web-based territory alignment and sales analytics application. I have implemented a decoupled full-stack system "
        "using <b>Spring Boot 3.4</b> for the REST backend, <b>MySQL 8</b> for relational persistence, and <b>Angular 22</b> "
        "with <b>Leaflet</b> for the interactive frontend. Key implemented components include stateless JWT authentication "
        "with role-based access control (Admin, Manager, Rep), a two-stage spatial optimization algorithm (spatial K-Means "
        "followed by multi-start local search) that reduces doctor workload imbalance from 53.4% to 4.2% on the New York / "
        "New Jersey metro dataset, a streaming CSV sales import validator with row-level error tracking, and an interactive "
        "GeoJSON territory map. Planned extensions for the final semester include Kafka-based event ingestion, "
        "effective-dated alignment history (SCD Type 2), and a natural-language query assistant.",
        s_body
    ))

    story.append(Spacer(1, 10))
    story.append(Paragraph("TABLE OF CONTENTS", s_h1))
    story.append(HRFlowable(width="100%", thickness=0.6, color=c_muted, spaceAfter=6))

    toc_rows = [
        ("1. Introduction and Problem Statement", "3"),
        ("2. Pharmaceutical Domain Concepts", "4"),
        ("3. System Architecture", "5"),
        ("4. Backend Implementation and Database Design", "6"),
        ("5. Frontend Implementation and GIS Visualization", "8"),
        ("6. Territory Optimization Algorithm", "9"),
        ("7. Security and Role-Based Access Control", "10"),
        ("8. Experimental Dataset, Results, and Testing", "11"),
        ("9. Current Progress and Future Work (Next Phase)", "12"),
        ("10. Conclusion and References", "13"),
    ]
    toc_tbl_data = [[Paragraph(f"<b>{sec}</b>", s_tbl), Paragraph(pg, ParagraphStyle("Pg", fontName="Times-Roman", fontSize=8.5, alignment=2))] for sec, pg in toc_rows]
    t_toc = Table(toc_tbl_data, colWidths=[450, 62])
    t_toc.setStyle(TableStyle([
        ('LINEBELOW', (0, 0), (-1, -1), 0.4, colors.HexColor("#DDDDDD")),
        ('TOPPADDING', (0, 0), (-1, -1), 4.5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4.5),
    ]))
    story.append(t_toc)

    story.append(PageBreak())

    # ==================================================================
    # PAGE 3: SECTION 1 - INTRODUCTION & PROBLEM STATEMENT
    # ==================================================================
    story.append(Paragraph("1. INTRODUCTION AND PROBLEM STATEMENT", s_h1))
    story.append(HRFlowable(width="100%", thickness=0.6, color=c_muted, spaceAfter=8))

    story.append(Paragraph("1.1 Context and Motivation", s_h2))
    story.append(Paragraph(
        "Unlike consumer retail businesses, pharmaceutical companies do not sell prescription drugs directly to end patients. "
        "Instead, field sales representatives visit physicians and specialists—referred to as Healthcare Providers (HCPs)—to "
        "provide clinical information about therapies. Patients then fill prescriptions at retail pharmacies or institutional "
        "clinics. Third-party data aggregators such as IQVIA and Symphony Health compile these anonymized prescription claims "
        "and supply them back to pharmaceutical commercial teams for territory performance tracking.",
        s_body
    ))
    story.append(Paragraph(
        "Managing this field force effectively requires assigning each sales representative a fair, geographically compact set "
        "of postal ZIP codes. In practice, many organizations still rely on manual spreadsheet adjustments, which do not scale "
        "well when physician counts vary sharply across urban and suburban areas.",
        s_body
    ))

    story.append(Paragraph("1.2 Core Problems Addressed", s_h2))
    story.append(Paragraph(
        "• <b>Physician Workload Disparity:</b> Assigning territories purely by administrative boundaries causes severe imbalances. "
        "For example, in our starting NY/NJ metro dataset, the Manhattan territory has 470 targeted doctors while Newark has 265, "
        "yielding a 53.4% workload spread. Overloaded representatives miss physician calls while underloaded ones struggle to meet quotas.",
        s_bullet
    ))
    story.append(Paragraph(
        "• <b>Non-Compact Travel Routes:</b> Without spatial distance constraints, ZIP reassignments can scatter a representative's "
        "coverage across disconnected regions or toll crossings, increasing driving time at the expense of clinic visits.",
        s_bullet
    ))
    story.append(Paragraph(
        "• <b>Data Ingestion Errors:</b> Weekly sales CSV files frequently contain formatting mistakes, unknown product or employee codes, "
        "or duplicate transaction IDs. Without row-level validation, bad files either fail completely or introduce silent data corruption.",
        s_bullet
    ))

    story.append(Paragraph("1.3 Scope of 3rd Semester Work", s_h2))
    story.append(Paragraph(
        "For this 3rd-semester milestone, the project was scoped to a stable, locally runnable full-stack application (`terradecile-ai` v2) "
        "focusing on the core operational workflow: authentication, viewing territory and field-force metrics, interactive GeoJSON mapping, "
        "one-click spatial territory rebalancing, and validated CSV sales import. Heavy distributed components such as Kafka streaming, "
        "LLM-based natural language querying, and full historical SCD Type 2 versioning are reserved for the next semester.",
        s_body
    ))

    story.append(PageBreak())

    # ==================================================================
    # PAGE 4: SECTION 2 - DOMAIN CONCEPTS
    # ==================================================================
    story.append(Paragraph("2. PHARMACEUTICAL DOMAIN CONCEPTS", s_h1))
    story.append(HRFlowable(width="100%", thickness=0.6, color=c_muted, spaceAfter=8))

    story.append(Paragraph("2.1 Prescriber Deciles and Targeting", s_h2))
    story.append(Paragraph(
        "Commercial teams rank physicians into ten statistical tiers called <b>Deciles (1 through 10)</b> based on historical "
        "prescribing volume in a therapeutic area. Consistent with the Pareto principle, top-tier physicians (Deciles 9 and 10) "
        "account for a disproportionate share of prescriptions (often 60% or more). Balancing the number of targeted doctors across "
        "territories ensures that every representative has comparable call capacity and revenue potential.",
        s_body
    ))

    decile_data = [
        [Paragraph("Decile Tier", s_tbl_hdr), Paragraph("Approximate Volume Share", s_tbl_hdr),
         Paragraph("Call Priority", s_tbl_hdr), Paragraph("Typical Detailing Frequency", s_tbl_hdr)],
        [Paragraph("Deciles 9 - 10", s_tbl), Paragraph("60% - 70% of market Rx", s_tbl), Paragraph("Tier 1 (High)", s_tbl), Paragraph("2 - 4 visits per month", s_tbl)],
        [Paragraph("Deciles 6 - 8", s_tbl), Paragraph("20% - 25% of market Rx", s_tbl), Paragraph("Tier 2 (Medium)", s_tbl), Paragraph("1 visit per month", s_tbl)],
        [Paragraph("Deciles 1 - 5", s_tbl), Paragraph("10% - 15% of market Rx", s_tbl), Paragraph("Tier 3 (Low)", s_tbl), Paragraph("Quarterly / Digital outreach", s_tbl)],
    ]
    t_dec = Table(decile_data, colWidths=[100, 140, 110, 162])
    t_dec.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#E8ECEF")),
        ('BOX', (0, 0), (-1, -1), 0.7, colors.HexColor("#444444")),
        ('INNERGRID', (0, 0), (-1, -1), 0.4, colors.HexColor("#CCCCCC")),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    story.append(t_dec)
    story.append(Spacer(1, 8))

    story.append(Paragraph("2.2 Prescription Volume Metrics: NRx, ContinueRx, and TRx", s_h2))
    story.append(Paragraph(
        "In the application database and analytics dashboard, prescription volume is broken down into three standard metrics:",
        s_body
    ))
    story.append(Paragraph("• <b>New Prescriptions (NRx):</b> Newly initiated therapies or switches from competing drugs. NRx serves as the primary indicator of recent sales representative influence.", s_bullet))
    story.append(Paragraph("• <b>Continuing Prescriptions (ContinueRx):</b> Ongoing maintenance refills for existing patients.", s_bullet))
    story.append(Paragraph("• <b>Total Prescriptions (TRx):</b> Total dispensed volume, computed as <i>TRx = NRx + ContinueRx</i>.", s_bullet))

    story.append(Paragraph("2.3 Distribution Channels and Syndicated Feeds", s_h2))
    story.append(Paragraph(
        "Syndicated feeds (such as IQVIA NPA/Xponent and Symphony Health PHAST) aggregate claims across two main channels: "
        "<b>Retail Pharmacies</b> (~70% of volume, typically oral chronic medications) and <b>Non-Retail / Institutional Facilities</b> "
        "(~30% of volume, such as hospital outpatient clinics and infusion centers). In our seeded demo environment, four representative "
        "brands are modeled: <i>Cardiozen</i>, <i>Glucara</i>, <i>Immunexa</i>, and <i>Respira</i>.",
        s_body
    ))

    story.append(Paragraph("2.4 Temporal Effective-Dating (SCD Type 2)", s_h2))
    story.append(Paragraph(
        "When sales representatives change territories mid-year, delayed pharmacy claims must still be credited to the representative "
        "who covered that ZIP code on the date of dispensing. In dimensional modeling, this is handled via Slowly Changing Dimensions "
        "Type 2 (SCD Type 2) using <i>effective_start_date</i> and <i>effective_end_date</i> columns. While the current minor-stage "
        "implementation tracks the active roster assignment, the schema keys are structured to support SCD Type 2 history in the next phase.",
        s_body
    ))

    story.append(PageBreak())

    # ==================================================================
    # PAGE 5: SECTION 3 - SYSTEM ARCHITECTURE
    # ==================================================================
    story.append(Paragraph("3. SYSTEM ARCHITECTURE", s_h1))
    story.append(HRFlowable(width="100%", thickness=0.6, color=c_muted, spaceAfter=8))

    story.append(Paragraph("3.1 Four-Tier Layered Design", s_h2))
    story.append(Paragraph(
        "TerraDecile AI follows a decoupled four-tier architecture separating presentation, security, business logic, and persistence:",
        s_body
    ))
    story.append(Paragraph("1. <b>Client Tier (Angular 22):</b> A Single Page Application served on port 3000 during development, responsible for routing, interactive maps, dashboard charts, and CSV upload forms.", s_bullet))
    story.append(Paragraph("2. <b>Security Layer (Spring Security 6):</b> Intercepts incoming HTTP requests on port 8085 via a stateless JWT filter, verifies HMAC-SHA256 tokens, enforces CORS rules, and checks role permissions.", s_bullet))
    story.append(Paragraph("3. <b>Application Service Tier (Spring Boot 3.4):</b> Houses the domain services (<i>TerritoryService</i>, <i>AnalyticsService</i>, <i>SalesImportService</i>, <i>AuthService</i>) and exposes JSON REST endpoints.", s_bullet))
    story.append(Paragraph("4. <b>Persistence Tier (Spring Data JPA / MySQL 8):</b> Manages relational entities in the <i>terradecile_db</i> schema using Hibernate ORM and InnoDB transactional tables.", s_bullet))

    story.append(Spacer(1, 6))
    story.append(create_architecture_diagram())
    story.append(Spacer(1, 10))

    story.append(Paragraph("3.2 Data Transfer Object (DTO) Pattern", s_h2))
    story.append(Paragraph(
        "All REST controllers communicate exclusively through immutable Java Record DTOs defined in <i>Dtos.java</i> (e.g., <i>TerritoryView</i>, "
        "<i>ZipView</i>, <i>RepView</i>, <i>SummaryView</i>, <i>BalanceResult</i>, and <i>SalesImportResult</i>). Using DTOs prevents "
        "exposing internal JPA entity structures, avoids lazy-loading serialization errors, and keeps API contracts explicit.",
        s_body
    ))

    story.append(PageBreak())

    # ==================================================================
    # PAGE 6: SECTION 4 (PART 1) - BACKEND & DATABASE DESIGN
    # ==================================================================
    story.append(Paragraph("4. BACKEND IMPLEMENTATION AND DATABASE DESIGN", s_h1))
    story.append(HRFlowable(width="100%", thickness=0.6, color=c_muted, spaceAfter=8))

    story.append(Paragraph("4.1 Spring Boot 3.4 Backend Structure", s_h2))
    story.append(Paragraph(
        "The backend (`terradecile-backend-v2`) is structured into standard packages: <i>config</i> (startup seeding), <i>controller</i> "
        "(REST endpoints), <i>dto</i> (request/response records), <i>entity</i> (JPA models), <i>exception</i> (global error handling), "
        "<i>repository</i> (Spring Data JPA interfaces), <i>security</i> (JWT and filter chain), and <i>service</i> (business logic). "
        "On first startup, <i>DataInitializer.java</i> automatically populates the territories, representatives, ZIP coordinates, demo users, "
        "and historical prescription transactions.",
        s_body
    ))

    story.append(Paragraph("4.2 Relational Database Schema (terradecile_db)", s_h2))
    story.append(Paragraph(
        "The MySQL 8 database consists of seven normalized tables managed by Hibernate:",
        s_body
    ))

    schema_data = [
        [Paragraph("Table", s_tbl_hdr), Paragraph("Key Columns", s_tbl_hdr), Paragraph("Purpose", s_tbl_hdr)],
        [Paragraph("<b>users</b>", s_tbl), Paragraph("id, email (UNIQUE), password_hash, full_name, role", s_tbl), Paragraph("Stores user accounts, BCrypt hashes, and roles (ADMIN, MANAGER, REP).", s_tbl)],
        [Paragraph("<b>territories</b>", s_tbl), Paragraph("id, terr_nbr (UNIQUE), terr_name, region_name, active_doctor_target", s_tbl), Paragraph("Defines sales territories and current target doctor counts.", s_tbl)],
        [Paragraph("<b>sales_reps</b>", s_tbl), Paragraph("id, rep_id (UNIQUE), name, email, terr_nbr, status", s_tbl), Paragraph("Stores field sales representatives and their assigned territory code.", s_tbl)],
        [Paragraph("<b>zip_mappings</b>", s_tbl), Paragraph("id, zip_code (UNIQUE), terr_nbr, doctor_count, latitude, longitude", s_tbl), Paragraph("Maps each ZIP code to a territory, doctor count, and coordinates.", s_tbl)],
        [Paragraph("<b>sales_transactions</b>", s_tbl), Paragraph("id, transaction_id (UNIQUE), sales_date, zip_code, product_name, employee_code, new_rx, continue_rx, trx_units", s_tbl), Paragraph("Stores prescription claims. Indexed on (zip_code, sales_date) for fast aggregation.", s_tbl)],
        [Paragraph("<b>sales_import_jobs</b>", s_tbl), Paragraph("id, file_name, status, total_rows, accepted_rows, rejected_rows, created_at", s_tbl), Paragraph("Tracks metadata and row counts for each uploaded CSV batch.", s_tbl)],
        [Paragraph("<b>sales_import_errors</b>", s_tbl), Paragraph("id, job_id (FK), row_number, error_message, created_at", s_tbl), Paragraph("Logs row-level validation errors for rejected CSV rows.", s_tbl)],
    ]
    t_sch = Table(schema_data, colWidths=[105, 200, 207])
    t_sch.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#E8ECEF")),
        ('BOX', (0, 0), (-1, -1), 0.7, colors.HexColor("#444444")),
        ('INNERGRID', (0, 0), (-1, -1), 0.4, colors.HexColor("#CCCCCC")),
        ('TOPPADDING', (0, 0), (-1, -1), 3.5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3.5),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
    ]))
    story.append(t_sch)

    story.append(Spacer(1, 8))
    story.append(Paragraph("4.3 Indexing and Query Aggregation", s_h2))
    story.append(Paragraph(
        "To keep dashboard queries responsive across 297,821+ transaction rows, <i>SalesTransaction</i> uses composite indexing on "
        "<i>(zip_code, sales_date)</i> and projection interfaces in <i>SalesTransactionRepository</i> (<i>OverviewTotal</i>, "
        "<i>WeeklyTotal</i>, <i>WeeklyProductTotal</i>, <i>RepTotal</i>, and <i>ZipProductTotal</i>) so that MySQL performs "
        "GROUP BY aggregations directly in the database rather than loading raw rows into JVM memory.",
        s_body
    ))

    story.append(PageBreak())

    # ==================================================================
    # PAGE 7: SECTION 4 (PART 2) - CSV IMPORT & REST API CATALOGUE
    # ==================================================================
    story.append(Paragraph("4. BACKEND IMPLEMENTATION (CONTINUED)", s_h1))
    story.append(HRFlowable(width="100%", thickness=0.6, color=c_muted, spaceAfter=8))

    story.append(Paragraph("4.4 Validated CSV Sales Ingestion (SalesImportService)", s_h2))
    story.append(Paragraph(
        "Authorized Admin and Manager users can upload sales CSV files up to 5 MB via <i>POST /api/sales/imports</i>. "
        "<i>SalesImportService</i> reads the UTF-8 stream line by line and enforces the following checks:",
        s_body
    ))
    story.append(Paragraph("• <b>Header Verification:</b> Requires exact columns: <i>transaction_id, sales_date, zip_code, product_name, employee_code, new_rx, continue_rx</i>.", s_bullet))
    story.append(Paragraph("• <b>Format & Range Checks:</b> Dates must follow <i>YYYY-MM-DD</i>; <i>new_rx</i> and <i>continue_rx</i> must be non-negative integers.", s_bullet))
    story.append(Paragraph("• <b>Referential & Duplicate Checks:</b> Verifies that <i>zip_code</i>, <i>employee_code</i>, and <i>product_name</i> exist in the database, and rejects duplicate <i>transaction_id</i> values (both within the same file and against existing database records).", s_bullet))
    story.append(Paragraph("• <b>Partial Acceptance:</b> Valid rows are saved to <i>sales_transactions</i> while invalid rows are logged in <i>sales_import_errors</i> with the exact row number and reason.", s_bullet))

    story.append(Spacer(1, 6))
    story.append(Paragraph("4.5 REST API Endpoints", s_h2))

    api_data = [
        [Paragraph("Method & Endpoint", s_tbl_hdr), Paragraph("Access Level", s_tbl_hdr), Paragraph("Description", s_tbl_hdr)],
        [Paragraph("GET /api/public/overview", s_tbl), Paragraph("Public", s_tbl), Paragraph("Returns aggregate counts (territories, ZIPs, reps, HCPs, TRx) for landing page.", s_tbl)],
        [Paragraph("POST /api/auth/login", s_tbl), Paragraph("Public", s_tbl), Paragraph("Validates credentials and returns JWT token, user name, email, and role.", s_tbl)],
        [Paragraph("POST /api/auth/register", s_tbl), Paragraph("Public", s_tbl), Paragraph("Creates a new user account with the standard REP role.", s_tbl)],
        [Paragraph("GET /api/users/me", s_tbl), Paragraph("Authenticated", s_tbl), Paragraph("Returns profile details of the currently signed-in user.", s_tbl)],
        [Paragraph("GET /api/territories", s_tbl), Paragraph("Authenticated", s_tbl), Paragraph("Lists territories with doctor counts, ZIP counts, rep, and workload status.", s_tbl)],
        [Paragraph("GET /api/zips", s_tbl), Paragraph("Authenticated", s_tbl), Paragraph("Lists ZIP codes with coordinates, territory, top drug, and total TRx.", s_tbl)],
        [Paragraph("PUT /api/reps/{repId}/territory", s_tbl), Paragraph("ADMIN, MANAGER", s_tbl), Paragraph("Updates the current territory assignment for a representative.", s_tbl)],
        [Paragraph("POST /api/territories/auto-balance", s_tbl), Paragraph("ADMIN, MANAGER", s_tbl), Paragraph("Runs the spatial optimization algorithm and commits balanced ZIPs.", s_tbl)],
        [Paragraph("POST /api/territories/reset", s_tbl), Paragraph("ADMIN, MANAGER", s_tbl), Paragraph("Restores the initial unbalanced alignment for demonstration.", s_tbl)],
        [Paragraph("GET /api/analytics/summary", s_tbl), Paragraph("Authenticated", s_tbl), Paragraph("Returns total TRx, NRx, NRx share %, imbalance %, and weekly trend.", s_tbl)],
        [Paragraph("POST /api/sales/imports", s_tbl), Paragraph("ADMIN, MANAGER", s_tbl), Paragraph("Uploads and validates a sales CSV file; returns job summary and errors.", s_tbl)],
    ]
    t_api = Table(api_data, colWidths=[165, 95, 252])
    t_api.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#E8ECEF")),
        ('BOX', (0, 0), (-1, -1), 0.7, colors.HexColor("#444444")),
        ('INNERGRID', (0, 0), (-1, -1), 0.4, colors.HexColor("#CCCCCC")),
        ('TOPPADDING', (0, 0), (-1, -1), 3),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
    ]))
    story.append(t_api)

    story.append(PageBreak())

    # ==================================================================
    # PAGE 8: SECTION 5 - FRONTEND & GIS VISUALIZATION
    # ==================================================================
    story.append(Paragraph("5. FRONTEND IMPLEMENTATION AND GIS VISUALIZATION", s_h1))
    story.append(HRFlowable(width="100%", thickness=0.6, color=c_muted, spaceAfter=8))

    story.append(Paragraph("5.1 Angular 22 Application Architecture", s_h2))
    story.append(Paragraph(
        "The frontend (`terradecile-frontend-v2`) is built with <b>Angular 22</b> using standalone components (no NgModules) "
        "and TypeScript. Shared HTTP communication and authentication state are centralized in <i>api.service.ts</i> and "
        "<i>auth.service.ts</i>. The main routed pages include: <i>LandingPage</i> (public overview), <i>LoginPage</i>, "
        "<i>DashboardPage</i> (KPIs, weekly product trends, rep leaderboard), <i>FieldForcePage</i> (territory roster management "
        "and Auto-Balance controls), <i>MapPage</i> (interactive territory map), and <i>SalesImportsPage</i> (CSV upload and error log viewer).",
        s_body
    ))

    story.append(Paragraph("5.2 Leaflet GeoJSON Territory Map (TerritoryMapComponent)", s_h2))
    story.append(Paragraph(
        "The <i>TerritoryMapComponent</i> integrates <b>Leaflet 1.9.4</b> over OpenStreetMap tiles and loads postal ZIP boundary polygons "
        "from <i>/zip-boundaries.json</i>. Each territory is assigned a distinct color, and each ZIP polygon's fill opacity scales "
        "linearly with its doctor count so high-density clusters stand out visually:",
        s_body
    ))
    story.append(Paragraph("Opacity = 0.3 + 0.4 * (doctorCount / maxDoctorCount)", s_eq))
    story.append(Paragraph(
        "Hovering highlights polygon borders, clicking opens an informational popup (showing ZIP code, territory, assigned rep, "
        "doctor count, top drug, and TRx volume), and zoom-level listeners toggle compact vs. detailed ZIP labels.",
        s_body
    ))

    story.append(Spacer(1, 6))
    story.append(create_rx_flow_diagram())
    story.append(Spacer(1, 8))

    story.append(Paragraph("5.3 Interactive Rx Attribution Debugger (RxDebuggerComponent)", s_h2))
    story.append(Paragraph(
        "To demonstrate how prescription claims map to field representatives, the landing page includes an interactive 3-step "
        "<i>RxDebuggerComponent</i>. Users can switch between sample prescriber profiles (e.g., Dr. Sarah Chen in Cardiology, "
        "Dr. Marcus Vance in Oncology), toggle simulated workload rebalancing, and inspect the underlying JSON payload.",
        s_body
    ))

    story.append(PageBreak())

    # ==================================================================
    # PAGE 9: SECTION 6 - TERRITORY OPTIMIZATION ALGORITHM
    # ==================================================================
    story.append(Paragraph("6. TERRITORY OPTIMIZATION ALGORITHM", s_h1))
    story.append(HRFlowable(width="100%", thickness=0.6, color=c_muted, spaceAfter=8))

    story.append(Paragraph("6.1 Problem Formulation", s_h2))
    story.append(Paragraph(
        "Given <i>N</i> ZIP codes (each with latitude, longitude, and doctor count <i>w_j</i>) and <i>K</i> territories, the goal is "
        "to find an assignment <i>A(j) in {1, ..., K}</i> that equalizes the total doctor load <i>L_i</i> across all territories while "
        "keeping each territory geographically compact. Every territory is constrained to contain at least one ZIP code (<i>|T_i| >= 1</i>).",
        s_body
    ))

    story.append(Paragraph("6.2 Cost Function and Distance Metric", s_h2))
    story.append(Paragraph(
        "In <i>TerritoryService.java</i>, each candidate assignment <i>A</i> is evaluated using the following cost function:",
        s_body
    ))
    story.append(Paragraph(
        "J(A) = (1 / L_bar) * Sum_{i=1..K} (L_i - L_bar)^2  +  w * Sum_{j=1..N} d(z_j, c_{A(j)})",
        s_eq
    ))
    story.append(Paragraph(
        "Here, <i>L_bar</i> is the ideal equal doctor share per territory, <i>c_k</i> is the mean (lat, lng) centroid of territory <i>k</i>, "
        "and <i>w = 1.0</i> weights the kilometer distance penalty. Dividing the squared workload gap by <i>L_bar</i> penalizes large "
        "imbalances quadratically while keeping distance units comparable. At city scale, distance <i>d</i> in kilometers is computed "
        "using the flat-earth equirectangular approximation:",
        s_body
    ))
    story.append(Paragraph(
        "d(p1, p2) = 6371.0 * sqrt( (dLat)^2 + (cos((lat1 + lat2)/2) * dLng)^2 )",
        s_eq
    ))

    story.append(Spacer(1, 4))
    story.append(create_optimization_diagram())
    story.append(Spacer(1, 8))

    story.append(Paragraph("6.3 Two-Stage Hybrid Algorithm", s_h2))
    story.append(Paragraph(
        "• <b>Stage 1 (Spatial K-Means):</b> Runs up to 25 iterations, recalculating territory centroids and assigning each ZIP to its "
        "nearest centroid (preventing any territory from becoming empty) until convergence.<br/>"
        "• <b>Stage 2 (Multi-Start Local Search):</b> Generates 62 starting configurations: the K-Means result, the original alignment, "
        "and 60 randomized perturbations using a fixed seed (<i>seed = 7</i>) for deterministic repeatability. For each start, an iterative "
        "improvement loop (up to 200 rounds) evaluates every valid single-ZIP move and every two-ZIP swap across different territories, "
        "greedily applying the move that reduces <i>J(A)</i> the most until a local minimum is reached.",
        s_body
    ))

    story.append(PageBreak())

    # ==================================================================
    # PAGE 10: SECTION 7 - SECURITY & RBAC
    # ==================================================================
    story.append(Paragraph("7. SECURITY AND ROLE-BASED ACCESS CONTROL", s_h1))
    story.append(HRFlowable(width="100%", thickness=0.6, color=c_muted, spaceAfter=8))

    story.append(Paragraph("7.1 Stateless JWT Authentication", s_h2))
    story.append(Paragraph(
        "Security is configured in <i>SecurityConfig.java</i> using Spring Security 6 with <i>SessionCreationPolicy.STATELESS</i>. "
        "CSRF is disabled because authentication relies on bearer tokens rather than browser cookies. User passwords are hashed "
        "with <i>BCryptPasswordEncoder</i>. Upon login, <i>JwtTokenProvider</i> issues an HMAC-SHA256 signed token containing the "
        "user's email and role, which <i>JwtAuthenticationFilter</i> validates on every protected request.",
        s_body
    ))

    story.append(Paragraph("7.2 Role-Based Access Control (RBAC) Matrix", s_h2))
    story.append(Paragraph(
        "Public sign-up (<i>/api/auth/register</i>) only creates accounts with the <b>REP</b> role; elevated demo accounts "
        "(<b>ADMIN</b> and <b>MANAGER</b>) are seeded at startup and cannot be self-assigned.",
        s_body
    ))

    rbac_data = [
        [Paragraph("Role", s_tbl_hdr), Paragraph("Seeded Demo Account", s_tbl_hdr), Paragraph("Allowed Operations", s_tbl_hdr), Paragraph("Restricted Operations", s_tbl_hdr)],
        [Paragraph("<b>ADMIN</b>", s_tbl), Paragraph("admin@terradecile.ai", s_tbl), Paragraph("View all dashboards/maps, run Auto-Balance, Reset alignment, update rep roster, upload sales CSVs.", s_tbl), Paragraph("None within minor scope.", s_tbl)],
        [Paragraph("<b>MANAGER</b>", s_tbl), Paragraph("manager@terradecile.ai", s_tbl), Paragraph("View all dashboards/maps, run Auto-Balance, Reset alignment, update rep roster, upload sales CSVs.", s_tbl), Paragraph("Same operational scope as Admin in v2.", s_tbl)],
        [Paragraph("<b>REP</b>", s_tbl), Paragraph("rahul.sharma@pharma.com", s_tbl), Paragraph("Read-only access to territories, maps, analytics leaderboard, and CSV import history.", s_tbl), Paragraph("Blocked (HTTP 403) from Auto-Balance, Reset, roster updates, and CSV uploads.", s_tbl)],
    ]
    t_rbac = Table(rbac_data, colWidths=[70, 125, 165, 152])
    t_rbac.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#E8ECEF")),
        ('BOX', (0, 0), (-1, -1), 0.7, colors.HexColor("#444444")),
        ('INNERGRID', (0, 0), (-1, -1), 0.4, colors.HexColor("#CCCCCC")),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
    ]))
    story.append(t_rbac)

    story.append(Spacer(1, 8))
    story.append(Paragraph("7.3 Error Handling", s_h2))
    story.append(Paragraph(
        "Unauthenticated requests to protected endpoints receive HTTP 401 Unauthorized, while role violations return HTTP 403 Forbidden "
        "with a JSON error payload (<i>{\"message\": \"Your role is not allowed to do this\"}</i>). Validation and domain exceptions "
        "are handled centrally by <i>GlobalExceptionHandler.java</i>.",
        s_body
    ))

    story.append(PageBreak())

    # ==================================================================
    # PAGE 11: SECTION 8 - EXPERIMENTAL RESULTS & TESTING
    # ==================================================================
    story.append(Paragraph("8. EXPERIMENTAL DATASET, RESULTS, AND TESTING", s_h1))
    story.append(HRFlowable(width="100%", thickness=0.6, color=c_muted, spaceAfter=8))

    story.append(Paragraph("8.1 Seeded NY / NJ Metro Dataset", s_h2))
    story.append(Paragraph(
        "The system is evaluated on a seeded commercial dataset covering the New York and New Jersey metropolitan area "
        "(<i>SeedData.java</i>). It includes <b>5 territories</b>, <b>5 sales representatives</b>, <b>12 ZIP codes</b> with real "
        "geographic coordinates totaling <b>1,916 targeted doctors</b> (ideal average: 383.2 doctors per territory), and "
        "<b>297,821 TRx</b> (<b>97,736 NRx</b>) across four pharmaceutical products.",
        s_body
    ))

    story.append(Paragraph("8.2 Workload Balancing Results", s_h2))
    story.append(Paragraph(
        "Workload imbalance is measured as <i>((maxLoad - minLoad) / averageLoad) * 100%</i>. Territories deviating by more than "
        "15% from the average are flagged as OVERLOAD or UNDERLOAD. Running Auto-Balance reduces the overall imbalance from "
        "<b>53.4%</b> down to <b>4.2%</b>, bringing every territory into the BALANCED range:",
        s_body
    ))

    res_data = [
        [Paragraph("Territory", s_tbl_hdr), Paragraph("Assigned Rep", s_tbl_hdr), Paragraph("Before (HCPs)", s_tbl_hdr),
         Paragraph("Before Status", s_tbl_hdr), Paragraph("After (HCPs)", s_tbl_hdr), Paragraph("After Status", s_tbl_hdr)],
        [Paragraph("N1R1D1T01 (Manhattan)", s_tbl), Paragraph("Rahul Sharma", s_tbl), Paragraph("470", s_tbl), Paragraph("OVERLOAD", s_tbl), Paragraph("384", s_tbl), Paragraph("BALANCED", s_tbl)],
        [Paragraph("N1R1D1T02 (Brooklyn)", s_tbl), Paragraph("Priya Nair", s_tbl), Paragraph("421", s_tbl), Paragraph("BALANCED", s_tbl), Paragraph("385", s_tbl), Paragraph("BALANCED", s_tbl)],
        [Paragraph("N1R1D1T03 (Queens)", s_tbl), Paragraph("Daniel Brooks", s_tbl), Paragraph("420", s_tbl), Paragraph("BALANCED", s_tbl), Paragraph("379", s_tbl), Paragraph("BALANCED", s_tbl)],
        [Paragraph("N1R1D2T04 (Jersey City)", s_tbl), Paragraph("Aisha Khan", s_tbl), Paragraph("340", s_tbl), Paragraph("BALANCED", s_tbl), Paragraph("392", s_tbl), Paragraph("BALANCED", s_tbl)],
        [Paragraph("N1R1D2T05 (Newark)", s_tbl), Paragraph("Michael Chen", s_tbl), Paragraph("265", s_tbl), Paragraph("UNDERLOAD", s_tbl), Paragraph("376", s_tbl), Paragraph("BALANCED", s_tbl)],
        [Paragraph("<b>Summary</b>", s_tbl_hdr), Paragraph("<b>5 Reps</b>", s_tbl_hdr), Paragraph("<b>265 - 470</b>", s_tbl_hdr),
         Paragraph("<b>53.4% Imbalance</b>", s_tbl_hdr), Paragraph("<b>376 - 392</b>", s_tbl_hdr), Paragraph("<b>4.2% Imbalance</b>", s_tbl_hdr)],
    ]
    t_res = Table(res_data, colWidths=[115, 85, 70, 82, 70, 90])
    t_res.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#E8ECEF")),
        ('BACKGROUND', (0, -1), (-1, -1), colors.HexColor("#F2F4F7")),
        ('BOX', (0, 0), (-1, -1), 0.7, colors.HexColor("#444444")),
        ('INNERGRID', (0, 0), (-1, -1), 0.4, colors.HexColor("#CCCCCC")),
        ('TOPPADDING', (0, 0), (-1, -1), 3.5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3.5),
    ]))
    story.append(t_res)

    story.append(Spacer(1, 8))
    story.append(Paragraph("8.3 Automated Unit Testing", s_h2))
    story.append(Paragraph(
        "Unit tests under <i>src/test/java/com/terradecile/service/</i> verify core backend behavior using JUnit 5 and Mockito:",
        s_body
    ))
    story.append(Paragraph("• <b>AuthServiceTest:</b> Verifies password encoding, invalid credential rejection, duplicate email checks, and JWT generation.", s_bullet))
    story.append(Paragraph("• <b>TerritoryServiceTest:</b> Verifies imbalance calculation, K-Means + local search execution, non-empty territory invariants, and alignment reset.", s_bullet))
    story.append(Paragraph("• <b>SalesImportServiceTest:</b> Tests valid CSV ingestion, header validation, duplicate transaction ID blocking, invalid date/number handling, and row-level error reporting.", s_bullet))

    story.append(PageBreak())

    # ==================================================================
    # PAGE 12: SECTION 9 - CURRENT PROGRESS & FUTURE WORK
    # ==================================================================
    story.append(Paragraph("9. CURRENT PROGRESS AND FUTURE WORK", s_h1))
    story.append(HRFlowable(width="100%", thickness=0.6, color=c_muted, spaceAfter=8))

    story.append(Paragraph("9.1 Modules Completed (3rd Semester)", s_h2))

    prog_data = [
        [Paragraph("Module", s_tbl_hdr), Paragraph("Status", s_tbl_hdr), Paragraph("Key Artifact / Notes", s_tbl_hdr)],
        [Paragraph("MySQL 8 Schema & Data Seeder", s_tbl), Paragraph("Completed", s_tbl), Paragraph("7 entities, DataInitializer.java, SeedData.java", s_tbl)],
        [Paragraph("JWT Authentication & RBAC", s_tbl), Paragraph("Completed", s_tbl), Paragraph("SecurityConfig.java, JwtTokenProvider.java (ADMIN, MANAGER, REP)", s_tbl)],
        [Paragraph("Spatial Territory Auto-Balancer", s_tbl), Paragraph("Completed", s_tbl), Paragraph("TerritoryService.java (K-Means + 60-start local search)", s_tbl)],
        [Paragraph("Validated CSV Sales Importer", s_tbl), Paragraph("Completed", s_tbl), Paragraph("SalesImportService.java (5 MB limit, row-level error table)", s_tbl)],
        [Paragraph("Analytics & KPI Endpoints", s_tbl), Paragraph("Completed", s_tbl), Paragraph("AnalyticsService.java (TRx/NRx summary, weekly trends, leaderboard)", s_tbl)],
        [Paragraph("Angular 22 UI & Leaflet Map", s_tbl), Paragraph("Completed", s_tbl), Paragraph("Dashboard, Field Force, Map, Sales Imports, RxDebuggerComponent", s_tbl)],
        [Paragraph("Backend Service Unit Tests", s_tbl), Paragraph("Completed", s_tbl), Paragraph("AuthServiceTest, TerritoryServiceTest, SalesImportServiceTest", s_tbl)],
    ]
    t_prog = Table(prog_data, colWidths=[165, 80, 267])
    t_prog.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#E8ECEF")),
        ('BOX', (0, 0), (-1, -1), 0.7, colors.HexColor("#444444")),
        ('INNERGRID', (0, 0), (-1, -1), 0.4, colors.HexColor("#CCCCCC")),
        ('TOPPADDING', (0, 0), (-1, -1), 3.5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3.5),
    ]))
    story.append(t_prog)

    story.append(Spacer(1, 10))
    story.append(Paragraph("9.2 Planned Extensions for Next Phase (4th Semester)", s_h2))
    story.append(Paragraph(
        "The following features are scoped for the next stage of the project:",
        s_body
    ))
    story.append(Paragraph("• <b>Event-Driven Ingestion (Apache Kafka):</b> Replace synchronous CSV uploads with asynchronous Kafka consumer pipelines for high-volume pharmacy claim streams.", s_bullet))
    story.append(Paragraph("• <b>RAG / Natural Language Query Assistant:</b> Build a retrieval-augmented conversational assistant enabling managers to query territory and prescription metrics in plain English.", s_bullet))
    story.append(Paragraph("• <b>SCD Type 2 Alignment History:</b> Track effective start/end dates on territory and representative assignments to support historical audit trails.", s_bullet))
    story.append(Paragraph("• <b>Incentive Compensation Module:</b> Add quota attainment curves and payout calculations tied to historical territory alignments.", s_bullet))

    story.append(PageBreak())

    # ==================================================================
    # PAGE 13: SECTION 10 - CONCLUSION & REFERENCES
    # ==================================================================
    story.append(Paragraph("10. CONCLUSION AND REFERENCES", s_h1))
    story.append(HRFlowable(width="100%", thickness=0.6, color=c_muted, spaceAfter=8))

    story.append(Paragraph("10.1 Conclusion", s_h2))
    story.append(Paragraph(
        "During the 3rd semester, the core full-stack architecture and spatial optimization engine of TerraDecile AI have been "
        "successfully implemented and verified. The application demonstrates an end-to-end workflow for commercial pharmaceutical "
        "territory management—combining secure role-based access, GeoJSON territory visualization, deterministic K-Means and "
        "local-search workload balancing, and fault-tolerant CSV sales ingestion. On the seeded NY/NJ metro dataset, the "
        "optimization routine reduced doctor workload imbalance from 53.4% to 4.2% while keeping territory clusters geographically "
        "compact. This provides a solid, tested foundation for integrating streaming ingestion, historical SCD Type 2 tracking, "
        "and AI-assisted querying in the next phase.",
        s_body
    ))

    story.append(Spacer(1, 10))
    story.append(Paragraph("10.2 References", s_h2))
    refs = [
        "Zoltners, A. A., & Sinha, P. (1983). Sales territory alignment: A review and model. <i>Management Science</i>, 29(11), 1237-1256.",
        "Drexl, A., & Haase, K. (1999). Fast approximation methods for sales territory alignment. <i>INFORMS Journal on Computing</i>, 11(4), 307-315.",
        "Kimball, R., & Ross, M. (2013). <i>The Data Warehouse Toolkit: The Definitive Guide to Dimensional Modeling</i> (3rd ed.). Wiley.",
        "Sinnott, R. W. (1984). Virtues of the Haversine. <i>Sky and Telescope</i>, 68(2), 159.",
        "Spring Boot 3.4 & Spring Security 6 Reference Documentation. VMware Tanzu / Broadcom.",
        "Angular 22 Official Documentation & Leaflet 1.9.4 API Reference."
    ]
    for i, r in enumerate(refs, 1):
        story.append(Paragraph(f"[{i}] {r}", s_bullet))

    doc.build(story, canvasmaker=AcademicCanvas)
    print(f"Generated academic report at: {output_path}")


if __name__ == "__main__":
    out_file = sys.argv[1] if len(sys.argv) > 1 else "E:/terradecile-ai/TerraDecile_AI_Project_Progress_Report.pdf"
    generate_pdf(out_file)
