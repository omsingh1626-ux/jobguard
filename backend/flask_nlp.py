# flask_nlp.py
# Persistent Flask service — spaCy loads ONCE at startup, stays in memory.
# Run: python flask_nlp.py
# Listens on: http://localhost:5001
# Replace this entire block
# REPLACE these lines in flask_nlp.py

from flask import Flask, request, jsonify
import re

app = Flask(__name__)

# ── Load spaCy once at startup ───────────────────────────────────────────────
try:
    import spacy
    from spacy.matcher import PhraseMatcher
    nlp = spacy.load("en_core_web_sm")
    print("[flask_nlp] spaCy loaded successfully.")
except Exception as e:
    nlp = None
    print(f"[flask_nlp] WARNING: spaCy not available — {e}")


# ═══════════════════════════════════════════════════════════════════════════════
# FIELD DETECTION — keyword signals per domain
# ═══════════════════════════════════════════════════════════════════════════════

FIELD_SIGNALS = {
    "Tech": [
        "python","java","javascript","react","angular","node","django","flask","aws","docker",
        "kubernetes","github","machine learning","deep learning","api","database","sql","linux",
        "software engineer","developer","devops","backend","frontend","full stack","data scientist",
        "programmer","coding","algorithm","repository","deployment","microservice","cloud",
    ],
    "Finance": [
        "finance","accounting","accountant","auditing","cpa","cfa","chartered accountant",
        "financial analyst","investment","banking","equity","portfolio","balance sheet",
        "revenue","profit","loss","taxation","gst","tally","excel","financial modeling",
        "budgeting","forecasting","treasury","risk management","compliance","ifrs","gaap",
    ],
    "Marketing": [
        "marketing","seo","sem","social media","content","campaign","brand","advertising",
        "google ads","facebook ads","influencer","copywriting","email marketing","crm",
        "hubspot","salesforce","market research","growth hacking","digital marketing",
        "analytics","conversion","engagement","b2b","b2c","lead generation","pr",
    ],
    "HR": [
        "human resources","hr","recruitment","talent acquisition","onboarding","payroll",
        "employee relations","performance management","training","learning and development",
        "hris","workday","succession planning","compensation","benefits","labor law",
        "attrition","workforce planning","employer branding","grievance","appraisal",
    ],
    "Medical": [
        "mbbs","doctor","physician","nurse","nursing","clinical","patient care","hospital",
        "surgery","diagnosis","pharmacology","anatomy","radiology","pathology","icu",
        "ward","prescription","medical records","bds","pharmacy","physiotherapy",
        "healthcare","public health","epidemiology","clinical trial","bls","acls",
    ],
    "Legal": [
        "law","lawyer","attorney","advocate","llb","legal","litigation","contract",
        "corporate law","intellectual property","compliance","court","brief","clause",
        "jurisdiction","arbitration","legal research","statute","regulation","counsel",
        "paralegal","notary","case","judgment","pleading","bar exam","legal drafting",
    ],
    "Education": [
        "teacher","teaching","professor","lecturer","curriculum","pedagogy","syllabus",
        "classroom","lesson plan","student","academic","school","university","tutoring",
        "edtech","e-learning","learning outcomes","assessment","educational psychology",
        "cbse","icse","ncert","higher education","research","thesis","publication",
    ],
    "Fitness": [
        "personal trainer","fitness","gym","workout","exercise","nutrition","weight loss",
        "strength training","cardio","yoga","pilates","crossfit","coaching","athlete",
        "sports","wellness","rehabilitation","physical therapy","body composition",
        "meal plan","supplement","flexibility","endurance","muscle","client training",
    ],
}

SOFT_SKILLS = [
    "Communication","Leadership","Teamwork","Problem Solving","Critical Thinking",
    "Time Management","Project Management","Adaptability","Creativity","Collaboration",
    "Presentation","Public Speaking","Mentoring","Research","Negotiation",
    "Analytical","Detail Oriented","Self Motivated","Fast Learner","Multitasking",
]

# ═══════════════════════════════════════════════════════════════════════════════
# SKILL DATABASES — per field
# ═══════════════════════════════════════════════════════════════════════════════

