"""
C.K. Pithawala College of Engineering & Technology (CKPCET - 009)
Smart AI Campus - ER Diagram & Relational Schema Generator
Generates:
1. Chen ER Diagram (Dark & Academic Light) - matching media_1790849550796.jpg
2. Crow's Foot Relational Schema (Dark & Light) - matching media_1790849359397.png (with full attributes)
3. Interactive HTML Viewer with Pan/Zoom & 4K PNG export
4. High-resolution PNG screenshots via Playwright
"""

import os
import math

OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "..", "docs")
SCREENSHOTS_DIR = os.path.join(os.path.dirname(__file__), "..", "screenshots")
os.makedirs(OUTPUT_DIR, exist_ok=True)
os.makedirs(SCREENSHOTS_DIR, exist_ok=True)


# ==============================================================================
# 1. CHEN ER DIAGRAM GENERATION (SVG)
# ==============================================================================

def generate_chen_svg(theme="dark"):
    width = 2800
    height = 2200

    if theme == "dark":
        bg_color = "#0b0f19"
        grid_color = "rgba(255, 255, 255, 0.03)"
        text_primary = "#f8fafc"
        text_secondary = "#94a3b8"
        text_muted = "#64748b"
        
        # Entities
        ent_bg = "#1e293b"
        ent_border = "#38bdf8"
        ent_text = "#38bdf8"
        
        # Relationships (Diamonds)
        rel_bg = "#2e1065"
        rel_border = "#c084fc"
        rel_text = "#f3e8ff"
        
        # Attributes (Ellipses)
        attr_bg = "#0f172a"
        attr_border = "#475569"
        attr_text = "#e2e8f0"
        pk_border = "#fbbf24"
        pk_text = "#fbbf24"
        fk_border = "#34d399"
        fk_text = "#34d399"
        
        # Lines
        line_color = "#475569"
        card_bg = "#1e1b4b"
        card_border = "#818cf8"
        card_text = "#c7d2fe"
    else: # academic light
        bg_color = "#ffffff"
        grid_color = "rgba(0, 0, 0, 0.03)"
        text_primary = "#0f172a"
        text_secondary = "#475569"
        text_muted = "#64748b"
        
        ent_bg = "#f0f9ff"
        ent_border = "#0284c7"
        ent_text = "#0369a1"
        
        rel_bg = "#faf5ff"
        rel_border = "#9333ea"
        rel_text = "#7e22ce"
        
        attr_bg = "#f8fafc"
        attr_border = "#94a3b8"
        attr_text = "#1e293b"
        pk_border = "#d97706"
        pk_text = "#b45309"
        fk_border = "#059669"
        fk_text = "#047857"
        
        line_color = "#94a3b8"
        card_bg = "#eff6ff"
        card_border = "#3b82f6"
        card_text = "#1d4ed8"

    # Entities configuration
    entities = {
        "USERS": {
            "x": 300, "y": 280, "w": 180, "h": 65, "title": "USERS", "sub": "Identity & Auth",
            "attrs": [
                {"name": "user_id", "pk": True, "dx": -140, "dy": -85},
                {"name": "email", "uk": True, "dx": -160, "dy": 0},
                {"name": "password_hash", "dx": -140, "dy": 85},
                {"name": "role", "dx": -20, "dy": -100},
                {"name": "status", "dx": 100, "dy": -100}
            ]
        },
        "DEPARTMENTS": {
            "x": 1050, "y": 280, "w": 200, "h": 65, "title": "DEPARTMENTS", "sub": "Academic Units",
            "attrs": [
                {"name": "dept_id", "pk": True, "dx": 0, "dy": -100},
                {"name": "code", "uk": True, "dx": -120, "dy": -85},
                {"name": "dept_name", "dx": 120, "dy": -85},
                {"name": "hod_name", "dx": 170, "dy": 0},
                {"name": "intake", "dx": -170, "dy": 0}
            ]
        },
        "STUDENTS": {
            "x": 620, "y": 700, "w": 200, "h": 70, "title": "STUDENTS", "sub": "Learner Profiles",
            "attrs": [
                {"name": "enrollment", "pk": True, "dx": -170, "dy": -80},
                {"name": "name", "dx": -200, "dy": -10},
                {"name": "email", "dx": -180, "dy": 60},
                {"name": "semester", "dx": -120, "dy": 120},
                {"name": "division", "dx": -40, "dy": 140},
                {"name": "cpi", "dx": 40, "dy": 140},
                {"name": "spi", "dx": 120, "dy": 120},
                {"name": "cum_attendance", "dx": 170, "dy": 70},
                {"name": "fee_status", "dx": -210, "dy": -140}
            ]
        },
        "FACULTY": {
            "x": 1500, "y": 700, "w": 200, "h": 70, "title": "FACULTY", "sub": "Professors & Staff",
            "attrs": [
                {"name": "faculty_id", "pk": True, "dx": 180, "dy": -80},
                {"name": "name", "dx": 210, "dy": -10},
                {"name": "designation", "dx": 190, "dy": 60},
                {"name": "email", "dx": 130, "dy": 120},
                {"name": "specialization", "dx": 50, "dy": 140},
                {"name": "experience_yrs", "dx": -40, "dy": 140},
                {"name": "gtu_recognition", "dx": -120, "dy": 120},
                {"name": "office_location", "dx": 200, "dy": -140}
            ]
        },
        "COURSES": {
            "x": 1050, "y": 1150, "w": 200, "h": 70, "title": "COURSES", "sub": "Curriculum & Credits",
            "attrs": [
                {"name": "course_code", "pk": True, "dx": 0, "dy": -100},
                {"name": "course_name", "dx": -130, "dy": -90},
                {"name": "credits", "dx": 130, "dy": -90},
                {"name": "semester", "dx": -170, "dy": 0},
                {"name": "total_lectures", "dx": 170, "dy": 0}
            ]
        },
        "ATTENDANCE_RECORDS": {
            "x": 500, "y": 1450, "w": 220, "h": 65, "title": "ATTENDANCE_RECORDS", "sub": "Daily Lecture Biometrics",
            "attrs": [
                {"name": "attendance_id", "pk": True, "dx": -160, "dy": 0},
                {"name": "session_date", "dx": -140, "dy": 75},
                {"name": "time_slot", "dx": -70, "dy": 110},
                {"name": "status", "dx": 20, "dy": 120},
                {"name": "marked_by", "dx": 110, "dy": 100}
            ]
        },
        "EXAM_RESULTS": {
            "x": 220, "y": 950, "w": 200, "h": 65, "title": "EXAM_RESULTS", "sub": "GTU Grade Ledger",
            "attrs": [
                {"name": "result_id", "pk": True, "dx": -130, "dy": -70},
                {"name": "semester", "dx": -160, "dy": 0},
                {"name": "spi", "dx": -130, "dy": 70},
                {"name": "cpi", "dx": -60, "dy": 100},
                {"name": "status", "dx": 40, "dy": 100},
                {"name": "earned_credits", "dx": 110, "dy": 90}
            ]
        },
        "FEE_ACCOUNTS": {
            "x": 620, "y": 1800, "w": 200, "h": 65, "title": "FEE_ACCOUNTS", "sub": "Student Ledger",
            "attrs": [
                {"name": "account_id", "pk": True, "dx": -150, "dy": 60},
                {"name": "term_fee", "dx": -80, "dy": 100},
                {"name": "paid_amount", "dx": 0, "dy": 110},
                {"name": "due_balance", "dx": 90, "dy": 100},
                {"name": "status", "dx": 160, "dy": 60}
            ]
        },
        "FEE_TRANSACTIONS": {
            "x": 200, "y": 1800, "w": 220, "h": 65, "title": "FEE_TRANSACTIONS", "sub": "Payment Gateway Txns",
            "attrs": [
                {"name": "txn_id", "pk": True, "dx": -140, "dy": -70},
                {"name": "receipt_no", "uk": True, "dx": -160, "dy": 0},
                {"name": "amount", "dx": -140, "dy": 70},
                {"name": "date", "dx": -70, "dy": 100},
                {"name": "mode", "dx": 20, "dy": 110},
                {"name": "status", "dx": 90, "dy": 100}
            ]
        },
        "ASSIGNMENTS": {
            "x": 1500, "y": 1450, "w": 200, "h": 65, "title": "ASSIGNMENTS", "sub": "Coursework & Tasks",
            "attrs": [
                {"name": "assign_id", "pk": True, "dx": 160, "dy": 0},
                {"name": "title", "dx": 140, "dy": 75},
                {"name": "due_date", "dx": 70, "dy": 110},
                {"name": "max_marks", "dx": -20, "dy": 120},
                {"name": "bloom_taxonomy", "dx": -110, "dy": 100}
            ]
        },
        "LIBRARY_BOOKS": {
            "x": 1950, "y": 700, "w": 200, "h": 65, "title": "LIBRARY_BOOKS", "sub": "College Catalog",
            "attrs": [
                {"name": "book_id", "pk": True, "dx": 130, "dy": -80},
                {"name": "isbn", "uk": True, "dx": 170, "dy": 0},
                {"name": "title", "dx": 150, "dy": 75},
                {"name": "author", "dx": 90, "dy": 115},
                {"name": "available", "dx": -10, "dy": 120},
                {"name": "shelf_location", "dx": -100, "dy": 110}
            ]
        }
    }

    # Relationships (Diamonds) connecting entities
    relationships = [
        # (name, x, y, ent1, ent2, card1, card2, desc, [assoc_attrs])
        ("authenticates", 450, 480, "USERS", "STUDENTS", "1", "1", "1:1 Auth Mapping", []),
        ("authenticates", 880, 480, "USERS", "FACULTY", "1", "1", "1:1 Auth Mapping", []),
        ("enrolls", 820, 480, "DEPARTMENTS", "STUDENTS", "1", "N", "Department Enrolls Students", []),
        ("employs", 1280, 480, "DEPARTMENTS", "FACULTY", "1", "N", "Department Employs Faculty", []),
        ("offers", 1050, 700, "DEPARTMENTS", "COURSES", "1", "N", "Department Offers Courses", []),
        ("teaches", 1280, 930, "FACULTY", "COURSES", "1", "N", "Faculty Teaches Courses", []),
        ("registers", 830, 930, "STUDENTS", "COURSES", "M", "N", "Students Register Courses", [
            {"name": "grade", "dx": 0, "dy": 75},
            {"name": "internal_marks", "dx": 80, "dy": 75},
            {"name": "attendance_pct", "dx": -80, "dy": 75}
        ]),
        ("attends", 560, 1100, "STUDENTS", "ATTENDANCE_RECORDS", "1", "N", "Student Attends Sessions", []),
        ("schedules", 820, 1300, "COURSES", "ATTENDANCE_RECORDS", "1", "N", "Course Schedules Attendance", []),
        ("achieves", 410, 830, "STUDENTS", "EXAM_RESULTS", "1", "N", "Student Achieves Exam Result", []),
        ("owns", 620, 1280, "STUDENTS", "FEE_ACCOUNTS", "1", "1", "Student Owns Fee Account", []),
        ("logs", 410, 1800, "FEE_ACCOUNTS", "FEE_TRANSACTIONS", "1", "N", "Account Logs Transactions", []),
        ("submits", 1070, 1450, "STUDENTS", "ASSIGNMENTS", "M", "N", "Student Submits Assignments", [
            {"name": "submission_file", "dx": 0, "dy": -70},
            {"name": "submission_date", "dx": 90, "dy": -60}
        ]),
        ("assigns", 1280, 1300, "COURSES", "ASSIGNMENTS", "1", "N", "Course Assigns Tasks", []),
        ("borrows", 1750, 700, "FACULTY", "LIBRARY_BOOKS", "1", "N", "Staff & Students Borrow Books", [
            {"name": "issue_date", "dx": 0, "dy": -65},
            {"name": "due_date", "dx": 0, "dy": 65}
        ])
    ]

    svg = []
    svg.append(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}">')
    svg.append('<defs>')
    # Background Grid pattern
    svg.append(f'''
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="{grid_color}" stroke-width="1"/>
    </pattern>
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
        <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="rgba(0,0,0,0.4)"/>
    </filter>
    <filter id="glow-cyan" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="rgba(56, 189, 248, 0.4)"/>
    </filter>
    <filter id="glow-purple" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="rgba(192, 132, 252, 0.4)"/>
    </filter>
    ''')
    svg.append('</defs>')

    # Background
    svg.append(f'<rect width="{width}" height="{height}" fill="{bg_color}"/>')
    svg.append(f'<rect width="{width}" height="{height}" fill="url(#grid)"/>')

    # Header
    svg.append(f'''
    <g transform="translate(80, 80)">
        <rect x="0" y="0" width="1300" height="110" rx="12" fill="{ent_bg}" stroke="{ent_border}" stroke-width="2" filter="url(#shadow)"/>
        <circle cx="50" cy="55" r="28" fill="{card_bg}" stroke="{card_border}" stroke-width="2"/>
        <text x="50" y="62" font-family="system-ui, sans-serif" font-size="22" font-weight="bold" fill="{card_text}" text-anchor="middle">GTU</text>
        <text x="95" y="44" font-family="system-ui, sans-serif" font-size="20" font-weight="bold" fill="{text_primary}">C. K. PITHAWALA COLLEGE OF ENGINEERING &amp; TECHNOLOGY (009)</text>
        <text x="95" y="70" font-family="system-ui, sans-serif" font-size="14" font-weight="600" fill="{ent_text}">SMART AI CAMPUS ERP — ADVANCED DATABASE (ADBMS - BE05016031) ER DIAGRAM</text>
        <text x="95" y="92" font-family="system-ui, sans-serif" font-size="12" fill="{text_muted}">Standard Academic Chen Notation: Rectangles (Entities) | Diamonds (Relationships) | Ellipses (Attributes with PK Underlined) | Cardinalities (1:1, 1:N, M:N)</text>
    </g>
    ''')

    # Legend
    svg.append(f'''
    <g transform="translate(1420, 80)">
        <rect x="0" y="0" width="1280" height="110" rx="12" fill="{ent_bg}" stroke="{line_color}" stroke-width="1.5" filter="url(#shadow)"/>
        <text x="30" y="32" font-family="system-ui, sans-serif" font-size="14" font-weight="bold" fill="{text_primary}">CHEN NOTATION LEGEND</text>
        
        <!-- Entity -->
        <rect x="30" y="50" width="90" height="36" rx="6" fill="{ent_bg}" stroke="{ent_border}" stroke-width="2"/>
        <text x="75" y="73" font-family="system-ui, sans-serif" font-size="12" font-weight="bold" fill="{ent_text}" text-anchor="middle">ENTITY</text>
        
        <!-- Relationship -->
        <polygon points="175,50 205,68 175,86 145,68" fill="{rel_bg}" stroke="{rel_border}" stroke-width="2"/>
        <text x="175" y="72" font-family="system-ui, sans-serif" font-size="10" font-weight="bold" fill="{rel_text}" text-anchor="middle">RELATION</text>
        
        <!-- PK Attribute -->
        <ellipse cx="270" cy="68" rx="45" ry="18" fill="{attr_bg}" stroke="{pk_border}" stroke-width="2"/>
        <text x="270" y="72" font-family="system-ui, sans-serif" font-size="11" font-weight="bold" fill="{pk_text}" text-decoration="underline" text-anchor="middle">key_attr (PK)</text>
        
        <!-- Normal Attribute -->
        <ellipse cx="380" cy="68" rx="45" ry="18" fill="{attr_bg}" stroke="{attr_border}" stroke-width="1.5"/>
        <text x="380" y="72" font-family="system-ui, sans-serif" font-size="11" fill="{attr_text}" text-anchor="middle">attribute</text>
        
        <!-- Unique Attribute -->
        <ellipse cx="490" cy="68" rx="45" ry="18" fill="{attr_bg}" stroke="{fk_border}" stroke-width="1.5"/>
        <text x="490" y="72" font-family="system-ui, sans-serif" font-size="11" font-weight="bold" fill="{fk_text}" text-anchor="middle">unique_col</text>

        <!-- Cardinality Badges -->
        <rect x="560" y="55" width="30" height="26" rx="5" fill="{card_bg}" stroke="{card_border}" stroke-width="1.5"/>
        <text x="575" y="73" font-family="system-ui, sans-serif" font-size="12" font-weight="bold" fill="{card_text}" text-anchor="middle">1</text>
        <text x="600" y="72" font-family="system-ui, sans-serif" font-size="12" fill="{text_secondary}">to</text>
        <rect x="625" y="55" width="30" height="26" rx="5" fill="{card_bg}" stroke="{card_border}" stroke-width="1.5"/>
        <text x="640" y="73" font-family="system-ui, sans-serif" font-size="12" font-weight="bold" fill="{card_text}" text-anchor="middle">N</text>
        <text x="670" y="72" font-family="system-ui, sans-serif" font-size="12" fill="{text_secondary}">(One-to-Many)</text>

        <rect x="790" y="55" width="30" height="26" rx="5" fill="{card_bg}" stroke="{card_border}" stroke-width="1.5"/>
        <text x="805" y="73" font-family="system-ui, sans-serif" font-size="12" font-weight="bold" fill="{card_text}" text-anchor="middle">M</text>
        <text x="830" y="72" font-family="system-ui, sans-serif" font-size="12" fill="{text_secondary}">to</text>
        <rect x="855" y="55" width="30" height="26" rx="5" fill="{card_bg}" stroke="{card_border}" stroke-width="1.5"/>
        <text x="870" y="73" font-family="system-ui, sans-serif" font-size="12" font-weight="bold" fill="{card_text}" text-anchor="middle">N</text>
        <text x="900" y="72" font-family="system-ui, sans-serif" font-size="12" fill="{text_secondary}">(Many-to-Many Junction)</text>
    </g>
    ''')

    # DRAW RELATIONSHIP CONNECTIONS FIRST (Lines between Entities and Diamonds)
    for rel in relationships:
        rname, rx, ry, e1_name, e2_name, c1, c2, desc, assoc = rel
        e1 = entities[e1_name]
        e2 = entities[e2_name]

        # Line from E1 to Rel
        svg.append(f'<line x1="{e1["x"]}" y1="{e1["y"]}" x2="{rx}" y2="{ry}" stroke="{line_color}" stroke-width="2.5"/>')
        # Line from Rel to E2
        svg.append(f'<line x1="{rx}" y1="{ry}" x2="{e2["x"]}" y2="{e2["y"]}" stroke="{line_color}" stroke-width="2.5"/>')

        # Cardinality Badges along line
        # Midpoint e1 to rel
        m1x = (e1["x"] * 0.45 + rx * 0.55)
        m1y = (e1["y"] * 0.45 + ry * 0.55)
        svg.append(f'''
        <g transform="translate({m1x - 14}, {m1y - 13})">
            <rect width="28" height="26" rx="5" fill="{card_bg}" stroke="{card_border}" stroke-width="1.5" filter="url(#shadow)"/>
            <text x="14" y="18" font-family="system-ui, sans-serif" font-size="13" font-weight="bold" fill="{card_text}" text-anchor="middle">{c1}</text>
        </g>
        ''')

        # Midpoint rel to e2
        m2x = (rx * 0.55 + e2["x"] * 0.45)
        m2y = (ry * 0.55 + e2["y"] * 0.45)
        svg.append(f'''
        <g transform="translate({m2x - 14}, {m2y - 13})">
            <rect width="28" height="26" rx="5" fill="{card_bg}" stroke="{card_border}" stroke-width="1.5" filter="url(#shadow)"/>
            <text x="14" y="18" font-family="system-ui, sans-serif" font-size="13" font-weight="bold" fill="{card_text}" text-anchor="middle">{c2}</text>
        </g>
        ''')

    # DRAW ATTRIBUTE LINES & OVALS FOR ENTITIES
    for ename, e in entities.items():
        ex, ey = e["x"], e["y"]
        for attr in e["attrs"]:
            ax = ex + attr["dx"]
            ay = ey + attr["dy"]

            # Connection line
            svg.append(f'<line x1="{ex}" y1="{ey}" x2="{ax}" y2="{ay}" stroke="{line_color}" stroke-width="1.5" stroke-dasharray="3,3"/>')

            # Oval pill
            rx_val = 55 if len(attr["name"]) > 10 else 46
            ry_val = 19
            
            bcolor = pk_border if attr.get("pk") else (fk_border if attr.get("uk") else attr_border)
            tcolor = pk_text if attr.get("pk") else (fk_text if attr.get("uk") else attr_text)
            fweight = "bold" if attr.get("pk") or attr.get("uk") else "normal"
            tdecor = 'text-decoration="underline"' if attr.get("pk") else ""

            svg.append(f'''
            <g transform="translate({ax}, {ay})">
                <ellipse cx="0" cy="0" rx="{rx_val}" ry="{ry_val}" fill="{attr_bg}" stroke="{bcolor}" stroke-width="{2 if attr.get('pk') else 1.5}" filter="url(#shadow)"/>
                <text x="0" y="4" font-family="system-ui, sans-serif" font-size="11" font-weight="{fweight}" fill="{tcolor}" {tdecor} text-anchor="middle">{attr["name"]}</text>
            </g>
            ''')

    # DRAW ASSOCIATIVE ATTRIBUTES ON RELATIONSHIPS
    for rel in relationships:
        rname, rx, ry, e1_name, e2_name, c1, c2, desc, assoc = rel
        for a in assoc:
            ax = rx + a["dx"]
            ay = ry + a["dy"]
            svg.append(f'<line x1="{rx}" y1="{ry}" x2="{ax}" y2="{ay}" stroke="{rel_border}" stroke-width="1.5" stroke-dasharray="2,2"/>')
            rx_val = 52 if len(a["name"]) > 9 else 44
            svg.append(f'''
            <g transform="translate({ax}, {ay})">
                <ellipse cx="0" cy="0" rx="{rx_val}" ry="17" fill="{attr_bg}" stroke="{rel_border}" stroke-width="1.5" filter="url(#shadow)"/>
                <text x="0" y="4" font-family="system-ui, sans-serif" font-size="10" font-weight="600" fill="{rel_text}" text-anchor="middle">{a["name"]}</text>
            </g>
            ''')

    # DRAW RELATIONSHIP DIAMONDS
    for rel in relationships:
        rname, rx, ry, e1_name, e2_name, c1, c2, desc, assoc = rel
        dw = 55
        dh = 35
        pts = f"{rx},{ry - dh} {rx + dw},{ry} {rx},{ry + dh} {rx - dw},{ry}"
        svg.append(f'''
        <g>
            <polygon points="{pts}" fill="{rel_bg}" stroke="{rel_border}" stroke-width="2.5" filter="url(#glow-purple)"/>
            <text x="{rx}" y="{ry + 4}" font-family="system-ui, sans-serif" font-size="11" font-weight="bold" fill="{rel_text}" text-anchor="middle">{rname.upper()}</text>
        </g>
        ''')

    # DRAW ENTITIES (Rectangles with crisp double headers)
    for ename, e in entities.items():
        ex, ey, ew, eh = e["x"], e["y"], e["w"], e["h"]
        x0 = ex - ew / 2
        y0 = ey - eh / 2
        svg.append(f'''
        <g transform="translate({x0}, {y0})">
            <rect width="{ew}" height="{eh}" rx="8" fill="{ent_bg}" stroke="{ent_border}" stroke-width="2.5" filter="url(#glow-cyan)"/>
            <rect width="{ew}" height="26" rx="8" fill="{ent_border}" opacity="0.15"/>
            <text x="{ew/2}" y="22" font-family="system-ui, sans-serif" font-size="14" font-weight="bold" fill="{ent_text}" text-anchor="middle">{e["title"]}</text>
            <text x="{ew/2}" y="48" font-family="system-ui, sans-serif" font-size="10" font-weight="600" fill="{text_secondary}" text-anchor="middle">{e["sub"]}</text>
        </g>
        ''')

    svg.append('</svg>')
    return "\n".join(svg)


