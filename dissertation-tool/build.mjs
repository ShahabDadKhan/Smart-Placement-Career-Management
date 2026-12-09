import fs from 'node:fs'
import path from 'node:path'
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  ImageRun,
  NumberFormat,
  Packer,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableOfContents,
  TableRow,
  TextRun,
  WidthType,
} from 'docx'

const figures = path.resolve('..', 'figures')
const outFile = path.resolve('..', 'Smart_Placement_Career_Management_System_Dissertation.docx')
const font = 'Times New Roman'
const thin = { style: BorderStyle.SINGLE, size: 4, color: 'BFB6A4' }
const borders = { top: thin, bottom: thin, left: thin, right: thin }
const noBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }
const noBorders = { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder }

const run = (text, options = {}) => new TextRun({ text, font, size: options.size ?? 24, bold: options.bold, italics: options.italics })

function p(text, options = {}) {
  return new Paragraph({
    alignment: options.align ?? AlignmentType.JUSTIFIED,
    spacing: { after: options.after ?? 160, before: options.before ?? 0, line: 360 },
    children: [run(text, options)],
  })
}

function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    pageBreakBefore: true,
    spacing: { before: 0, after: 240, line: 360 },
    children: [run(text, { bold: true, size: 32 })],
  })
}

function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 120, line: 360 },
    children: [run(text, { bold: true, size: 28 })],
  })
}

function h3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 200, after: 80, line: 360 },
    children: [run(text, { bold: true, size: 24 })],
  })
}

function bullet(text) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 80, line: 360 },
    bullet: { level: 0 },
    children: [run(text)],
  })
}

function caption(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 60, after: 200, line: 276 },
    children: [run(text, { italics: true, size: 22 })],
  })
}

function figure(file, width, height, text) {
  const data = fs.readFileSync(path.join(figures, file))
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 200, after: 80 },
      children: [new ImageRun({ type: 'png', data, transformation: { width, height } })],
    }),
    caption(text),
  ]
}

function cell(text, width, header = false) {
  return new TableCell({
    borders,
    width: { size: width, type: WidthType.DXA },
    margins: { top: 50, bottom: 50, left: 70, right: 70 },
    children: [
      new Paragraph({
        spacing: { line: 276 },
        children: [run(String(text), { bold: header, size: 20 })],
      }),
    ],
  })
}

function table(headers, rows) {
  const width = Math.floor(9360 / headers.length)
  return new Table({
    width: { size: 9360, type: WidthType.DXA },
    rows: [
      new TableRow({ tableHeader: true, children: headers.map((header) => cell(header, width, true)) }),
      ...rows.map((row) => new TableRow({ children: row.map((value) => cell(value, width)) })),
    ],
  })
}

function centerLine(text, options = {}) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: options.after ?? 120, before: options.before ?? 0, line: 360 },
    children: [run(text, options)],
  })
}

function blank() {
  return new Paragraph({ spacing: { after: 0 }, children: [run('')] })
}

function footer(formatNote) {
  return new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ children: [PageNumber.CURRENT], font, size: 20 })],
      }),
    ],
  })
}

const page = {
  size: { width: 11906, height: 16838 },
  margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 },
}

const front = [
  centerLine('SMART PLACEMENT & CAREER MANAGEMENT SYSTEM', { bold: true, size: 36, before: 400, after: 200 }),
  centerLine('Dissertation submitted to', { size: 24, after: 80 }),
  centerLine('Centre for Distance and Online Education, Jamia Hamdard', { size: 24, after: 80 }),
  centerLine('for the partial fulfillment of the degree of MCA', { size: 24, after: 280 }),
  centerLine('Submitted by', { size: 24, after: 80 }),
  centerLine('SHAHAB DAD KHAN', { bold: true, size: 28, after: 80 }),
  centerLine('Enrollment No.: JH/OL/MCA/JAN-25/1433', { size: 24, after: 80 }),
  centerLine('Programme: Master of Computer Applications (MCA) – Online Mode', { size: 24, after: 280 }),
  centerLine('Under the guidance of', { size: 24, after: 80 }),
  centerLine('Dr Abdul Majid Farooqi', { bold: true, size: 26, after: 40 }),
  centerLine('Assistant Professor', { size: 24, after: 280 }),
  centerLine('JAMIA HAMDARD', { bold: true, size: 28, after: 40 }),
  centerLine('Centre for Distance and Online Education', { size: 24, after: 40 }),
  centerLine('New Delhi 110062', { size: 24, after: 200 }),
  centerLine('December 2026', { size: 24, after: 0 }),

  h1('Declaration by Student'),
  p('I, Shahab Dad Khan, a student of Master of Computer Applications (online mode) at the Centre for Distance and Online Education (CDOE), Jamia Hamdard, New Delhi, hereby declare that the dissertation titled “Smart Placement & Career Management System” submitted in partial fulfillment of the requirements for the award of the degree of Master of Computer Applications is my original work.'),
  p('I confirm that this dissertation has not been submitted, in whole or in part, for the award of any other degree or diploma at any other university or institution. Where the ideas or words of others have been used, they have been cited and referenced.'),
  p('I take responsibility for the authenticity of the content presented in this dissertation. I understand that plagiarism or misrepresentation is a serious academic offence and may lead to rejection of the dissertation or other action under the guidelines of CDOE, Jamia Hamdard.'),
  blank(),
  p('Signature of the Student: ___________________________'),
  p('Name of the Student: Shahab Dad Khan'),
  p('Programme: Master of Computer Applications (MCA) – Online Mode'),
  p('Enrolment No.: JH/OL/MCA/JAN-25/1433'),
  p('Place: ___________________________'),
  p('Date: ___________________________'),

  h1('Certificate by the Supervisor'),
  p('This is to certify that the dissertation titled “Smart Placement & Career Management System” submitted by Shahab Dad Khan, bearing Enrollment Number JH/OL/MCA/JAN-25/1433, in partial fulfillment of the requirements for the award of the degree of Master of Computer Applications (MCA) at the Centre for Distance and Online Education (CDOE), Jamia Hamdard, New Delhi, has been carried out under my supervision.'),
  p('The work presented in this dissertation is the original work of the student and has not been submitted elsewhere for any other degree or diploma. To the best of my knowledge, the dissertation meets the standards of academic integrity required by the university.'),
  blank(),
  p('Name of the Supervisor: Dr Abdul Majid Farooqi'),
  p('Designation: Assistant Professor'),
  p('Organisation: Centre for Distance and Online Education (CDOE), Jamia Hamdard, New Delhi'),
  p('Signature of the Supervisor with office seal: ___________________________'),
  p('Date: ___________________________'),

  h1('Acknowledgements'),
  p('I express my sincere gratitude to my dissertation supervisor, Dr Abdul Majid Farooqi, Assistant Professor, Centre for Distance and Online Education, Jamia Hamdard, New Delhi, for guidance during the preparation of the synopsis and this dissertation.'),
  p('I am grateful to the faculty and administrative staff of the Centre for Distance and Online Education for the structure of the MCA programme and for approving the project synopsis titled “Smart Placement & Career Management System”.'),
  p('I also acknowledge the open-source communities behind React, Vite, Node.js, Express, PostgreSQL, TypeScript, and Tailwind CSS. Their documentation was used as the technical reference for the implementation described in this report.'),
  p('Finally, I thank my family and peers for their patience while the system was built, tested, and written up.'),

  h1('Abstract'),
  p('Campus placement brings together student records, company requirements, eligibility checks, applications, interviews, and final offers. When those activities stay in separate spreadsheets and mailboxes, the same student details are entered more than once and the stage of an application is difficult to trace. This dissertation presents the design, implementation, and evaluation of the Smart Placement & Career Management System, a web application for students, placement officers, and recruiters.'),
  p('The system was built with React and TypeScript on the client, Express and TypeScript on the server, and PostgreSQL 16 for storage. Students maintain a structured career profile. Officers manage companies, placement drives, openings, and institutional figures. Recruiters maintain a company profile, publish openings, and update candidates for their own jobs. A weighted matching function first applies hard rules for programme, minimum CGPA, batch year, opening status, and deadline. It then adds five visible factors: required skills (50), preferred skills (20), academic fit (15), certifications (10), and project evidence (5). A separate skill-gap list names required skills that are missing or below the employer’s proficiency threshold.'),
  p('Verification on 9 December 2026 used PostgreSQL 16.16. Six automated tests passed: five unit tests of the matching function and one integration test of registration, role checks, scoring, application rules, interview scheduling, selection, and analytics. On the seeded demonstration data, Aisha Khan’s match to Frontend Engineer at NovaTech Solutions was 74.9 and eligible. Imran Qureshi was not eligible for the same opening because his CGPA of 6.2 was below the minimum of 7; the indicative score was 15.6 and the application button stayed disabled. The officer dashboard reported 5 students, 5 applications, 1 placement, and a placement rate of 20 percent. A 390-pixel-wide viewport produced no horizontal overflow.'),
  p('The system does not predict who will be hired, parse resumes automatically, or replace an employer’s decision. Its contribution is to keep the placement record and an explainable comparison of profile and job in one role-based application.'),
  p('Keywords: placement management, career profile, explainable matching, skill-gap analysis, role-based access, React, PostgreSQL.'),

  h1('Table of Contents'),
  new Paragraph({
    spacing: { after: 200 },
    children: [
      new TableOfContents('Table of Contents', {
        hyperlink: true,
        headingStyleRange: '1-2',
      }),
    ],
  }),
  p('If the contents appear as a field code, right-click this block in Microsoft Word and choose Update Field, then Update entire table.'),

  h1('List of Figures'),
  p('Figure 5.1 System architecture'),
  p('Figure 5.2 Placement lifecycle'),
  p('Figure 5.3 Use-case summary'),
  p('Figure 5.4 Context diagram'),
  p('Figure 5.5 Level 1 data-flow diagram'),
  p('Figure 5.6 Principal entities'),
  p('Figure 5.7 Explainable matching pipeline'),
  p('Figure 7.1 Sign-in screen'),
  p('Figure 7.2 Student overview'),
  p('Figure 7.3 Opportunity list with match scores'),
  p('Figure 7.4 Explainable match for an eligible student'),
  p('Figure 7.5 Student career profile'),
  p('Figure 7.6 Student application record'),
  p('Figure 7.7 Ineligible match and blocked application'),
  p('Figure 7.8 Officer placement overview'),
  p('Figure 7.9 Officer application and interview controls'),
  p('Figure 7.10 Openings on a 390-pixel-wide viewport'),

  h1('List of Tables'),
  p('Table 2.1 Functional requirements'),
  p('Table 2.2 Software used to build and test the system'),
  p('Table 3.1 Selected literature and its use in this study'),
  p('Table 5.1 Match factors and weights'),
  p('Table 5.2 Worked example that the unit test checks'),
  p('Table 6.1 Technology stack'),
  p('Table 7.1 Automated test results, 9 December 2026'),
  p('Table 7.2 Selected seeded matches'),
  p('Table 7.3 Officer analytics on the seeded database'),
  p('Table 8.1 Objectives and the evidence that they were met'),
  p('Table B.1 HTTP routes'),

  h1('List of Abbreviations'),
  table(
    ['Abbreviation', 'Meaning'],
    [
      ['API', 'Application programming interface'],
      ['CDOE', 'Centre for Distance and Online Education'],
      ['CGPA', 'Cumulative grade point average'],
      ['CSS', 'Cascading Style Sheets'],
      ['DFD', 'Data-flow diagram'],
      ['HTTP', 'Hypertext Transfer Protocol'],
      ['JWT', 'JSON Web Token'],
      ['MCA', 'Master of Computer Applications'],
      ['REST', 'Representational State Transfer'],
      ['SPCMS', 'Smart Placement & Career Management System'],
      ['SQL', 'Structured Query Language'],
    ],
  ),
]