SKILLS_BY_FIELD = {
    "Tech": [
        "Python","Java","JavaScript","TypeScript","React","Angular","Vue","Node.js","Express",
        "Django","Flask","FastAPI","Spring Boot","Laravel","PHP","Ruby","Rails","Go","Golang",
        "Rust","Kotlin","Swift","C++","C#","C","MATLAB","R","Scala","Perl","Bash","Shell",
        "SQL","MySQL","PostgreSQL","MongoDB","Redis","SQLite","Oracle","Cassandra","Firebase",
        "Elasticsearch","DynamoDB","Neo4j","MariaDB","HTML","CSS","HTML5","CSS3","Sass",
        "Bootstrap","Tailwind","jQuery","Redux","Next.js","Nuxt","Gatsby","GraphQL",
        "REST API","WebSocket","gRPC","AWS","Azure","GCP","Google Cloud","Docker",
        "Kubernetes","Terraform","Ansible","Jenkins","GitHub Actions","CI/CD","Linux",
        "Ubuntu","Nginx","Apache","Machine Learning","Deep Learning","TensorFlow","PyTorch",
        "Scikit-learn","Keras","OpenCV","NLP","Computer Vision","Data Science","Data Analysis",
        "Pandas","NumPy","Matplotlib","Tableau","Power BI","Excel","Hadoop","Spark",
        "Kafka","Airflow","Git","GitHub","GitLab","Bitbucket","Jira","Figma","Postman",
        "VS Code","Selenium","Jest","PyTest","JUnit","Mocha","Cypress","Unity","Unreal",
        "Flutter","React Native","Dart","Android","iOS","Xcode","WordPress","Shopify",
        "Salesforce","SAP","AutoCAD",
    ],
    "Finance": [
        "Financial Modeling","Valuation","DCF Analysis","Excel","Tally","QuickBooks","SAP",
        "Oracle Financials","Budgeting","Forecasting","Variance Analysis","Auditing","Taxation",
        "GST","Income Tax","IFRS","GAAP","Balance Sheet","P&L","Cash Flow","Ratio Analysis",
        "Portfolio Management","Equity Research","Investment Banking","Risk Management",
        "Compliance","KYC","AML","Credit Analysis","Treasury","Bloomberg","Reuters",
        "CFA","CPA","CA","ACCA","Financial Reporting","Cost Accounting","MIS Reporting",
        "Pivot Tables","Power BI","Tableau","Data Analysis","SQL","Python",
    ],
    "Marketing": [
        "SEO","SEM","Google Ads","Facebook Ads","Instagram Ads","LinkedIn Ads","Copywriting",
        "Content Marketing","Email Marketing","Marketing Automation","HubSpot","Salesforce",
        "Mailchimp","Google Analytics","Social Media Marketing","Brand Management",
        "Market Research","Competitor Analysis","Campaign Management","A/B Testing",
        "Conversion Rate Optimization","Lead Generation","Influencer Marketing",
        "Public Relations","Media Planning","Canva","Adobe Photoshop","Adobe Illustrator",
        "Video Editing","WordPress","Shopify","CRM","B2B Marketing","B2C Marketing",
        "Growth Hacking","Product Marketing","Event Marketing","Press Release",
    ],
    "HR": [
        "Recruitment","Talent Acquisition","Onboarding","Payroll Management","HRIS",
        "Workday","SAP HR","BambooHR","Performance Management","Employee Engagement",
        "Learning and Development","Training","Succession Planning","Compensation",
        "Benefits Administration","Labor Law","Employment Law","HR Analytics","ATS",
        "Employer Branding","Exit Interviews","Grievance Handling","Organizational Development",
        "Workforce Planning","Job Evaluation","KPI","OKR","HR Policies","Background Verification",
        "Statutory Compliance","PF","ESI","Excel","Power BI",
    ],
    "Medical": [
        "Patient Care","Clinical Assessment","Diagnosis","Treatment Planning","Surgery",
        "Pharmacology","Anatomy","Physiology","Radiology","Pathology","ICU Management",
        "Emergency Medicine","BLS","ACLS","Medical Records","EMR","EHR","Ward Management",
        "Prescription","Drug Administration","Nursing Care","Wound Care","IV Therapy",
        "Public Health","Epidemiology","Clinical Trials","Research","Medical Writing",
        "Telemedicine","Healthcare Management","Hospital Administration","CPR",
        "Infection Control","Sterilization","Laboratory Techniques","Phlebotomy",
    ],
    "Legal": [
        "Legal Research","Legal Drafting","Contract Drafting","Litigation","Arbitration",
        "Corporate Law","Intellectual Property","Trademark","Patent","Copyright",
        "Mergers and Acquisitions","Due Diligence","Compliance","Regulatory Affairs",
        "Labor Law","Criminal Law","Civil Law","Family Law","Tax Law","Real Estate Law",
        "Case Management","Brief Writing","Court Proceedings","Negotiation","Mediation",
        "Westlaw","LexisNexis","GDPR","Data Privacy","SEBI Regulations","Company Law",
    ],
    "Education": [
        "Curriculum Development","Lesson Planning","Classroom Management","E-Learning",
        "LMS","Moodle","Google Classroom","Assessment Design","Pedagogy","Differentiated Instruction",
        "Student Counseling","Academic Research","Thesis Writing","Publication","CBSE","ICSE",
        "Higher Education","Special Education","Online Teaching","Zoom","MS Teams","Canva",
        "Educational Psychology","Child Development","STEM Education",
        "Content Development","Instructional Design","Training and Development",
    ],
    "Fitness": [
        "Personal Training","Strength Training","Cardio Training","Nutrition Planning",
        "Weight Loss Coaching","Yoga","Pilates","CrossFit","HIIT","Injury Prevention",
        "Fitness Assessment","Exercise Programming","Body Composition Analysis",
        "Meal Planning","Sports Coaching","Group Fitness","CPR","First Aid",
        "TRX","Kettlebell","Functional Training","Sports Nutrition","Rehabilitation",
        "Client Retention","Progress Tracking","Fitness Consultation",
    ],
    "General": [
        "Microsoft Office","Excel","Word","PowerPoint","Communication","Leadership",
        "Project Management","Team Management","Problem Solving","Customer Service",
        "Data Entry","Research","Reporting","Presentations","Negotiation","Planning",
        "Coordination","Administration","Operations","Stakeholder Management",
    ],
}