# ==============================================================================
# 2. CROW'S FOOT RELATIONAL SCHEMA GENERATION (SVG)
# ==============================================================================

def generate_relational_schema_svg(theme="dark"):
    width = 2800
    height = 2000

    if theme == "dark":
        bg_color = "#090d16"
        grid_color = "rgba(255, 255, 255, 0.03)"
        text_primary = "#f8fafc"
        text_secondary = "#94a3b8"
        text_muted = "#64748b"
        
        card_bg = "#131b2e"
        card_border = "#334155"
        card_header_bg = "#1e293b"
        header_text = "#38bdf8"
        
        col_text = "#e2e8f0"
        type_text = "#94a3b8"
        
        pk_color = "#f59e0b"
        fk_color = "#10b981"
        uk_color = "#a855f7"
        
        conn_line = "#64748b"
    else: # light academic
        bg_color = "#ffffff"
        grid_color = "rgba(0, 0, 0, 0.03)"
        text_primary = "#0f172a"
        text_secondary = "#475569"
        text_muted = "#64748b"
        
        card_bg = "#f8fafc"
        card_border = "#cbd5e1"
        card_header_bg = "#f1f5f9"
        header_text = "#0284c7"
        
        col_text = "#1e293b"
        type_text = "#64748b"
        
        pk_color = "#d97706"
        fk_color = "#059669"
        uk_color = "#9333ea"
        
        conn_line = "#94a3b8"

    tables = {
        "users": {
            "x": 80, "y": 240, "w": 380,
            "title": "USERS", "comment": "Authentication & Global Identity",
            "columns": [
                ("PK", "id", "VARCHAR(50)"),
                ("UK", "email", "VARCHAR(150)"),
                ("  ", "password_hash", "VARCHAR(255)"),
                ("  ", "role", "VARCHAR(20)"),
                ("  ", "name", "VARCHAR(100)"),
                ("FK", "enrollment", "VARCHAR(20)"),
                ("FK", "faculty_id", "VARCHAR(20)"),
                ("  ", "department", "VARCHAR(100)"),
                ("  ", "status", "VARCHAR(50)"),
                ("  ", "created_at", "TIMESTAMP")
            ]
        },
        "departments": {
            "x": 960, "y": 240, "w": 380,
            "title": "DEPARTMENTS", "comment": "Academic Disciplines (009)",
            "columns": [
                ("PK", "id", "SERIAL INT"),
                ("UK", "code", "VARCHAR(10)"),
                ("  ", "name", "VARCHAR(100)"),
                ("  ", "hod_name", "VARCHAR(100)"),
                ("  ", "intake", "INT"),
                ("  ", "established_year", "INT"),
                ("  ", "created_at", "TIMESTAMP")
            ]
        },
        "students": {
            "x": 520, "y": 240, "w": 380,
            "title": "STUDENTS", "comment": "Relational Profiles & Academic Status",
            "columns": [
                ("PK", "id", "SERIAL INT"),
                ("FK", "user_id", "VARCHAR(50)"),
                ("UK", "enrollment", "VARCHAR(20)"),
                ("  ", "name", "VARCHAR(100)"),
                ("  ", "email", "VARCHAR(150)"),
                ("FK", "department_id", "INT"),
                ("  ", "department_name", "VARCHAR(100)"),
                ("  ", "semester", "INT (1-8)"),
                ("  ", "division", "VARCHAR(5)"),
                ("  ", "batch", "VARCHAR(10)"),
                ("  ", "cpi", "NUMERIC(4,2)"),
                ("  ", "spi", "NUMERIC(4,2)"),
                ("  ", "cumulative_attendance", "NUMERIC(5,2)"),
                ("  ", "mobile", "VARCHAR(20)"),
                ("  ", "fee_status", "VARCHAR(50)")
            ]
        },
        "faculty": {
            "x": 1400, "y": 240, "w": 380,
            "title": "FACULTY", "comment": "Professors & Department Directory",
            "columns": [
                ("PK", "id", "SERIAL INT"),
                ("FK", "user_id", "VARCHAR(50)"),
                ("UK", "faculty_id", "VARCHAR(20)"),
                ("  ", "name", "VARCHAR(100)"),
                ("  ", "designation", "VARCHAR(100)"),
                ("FK", "department_id", "INT"),
                ("  ", "department_name", "VARCHAR(100)"),
                ("  ", "gtu_recognition", "VARCHAR(50)"),
                ("  ", "email", "VARCHAR(150)"),
                ("  ", "specialization", "TEXT"),
                ("  ", "experience_years", "INT")
            ]
        },
        "courses": {
            "x": 960, "y": 620, "w": 380,
            "title": "COURSES", "comment": "GTU Syllabus Scheme & Modules",
            "columns": [
                ("PK", "id", "SERIAL INT"),
                ("UK", "code", "VARCHAR(15)"),
                ("  ", "name", "VARCHAR(150)"),
                ("  ", "short_name", "VARCHAR(20)"),
                ("  ", "credits", "INT"),
                ("FK", "department_id", "INT"),
                ("  ", "semester", "INT"),
                ("FK", "faculty_id", "VARCHAR(20)"),
                ("  ", "total_lectures", "INT"),
                ("  ", "completed_lectures", "INT"),
                ("  ", "status", "VARCHAR(50)")
            ]
        },
        "course_enrollments": {
            "x": 520, "y": 860, "w": 380,
            "title": "COURSE_ENROLLMENTS", "comment": "M:N Student-Course Junction Ledger",
            "columns": [
                ("PK", "id", "SERIAL INT"),
                ("FK", "student_enrollment", "VARCHAR(20)"),
                ("FK", "course_code", "VARCHAR(15)"),
                ("  ", "semester", "INT"),
                ("  ", "attendance_pct", "NUMERIC(5,2)"),
                ("  ", "internal_marks", "INT"),
                ("  ", "grade", "VARCHAR(5)"),
                ("  ", "created_at", "TIMESTAMP")
            ]
        },
        "attendance_records": {
            "x": 960, "y": 1140, "w": 380,
            "title": "ATTENDANCE_RECORDS", "comment": "Session-by-Session Biometric Audit",
            "columns": [
                ("PK", "id", "SERIAL INT"),
                ("FK", "course_code", "VARCHAR(15)"),
                ("  ", "course_name", "VARCHAR(150)"),
                ("FK", "student_enrollment", "VARCHAR(20)"),
                ("  ", "student_name", "VARCHAR(100)"),
                ("  ", "session_date", "DATE"),
                ("  ", "time_slot", "VARCHAR(50)"),
                ("  ", "status", "VARCHAR(20)"),
                ("  ", "marked_by_faculty", "VARCHAR(100)"),
                ("  ", "created_at", "TIMESTAMP")
            ]
        },
        "exam_results": {
            "x": 80, "y": 740, "w": 380,
            "title": "EXAM_RESULTS", "comment": "GTU Grade Sheets (SPI & CPI)",
            "columns": [
                ("PK", "id", "SERIAL INT"),
                ("FK", "enrollment", "VARCHAR(20)"),
                ("  ", "semester", "INT"),
                ("  ", "spi", "NUMERIC(4,2)"),
                ("  ", "cpi", "NUMERIC(4,2)"),
                ("  ", "total_credits", "INT"),
                ("  ", "earned_credits", "INT"),
                ("  ", "status", "VARCHAR(20)"),
                ("  ", "exam_session", "VARCHAR(50)")
            ]
        },
        "fee_accounts": {
            "x": 80, "y": 1200, "w": 380,
            "title": "FEE_ACCOUNTS", "comment": "Student Financial Ledger & Dues",
            "columns": [
                ("PK", "id", "SERIAL INT"),
                ("UK", "enrollment", "VARCHAR(20) [FK]"),
                ("  ", "term_fee", "NUMERIC(10,2)"),
                ("  ", "paid_amount", "NUMERIC(10,2)"),
                ("  ", "due_balance", "NUMERIC(10,2)"),
                ("  ", "status", "VARCHAR(50)"),
                ("  ", "last_payment_date", "DATE")
            ]
        },
        "fee_transactions": {
            "x": 80, "y": 1580, "w": 380,
            "title": "FEE_TRANSACTIONS", "comment": "Online/Offline Payment Receipts",
            "columns": [
                ("PK", "id", "SERIAL INT"),
                ("FK", "fee_account_id", "INT"),
                ("FK", "enrollment", "VARCHAR(20)"),
                ("UK", "txn_id", "VARCHAR(50)"),
                ("  ", "amount", "VARCHAR(30)"),
                ("  ", "date", "DATE"),
                ("  ", "mode", "VARCHAR(50)"),
                ("UK", "receipt_no", "VARCHAR(50)"),
                ("  ", "status", "VARCHAR(30)"),
                ("  ", "term", "VARCHAR(100)")
            ]
        },
        "assignments": {
            "x": 1400, "y": 800, "w": 380,
            "title": "ASSIGNMENTS", "comment": "Faculty Uploads & Student Work",
            "columns": [
                ("PK", "id", "SERIAL INT"),
                ("FK", "course_code", "VARCHAR(15)"),
                ("  ", "title", "VARCHAR(150)"),
                ("  ", "due_date", "DATE"),
                ("  ", "max_marks", "INT"),
                ("  ", "bloom_taxonomy", "VARCHAR(50)"),
                ("  ", "file_url", "TEXT")
            ]
        },
        "library_books": {
            "x": 1840, "y": 240, "w": 380,
            "title": "LIBRARY_BOOKS", "comment": "CKPCET Central Library Catalog",
            "columns": [
                ("PK", "id", "SERIAL INT"),
                ("UK", "isbn", "VARCHAR(20)"),
                ("  ", "title", "VARCHAR(150)"),
                ("  ", "author", "VARCHAR(100)"),
                ("FK", "department_id", "INT"),
                ("  ", "total_copies", "INT"),
                ("  ", "available_copies", "INT"),
                ("  ", "shelf_location", "VARCHAR(50)")
            ]
        }
    }

    svg = []
    svg.append(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}">')
    svg.append('<defs>')
    svg.append(f'''
    <pattern id="rel-grid" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="{grid_color}" stroke-width="1"/>
    </pattern>
    <filter id="rel-shadow" x="-5%" y="-5%" width="110%" height="110%">
        <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="rgba(0,0,0,0.3)"/>
    </filter>
    ''')
    svg.append('</defs>')

    svg.append(f'<rect width="{width}" height="{height}" fill="{bg_color}"/>')
    svg.append(f'<rect width="{width}" height="{height}" fill="url(#rel-grid)"/>')

    # Header
    svg.append(f'''
    <g transform="translate(80, 70)">
        <rect x="0" y="0" width="2200" height="110" rx="12" fill="{card_bg}" stroke="{card_border}" stroke-width="2" filter="url(#rel-shadow)"/>
        <text x="40" y="44" font-family="system-ui, sans-serif" font-size="22" font-weight="bold" fill="{text_primary}">C. K. PITHAWALA COLLEGE OF ENGINEERING &amp; TECHNOLOGY — CAMPUS ERP RELATIONAL SCHEMA</text>
        <text x="40" y="72" font-family="system-ui, sans-serif" font-size="14" font-weight="600" fill="{header_text}">CROW'S FOOT PHYSICAL DATABASE ARCHITECTURE (POSTGRESQL 15 / GTU ADBMS BE05016031)</text>
        <text x="40" y="94" font-family="system-ui, sans-serif" font-size="12" fill="{text_muted}">Normalized to 3NF/BCNF | Primary Keys [PK] | Foreign Keys [FK] | Unique Keys [UK] | 1:1, 1:N, M:N Relational Integrity Constraints</text>
    </g>
    ''')

    # Draw Table Cards
    for tname, tbl in tables.items():
        tx, ty, tw = tbl["x"], tbl["y"], tbl["w"]
        cols = tbl["columns"]
        row_height = 24
        header_height = 55
        card_h = header_height + len(cols) * row_height + 15

        svg.append(f'''
        <g transform="translate({tx}, {ty})">
            <!-- Card Body -->
            <rect width="{tw}" height="{card_h}" rx="8" fill="{card_bg}" stroke="{card_border}" stroke-width="1.8" filter="url(#rel-shadow)"/>
            
            <!-- Table Header -->
            <path d="M 0 8 Q 0 0 8 0 L {tw - 8} 0 Q {tw} 0 {tw} 8 L {tw} {header_height} L 0 {header_height} Z" fill="{card_header_bg}"/>
            <line x1="0" y1="{header_height}" x2="{tw}" y2="{header_height}" stroke="{card_border}" stroke-width="1.5"/>
            
            <!-- Table Title & Comment -->
            <text x="18" y="26" font-family="system-ui, sans-serif" font-size="15" font-weight="bold" fill="{header_text}">{tbl["title"]}</text>
            <text x="18" y="44" font-family="system-ui, sans-serif" font-size="11" fill="{text_muted}">{tbl["comment"]}</text>
        ''')

        # Columns
        cy = header_height + 18
        for badge, cname, ctype in cols:
            # Badge
            bcolor = text_muted
            if "PK" in badge:
                bcolor = pk_color
            elif "FK" in badge:
                bcolor = fk_color
            elif "UK" in badge:
                bcolor = uk_color

            svg.append(f'''
            <text x="18" y="{cy}" font-family="monospace" font-size="11" font-weight="bold" fill="{bcolor}">{badge}</text>
            <text x="50" y="{cy}" font-family="monospace" font-size="12" font-weight="600" fill="{col_text}">{cname}</text>
            <text x="{tw - 18}" y="{cy}" font-family="monospace" font-size="11" fill="{type_text}" text-anchor="end">{ctype}</text>
            ''')
            cy += row_height

        svg.append('</g>')

    # Orthogonal Relationship Lines with Crow's Foot annotations
    # 1. users -> students (1:1)
    svg.append(f'''
    <g>
        <path d="M 460 300 L 520 300" stroke="{conn_line}" stroke-width="2" fill="none"/>
        <text x="490" y="292" font-family="system-ui, sans-serif" font-size="10" font-weight="bold" fill="{text_secondary}" text-anchor="middle">1 : 1</text>
    </g>
    ''')

    # 2. departments -> students (1:N)
    svg.append(f'''
    <g>
        <path d="M 960 320 L 900 320" stroke="{conn_line}" stroke-width="2" fill="none"/>
        <text x="930" y="312" font-family="system-ui, sans-serif" font-size="10" font-weight="bold" fill="{text_secondary}" text-anchor="middle">1 : N</text>
    </g>
    ''')

    # 3. departments -> faculty (1:N)
    svg.append(f'''
    <g>
        <path d="M 1340 320 L 1400 320" stroke="{conn_line}" stroke-width="2" fill="none"/>
        <text x="1370" y="312" font-family="system-ui, sans-serif" font-size="10" font-weight="bold" fill="{text_secondary}" text-anchor="middle">1 : N</text>
    </g>
    ''')

    # 4. departments -> courses (1:N)
    svg.append(f'''
    <g>
        <path d="M 1150 460 L 1150 620" stroke="{conn_line}" stroke-width="2" fill="none"/>
        <text x="1170" y="540" font-family="system-ui, sans-serif" font-size="10" font-weight="bold" fill="{text_secondary}">1 : N</text>
    </g>
    ''')

    # 5. students -> course_enrollments (1:N)
    svg.append(f'''
    <g>
        <path d="M 710 650 L 710 860" stroke="{conn_line}" stroke-width="2" fill="none"/>
        <text x="725" y="760" font-family="system-ui, sans-serif" font-size="10" font-weight="bold" fill="{text_secondary}">1 : N</text>
    </g>
    ''')

    # 6. courses -> course_enrollments (1:N)
    svg.append(f'''
    <g>
        <path d="M 960 720 L 900 720 L 900 900" stroke="{conn_line}" stroke-width="2" fill="none"/>
        <text x="915" y="810" font-family="system-ui, sans-serif" font-size="10" font-weight="bold" fill="{text_secondary}">1 : N</text>
    </g>
    ''')

    # 7. students -> exam_results (1:N)
    svg.append(f'''
    <g>
        <path d="M 520 450 L 460 450 L 460 800" stroke="{conn_line}" stroke-width="2" fill="none"/>
        <text x="475" y="600" font-family="system-ui, sans-serif" font-size="10" font-weight="bold" fill="{text_secondary}">1 : N</text>
    </g>
    ''')

    # 8. students -> fee_accounts (1:1)
    svg.append(f'''
    <g>
        <path d="M 600 650 L 600 1250 L 460 1250" stroke="{conn_line}" stroke-width="2" fill="none"/>
        <text x="540" y="1240" font-family="system-ui, sans-serif" font-size="10" font-weight="bold" fill="{text_secondary}">1 : 1</text>
    </g>
    ''')

    # 9. fee_accounts -> fee_transactions (1:N)
    svg.append(f'''
    <g>
        <path d="M 270 1440 L 270 1580" stroke="{conn_line}" stroke-width="2" fill="none"/>
        <text x="285" y="1510" font-family="system-ui, sans-serif" font-size="10" font-weight="bold" fill="{text_secondary}">1 : N</text>
    </g>
    ''')

    # 10. courses -> assignments (1:N)
    svg.append(f'''
    <g>
        <path d="M 1340 720 L 1400 720 L 1400 800" stroke="{conn_line}" stroke-width="2" fill="none"/>
        <text x="1415" y="760" font-family="system-ui, sans-serif" font-size="10" font-weight="bold" fill="{text_secondary}">1 : N</text>
    </g>
    ''')

    # 11. courses -> attendance_records (1:N)
    svg.append(f'''
    <g>
        <path d="M 1150 940 L 1150 1140" stroke="{conn_line}" stroke-width="2" fill="none"/>
        <text x="1165" y="1040" font-family="system-ui, sans-serif" font-size="10" font-weight="bold" fill="{text_secondary}">1 : N</text>
    </g>
    ''')

    svg.append('</svg>')
    return "\n".join(svg)