const chapters = [
  h1('Chapter 1: Introduction'),
  h2('1.1 Background'),
  p('Campus placement is the point at which a student moves from an academic record to an employer’s selection process. A placement cell usually collects resumes, receives company requirements, checks who may apply, records applications, arranges interviews, and stores the final offer. In many institutions these steps are still handled with spreadsheets, shared folders, and email. The same CGPA, skill list, and contact details are then typed again for every company, and two officers can hold different versions of the same application status.'),
  p('The approved synopsis for this dissertation, submitted in September 2026, proposed a single web system for that lifecycle. The proposal was not limited to storing records. It also asked for a comparison between a student profile and a job that a student or an officer can read, together with a statement of the skills that still fall short of a selected role.'),

  h2('1.2 The system that was built'),
  p('The Smart Placement & Career Management System is the web application built from that synopsis. It has three roles. A student keeps a career profile, sees openings with an eligibility result and a match score, and tracks applications. A placement officer manages students’ records as a viewer, companies, drives, openings, stages, and an analytics page. A recruiter maintains one company, publishes openings for that company, and updates only the candidates who applied to it.'),
  p('The client is a React application written in TypeScript and styled with Tailwind CSS. The server is an Express application written in TypeScript. PostgreSQL 16 stores users, profiles, skills, projects, certifications, companies, drives, jobs, applications, interviews, and placements. Authentication uses a hashed password and a JSON Web Token. Authorisation is enforced again on the server for every protected route.'),

  h2('1.3 Why the work matters'),
  p('A single profile removes repeated data entry. A single application row makes the stage of a candidate traceable. The match score matters for a different reason: a list of jobs does not tell a student why one opening fits better than another. Showing the five factors, and naming the skills below the employer’s threshold, gives the student something to act on and gives an examiner a calculation that can be checked by hand.'),
  p('The officer’s page answers a smaller set of institutional questions: how many students are registered, how many can apply to at least one open job, how applications are distributed across stages, which skills employers mark as required, and how many placement records exist. Those figures are computed from the same tables that hold the applications, so the dashboard cannot drift away from the operational record.'),

  h2('1.4 Need for the system'),
  p('The practical need is a shared record of the placement process. The academic need, stated in the synopsis, is to show that a placement system can include a transparent comparison of profile and job without claiming to predict employment. Conventional portals often stop at listing and applying. This project adds eligibility rules, a weighted score, skill-gap text, and placement analytics, and it keeps machine-learning prediction of hiring outcomes outside the scope.'),

  h2('1.5 Research questions'),
  p('The synopsis posed five questions. They are repeated here because the later chapters answer them with the implemented system rather than with a proposal alone.'),
  bullet('How can a web-based system integrate the major activities of student placement and career management?'),
  bullet('How can student profiles and job requirements be compared to produce a meaningful and explainable match score?'),
  bullet('How can skill-gap analysis help students identify capabilities required for a target role?'),
  bullet('How can role-based access and central records improve the management and traceability of placement activities?'),
  bullet('How useful is the system in terms of correctness, usability, and visibility of the placement process?'),

  h2('1.6 Objectives'),
  bullet('Design and develop a central web system for student placement and career activities.'),
  bullet('Provide separate facilities for students, placement officers, and recruiters.'),
  bullet('Store academic details, skills, projects, certifications, resume information, and career preferences in one profile.'),
  bullet('Allow officers and recruiters to create openings with eligibility rules and required or preferred skills.'),
  bullet('Track applications through applied, shortlisted, interview scheduled, selected, and rejected, and store a placement record on selection.'),
  bullet('Calculate an interpretable match score from profile and job attributes.'),
  bullet('Show skill gaps against a selected opening.'),
  bullet('Provide an officer dashboard for placement activity.'),
  bullet('Test functionality, access control, and consistency of the score with the stated formula.'),

  h2('1.7 Scope'),
  p('The scope follows the approved synopsis. The product is a web application. It includes profiles, companies, drives, jobs, eligibility, applications, interviews, placements, matching, skill-gap text, dashboards, and role-based access. It does not include a native Android or iOS application, payroll, employment contracts, the internal hiring tools of an outside company, or a machine-learning model trained to predict who will be hired. Resume files can be uploaded, but the text of a resume is not parsed.'),

  h2('1.8 Organisation of the dissertation'),
  p('Chapter 2 states the problem and the requirements. Chapter 3 reviews literature on recommender systems, person–job matching, employability, and web information systems. Chapter 4 describes the method. Chapter 5 presents the design, including the data model and the matching formula. Chapter 6 describes the implementation. Chapter 7 reports tests and screenshots from the running system. Chapter 8 relates the results to the objectives. Chapter 9 records limitations and future work. Appendices list routes, the database tables, setup, and a short extract of the scoring constants.'),

  h1('Chapter 2: Problem Statement and System Requirements'),
  h2('2.1 How placement is often handled'),
  p('A placement season asks several people to look at the same student. The student prepares a resume. The officer checks whether the student meets a company’s CGPA and programme rule. The recruiter shortlists and calls candidates for interview. The officer later needs a count of offers. If each of those steps uses a different file, a change in CGPA may be updated in the profile sheet and missed in the application sheet. An interview time may exist only in an email. A selected student may be missing from the final count.'),
  p('Students also face a different problem. An opening can be visible without any statement of how close the student’s skills are to the role. The student then applies by title and company name, or does not apply because the description looks unfamiliar. Neither behaviour is a reasoned comparison of the profile with the stated requirements.'),

  h2('2.2 Problem statement'),
  p('The problem addressed by this project is the lack of one structured web system that covers the student placement lifecycle and also explains the fit between a profile and a job. Fragmented records make eligibility, application stage, and placement counts hard to keep consistent. Listing portals, where they exist, rarely show which part of a profile produced a recommendation or which required skill is still weak.'),

  h2('2.3 Limits of the usual approaches'),
  p('Spreadsheets are flexible and need no deployment, but they have no role check, no single application status, and no repeatable match calculation. Email preserves messages but not a queryable stage. A simple job board can accept an application and still leave eligibility, interviews, offers, and skill advice outside the system. A black-box ranking can sort students and still give an officer nothing to defend in a conversation with a student. This project treats those limits as design constraints: the record must be shared, the rule must be visible, and the score must add up on the screen.'),

  h2('2.4 Proposed system'),
  p('The proposed system, now implemented, is a role-based web application. Hard eligibility is separate from the score. Programme, minimum CGPA, batch year, whether the opening is open, and whether the deadline has passed can block an application. Skills, academic fit, certifications, and projects contribute points and, where a required skill is weak, a written gap. Officers see aggregates. Recruiters see only their company. Students see only their own profile and applications, except that an officer or an authorised recruiter may open a student profile when the role allows it.'),

  h2('2.5 Functional requirements'),
  p('Table 2.1 lists the functions that the synopsis required and that the application now provides. Each row was exercised either by the automated API test or by the seeded demonstration used for the screenshots in Chapter 7.'),
  table(
    ['ID', 'Role', 'Function'],
    [
      ['FR1', 'Student, recruiter', 'Register and sign in. Officer accounts are seeded, not self-registered.'],
      ['FR2', 'Student', 'Save programme, department, year, CGPA, summary, and preferences.'],
      ['FR3', 'Student', 'Record skills with proficiency from 1 to 5, projects, and certifications.'],
      ['FR4', 'Student', 'Upload a PDF, DOC, or DOCX resume of at most 2 MB.'],
      ['FR5', 'Officer, recruiter', 'Create an opening with eligibility rules and required or preferred skills.'],
      ['FR6', 'Officer', 'Create companies and placement drives. A recruiter edits only the linked company.'],
      ['FR7', 'Student', 'See eligibility, the five-factor score, and skill-gap advice.'],
      ['FR8', 'Student', 'Apply only when eligible, and only once per opening.'],
      ['FR9', 'Officer, recruiter', 'Move an application through the recruitment stages and schedule an interview.'],
      ['FR10', 'Officer, recruiter', 'On selection, store a placement record with an optional package in LPA.'],
      ['FR11', 'Officer', 'View counts, stage totals, skill demand, and company outcomes.'],
    ],
  ),
  caption('Table 2.1 Functional requirements'),

  h2('2.6 Non-functional requirements'),
  p('Passwords are stored as bcrypt hashes. Every protected request is checked on the server; hiding a button in the browser is not treated as security. Queries use parameters rather than concatenated SQL. Input is checked with a schema before it is written. The match result must be explainable: the score on the screen is the sum of the five displayed factor scores, each rounded to one decimal place. The interface should remain usable on a narrow phone width as well as on a desktop browser.'),

  h2('2.7 Hardware'),
  p('The system was developed and tested on a Windows 10 workstation. The client needs only a current browser. The server process and PostgreSQL 16 run on the same machine for the demonstration. No special graphics hardware is required. A viva machine needs enough memory for Node.js and PostgreSQL; the embedded test instance used the default PostgreSQL setting of 128 MB of shared buffers.'),

  h2('2.8 Software'),
  p('Table 2.2 records the software actually used to build and test the system on 9 December 2026. Docker Compose is included in the project for a PostgreSQL 16 service. Docker was not installed on the development machine, so the same schema was executed by a bundled PostgreSQL 16.16 binary. The version string returned by the database was “PostgreSQL 16.16, compiled by Visual C++ build 1944, 64-bit”.'),
  table(
    ['Software', 'Version used'],
    [
      ['Node.js', '20.19.5'],
      ['React', '18.3'],
      ['Vite', '5.4.21'],
      ['TypeScript', '5.7'],
      ['Tailwind CSS', '3.4'],
      ['Express', '4.21'],
      ['PostgreSQL', '16.16'],
    ],
  ),
  caption('Table 2.2 Software used to build and test the system'),

  h2('2.9 Feasibility'),
  p('The project is technically feasible because the data are structured and the match is a deterministic function of that data. It does not depend on a paid model API or on a private labour-market feed. It is operationally feasible for a dissertation demonstration because one command seeds known accounts and another starts the client and the API. Economic cost is limited to a workstation: the libraries used are open source. The schedule was feasible because the synopsis had already fixed the roles, the workflow, and the decision to avoid outcome prediction.'),

  h1('Chapter 3: Review of Literature'),
  h2('3.1 Introduction'),
  p('The synopsis asked for a wider review, at the dissertation stage, of recommender systems, skill matching, employability, and web-based information systems. This chapter uses that frame. It does not attempt a survey of every placement portal. It asks what published work implies for a small institutional system that must explain its score.'),

  h2('3.2 Recommender systems'),
  p('Resnick and Varian described recommender systems as tools that help people choose when the number of alternatives is large, and they noted that the people who receive a recommendation and the people who supply opinions are part of the system, not only the algorithm [1]. Adomavicius and Tuzhilin later classified recommendation by content, by collaborative filtering, and by hybrid methods, and they listed explanation as an open issue rather than as a finished feature [2]. The handbook edited by Ricci, Rokach, and Shapira remains a standard map of those techniques, including neighbourhood methods, collaborative filtering, and the role of explanation in the interface [3].'),
  p('Koren, Bell, and Volinsky showed how matrix factorisation became a dominant collaborative technique after the Netflix Prize, using latent factors learned from ratings [4]. Burke reviewed hybrid designs that combine knowledge, content, and collaborative evidence when one source is not enough [5]. Those results matter here as a boundary. A campus placement cell at the start of a season does not have a large history of ratings. A latent-factor model would be difficult to explain to a student and would be outside the synopsis, which excluded prediction of employment outcomes. The relevant lesson is the older one: a recommendation should rest on stated attributes, and the user should be able to see why it was produced.'),

  h2('3.3 Matching people and jobs'),
  p('Malinowski, Keim, Wendt, and Weitzel argued that recommending a person for a job is bilateral. A film recommender can assume that only the viewer chooses. A hiring decision also depends on whether the candidate fits the job’s demands and whether the job fits the candidate’s preferences [6]. Their work used probabilistic models and treated the combination of the two sides as a matching problem. This dissertation does not implement their latent-aspect model. It does accept their distinction. The job carries hard demands and skill rules. The student profile carries preferences, but those preferences are stored for the officer and the student to read; they are not silently optimised. The score published by this system is therefore a demands-side comparison, not a claim that the student and the employer have both been optimised.'),

  h2('3.4 Employability and skill gaps'),
  p('Yorke described employability as a set of achievements, understandings, and personal attributes that make graduates more likely to gain employment and succeed in it, and he warned against treating a single measure as the whole idea [7]. Dacre Pool and Sewell placed career development, experience, subject knowledge, generic skills, and emotional intelligence in one practical model, and they emphasised reflection on those elements [8]. Neither source offers a formula for a placement portal. Both support the decision to keep a profile that is more than a CGPA, and to tell a student which required skill is missing instead of returning only a rank.'),
  p('The skill-gap list in this system is deliberately narrow. It compares the student’s proficiency with the minimum the employer stored on that job. It does not estimate the labour market, and it does not generate a course syllabus. The advice sentence names the skill, the current proficiency, and the required level. That is a small instance of the reflection Dacre Pool and Sewell asked for, limited to the data the institution actually holds.'),

  h2('3.5 Web information systems and access control'),
  p('Sommerville and Pressman and Maxim describe the ordinary path from requirements to an implemented information system, including architectural design, validation, and the separation of concerns in a layered application [9], [10]. Fielding’s account of REST explains why an HTTP interface organised around resources is a reasonable way to expose profiles, jobs, and applications to a browser client [11]. Those sources justify the shape of the software. They do not, by themselves, justify the placement rules.'),
  p('On the security side, Saltzer and Schroeder’s principles, especially complete mediation and least privilege, still apply to a small web system [12]. A student token must not be enough to read the analytics route, and a recruiter token must not be enough to update another company’s candidate. Passwords in this project use the bcrypt scheme introduced by Provos and Mazières [13]. The session token follows the JSON Web Token format in RFC 7519 [14]. The OWASP Top Ten remains a useful checklist for broken access control, injection, and sensitive data exposure even when the deployment is local [15]. ISO/IEC 25010 supplies the quality vocabulary used later for functional suitability, usability, and reliability [16].'),

  h2('3.6 How this study uses the literature'),
  table(
    ['Source', 'What this study takes from it'],
    [
      ['Resnick and Varian [1]; Ricci et al. [3]', 'A recommendation is a decision aid and should be understandable.'],
      ['Adomavicius and Tuzhilin [2]; Burke [5]', 'Content and knowledge can be combined when rating history is thin.'],
      ['Koren et al. [4]', 'Latent-factor models need rating history; they are cited as out of scope.'],
      ['Malinowski et al. [6]', 'Person–job fit is not the same problem as recommending a film.'],
      ['Yorke [7]; Dacre Pool and Sewell [8]', 'Employability is broader than a score; a gap list supports reflection.'],
      ['Sommerville [9]; Pressman and Maxim [10]; Fielding [11]', 'Layered design and a resource-based HTTP API.'],
      ['Saltzer and Schroeder [12]; Provos and Mazières [13]; RFC 7519 [14]; OWASP [15]', 'Server-side checks, password hashing, and token authentication.'],
    ],
  ),
  caption('Table 3.1 Selected literature and its use in this study'),

  h2('3.7 Gap addressed by the project'),
  p('The literature already contains sophisticated job recommenders and a long line of work on explanation. What the synopsis asked for, and what this dissertation supplies, is smaller and more local: one institutional system in which the placement record, the eligibility rule, the weighted score, the skill-gap sentence, and the officer’s counts are the same application. The matching method is intentionally a weighted coverage model with a controlled skill vocabulary, so that “React” and “React.js” are not treated as different skills. That choice trades recall of free-text resumes for scores that can be audited.'),

  h2('3.8 Summary'),
  p('Published recommender research warns against an unexplained rank and against applying a rating model where ratings do not exist. Employability research supports a profile that includes skills, projects, and reflection. Software engineering and security literature support a layered web system with server-side authorisation. The implementation in the following chapters stays inside those constraints.'),

  h1('Chapter 4: Research Design and Methodology'),
  h2('4.1 Research design'),
  p('The work is a design-and-development study. The research questions are answered by building the system described in the approved synopsis and by checking its behaviour against that description. There is no survey of employers and no experiment that compares placement rates before and after adoption. The evaluation questions are whether the functions work, whether unauthorised roles are refused, whether the score matches the formula, and whether the interface makes the placement state visible.'),

  h2('4.2 Development method'),
  p('The build followed the sequence in the synopsis: requirements, design, implementation of the core modules, implementation of matching, and testing. Within that sequence the work was iterative. The database and the pure matching function were written first so that the formula could be tested without the interface. The API was then tested with an HTTP client against a real PostgreSQL instance. The React screens were added after the routes behaved correctly. Screenshots were taken only from the running interface.'),

  h2('4.3 Requirements analysis'),
  p('Users, workflows, and data were taken from the synopsis rather than invented for the report. The three roles are student, placement officer, and recruiter. The officer role also covers the administrator functions named in the synopsis, so there is not a fourth login. Requirements were written as observable behaviour: a student below the minimum CGPA receives a failed rule and cannot submit an application; a recruiter cannot post a job for another company; selecting a candidate creates a placement row.'),

  h2('4.4 System analysis'),
  p('Each placement activity was assigned an owner and a stored record. The student owns the profile. The officer owns drives and institutional analytics. The recruiter owns the company profile and the openings of that company, and shares stage updates with the officer. The application is the record that joins a student to a job and carries the stage. The interview and the placement hang off that application so that a selected student is not stored in a separate list that can disagree with the stage.'),

  h2('4.5 Architecture planning'),
  p('The architecture is a browser client, an HTTP API, and a relational database. The matching function is a pure module: it receives plain profile and job objects and returns eligibility, factors, and gaps. The API loads those objects from PostgreSQL and calls the same function the unit tests call. That split is what makes the Chapter 7 statement “the API score equals the formula” a test rather than a claim.'),

  h2('4.6 Interface approach'),
  p('The interface uses one shell with a navigation list that changes by role. Students see overview, profile, opportunities, and applications. Officers see overview, students and drives, openings, and applications. Recruiters see overview, company, openings, and candidates. Forms use labels rather than placeholder-only fields. The match panel repeats the factor name, the weight, the points earned, and a sentence that cites the underlying values. Colours are a paper background and a dark green navigation column so that the score and the eligibility word remain the focus.'),

  h2('4.7 Database approach'),
  p('PostgreSQL was chosen in the synopsis because the data are relational: a job has many skills, a student has many skills, and an application belongs to one student and one job. Skills are rows in a catalogue. Students and jobs refer to those rows. This prevents two free-text spellings of the same skill from becoming two match keys. Dates are stored as SQL dates. CGPA and package are numeric. Status values are constrained in the table definition.'),

  h2('4.8 Authentication approach'),
  p('Registration is open to students and recruiters. A recruiter must supply a company name, and the system creates the company in the same transaction as the user. Officer accounts are inserted by the seed script so that the public form cannot create an officer. The password is hashed with bcrypt. The token carries the user id, role, email, and name, expires after twelve hours, and is sent as a bearer token. The server reads the role from the verified token and checks it again before the handler runs.'),

  h2('4.9 Matching method'),
  p('The method is rule-based and weighted, as the synopsis required. Hard rules are evaluated first. The score is still calculated when a rule fails, but the result is marked ineligible and the client disables Apply. Required-skill points are the average of proficiency divided by 5, multiplied by 50. Preferred skills use the same average with a weight of 20. If the employer lists no skill of that kind, the full weight is awarded and the text says so. Academic fit is CGPA out of 10, multiplied by 15. Certification points and project points are the fraction of required skills that appear on a certification or a project, multiplied by 10 and 5. Each factor is rounded to one decimal place and the score is the sum of those displayed numbers.'),

  h2('4.10 Security method'),
  p('Threats considered were guessing a password, calling an officer route with a student token, changing another company’s data, submitting unexpected types, and uploading a file that is not a resume. The responses are hashing, server-side role checks, company checks on recruiter routes, schema validation, parameterised SQL, and a file-type and size limit. HTTPS is the correct transport for a public deployment and is not enabled on the local demonstration; that limit is stated again in Chapter 9.'),

  h2('4.11 Testing method'),
  p('Unit tests call the matching function with fixed profiles and a fixed “today” date so that deadlines do not depend on the clock. The integration test starts PostgreSQL 16, applies the schema, and drives the HTTP API: register, reject a bad password, refuse analytics to a student, refuse a recruiter who targets another company, block an ineligible application, accept an eligible one, reject a duplicate, allow an officer to shortlist, allow the owning recruiter to schedule an interview, record a selection, and read a placement count of one. Interface checks were manual, using the seeded accounts, and included a 390-pixel viewport measurement of scroll width against client width.'),

  h2('4.12 Evaluation parameters'),
  p('Functional suitability is judged by whether the routes and screens perform the functions in Table 2.1. Reliability of the score is judged by agreement between the pure function and the API. Access control is judged by the 401 and 403 responses in the integration test. Usability is judged by whether a signed-in user can see eligibility, the factor table, and the application stage without reading the database. These parameters follow the quality characteristics in ISO/IEC 25010 only as a vocabulary [16]. They are not a certified audit.'),

  h1('Chapter 5: System Analysis and Design'),
  h2('5.1 Overview'),
  p('This chapter records the design that the code implements. The diagrams are summaries of that design. They are not a second specification that the software only partly follows. Where a rule is easy to misread, the text states the rule in the same words the program uses.'),

  h2('5.2 Architecture'),
  p('Figure 5.1 shows the three browsers talking to one React client. The client calls the Express API. The API checks the token and the role, then reads and writes PostgreSQL. The arrow from the API to the database in the figure is the data path; the API both reads and writes. Matching is not a fourth deployed service. It is a function inside the API, which keeps the demonstration easy to start and keeps the score next to the data that produced it.'),
  ...figure('architecture.png', 620, 336, 'Figure 5.1 System architecture'),

  h2('5.3 Workflow'),
  p('The lifecycle in the synopsis has seven stages. Figure 5.2 names them as they appear in the application. A student completes a profile. An officer or recruiter publishes an opening, optionally under a drive. The system evaluates eligibility and the score. An eligible student applies. The officer or the owning recruiter shortlists, schedules an interview, and selects or rejects. Selection writes a placement. The officer overview aggregates those rows.'),
  ...figure('workflow.png', 620, 174, 'Figure 5.2 Placement lifecycle'),

  h2('5.4 Use cases'),
  p('Figure 5.3 groups the visible actions by actor. The student maintains the profile, reads the match, applies, and tracks the stage. The officer manages drives and jobs, updates stages, and reads analytics. The recruiter reviews candidates and updates stages for the recruiter’s jobs, and also publishes openings. The figure is a summary of actors and actions, not a formal UML diagram with include and extend relations.'),
  ...figure('usecase.png', 620, 363, 'Figure 5.3 Use-case summary'),

  h2('5.5 Data flow'),
  p('Figure 5.4 is the context view. Students, officers, and recruiters exchange profile data, openings, decisions, and summaries with one system. Figure 5.5 splits that system into profile maintenance, opening maintenance, matching, applications, and analytics. All of them use the same PostgreSQL store. Matching does not keep a second copy of the profile. It reads the current rows when a job or an application list is requested.'),
  ...figure('dfd0.png', 620, 310, 'Figure 5.4 Context diagram'),
  ...figure('dfd1.png', 620, 356, 'Figure 5.5 Level 1 data-flow diagram'),

  h2('5.6 Database design'),
  p('Figure 5.6 names the tables. A user has a role of student, officer, or recruiter. A student has one profile row, many skill rows, many projects, and many certifications. A skill row in the catalogue can appear on a student, on a project, on a certification, and on a job as either required or preferred. A company may be linked to one recruiter. A drive belongs to a company. A job belongs to a company and may belong to a drive. An application is unique for a pair of job and student. An interview, if any, belongs to one application. A placement, if the status is selected, also belongs to one application.'),
  p('Deleting a user cascades to the profile and to that student’s applications. Changing a status away from selected deletes the placement row, so the analytics count does not keep an offer after the stage has moved back. Numeric CGPA values are stored as NUMERIC so that 8.6 is not an artefact of binary floating point in the database; the scoring function still rounds the displayed factor to one decimal place.'),
  ...figure('erd.png', 620, 372, 'Figure 5.6 Principal entities'),

  h2('5.7 Authentication and authorisation design'),
  p('The token is signed with a server secret and checked on every protected route. Students may read and write only their profile and may read jobs and their own applications. Officers may read all students and all applications and may create companies, drives, skills, and jobs. Recruiters may update only the company whose recruiter user is themselves, may create jobs only for that company, and may change an application only when the job’s company points at them. A recruiter may open a student profile only if that student has applied to one of the recruiter’s jobs. These checks are in the route handlers, not only in the React router.'),

  h2('5.8 Matching design'),
  p('Figure 5.7 shows the pipeline. The profile and the job enter an eligibility gate. Failed rules are returned as sentences. The five factors are computed whether or not the student is eligible, so the screen can show an indicative score beside the reason the application is blocked. The skill-gap list uses a different threshold from the score. The score gives partial credit for any proficiency from 0 to 5. The gap list includes a required skill only when proficiency is below the minimum stored on that job, which defaults to 3.'),
  ...figure('matching.png', 620, 346, 'Figure 5.7 Explainable matching pipeline'),
  table(
    ['Factor', 'Weight', 'Rule'],
    [
      ['Required skills', '50', 'Average of proficiency/5 across required skills. Full 50 if none are listed.'],
      ['Preferred skills', '20', 'Average of proficiency/5 across preferred skills. Full 20 if none are listed.'],
      ['Academic fit', '15', 'CGPA out of 10, multiplied by 15. Zero if CGPA is missing.'],
      ['Certifications', '10', 'Fraction of required skills named on a certification, multiplied by 10.'],
      ['Project evidence', '5', 'Fraction of required skills named on a project, multiplied by 5.'],
    ],
  ),
  caption('Table 5.1 Match factors and weights'),
  p('Table 5.2 is the example locked in the unit test, using a fixed date of 9 December 2026. The student is an MCA student with CGPA 8.0 and graduation year 2026, proficiency 5 in React and 4 in TypeScript, a project that uses React, and a certification in TypeScript. The job requires MCA, CGPA 7, batch 2026, React, TypeScript, and PostgreSQL, and prefers Docker. Required-skill points are (5 + 4 + 0) / (5 × 3) × 50 = 30. Docker is absent, so preferred points are 0. Academic fit is 8 / 10 × 15 = 12. One of three required skills is certified, so certification points are 3.3. One of three appears on a project, so project points are 1.7. The score is 47. The only gap is PostgreSQL, which is missing. The test expects exactly these numbers.'),
  table(
    ['Factor', 'Earned'],
    [
      ['Required skills', '30'],
      ['Preferred skills', '0'],
      ['Academic fit', '12'],
      ['Certifications', '3.3'],
      ['Project evidence', '1.7'],
      ['Score', '47'],
    ],
  ),
  caption('Table 5.2 Worked example that the unit test checks'),
  p('A second test lowers CGPA to 6.4 and changes the programme to BCA. Eligibility fails for both reasons, and the score is still returned. A third test checks that gaps are ordered by how far they sit below the threshold. A fourth test checks that a job with no skill rules awards the full skill, certification, and project weights, so an unconstrained factor is not treated as a failure. A fifth test rejects a closed opening and a deadline of 1 December 2026 when “today” is 9 December 2026.'),

  h2('5.9 Skill-gap text'),
  p('If the student has no row for a required skill, the status is “missing” and the advice says to add the skill and raise it to at least the required proficiency out of 5. If the skill is present but below the threshold, the status is “below threshold” and the advice quotes both numbers. Preferred skills do not create gaps. They affect only the preferred-skill factor. This split is intentional: the institution’s minimum proficiency is a counselling message, while partial proficiency still earns points.'),

  h2('5.10 Security design'),
  p('The database constraints reject an unknown role and an unknown application status. Unique constraints reject a second account with the same email and a second application by the same student to the same job. The API turns the duplicate-application error into HTTP 409. A missing or invalid token is HTTP 401. A valid token with the wrong role is HTTP 403. Resume files are stored under a generated name in an upload directory, and the download route does not accept a client-supplied path.'),

  h2('5.11 Analytics design'),
  p('The officer route counts students, companies, open jobs, applications, and placement rows. The placement rate is the number of placement rows divided by the number of registered students, rounded to one decimal percentage point. On the seeded data that is 1 / 5 = 20. A student counts as eligible for the dashboard when at least one open job returns eligible. Skill demand counts distinct jobs that list a skill as required and shows the top eight names. Company and role tables count applications and selections. These definitions are the ones the screen uses. They are counts of stored rows, not estimates.'),

  h1('Chapter 6: System Implementation'),
  h2('6.1 Development environment'),
  p('The application was written on Windows with Node.js 20.19.5. The repository is a workspace with a client package and a server package. The client development server proxies /api to the API on port 4000. The API listens on port 4000. When DATABASE_URL is unset, the server starts PostgreSQL 16.16 from the embedded-postgres package, using port 5433 and the data directory under the server folder. When Docker is available, docker-compose.yml starts the official PostgreSQL 16 image on port 5432 and DATABASE_URL points at it. Both paths run the same schema file.'),

  h2('6.2 Technology stack'),
  table(
    ['Layer', 'Choice', 'Reason'],
    [
      ['Client', 'React, TypeScript, Vite, Tailwind CSS', 'Component screens and a typed API client, as in the synopsis.'],
      ['Server', 'Node.js, Express, TypeScript', 'A small resource API with shared types and schema checks.'],
      ['Database', 'PostgreSQL 16', 'Relational placement data and constraints.'],
      ['Auth', 'bcrypt and JWT', 'Hashed passwords and stateless role checks.'],
      ['Validation', 'Zod', 'Reject bad bodies before SQL runs.'],
      ['Tests', 'Vitest and Supertest', 'Formula tests and HTTP tests against PostgreSQL.'],
    ],
  ),
  caption('Table 6.1 Technology stack'),

  h2('6.3 Project structure'),
  p('The client source is organised into an API helper, an authentication context, shared types, layout and match components, and pages for sign-in, registration, the overview, the profile, openings, one opening, applications, and the officer or recruiter directory. The server source contains the schema SQL, the database bootstrap, the matching function, the loaders that turn rows into match inputs, the Express application, the seed script, and the report script. Tests live beside the server and are not part of the runtime bundle.'),

  h2('6.4 Client'),
  p('The sign-in page identifies the project and offers a disclosure labelled “Demonstration accounts” so that a viva can start without a separate password sheet. After sign-in the shell shows the person’s name and role. The student overview computes a simple profile completeness percentage from six checks: programme, CGPA, summary, at least three skills, at least one project, and a preferred role. It also lists the three highest eligible scores. The opening page shows the role text, the rules, the factor table, the gap list, and Apply only when the match is eligible. Officers and recruiters get a form on the openings page that posts required and preferred skills with a default minimum proficiency of 3.'),

  h2('6.5 Server'),
  p('The Express application registers the routes in one module so that the authorisation rule for each resource sits next to the SQL. Handlers are wrapped so that a thrown HTTP error becomes a JSON body with the right status. Unexpected errors become HTTP 500 and are logged without printing the request body, which avoids writing passwords into the console. JSON bodies are limited to 1 MB. Resume uploads are limited to 2 MB and to the extensions pdf, doc, and docx.'),

  h2('6.6 Accounts'),
  p('Registration lower-cases the email, hashes the password, and inserts the user. For a student it also inserts an empty profile row so that later updates do not have to create the row. For a recruiter it inserts the company in the same transaction. A duplicate email returns HTTP 409. Login compares the password with bcrypt and returns the token and the public user. The officer used in the demonstration is Farah Qureshi, officer@spcms.test. That account is created only by the seed.'),

  h2('6.7 Profile, openings, and applications'),
  p('Saving a profile replaces the academic and preference columns. Saving skills replaces the student’s skill set inside a transaction. Projects and certifications are inserted and deleted as separate rows, and project skills refer to the catalogue. Creating a job checks that a recruiter owns the company and that any chosen drive belongs to that company. Required and preferred lists may not contain the same skill. Applying loads the student and the job, runs the match, and inserts the application only when eligible. A unique violation becomes the message that the student has already applied.'),
  p('A stage update by an officer or the owning recruiter writes the status and, when the status is selected, inserts or updates the placement, including an optional package in lakhs per annum and a joining status of offered or joined. Any other status deletes the placement. Scheduling an interview upserts the interview row and sets the application to interview scheduled unless it is already selected.'),

  h2('6.8 Matching and analytics implementation'),
  p('The file server/src/matching/score.ts exports the weights and evaluateMatch. It has no database import. Loaders in the neighbouring module assemble student and job inputs with parameterised queries. The job list for a student evaluates every visible job in memory after two queries, rather than once per row. The analytics route reuses evaluateMatch so that “eligible students” means the same thing as the Apply button. GET /api/matching/model returns the weights to the client, although the labels are also fixed in the server response for each factor.'),

  h2('6.9 Demonstration data'),
  p('The seed builds a catalogue of twenty skills, two companies, two drives, four jobs, and five students. NovaTech Solutions is linked to Rina Kapoor. Helix Analytics is linked to Arjun Mehta. The students are Aisha Khan, Rahul Verma, Meera Iyer, Imran Qureshi, and Neha Singh, all in the MCA batch of 2026. Aisha has applied to Frontend Engineer. Rahul is shortlisted for Backend Engineer. Meera has an online interview for Data Analyst on 18 December 2026. Imran has applied to Junior Web Developer. Neha is selected for Backend Engineer with an offered package of 8.5 LPA. Passwords for the demonstration are Officer@123, Recruiter@123, and Student@123. They are appropriate for a local viva and are not a production policy.'),

  h1('Chapter 7: Testing and Results'),
  h2('7.1 Introduction'),
  p('This chapter reports what was run, on which database, and what the screens showed. A result is included only if the test runner or the running interface produced it. The automated run was on 9 December 2026.'),

  h2('7.2 Environment'),
  p('The automated tests started their own PostgreSQL 16.16 instance on port 55432 with a temporary data directory. The server log recorded “starting PostgreSQL 16.16, compiled by Visual C++ build 1944, 64-bit”. The health route returned that version string. The interface screenshots were taken against the seeded database, also PostgreSQL 16.16, with the API on port 4000 and the Vite client on port 5173. The browser used for the screenshots was the Cursor IDE browser.'),

  h2('7.3 Automated results'),
  p('Vitest reported 2 files and 6 tests passed. The five unit tests are the cases in Section 5.8. The sixth test is the HTTP scenario. It registered a student, rejected a wrong password with HTTP 401, rejected a student call to analytics with HTTP 403, rejected a recruiter who tried to create a job for another company with HTTP 403, rejected an application at CGPA 6.5 against a minimum of 7 with HTTP 403, then raised the profile to CGPA 8 with React at proficiency 5, a project, and a certification. The job detail score equalled evaluateMatch. For that particular job the five factors were 50, 20, 12, 10, and 5, and the score was 97. A second application returned HTTP 409. A different recruiter was forbidden from shortlisting. The officer shortlisted, the owning recruiter scheduled an interview, and the officer selected the student with a package of 7.5 LPA. Analytics then reported one placement.'),
  table(
    ['Check', 'Result'],
    [
      ['Unit tests of evaluateMatch', '5 passed'],
      ['HTTP integration test', '1 passed'],
      ['Wrong password', 'HTTP 401'],
      ['Student reading analytics', 'HTTP 403'],
      ['Recruiter writing another company', 'HTTP 403'],
      ['Ineligible application', 'HTTP 403'],
      ['Duplicate application', 'HTTP 409'],
      ['API score versus formula, React example', '97, factors 50 + 20 + 12 + 10 + 5'],
      ['Placement count after selection', '1'],
    ],
  ),
  caption('Table 7.1 Automated test results, 9 December 2026'),

  h2('7.4 Seeded matches'),
  p('After seeding, a report script evaluated every student against every opening with the same function, using 9 December 2026 as the date. Table 7.2 quotes the rows that the interface later showed. Aisha Khan is eligible for Frontend Engineer with a score of 74.9: required skills 45, preferred skills 12, academic fit 12.9, certifications 2.5, and project evidence 2.5. Imran Qureshi is not eligible for that opening because CGPA 6.2 is below 7. His indicative score is 15.6, and the gaps include missing CSS, React, and TypeScript, plus HTML at 2, which is below the required 3. He is eligible for Junior Web Developer with a score of 49.8. Neha Singh’s match to Backend Engineer is 86, and her application is the selected row with 8.5 LPA.'),
  table(
    ['Student', 'Opening', 'Eligible', 'Score'],
    [
      ['Aisha Khan', 'Frontend Engineer, NovaTech', 'Yes', '74.9'],
      ['Aisha Khan', 'Junior Web Developer, NovaTech', 'Yes', '77.9'],
      ['Imran Qureshi', 'Frontend Engineer, NovaTech', 'No, CGPA 6.2 < 7', '15.6'],
      ['Imran Qureshi', 'Junior Web Developer, NovaTech', 'Yes', '49.8'],
      ['Meera Iyer', 'Data Analyst, Helix', 'Yes', '79.2'],
      ['Rahul Verma', 'Backend Engineer, NovaTech', 'Yes', '64.1'],
      ['Neha Singh', 'Backend Engineer, NovaTech', 'Yes', '86'],
    ],
  ),
  caption('Table 7.2 Selected seeded matches'),

  h2('7.5 Officer figures'),
  p('The analytics route on the seeded database returned the values in Table 7.3. All five students have a programme and a CGPA, and each is eligible for at least one open job, including Imran, who meets the junior opening. There are five applications and one placement, so the placement rate is 20 percent. Stages are two applied, one shortlisted, one interview scheduled, and one selected. NovaTech has four applications and one selection. Helix has one application and no selection.'),
  table(
    ['Measure', 'Value'],
    [
      ['Students', '5'],
      ['Students with programme and CGPA', '5'],
      ['Students eligible for at least one open job', '5'],
      ['Open jobs', '4'],
      ['Companies', '2'],
      ['Applications', '5'],
      ['Placements', '1'],
      ['Placement rate', '20%'],
    ],
  ),
  caption('Table 7.3 Officer analytics on the seeded database'),

  h2('7.6 Interface evidence'),
  p('The following figures are screenshots of the running client after sign-in. They are not mock-ups. Figure 7.1 is the sign-in screen. Figure 7.2 is Aisha Khan’s overview, with profile completeness at 100 percent, one application, four eligible openings, and the scores 77.9, 74.9, and 12.9. Figure 7.3 is the opportunity list. Figure 7.4 is the Frontend Engineer match for Aisha, including the factor table that sums to 74.9. Figure 7.5 is her profile. Figure 7.6 is her application, still at Applied. Figure 7.7 is the same opening for Imran Qureshi: the button reads “Application closed until you are eligible”, the panel says not eligible, and the failed rule cites CGPA 6.2. Figure 7.8 is Farah Qureshi’s officer overview with the counts from Table 7.3. Figure 7.9 shows Neha Singh’s selected application, the 8.5 LPA package, and the stage and interview controls.'),
  ...figure('login-desktop.png', 620, 360, 'Figure 7.1 Sign-in screen'),
  ...figure('student-dashboard.png', 620, 400, 'Figure 7.2 Student overview for Aisha Khan'),
  ...figure('student-jobs.png', 620, 430, 'Figure 7.3 Opportunity list with match scores'),
  ...figure('job-match.png', 560, 430, 'Figure 7.4 Explainable match for an eligible student'),
  ...figure('student-profile.png', 560, 430, 'Figure 7.5 Student career profile'),
  ...figure('student-applications.png', 620, 400, 'Figure 7.6 Student application record'),
  ...figure('ineligible-match.png', 560, 430, 'Figure 7.7 Ineligible match and blocked application'),
  ...figure('officer-dashboard.png', 560, 430, 'Figure 7.8 Officer placement overview'),
  ...figure('officer-applications.png', 560, 430, 'Figure 7.9 Officer application and interview controls'),

  h2('7.7 Narrow viewport'),
  p('The browser viewport was set to a width of 390 pixels and a height of 844 pixels, which is a common phone size. Figure 7.10 shows the officer openings page in that width. The side column becomes a horizontal navigation bar and the job cards stack. A script in the page reported innerWidth 390, scrollWidth 390, and clientWidth 390, so the document did not overflow horizontally at that width. This was one viewport, not a full matrix of devices.'),
  ...figure('mobile-openings.png', 420, 520, 'Figure 7.10 Openings on a 390-pixel-wide viewport'),

  h2('7.8 Discussion'),
  p('The tests support three claims. The score on the API is the score of the published function, including the worked example of 47 and the React example of 97. Roles are enforced for the cases that were called: student analytics, cross-company job creation, and cross-company stage updates. The seeded interface shows the same numbers the report script printed, including 74.9, 15.6, 86, and a placement rate of 20 percent. The tests do not show how the system behaves with hundreds of concurrent users, and they do not include a scored usability study with outside participants. Those limits are stated in Chapter 9 rather than folded into the pass count.'),

  h1('Chapter 8: Summary and Conclusions'),
  h2('8.1 Summary'),
  p('This dissertation designed and built a web system for campus placement. Students hold one career profile. Officers and recruiters publish openings with explicit rules. Applications move through named stages, and a selection is stored as a placement. A weighted function explains the comparison between a profile and a job, and a gap list names required skills below the employer’s threshold. The officer page counts the same rows the operational screens edit.'),

  h2('8.2 Objectives'),
  table(
    ['Objective', 'Evidence'],
    [
      ['Central web system', 'React client, Express API, and PostgreSQL 16 running together.'],
      ['Three roles', 'Separate navigation and HTTP 403 on cross-role calls.'],
      ['Structured profile', 'Profile screen and tables for skills, projects, and certifications.'],
      ['Openings and rules', 'Job form and job rows with programme, CGPA, batch, and skills.'],
      ['Stages and placements', 'Seeded stages and a placement of 8.5 LPA; API test created one placement.'],
      ['Explainable score', 'Factor table; unit test score 47; Aisha’s screen score 74.9.'],
      ['Skill gaps', 'Imran’s Frontend Engineer screen lists missing and below-threshold skills.'],
      ['Dashboard', 'Officer overview: 5 students, 5 applications, 1 placement, 20%.'],
      ['Evaluation', '6 automated tests passed; screenshots taken from the running system.'],
    ],
  ),
  caption('Table 8.1 Objectives and the evidence that they were met'),

  h2('8.3 Findings'),
  p('A visible score changes the kind of mistake a student can make. Aisha can see that Frontend Engineer is a stronger skill match than Backend Engineer, where her score is 12.9 because the required skills are absent, even though she is still eligible on programme, CGPA, and batch. Imran can see that Frontend Engineer is blocked by CGPA before skill advice becomes an application. The officer can see that one of five students has a placement record without exporting a spreadsheet. These are findings about the behaviour of this system, not findings about placement outcomes in a live campus season.'),

  h2('8.4 Contribution'),
  p('The contribution claimed in the synopsis was the joining of placement-process records with a lightweight, explainable comparison. The implemented system does that. From a software-engineering point of view it also shows a practical relational model for students, companies, jobs, skills, applications, interviews, and placements, and a match function that can be tested without the interface. It does not contribute a new recommendation algorithm. The weights are a design choice, documented and tested, not a learned optimum.'),

  h2('8.5 Practical use'),
  p('A placement cell can use the seeded build to demonstrate the lifecycle in a viva, and can replace the seed with its own companies and students for a pilot. The demonstration passwords and the account hint on the sign-in page should be removed before any deployment that holds real student data. The Docker Compose file is the intended way to run PostgreSQL where Docker is available.'),

  h2('8.6 Conclusion'),
  p('The research questions asked how a web system can hold the placement lifecycle, how a profile can be compared with a job in an explainable way, how skill gaps can be shown, how roles and central records help traceability, and how far the system is correct and usable within the study’s limits. The application answers the first four by implementation: one database, five weighted factors, gap sentences tied to required skills, and server-side roles. The fifth is answered only inside the tests and the interface review reported here. Within that boundary, the system meets the synopsis.'),

  h1('Chapter 9: Limitations and Future Work'),
  h2('9.1 Limits of the matching data'),
  p('The score depends on the completeness of the profile and the honesty of the skill list. A student can record a proficiency of 5 without evidence beyond a project tag or a certification name. The system does not verify those claims. The weights do not represent every factor a recruiter uses, such as an interview impression, a written test, or a preference for a city. Preferred locations are stored and shown; they are not part of the score.'),

  h2('9.2 Limits of the evaluation'),
  p('The automated suite is six tests, not a full regression of every screen control. The interface review used the developer’s browser and the seeded accounts. There was no timed usability study and no count of how many clicks an officer needs in a real drive. External hiring decisions remain outside the system, and the project does not claim that using the score increases placement rates.'),

  h2('9.3 Technical limits'),
  p('The local demonstration does not terminate TLS. A public host should serve the client and the API over HTTPS. The sign-in page lists demonstration passwords, which is acceptable only for the examination build. The placement rate divides placement rows by students, so two offers for one student would count twice; the seed does not contain that case. Resume parsing, calendar invitations, and a native mobile application were excluded by the synopsis and were not built. Docker was not available on the development machine, so the executed tests used the bundled PostgreSQL 16.16 binary rather than the Compose service. The schema is the same.'),

  h2('9.4 Future work'),
  p('The synopsis already lists sensible extensions: a recommendation model trained on a larger and responsibly prepared history, resume parsing, learning suggestions, interview preparation material, notifications, calendar integration, employer feedback, alumni mentoring, a progressive web application with a richer offline story, and links to external job or course platforms. Any learned model should keep an explanation beside the prediction, because the present system’s main academic point is that the student can see the arithmetic. A pilot with a real placement cell would also need consent for student data, removal of the demonstration passwords, and HTTPS.'),

  h1('References'),
  p('[1] P. Resnick and H. R. Varian, “Recommender systems,” Communications of the ACM, vol. 40, no. 3, pp. 56–58, 1997, doi: 10.1145/245108.245121.'),
  p('[2] G. Adomavicius and A. Tuzhilin, “Toward the next generation of recommender systems: A survey of the state-of-the-art and possible extensions,” IEEE Transactions on Knowledge and Data Engineering, vol. 17, no. 6, pp. 734–749, 2005, doi: 10.1109/TKDE.2005.99.'),
  p('[3] F. Ricci, L. Rokach, and B. Shapira, Eds., Recommender Systems Handbook, 3rd ed. Cham: Springer, 2022, doi: 10.1007/978-1-0716-2197-4.'),
  p('[4] Y. Koren, R. Bell, and C. Volinsky, “Matrix factorization techniques for recommender systems,” Computer, vol. 42, no. 8, pp. 30–37, 2009, doi: 10.1109/MC.2009.263.'),
  p('[5] R. Burke, “Hybrid recommender systems: Survey and experiments,” User Modeling and User-Adapted Interaction, vol. 12, no. 4, pp. 331–370, 2002, doi: 10.1023/A:1021240730564.'),
  p('[6] J. Malinowski, T. Keim, O. Wendt, and T. Weitzel, “Matching people and jobs: A bilateral recommendation approach,” in Proc. 39th Hawaii Int. Conf. System Sciences (HICSS), 2006, doi: 10.1109/HICSS.2006.266.'),
  p('[7] M. Yorke, Employability in Higher Education: What It Is – What It Is Not. York: Higher Education Academy, 2006.'),
  p('[8] L. Dacre Pool and P. Sewell, “The key to employability: Developing a practical model of graduate employability,” Education + Training, vol. 49, no. 4, pp. 277–289, 2007, doi: 10.1108/00400910710754435.'),
  p('[9] I. Sommerville, Software Engineering, 10th ed. Harlow: Pearson, 2016.'),
  p('[10] R. S. Pressman and B. R. Maxim, Software Engineering: A Practitioner’s Approach, 9th ed. New York: McGraw-Hill, 2020.'),
  p('[11] R. T. Fielding, “Architectural styles and the design of network-based software architectures,” Ph.D. dissertation, Univ. of California, Irvine, CA, USA, 2000.'),
  p('[12] J. H. Saltzer and M. D. Schroeder, “The protection of information in computer systems,” Proceedings of the IEEE, vol. 63, no. 9, pp. 1278–1308, 1975, doi: 10.1109/PROC.1975.9939.'),
  p('[13] N. Provos and D. Mazières, “A future-adaptable password scheme,” in Proc. USENIX Annu. Tech. Conf., 1999, pp. 81–91.'),
  p('[14] M. Jones, J. Bradley, and N. Sakimura, “JSON Web Token (JWT),” RFC 7519, May 2015.'),
  p('[15] OWASP Foundation, “OWASP Top Ten,” 2021. [Online]. Available: https://owasp.org/www-project-top-ten/'),
  p('[16] Systems and software engineering — Systems and software Quality Requirements and Evaluation (SQuaRE) — System and software quality models, ISO/IEC 25010:2011.'),
  p('[17] PostgreSQL Global Development Group, “PostgreSQL 16 Documentation.” [Online]. Available: https://www.postgresql.org/docs/16/'),
  p('[18] OpenJS Foundation, “Node.js documentation.” [Online]. Available: https://nodejs.org/docs/latest-v20.x/api/'),
  p('[19] Meta Platforms, Inc., “React documentation.” [Online]. Available: https://react.dev/'),
  p('[20] Microsoft, “TypeScript documentation.” [Online]. Available: https://www.typescriptlang.org/docs/'),
  p('[21] OpenJS Foundation, “Express routing.” [Online]. Available: https://expressjs.com/en/guide/routing.html'),
  p('[22] Tailwind Labs, “Tailwind CSS documentation.” [Online]. Available: https://tailwindcss.com/docs'),

  h1('Appendix A: Screenshot Notes'),
  p('The interface figures in Chapter 7 were captured on 9 December 2026 from the seeded system. Figure 7.4 continues below the visible crop in the full-page capture; the on-screen factor rows include certifications at 2.5 and project evidence at 2.5, which sum with 45, 12, and 12.9 to 74.9. Figure 7.7 likewise continues into the skill-gap list for CSS, React, TypeScript, and HTML. The files are stored with the project figures used to build this document.'),

  h1('Appendix B: HTTP Routes'),
  p('All routes except health, the matching-model description, register, and login require a bearer token. Role limits are those enforced by the handlers.'),
  table(
    ['Method and path', 'Who may call it'],
    [
      ['POST /api/auth/register', 'Public. Student or recruiter only.'],
      ['POST /api/auth/login', 'Public.'],
      ['GET /api/auth/me', 'Any signed-in user.'],
      ['GET /api/health', 'Public. Returns the PostgreSQL version.'],
      ['GET /api/matching/model', 'Public. Returns the five weights.'],
      ['GET /api/skills', 'Any signed-in user.'],
      ['POST /api/skills', 'Officer.'],
      ['GET, PUT /api/me/profile', 'Student.'],
      ['PUT /api/me/skills', 'Student.'],
      ['POST, DELETE /api/me/projects/:id', 'Student.'],
      ['POST, DELETE /api/me/certifications/:id', 'Student.'],
      ['POST, GET /api/me/resume', 'Student.'],
      ['GET /api/students', 'Officer.'],
      ['GET /api/students/:id', 'Officer; the student; or a recruiter with an application.'],
      ['GET, POST /api/companies and PUT /api/companies/:id', 'Officer, or the owning recruiter for updates.'],
      ['GET, POST /api/drives', 'Officer creates. Officer and recruiter read.'],
      ['GET, POST /api/jobs and GET, PUT /api/jobs/:id', 'Signed-in users read within role. Officer and owning recruiter write.'],
      ['GET, POST /api/applications', 'Students apply. Each role sees only allowed rows.'],
      ['PATCH /api/applications/:id', 'Officer or owning recruiter.'],
      ['POST /api/applications/:id/interview', 'Officer or owning recruiter.'],
      ['GET /api/analytics', 'Officer.'],
    ],
  ),
  caption('Table B.1 HTTP routes'),

  h1('Appendix C: Database Tables'),
  p('The schema file is server/src/sql/schema.sql. The tables are users, student_profiles, skills, student_skills, projects, project_skills, certifications, companies, placement_drives, jobs, job_skills, applications, interviews, and placements. Application status is constrained to applied, shortlisted, interview_scheduled, selected, and rejected. Job-skill kind is constrained to required or preferred. Proficiency and minimum proficiency are constrained to the integers 1 through 5. A placement joining status is offered or joined.'),

  h1('Appendix D: Setup'),
  p('Install Node.js 20. From the smart-placement folder run npm install. To use Docker, start docker compose up -d, copy .env.example to .env, and set DATABASE_URL to postgresql://postgres:postgres@127.0.0.1:5432/placement. To use the bundled PostgreSQL 16 instance, leave DATABASE_URL unset. Run npm run seed, then npm run dev. Open http://localhost:5173. Do not run the seed while the API is using the same data directory. Demonstration accounts are officer@spcms.test / Officer@123, rina@novatech.test / Recruiter@123, and aisha@spcms.test / Student@123. The other students use Student@123. Tests are run with npm test and do not use the seeded data directory.'),

  h1('Appendix E: Scoring Constants'),
  p('The weights below are the constants exported by server/src/matching/score.ts. They are the weights in Table 5.1. The function evaluateMatch in the same file implements the rounding and the gap rules described in Chapter 5. The unit tests import that function directly.'),
  p('requiredSkills: 50; preferredSkills: 20; academicFit: 15; certifications: 10; projectEvidence: 5. Proficiency is divided by 5. Displayed factors are rounded to one decimal place before they are added.'),

  h1('Appendix F: Access-Control Cases Executed'),
  p('The integration test recorded the following denials and acceptances. A wrong password did not return a token. A student token did not read analytics. A recruiter token did not create a job on a company owned by someone else. A student below the CGPA minimum did not create an application. The same student, after the profile was corrected, did create one application and could not create a second. A recruiter from a different company did not change the stage. The officer and the owning recruiter did. These cases are the ones behind Table 7.1.'),
]