# ═══════════════════════════════════════════════════════════════════════════════
# CONTACT SCORING WEIGHTS — per field
# ═══════════════════════════════════════════════════════════════════════════════

CONTACT_WEIGHTS = {
    "Tech":      (3, 2, 4, 4),
    "Finance":   (3, 2, 4, 0),
    "Marketing": (3, 2, 4, 0),
    "HR":        (3, 2, 4, 0),
    "Medical":   (3, 2, 2, 0),
    "Legal":     (3, 2, 3, 0),
    "Education": (3, 2, 3, 0),
    "General":   (3, 2, 3, 0),
    "Fitness":   (3, 2, 3, 0),
}

# ═══════════════════════════════════════════════════════════════════════════════
# SECTION PATTERNS
# ═══════════════════════════════════════════════════════════════════════════════

SECTION_PATTERNS = {
    "summary":        r"\b(summary|objective|profile|about me|career goal|professional summary|career objective)\b",
    "experience":     r"\b(experience|work history|employment|internship|work experience|professional experience|job history)\b",
    "education":      r"\b(education|university|college|degree|bachelor|master|b\.tech|b\.e|b\.sc|m\.sc|mba|graduation|cgpa|gpa|academic|llb|mbbs|bds|b\.com|m\.com)\b",
    "skills":         r"\b(skills|technologies|tools|expertise|competencies|technical skills|key skills|core competencies|clinical skills|legal skills)\b",
    "projects":       r"\b(project|projects|portfolio|personal project|academic project|side project|case study|research project)\b",
    "certifications": r"\b(certification|certified|certificate|course|udemy|coursera|aws certified|google cert|credential|bar|licensure|license)\b",
    "achievements":   r"\b(achievement|award|honor|scholarship|winner|rank|topper|accomplishment|publication|paper|research)\b",
    "contact":        r"\b(email|phone|mobile|linkedin|github|@|tel:)\b",
}

ACTION_VERBS = [
    "developed","built","led","managed","designed","implemented","increased","reduced",
    "optimized","created","launched","delivered","improved","achieved","established",
    "automated","deployed","integrated","collaborated","coordinated","streamlined",
    "spearheaded","mentored","trained","researched","analyzed","executed","maintained",
    "resolved","upgraded","migrated","configured",
    "advised","counseled","negotiated","drafted","filed","audited","facilitated",
    "assessed","diagnosed","treated","prescribed","evaluated","published","taught",
    "recruited","onboarded","allocated","forecasted","budgeted","investigated",
    "represented","argued","litigated","compiled","reviewed","prepared","supervised",
]


# ═══════════════════════════════════════════════════════════════════════════════
# ✅ NEW — JD MATCHING FUNCTION
# ═══════════════════════════════════════════════════════════════════════════════