# ==============================================================================
# 3. INTERACTIVE HTML VIEWER WITH THEME TOGGLE, ZOOM/PAN & 4K EXPORT
# ==============================================================================

def generate_interactive_html():
    chen_dark_svg = generate_chen_svg(theme="dark")
    chen_light_svg = generate_chen_svg(theme="light")
    rel_dark_svg = generate_relational_schema_svg(theme="dark")
    rel_light_svg = generate_relational_schema_svg(theme="light")

    html = f'''<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>CKPCET Smart AI Campus — Database ER Diagrams</title>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
    <style>
        :root {{
            --bg: #090d16;
            --surface: #131b2e;
            --surface-border: #1e293b;
            --text-primary: #f8fafc;
            --text-secondary: #94a3b8;
            --accent-cyan: #38bdf8;
            --accent-purple: #c084fc;
            --accent-amber: #fbbf24;
        }}
        [data-theme="light"] {{
            --bg: #f8fafc;
            --surface: #ffffff;
            --surface-border: #e2e8f0;
            --text-primary: #0f172a;
            --text-secondary: #64748b;
            --accent-cyan: #0284c7;
            --accent-purple: #9333ea;
            --accent-amber: #d97706;
        }}
        * {{
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }}
        body {{
            font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
            background-color: var(--bg);
            color: var(--text-primary);
            overflow: hidden;
            display: flex;
            flex-direction: column;
            height: 100vh;
            user-select: none;
        }}
        header {{
            height: 68px;
            background: var(--surface);
            border-bottom: 1px solid var(--surface-border);
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 0 24px;
            z-index: 10;
        }}
        .brand {{
            display: flex;
            align-items: center;
            gap: 14px;
        }}
        .gtu-badge {{
            background: #4338ca;
            color: #e0e7ff;
            font-weight: 800;
            font-size: 13px;
            padding: 4px 10px;
            border-radius: 6px;
            letter-spacing: 0.5px;
        }}
        .brand h1 {{
            font-size: 16px;
            font-weight: 700;
            color: var(--text-primary);
        }}
        .brand p {{
            font-size: 12px;
            color: var(--text-secondary);
        }}
        .controls {{
            display: flex;
            align-items: center;
            gap: 12px;
        }}
        .pill-switch {{
            background: rgba(255, 255, 255, 0.06);
            border: 1px solid var(--surface-border);
            border-radius: 8px;
            display: flex;
            padding: 3px;
        }}
        [data-theme="light"] .pill-switch {{
            background: #f1f5f9;
        }}
        .pill-btn {{
            background: transparent;
            border: none;
            color: var(--text-secondary);
            font-size: 12px;
            font-weight: 600;
            padding: 6px 14px;
            border-radius: 6px;
            cursor: pointer;
            transition: all 0.2s;
        }}
        .pill-btn.active {{
            background: var(--accent-cyan);
            color: #0b0f19;
            font-weight: 700;
        }}
        [data-theme="light"] .pill-btn.active {{
            background: var(--accent-cyan);
            color: #ffffff;
        }}
        .action-btn {{
            background: var(--surface);
            border: 1px solid var(--surface-border);
            color: var(--text-primary);
            font-size: 12px;
            font-weight: 600;
            padding: 7px 14px;
            border-radius: 8px;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 6px;
            transition: all 0.2s;
        }}
        .action-btn:hover {{
            background: rgba(255, 255, 255, 0.1);
            border-color: var(--accent-cyan);
        }}
        [data-theme="light"] .action-btn:hover {{
            background: #f1f5f9;
        }}
        .primary-btn {{
            background: var(--accent-cyan);
            color: #0b0f19;
            border: none;
            font-weight: 700;
        }}
        [data-theme="light"] .primary-btn {{
            color: #ffffff;
        }}
        .primary-btn:hover {{
            opacity: 0.9;
        }}
        main {{
            flex: 1;
            position: relative;
            overflow: hidden;
            background: var(--bg);
            cursor: grab;
        }}
        main:active {{
            cursor: grabbing;
        }}
        #viewport {{
            position: absolute;
            transform-origin: 0 0;
            will-change: transform;
        }}
        .floating-tools {{
            position: absolute;
            bottom: 24px;
            right: 24px;
            background: var(--surface);
            border: 1px solid var(--surface-border);
            border-radius: 10px;
            display: flex;
            flex-direction: column;
            padding: 4px;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.5);
            z-index: 10;
        }}
        .tool-btn {{
            background: transparent;
            border: none;
            color: var(--text-primary);
            width: 38px;
            height: 38px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 16px;
            font-weight: bold;
            cursor: pointer;
            border-radius: 6px;
            transition: all 0.2s;
        }}
        .tool-btn:hover {{
            background: rgba(255, 255, 255, 0.1);
        }}
        .info-pill {{
            position: absolute;
            bottom: 24px;
            left: 24px;
            background: var(--surface);
            border: 1px solid var(--surface-border);
            border-radius: 8px;
            padding: 8px 16px;
            font-size: 12px;
            color: var(--text-secondary);
            display: flex;
            gap: 16px;
            z-index: 10;
        }}
        .info-pill span b {{
            color: var(--text-primary);
        }}
    </style>
</head>
<body data-theme="dark">
    <header>
        <div class="brand">
            <span class="gtu-badge">GTU 009</span>
            <div>
                <h1>C.K. Pithawala College of Engineering &amp; Technology</h1>
                <p>Smart AI Campus ERP — Advanced Database Management System (BE05016031)</p>
            </div>
        </div>

        <div class="controls">
            <!-- Diagram Mode Switch -->
            <div class="pill-switch">
                <button class="pill-btn active" id="btn-chen" onclick="switchDiagram('chen')">Chen ER Diagram</button>
                <button class="pill-btn" id="btn-rel" onclick="switchDiagram('rel')">Crow's Foot Relational Schema</button>
            </div>

            <!-- Theme Switch -->
            <div class="pill-switch">
                <button class="pill-btn active" id="btn-dark" onclick="switchTheme('dark')">Chalkboard Dark</button>
                <button class="pill-btn" id="btn-light" onclick="switchTheme('light')">Report Light</button>
            </div>

            <!-- Export -->
            <button class="action-btn primary-btn" onclick="downloadSVG()">Download High-Res SVG</button>
        </div>
    </header>

    <main id="canvas-container">
        <div id="viewport">
            <!-- SVG Container injected here -->
        </div>

        <div class="floating-tools">
            <button class="tool-btn" onclick="zoom(1.2)" title="Zoom In">+</button>
            <button class="tool-btn" onclick="zoom(0.8)" title="Zoom Out">−</button>
            <button class="tool-btn" onclick="resetZoom()" title="Reset">⟲</button>
        </div>

        <div class="info-pill">
            <span>Mode: <b id="lbl-mode">Chen ER Diagram</b></span>
            <span>Scale: <b id="lbl-scale">100%</b></span>
            <span>Drag with mouse to pan | Scroll wheel to zoom</span>
        </div>
    </main>

    <script>
        const svgs = {{
            'chen_dark': `{chen_dark_svg.replace('`', '\\`')}`,
            'chen_light': `{chen_light_svg.replace('`', '\\`')}`,
            'rel_dark': `{rel_dark_svg.replace('`', '\\`')}`,
            'rel_light': `{rel_light_svg.replace('`', '\\`')}`
        }};

        let currentDiagram = 'chen';
        let currentTheme = 'dark';
        let scale = 0.55;
        let panX = 40;
        let panY = 20;
        let isDragging = false;
        let startX, startY;

        const viewport = document.getElementById('viewport');
        const container = document.getElementById('canvas-container');

        function render() {{
            const key = `${{currentDiagram}}_${{currentTheme}}`;
            viewport.innerHTML = svgs[key];
            updateTransform();
            document.getElementById('lbl-mode').innerText = currentDiagram === 'chen' ? 'Chen ER Diagram (Reference Style)' : "Crow's Foot Relational Schema";
        }}

        function updateTransform() {{
            viewport.style.transform = `translate(${{panX}}px, ${{panY}}px) scale(${{scale}})`;
            document.getElementById('lbl-scale').innerText = `${{Math.round(scale * 100)}}%`;
        }}

        function switchDiagram(type) {{
            currentDiagram = type;
            document.getElementById('btn-chen').classList.toggle('active', type === 'chen');
            document.getElementById('btn-rel').classList.toggle('active', type === 'rel');
            render();
        }}

        function switchTheme(theme) {{
            currentTheme = theme;
            document.body.setAttribute('data-theme', theme);
            document.getElementById('btn-dark').classList.toggle('active', theme === 'dark');
            document.getElementById('btn-light').classList.toggle('active', theme === 'light');
            render();
        }}

        function zoom(factor) {{
            scale = Math.min(Math.max(0.2, scale * factor), 3.0);
            updateTransform();
        }}

        function resetZoom() {{
            scale = 0.55;
            panX = 40;
            panY = 20;
            updateTransform();
        }}

        // Pan & Drag Controls
        container.addEventListener('mousedown', (e) => {{
            if (e.target.closest('.floating-tools') || e.target.closest('.info-pill')) return;
            isDragging = true;
            startX = e.clientX - panX;
            startY = e.clientY - panY;
        }});

        window.addEventListener('mousemove', (e) => {{
            if (!isDragging) return;
            panX = e.clientX - startX;
            panY = e.clientY - startY;
            updateTransform();
        }});

        window.addEventListener('mouseup', () => {{
            isDragging = false;
        }});

        container.addEventListener('wheel', (e) => {{
            e.preventDefault();
            const delta = e.deltaY > 0 ? 0.9 : 1.1;
            zoom(delta);
        }}, {{ passive: false }});

        function downloadSVG() {{
            const key = `${{currentDiagram}}_${{currentTheme}}`;
            const content = svgs[key];
            const blob = new Blob([content], {{ type: 'image/svg+xml' }});
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `CKPCET_${{currentDiagram.toUpperCase()}}_${{currentTheme.toUpperCase()}}.svg`;
            a.click();
            URL.revokeObjectURL(url);
        }}

        render();
    </script>
</body>
</html>'''
    return html