const styles = {
  default: {
    document: {
      styles: [
        {
          id: 'Normal',
          run: { font, size: 24 },
          paragraph: { spacing: { line: 360, after: 160 } },
        },
      ],
    },
  },
  paragraphStyles: [
    {
      id: 'Heading1',
      name: 'Heading 1',
      basedOn: 'Normal',
      next: 'Normal',
      quickStyle: true,
      run: { font, size: 32, bold: true },
      paragraph: { spacing: { before: 240, after: 200 }, outlineLevel: 0 },
    },
    {
      id: 'Heading2',
      name: 'Heading 2',
      basedOn: 'Normal',
      next: 'Normal',
      quickStyle: true,
      run: { font, size: 28, bold: true },
      paragraph: { spacing: { before: 240, after: 120 }, outlineLevel: 1 },
    },
    {
      id: 'Heading3',
      name: 'Heading 3',
      basedOn: 'Normal',
      next: 'Normal',
      quickStyle: true,
      run: { font, size: 24, bold: true },
      paragraph: { spacing: { before: 200, after: 80 }, outlineLevel: 2 },
    },
  ],
}

const doc = new Document({
  styles,
  features: { updateFields: true },
  sections: [
    {
      properties: { page: { ...page, pageNumbers: { start: 1, formatType: NumberFormat.LOWER_ROMAN } } },
      footers: { default: footer() },
      children: front,
    },
    {
      properties: { page: { ...page, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } } },
      footers: { default: footer() },
      children: chapters,
    },
  ],
})

const buffer = await Packer.toBuffer(doc)
fs.writeFileSync(outFile, buffer)
console.log(`Wrote ${outFile} (${buffer.length} bytes)`)