def match_jd(resume_skills, jd_text, field):
    """Compare resume skills against job description and return match analysis."""
    if not jd_text or not jd_text.strip():
        return None

    jd_lower = jd_text.lower()

    # Collect all skills for this field + general
    all_skills = SKILLS_BY_FIELD.get(field, []) + SKILLS_BY_FIELD.get("General", []) + SOFT_SKILLS

    # Remove duplicates
    all_skills = list(set(all_skills))

    # Find skills mentioned in JD
    jd_skills = [
        s for s in all_skills
        if re.search(r'\b' + re.escape(s.lower()) + r'\b', jd_lower)
    ]

    if not jd_skills:
        return None

    resume_lower = set(s.lower() for s in resume_skills)

    matched = [s for s in jd_skills if s.lower() in resume_lower]
    missing = [s for s in jd_skills if s.lower() not in resume_lower]

    percent = round(len(matched) / len(jd_skills) * 100) if jd_skills else 0

    # Extract key requirements from JD text (years of experience, degree, etc.)
    key_requirements = []
    if re.search(r'\b(\d+)\+?\s*years?\s*(of\s*)?(experience|exp)\b', jd_lower):
        match = re.search(r'\b(\d+)\+?\s*years?\s*(of\s*)?(experience|exp)\b', jd_lower)
        key_requirements.append(f"{match.group(1)}+ years experience required")
    if re.search(r'\b(bachelor|master|b\.tech|mba|degree)\b', jd_lower):
        key_requirements.append("Degree requirement mentioned")
    if re.search(r'\b(remote|hybrid|on-site|onsite)\b', jd_lower):
        work_type = re.search(r'\b(remote|hybrid|on-site|onsite)\b', jd_lower).group(1)
        key_requirements.append(f"Work type: {work_type.title()}")

    return {
        "matchPercent":     percent,
        "matchedSkills":    matched[:15],
        "missingSkills":    missing[:10],
        "totalJdSkills":    len(jd_skills),
        "keyRequirements":  key_requirements,
        "recommendation":   (
            "Excellent match! Your resume aligns very well with this job." if percent >= 70 else
            "Good match. Add the missing skills to your resume to improve chances." if percent >= 40 else
            "Low match. Consider upskilling or applying to roles that better match your profile."
        )
    }


# ═══════════════════════════════════════════════════════════════════════════════
# FIELD DETECTION
# ═══════════════════════════════════════════════════════════════════════════════

def detect_field(text):
    lower = text.lower()
    scores = {}
    for field, keywords in FIELD_SIGNALS.items():
        scores[field] = sum(1 for kw in keywords if re.search(r'\b' + re.escape(kw) + r'\b', lower))
    best_field = max(scores, key=scores.get)
    best_score = scores[best_field]
    if best_score < 3:
        return "General", scores
    return best_field, scores


# ═══════════════════════════════════════════════════════════════════════════════
# BUILD PhraseMatcher PER FIELD — cached once at startup
# ═══════════════════════════════════════════════════════════════════════════════

field_matchers = {}
if nlp is not None:
    for field, skill_list in SKILLS_BY_FIELD.items():
        matcher = PhraseMatcher(nlp.vocab, attr="LOWER")
        patterns = [nlp.make_doc(s) for s in skill_list + SOFT_SKILLS]
        matcher.add("SKILLS", patterns)
        field_matchers[field] = matcher
    print(f"[flask_nlp] PhraseMatcher built for {len(field_matchers)} fields.")


# ═══════════════════════════════════════════════════════════════════════════════
# ANALYSIS HELPERS
# ═══════════════════════════════════════════════════════════════════════════════

def detect_sections(text):
    lower = text.lower()
    return {sec: bool(re.search(pat, lower, re.IGNORECASE)) for sec, pat in SECTION_PATTERNS.items()}


def extract_skills(doc, field):
    if not field_matchers or doc is None:
        return []
    matcher = field_matchers.get(field, field_matchers.get("General"))
    matches = matcher(doc)
    found = set()
    for _, start, end in matches:
        found.add(doc[start:end].text.title())
    return sorted(list(found))


def extract_organizations(doc):
    if doc is None:
        return []
    orgs = list(set(ent.text.strip() for ent in doc.ents if ent.label_ == "ORG"))
    return [o for o in orgs if len(o) > 1]


def extract_education_entities(doc):
    if doc is None:
        return []
    edu = []
    for ent in doc.ents:
        if ent.label_ in ("ORG", "GPE") and any(
            kw in ent.text.lower() for kw in
            ["university","college","institute","school","iit","nit","bits","hospital","law school"]
        ):
            edu.append(ent.text.strip())
    return list(set(edu))