# ==============================================================================
# MAIN EXECUTION & PLAYWRIGHT SCREENSHOTS
# ==============================================================================

def main():
    print("Generating SVG diagrams...")
    chen_dark = generate_chen_svg(theme="dark")
    chen_light = generate_chen_svg(theme="light")
    rel_dark = generate_relational_schema_svg(theme="dark")
    rel_light = generate_relational_schema_svg(theme="light")

    with open(os.path.join(OUTPUT_DIR, "er_diagram_chen_dark.svg"), "w", encoding="utf-8") as f:
        f.write(chen_dark)
    with open(os.path.join(OUTPUT_DIR, "er_diagram_chen_light.svg"), "w", encoding="utf-8") as f:
        f.write(chen_light)
    with open(os.path.join(OUTPUT_DIR, "er_diagram_relational_dark.svg"), "w", encoding="utf-8") as f:
        f.write(rel_dark)
    with open(os.path.join(OUTPUT_DIR, "er_diagram_relational_light.svg"), "w", encoding="utf-8") as f:
        f.write(rel_light)

    print("Generating Interactive HTML Viewer...")
    html_viewer = generate_interactive_html()
    html_path = os.path.join(OUTPUT_DIR, "er_diagram_viewer.html")
    with open(html_path, "w", encoding="utf-8") as f:
        f.write(html_viewer)

    print("Taking ultra-high resolution screenshots via Playwright...")
    try:
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p:
            browser = p.chromium.launch()
            page = browser.new_page(viewport={"width": 2800, "height": 2200})

            # Render Chen Dark
            page.set_content(chen_dark)
            page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "er_diagram_chen_dark.png"), full_page=True)
            print("Captured: er_diagram_chen_dark.png")

            # Render Chen Light (Academic)
            page.set_content(chen_light)
            page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "er_diagram_chen_light.png"), full_page=True)
            print("Captured: er_diagram_chen_light.png")

            # Render Relational Dark
            page.set_viewport_size({"width": 2800, "height": 2000})
            page.set_content(rel_dark)
            page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "er_diagram_relational_dark.png"), full_page=True)
            print("Captured: er_diagram_relational_dark.png")

            # Render Relational Light (Academic)
            page.set_content(rel_light)
            page.screenshot(path=os.path.join(SCREENSHOTS_DIR, "er_diagram_relational_light.png"), full_page=True)
            print("Captured: er_diagram_relational_light.png")

            browser.close()
            print("All screenshots generated successfully in screenshots/!")
    except Exception as e:
        print(f"Playwright screenshot notice: {e}")

if __name__ == "__main__":
    main()