def check_quantified_impact(text, doc):
    has_num = any(token.like_num for token in doc) if doc else bool(re.search(r'\d', text))
    metric_pattern = r'\d+\s*(%|years?|months?|users?|projects?|members?|lakh|crore|k\b|million|\+\s*\d|x\b|patients?|cases?|students?|clients?)'
    has_metric = bool(re.search(metric_pattern, text, re.IGNORECASE))
    return {"has_numbers": has_num, "has_metrics": has_metric}


def check_action_verbs(text):
    lower = text.lower()
    return [v for v in ACTION_VERBS if re.search(r'\b' + v + r'\b', lower)]


def check_contact_info(text):
    return {
        "email":    bool(re.search(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', text)),
        "phone":    bool(re.search(r'(\+91|0)?[\s\-]?[6-9]\d{9}|(\d{3})\s?\d{3}[\s\-]\d{4}|\d{10}', text)),
        "linkedin": bool(re.search(r'linkedin\.com', text, re.IGNORECASE)),
        "github":   bool(re.search(r'github\.com', text, re.IGNORECASE)),
    }


def check_formatting(text):
    has_bullets = bool(re.search(r'[•\-\*]\s+\w', text)) or bool(re.search(r'^\s*[\-•]\s', text, re.MULTILINE))
    has_dates   = bool(re.search(r'\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|20\d\d|19\d\d)\b', text, re.IGNORECASE))
    word_count  = len([w for w in text.split() if len(w) > 2])
    return {
        "has_bullets": has_bullets,
        "has_dates":   has_dates,
        "word_count":  word_count,
        "too_short":   word_count < 150,
        "too_long":    word_count > 900,
    }


# ═══════════════════════════════════════════════════════════════════════════════
# SCORING — field-aware
# ═══════════════════════════════════════════════════════════════════════════════

def compute_score(sections, skills, impact, contact, formatting, action_verbs, field):
    score = 20
    feedback = []
    improvements = []
    strengths = []

    is_tech = field == "Tech"

    section_weights = {
        "summary": 8, "experience": 12, "education": 10,
        "skills": 10, "contact": 7,
        "projects":       8 if is_tech else 3,
        "certifications": 5 if is_tech else 7,
        "achievements":   5,
    }

    for sec, found in sections.items():
        w = section_weights.get(sec, 5)
        if found:
            score += w
            strengths.append(f"{sec.capitalize()} section present")
        else:
            if sec in ["experience", "education", "skills", "contact"]:
                feedback.append({"type": "fail", "text": f"Missing {sec.capitalize()} section"})
                improvements.append(f'Add a clear "{sec.capitalize()}" section heading to your resume.')
            elif sec == "projects" and is_tech:
                feedback.append({"type": "warn", "text": "No Projects section — important for tech roles"})
                improvements.append("Add a Projects section showcasing real work (GitHub links, live demos).")
            else:
                feedback.append({"type": "info", "text": f"No {sec.capitalize()} section found"})

    skill_count = len(skills)
    if skill_count >= 8:
        score += 12
        strengths.append(f"{skill_count} relevant {field} skills detected")
        feedback.append({"type": "pass", "text": f"{skill_count} {field} skills detected (Strong)"})
    elif skill_count >= 4:
        score += 6
        feedback.append({"type": "warn", "text": f"{skill_count} skills found — consider adding more"})
        improvements.append(f"Expand your Skills section with more {field}-specific tools and competencies.")
    else:
        score += 1
        feedback.append({"type": "fail", "text": f"Only {skill_count} recognisable {field} skills found"})
        improvements.append(f"Add a dedicated Skills section with at least 8–12 {field}-relevant skills.")

    if impact["has_metrics"]:
        score += 8
        strengths.append("Quantified achievements with real metrics")
        feedback.append({"type": "pass", "text": "Quantified achievements present"})
    elif impact["has_numbers"]:
        score += 4
        feedback.append({"type": "warn", "text": "Numbers present but no clear metrics"})
        improvements.append("Make metrics specific — e.g. 'Managed 50+ patients daily', 'Closed 12 cases', 'Grew revenue by 35%'.")
    else:
        feedback.append({"type": "warn", "text": "No quantified metrics found"})
        improvements.append("Add measurable achievements — numbers make every resume stronger regardless of field.")

    if len(action_verbs) >= 5:
        score += 6
        strengths.append(f"Strong action verbs: {', '.join(action_verbs[:3])}…")
        feedback.append({"type": "pass", "text": f"Strong action verbs: {', '.join(action_verbs[:4])}"})
    elif len(action_verbs) >= 2:
        score += 3
        feedback.append({"type": "warn", "text": "Few action verbs found — add more"})
        improvements.append("Begin each bullet point with a strong action verb suited to your field.")
    else:
        feedback.append({"type": "fail", "text": "Weak or missing action verbs"})
        improvements.append("Start every bullet with a strong verb: Led, Managed, Delivered, Advised, Diagnosed, Drafted…")

    w_email, w_phone, w_linkedin, w_github = CONTACT_WEIGHTS.get(field, (3, 2, 3, 0))

    if contact["email"]:
        score += w_email
        feedback.append({"type": "pass", "text": "Email address detected"})
    else:
        feedback.append({"type": "fail", "text": "No email found"})
        improvements.append("Add a professional email address at the top of your resume.")

    if contact["phone"]:
        score += w_phone
        feedback.append({"type": "pass", "text": "Phone number detected"})

    if contact["linkedin"]:
        score += w_linkedin
        strengths.append("LinkedIn URL present")
        feedback.append({"type": "pass", "text": "LinkedIn URL present"})
    else:
        feedback.append({"type": "info", "text": "No LinkedIn URL"})
        improvements.append("Add your LinkedIn URL — recruiters across all fields check this.")

    if w_github > 0:
        if contact["github"]:
            score += w_github
            strengths.append("GitHub URL present")
            feedback.append({"type": "pass", "text": "GitHub URL present"})
        else:
            feedback.append({"type": "info", "text": "No GitHub URL"})
            improvements.append("Add your GitHub profile — essential for tech roles to showcase real work.")

    if formatting["has_dates"]:
        score += 3
        feedback.append({"type": "pass", "text": "Date ranges present in experience"})
    else:
        feedback.append({"type": "warn", "text": "No date ranges found"})
        improvements.append("Add date ranges (e.g. 'Jun 2022 – Present') to all experience and education entries.")

    if formatting["has_bullets"]:
        score += 3
        feedback.append({"type": "pass", "text": "Bullet points used for readability"})
    else:
        feedback.append({"type": "info", "text": "No bullet points detected"})
        improvements.append("Use bullet points for experience items — easier for recruiters to scan.")

    if formatting["too_short"]:
        score -= 12
        feedback.append({"type": "fail", "text": f"Too sparse — only ~{formatting['word_count']} words"})
        improvements.append("Your resume is too short. Add more detail to experience, skills, and achievements.")
    elif formatting["too_long"]:
        score -= 5
        feedback.append({"type": "warn", "text": f"Resume may be too long (~{formatting['word_count']} words)"})
        improvements.append("Keep to 1–2 pages maximum. Trim older or less relevant experience.")
    else:
        feedback.append({"type": "pass", "text": f"Good length (~{formatting['word_count']} words)"})

    score = max(10, min(100, round(score)))

    ats_score = (
        (25 if sections.get("skills")    else 0) +
        (20 if formatting["has_bullets"] else 0) +
        (20 if contact["email"]          else 0) +
        (20 if formatting["has_dates"]   else 0) +
        (15 if len(action_verbs) >= 3   else 0)
    )
    ats = "High" if ats_score >= 70 else "Medium" if ats_score >= 40 else "Low"

    contact_score = (
        (contact["email"]    and 30 or 0) +
        (contact["phone"]    and 20 or 0) +
        (contact["linkedin"] and 25 or 0) +
        (contact["github"]   and 25 or 0)
    ) if is_tech else (
        (contact["email"]    and 40 or 0) +
        (contact["phone"]    and 25 or 0) +
        (contact["linkedin"] and 35 or 0)
    )

    categories = [
        {"name": "Content & Sections",      "score": round(sum(1 for v in sections.values() if v) / len(sections) * 100)},
        {"name": f"{field} Skills",          "score": min(100, skill_count * 10)},
        {"name": "Impact & Achievements",    "score": round((55 if impact["has_metrics"] else 10) + (45 if len(action_verbs) >= 3 else 0))},
        {"name": "Contact & Links",          "score": min(100, contact_score)},
        {"name": "ATS Compatibility",        "score": ats_score},
        {"name": "Formatting & Readability", "score": round(
            (40 if not formatting["too_short"] and not formatting["too_long"] else 10) +
            (30 if formatting["has_bullets"] else 0) +
            (20 if formatting["has_dates"]   else 0) +
            (10 if len(action_verbs) >= 2    else 0)
        )},
    ]
    categories = [{"name": c["name"], "score": min(100, c["score"])} for c in categories]

    verdict = (
        "Excellent Resume!"                              if score >= 80 else
        "Good Resume — Minor Improvements Needed"        if score >= 65 else
        "Average Resume — Needs Work"                    if score >= 45 else
        "Weak Resume — Significant Improvements Needed"
    )

    return {
        "score": score,
        "verdict": verdict,
        "atsCompatibility": ats,
        "atsScore": ats_score,
        "strengths": strengths,
        "improvements": improvements[:7],
        "findings": feedback,
        "categories": categories,
    }


# ═══════════════════════════════════════════════════════════════════════════════
# MAIN ANALYZE FUNCTION — ✅ updated to accept jd parameter
# ═══════════════════════════════════════════════════════════════════════════════

def analyze(text, jd=""):
    if not text or len(text.strip()) < 20:
        return {"error": "Text too short to analyze"}

    # ✅ Safety limit on input size
    if len(text) > 50000:
        text = text[:50000]

    doc = nlp(text[:100000]) if nlp is not None else None

    field, field_scores = detect_field(text)

    sections     = detect_sections(text)
    skills       = extract_skills(doc, field) if doc else []
    orgs         = extract_organizations(doc) if doc else []
    edu_orgs     = extract_education_entities(doc) if doc else []
    impact       = check_quantified_impact(text, doc)
    action_verbs = check_action_verbs(text)
    contact      = check_contact_info(text)
    formatting   = check_formatting(text)

    lower = text.lower()
    if any(kw in lower for kw in ["senior","lead","architect","principal","head of","manager","director","consultant"]):
        exp_level = "Senior"
    elif any(kw in lower for kw in ["fresher","final year","intern","entry level","graduate trainee","student"]):
        exp_level = "Entry"
    else:
        exp_level = "Mid"

    result = compute_score(sections, skills, impact, contact, formatting, action_verbs, field)
    result["detectedField"]    = field
    result["experienceLevel"]  = exp_level
    result["keywords"]         = skills
    result["detectedOrgs"]     = orgs
    result["educationOrgs"]    = edu_orgs
    result["actionVerbsFound"] = action_verbs
    result["wordCount"]        = formatting["word_count"]
    result["sections"]         = sections
    result["provider"]         = "spaCy NLP"

    # ✅ JD Matching — only runs if JD text was provided
    jd_match = match_jd(skills, jd, field)
    if jd_match:
        result["jdMatch"] = jd_match
        # Boost score slightly if JD match is strong
        if jd_match["matchPercent"] >= 70:
            result["score"] = min(100, result["score"] + 5)
        elif jd_match["matchPercent"] >= 40:
            result["score"] = min(100, result["score"] + 2)

    return result


# ═══════════════════════════════════════════════════════════════════════════════
# FLASK ROUTES
# ═══════════════════════════════════════════════════════════════════════════════

@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "ok", "spacy": nlp is not None})


@app.route('/analyze', methods=['POST'])
def analyze_route():
    data = request.get_json(force=True, silent=True)
    if not data or 'text' not in data:
        return jsonify({"error": "Missing 'text' field in JSON body"}), 400

    text = data['text']
    jd   = data.get('jd', '')  # ✅ Accept optional JD text

    if not isinstance(text, str) or len(text.strip()) < 20:
        return jsonify({"error": "Text too short to analyze"}), 400

    result = analyze(text, jd)  # ✅ Pass jd to analyze
    if 'error' in result:
        return jsonify(result), 400

    return jsonify(result)


# ═══════════════════════════════════════════════════════════════════════════════
# SCAM DETECTION — Claude AI powered
# ═══════════════════════════════════════════════════════════════════════════════

import google.generativeai as genai
import json
import os

os.environ["GEMINI_API_KEY"] = "AIzaSyDGiP68tt5kv1TFOUCNPlaixkbXIGVVSXo"
genai.configure(api_key=os.environ["GEMINI_API_KEY"])

def analyze_scam_with_claude(text, url=''):
    try:
        prompt = f"""
You are an expert scam detection AI specialized in identifying fraudulent job postings,
fake internship offers, and employment scams in India and globally.

Analyze the following text carefully for scam indicators.

{"URL provided: " + url if url else ""}

TEXT TO ANALYZE:
{text}

Look for these patterns:
1. Upfront payment requests (registration fee, processing fee, deposit, training fee)
2. Unrealistic salary or earning promises
3. Urgency and pressure tactics (limited seats, reply immediately)
4. Vague or unverifiable certifications (fake AICTE, ISO claims)
5. Hidden fee patterns (scholarship bait, free but then fee revealed)
6. Suspicious communication channels (WhatsApp only, Telegram only)
7. Company impersonation (claiming to be Infosys, TCS, Wipro etc)
8. MLM or pyramid scheme patterns
9. Missing important details (no proper company name, no address)
10. Interview bypass promises (guaranteed job, no interview needed)
11. Sensitive document requests (Aadhaar, PAN, bank details)
12. OTP or account verification requests

Return ONLY a valid JSON object, no explanation outside JSON, no markdown backticks:
{{
  "score": <number 0-100>,
  "riskLevel": "<LOW RISK | MODERATE RISK | HIGH RISK | CRITICAL RISK>",
  "message": "<one clear sentence verdict>",
  "flags": [
    {{
      "severity": "<high | moderate | low>",
      "category": "<Financial | Communication | Urgency | Process | Identity | Scheme | Language | Certification | URL>",
      "label": "<short flag title>",
      "detail": "<explanation why this is suspicious>",
      "weight": <number 5-35>
    }}
  ],
  "catScores": [
    {{"name": "Financial",      "score": <0-100>}},
    {{"name": "Communication",  "score": <0-100>}},
    {{"name": "Urgency",        "score": <0-100>}},
    {{"name": "Process",        "score": <0-100>}},
    {{"name": "Certification",  "score": <0-100>}},
    {{"name": "Language",       "score": <0-100>}},
    {{"name": "Identity",       "score": <0-100>}},
    {{"name": "Scheme",         "score": <0-100>}}
  ],
  "verdict": [
    {{
      "type": "<safe | warn | bad | info>",
      "icon": "<font-awesome-icon-name without fa- prefix>",
      "text": "<verdict detail>"
    }}
  ],
  "isScam": <true | false>,
  "confidence": "<High | Medium | Low>"
}}

Scoring guide:
0-19   = LOW RISK (looks legitimate)
20-44  = MODERATE RISK (some concerns, verify before proceeding)
45-69  = HIGH RISK (multiple red flags, do not engage)
70-100 = CRITICAL RISK (almost certainly a scam)
"""

        model = genai.GenerativeModel('gemini-2.5-pro')
        response = model.generate_content(prompt)
        print(f'[Gemini] Response received, length: {len(response.text)}')
        raw = response.text.strip()
        raw = re.sub(r'```json|```', '', raw).strip()
        result = json.loads(raw)
        result['source'] = 'gemini-ai'  # keep as-is so frontend works perfectly
        return result

    except json.JSONDecodeError as e:
        print(f'[Gemini JSON Error] {e}')
        return scam_fallback_result()
    except Exception as e:
        print(f'[Gemini API Error] {e}')
        return scam_fallback_result()


def scam_fallback_result():
    return {
        "score": 50,
        "riskLevel": "MODERATE RISK",
        "message": "AI analysis unavailable. Manual review recommended.",
        "flags": [{
            "severity": "moderate",
            "category": "Process",
            "label": "AI Analysis Unavailable",
            "detail": "Could not reach AI service. Results may be incomplete.",
            "weight": 10
        }],
        "catScores": [
            {"name": "Financial",     "score": 0},
            {"name": "Communication", "score": 0},
            {"name": "Urgency",       "score": 0},
            {"name": "Process",       "score": 50},
            {"name": "Certification", "score": 0},
            {"name": "Language",      "score": 0},
            {"name": "Identity",      "score": 0},
            {"name": "Scheme",        "score": 0}
        ],
        "verdict": [{
            "type": "warn",
            "icon": "triangle-exclamation",
            "text": "Manual verification required — AI unavailable"
        }],
        "isScam": False,
        "confidence": "Low",
        "source": "fallback"
    }


@app.route('/analyze-scam', methods=['POST'])
def analyze_scam_route():
    try:
        data = request.get_json(force=True, silent=True)
        if not data:
            return jsonify({'error': 'No JSON body received'}), 400

        text = data.get('text', '').strip()
        url  = data.get('url', '').strip()

        if not text and not url:
            return jsonify({'error': 'No input provided'}), 400

        if len(text) < 10 and not url:
            return jsonify({'error': 'Text too short to analyze'}), 400

        # Safety limit
        if len(text) > 10000:
            text = text[:10000]

        print(f'[Scam Route] Analyzing text length: {len(text)}, url: {url[:50] if url else "none"}')
        result = analyze_scam_with_claude(text, url)
        return jsonify(result)

    except Exception as e:
        print(f'[Scam Route Error] {e}')
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    import os
    print("[flask_nlp] Listening on http://127.0.0.1:5001")  # ✅ Fixed: print BEFORE app.run
    app.run(host='127.0.0.1', port=5001, threaded=False, debug=False)