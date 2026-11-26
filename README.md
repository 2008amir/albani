# Albani Campus Compass

# MASTER DEVELOPMENT INSTRUCTION — ALBANI KATSINA SCHOOL MANAGEMENT SYSTEM

## 1. YOUR ROLE AND PRIMARY OBJECTIVE

Act as a senior full-stack software architect, UI/UX designer, database engineer, security engineer and QA engineer.

Build a complete, production-ready School Management System for **Albani Katsina**.

This is NOT a prototype, UI concept, demo, mockup or static frontend.

I require a fully operational application in which every feature described in this specification is connected to its real backend functionality.

### Absolute development rules

1. Never use mock data, fake records, hardcoded statistics, simulated transactions or demonstration accounts as substitutes for real functionality.
2. Never create buttons that do nothing.
3. Never create forms that only display success messages without saving data.
4. Never use localStorage as the primary database.
5. Never use frontend-only authentication or role checks.
6. Every create, read, update and delete operation must connect to the persistent database.
7. All dashboards, statistics, charts, filters, search results and reports must derive from actual database records.
8. Every uploaded file must be stored in persistent cloud storage.
9. All sensitive operations must be validated and authorized on the server.
10. All four portals must operate independently according to their assigned permissions.
11. Every action must provide appropriate loading, success, validation and error feedback.
12. All changes must persist after refreshing the browser, logging out or accessing the application from another device.
13. Never silently replace a requested feature with a simplified alternative.
14. Never mark an unfinished feature as completed.
15. If an external service requires configuration, implement the integration and clearly identify the exact missing configuration. Do not pretend it is working.

**The final application must be a genuinely usable school management platform, not an impressive-looking collection of nonfunctional screens.**

---

# 2. SCHOOL IDENTITY AND BRANDING

Official English name:

**Albani Katsina**

Official Arabic name:

**مدرسة محمد ناصر الدين الألباني الإسلامية وتحفيظ القرآن**

The Arabic name must be displayed correctly using a suitable Arabic font, proper right-to-left direction and appropriate typography.

Use the Arabic identity in appropriate locations, especially:

- Public homepage.
- Website header.
- School identity section.
- Login page.
- Footer.
- Official documents and student result sheets.

## Design direction

The entire platform must have an institutional, professional and elegant appearance.

Avoid generic AI-generated website aesthetics.

Do not use excessive gradients, unnecessary glass effects, oversized rounded cards, random illustrations or decorative elements that make the system look like an AI-generated dashboard.

Design requirements:

- Professional educational institutional identity.
- Elegant typography.
- Proper visual hierarchy.
- Consistent spacing and alignment.
- High-quality photography.
- Carefully designed tables and data grids.
- Beautiful charts and statistical displays.
- Consistent icons.
- Subtle animations.
- Responsive layouts.
- Professional desktop and mobile experiences.
- Accessible colours and readable contrast.

The design should resemble a professionally developed educational institution management platform.

The public website and private application must share the same school identity while maintaining their own appropriate layouts.

---

# 3. SYSTEM ARCHITECTURE

Build two interconnected applications.

## A. Public website

Accessible to everyone without authentication.

Suggested route:

`/`

## B. Private school management application

Accessible through authentication.

Suggested route:

`/app`

### Four authenticated user roles

1. Admin
2. Headmaster
3. Teacher
4. Student

Use role-based access control (RBAC) enforced on both the frontend and backend.

### Recommended technical architecture

Use the existing Lovable-supported stack and connect it properly to Supabase.

- Frontend: React, TypeScript and Tailwind CSS.
- Database: Supabase PostgreSQL.
- Authentication: Supabase Auth.
- File storage: Supabase Storage.
- Server-side operations: Supabase Edge Functions where appropriate.
- Database security: PostgreSQL Row Level Security.
- Charts: A real charting library connected to database queries.
- Rich text: Integrate the specified repository editor.
- Notifications: A persistent notification system.
- Validation: Shared frontend and backend validation.

Create proper database migrations, relationships, indexes, constraints and policies.

Do not put service-role keys or other privileged secrets in frontend code.

## Database requirements

Create properly related tables for:

- Profiles
- Roles
- Teachers
- Students
- Academic years
- Classes
- Departments
- Subjects
- Teacher assignments
- Student enrollments
- Results
- Result items
- Exams
- School fee configurations
- Fee payments
- Registration payments
- Payment verification
- Payment account details
- News
- News content
- Programmes
- Staff directory
- Gallery
- Contacts
- Suggestions
- Notifications
- Audit logs

Use foreign keys and appropriate constraints.

Create timestamps for important records, including creation, modification, submission, approval and publication dates.

Use database transactions for operations that must succeed or fail together.

---

# 4. AUTHENTICATION AND ACCOUNT MANAGEMENT

Create separate login experiences for the four user categories.

## Admin

- Admin accounts must be provisioned securely.
- Admin can create and manage other accounts.
- Only authorized administrators can assign administrative privileges.

## Headmaster

- Headmaster accounts are created by Admin.
- Headmaster logs in using assigned credentials.
- No public registration.

## Teachers

- Teachers are created by Admin or Headmaster.
- The system automatically creates their authentication credentials.
- Teachers must not need to register themselves.
- Each teacher has an assigned username, email and password.
- Support secure password reset.
- Never store plaintext passwords.

## Students

- Students do not create accounts through public sign-up.
- Accounts are created when their registration is completed by Admin or Headmaster.
- Their registration number is their login identifier.
- Their initial password is `General002`.
- The password must be securely hashed by the authentication provider.
- Require a password change at the first login.
- Students must not be able to access another student's information.

## Authentication requirements

Implement:

- Login.
- Logout.
- Session persistence.
- Password reset.
- Session expiration.
- Protected routes.
- Role-based redirects.
- Account suspension.
- Immediate session revocation for suspended and graduated students.
- Secure account creation.
- Login error handling.

Do not rely on hiding navigation items as a security mechanism. Enforce every permission on the server.

---

# 5. PUBLIC WEBSITE

Create the following navigation:

1. Home
2. About
3. News
4. Explore
5. Contact

Explore must be an expandable navigation menu containing:

- Photo Gallery
- Programmes
- Staff Directory

## 5.1 Homepage

Create a beautiful institutional homepage.

### Hero section

- Use a large professional school hero image.
- Implement an automatic image slider.
- Change images every three seconds.
- Include smooth transitions.
- Allow manual navigation.
- Use actual uploaded or configured school images.
- Never display unrelated placeholder imagery.

### School introduction

Display the English and Arabic school identity and a professional introduction.

### Homepage news section

This section must show only one news item at a time.

Each item contains:

- News image.
- Title.
- Short description.
- Read/open interaction.

Implement a continuously moving horizontal carousel.

Requirements:

- Automatic leftward movement.
- Seamless looping.
- Multiple pagination dots.
- Clicking a dot navigates to the corresponding news item.
- Manual swiping immediately changes the active item.
- Pause automatic movement when the user interacts.
- Clicking the news opens its complete news page.
- Include a View All News link.

News must come from the actual published-news database.

If no news exists, show a professionally designed empty state.

## 5.2 News details page

Display:

- Header image.
- Title.
- Publication date.
- Complete rich-text article.
- Embedded images and other supported content.

Navigation should contain:

- Back arrow.
- Main website navigation.

Include the general public footer and suggestion section.

## 5.3 About page

Create an editable institutional information page.

Allow authorized administrators to manage its content without editing source code.

## 5.4 Photo Gallery

Display all images published by Admin or Headmaster.

Requirements:

- Responsive gallery grid.
- Image preview/lightbox.
- Captions and labels.
- Full-size viewing.
- Loading states.
- Empty states.

Only display published images.

## 5.5 Programmes

Display programmes uploaded by Admin or Headmaster.

Each programme card contains:

- Image.
- Title.
- Description.
- View Details.

Each programme must open a separate details page.

## 5.6 Staff Directory

Display actual published staff records.

Each card contains:

- Staff image, when available.
- Name.
- Rank.
- Description.
- Contact information.

Functional contact links:

- Phone: `tel:`
- Email: `mailto:`
- Social media: actual profile links.

## 5.7 Contact page

Display all published contact information managed by Admin or Headmaster.

## 5.8 Public suggestions

Add a suggestion form near the website footer.

Fields:

- Full name.
- Email.
- Suggestion details.

Requirements:

- Validate the form.
- Save every submission to the database.
- Provide a real submission confirmation.
- Prevent empty submissions.
- Protect against spam and abuse.
- Make submissions available in the private Suggestions management page.

No suggestion may disappear after submission.

---

# 6. ADMIN PANEL

Create a professional administration dashboard.

The Admin must have full authorized control over the entire school system.

Navigation:

- Dashboard
- Teachers
- Students
- Graduated Students
- Results
- Fees
- Contacts
- Suggestions
- Staff Directory
- Photo Gallery
- Programmes
- News
- Registration Fees
- Academic Years
- Settings

## 6.1 Admin Dashboard

Display real-time statistics derived from the database.

Statistics:

- TS: Total Students
- TT: Total Teachers
- TTI: Total Teachers in Islamiyya
- TTT: Total Teachers in Tahfiz
- TTE: Total Teachers in External Lesson
- TSI: Total Students in Islamiyya
- TST: Total Students in Tahfiz
- TSE: Total Students in Extra Lesson

Create a chart showing the total number of students per class/year.

Requirements:

- Actual database values.
- Student growth statistics.
- Historical comparison.
- Interactive chart.
- Tooltips.
- Date/year filters.
- Clicking a statistic opens its corresponding detailed records.

Never hardcode chart values.

## 6.2 Teachers Management

Create:

- Search bar.
- Department filters.
- Teacher list.
- Add Teacher button.
- Edit.
- Delete/deactivate.
- Teacher details page.

Categories:

- TI
- TT
- TE
- TT & TE
- TT & TI
- TE & TI

Map these codes consistently to the corresponding departments:

- TI = Islamiyya.
- TT = Tahfiz.
- TE = Extra Lesson.

Teacher registration fields:

1. Full name.
2. Categories.
3. Username.
4. Email.
5. Password.

On submission:

- Validate the data.
- Check username and email uniqueness.
- Create the teacher's authentication account.
- Create the teacher profile.
- Save their department assignments.
- Make the account immediately available for login.
- Display the generated account information securely.

Do not create a teacher record without creating the associated authentication account.

## 6.3 Students Management

Create:

- Search.
- Department filters.
- Academic year filters.
- Registration number filter.
- Student list.
- Add Student button.
- Student profile page.

Students must be listed in ascending registration-number order by default.

### Registration fields

1. First name.
2. Second name.
3. Other name (optional).
4. Department: SE, ST or SI.
5. Academic year.
6. Phone number (optional).
7. Registration number (automatically generated).

### Registration number generation

Use these formats:

Extra Lesson:

`MAKE + YY + NNNN`

Example: `MAKE250001`

Islamiyya:

`MAKI + YY + NNNN`

Tahfiz:

`MAKT + YY + NNNN`

Requirements:

- YY represents the selected academic year's configured code.
- NNN starts from 001.
- Each department maintains its own sequence.
- Registration numbers must be unique.
- Generation must happen securely on the backend.
- Concurrent registrations must never generate duplicate numbers.
- Never change a student's registration number when promoting them.

### Student profile actions

Every student profile must have:

1. Suspension.
2. Finished.
3. Promote.

#### Suspension

When suspended:

- Set the account status to suspended.
- Immediately revoke active authentication sessions.
- Prevent new logins.
- Preserve student records and historical results.
- Allow authorized administrators to reactivate the account.

#### Finished

When finished:

- Change the student status to graduated.
- Move the student to Graduated Students.
- Revoke access to the student portal.
- Preserve all academic and payment history.

#### Promote

Display available academic years.

After selecting a year:

- Update the student's current academic year.
- Preserve the original registration number.
- Preserve historical results.
- Preserve payment records.
- Update class/year reports.
- Ensure the student appears under the newly selected academic year.

Use a secure database transaction.

## 6.4 Graduated Students

Create a separate page.

Include:

- Search by name or registration number.
- Department filters.
- Academic year filters.
- Student profiles.
- Historical academic records.

Do not permanently delete graduated students.

---

# 7. RESULTS MANAGEMENT — ADMIN

Create a complete results management system.

### Results dashboard

Display:

- Student list.
- Current examination.
- Academic year.
- Department.
- Class.
- Registration number.
- Publication status.
- Search.
- Filters.

Filters:

- Category.
- Registration number.
- Examination publication date.
- Academic year.

### Result publication

Add a Publish Result button.

When pressed:

1. Select academic year.
2. Select department.
3. Select class/examination.
4. Validate teacher submissions.
5. Confirm that all required marks are submitted.
6. Calculate results.
7. Calculate grades.
8. Calculate total marks.
9. Calculate positions.
10. Publish the results.

Do not publish incomplete results accidentally.

The system must verify that every required subject has been submitted before final publication.

### Grading system

Use the grading scale specified below, but validate the overlapping boundary at 45 with the school before applying it to official results.

- A: 70–100
- B: 60–69
- C: 50–59
- D: 45–49
- E: 40–44
- F: Below 40

Use one consistent grading function across all departments.

### Position calculation

- Calculate total marks for every student.
- Rank students by descending total marks.
- Highest total receives position 1.
- Students with equal total marks receive equal positions.
- Implement a consistent competition-ranking method.
- Exclude absent or incomplete results according to the school's configured examination policy.

### Result history

The dashboard initially displays the latest published examination.

Include an All Results button.

When selected, display the complete examination history.

Clicking a student opens their full result history.

Published results must be immutable to ordinary editing. Corrections require authorized amendments with audit history.

---

# 8. SCHOOL FEES MANAGEMENT

Create three department tabs:

1. Islamiyya
2. Tahfiz
3. Extra Lesson

Each tab must show real registered students belonging to that department.

Include:

- Search.
- Paid filter.
- Not Paid filter.
- Student profile.
- Transaction history.
- Payment dates.
- Outstanding balances.

### Monthly payment logic

Implement a real fee allocation system.

Important:

- A missed payment must remain outstanding.
- A later payment must be allocated to the oldest outstanding month first.
- Never mark an unpaid month as paid merely because a newer payment was received.
- Maintain an individual transaction ledger.
- Prevent duplicate payment records.
- Show each student's payment status accurately.

### Reminder functionality

When the Not Paid filter is selected, display a Send Reminder button.

When pressed:

- Allow the authorized user to confirm the reminder.
- Identify eligible students.
- Send through the configured notification channel.
- Record delivery status.
- Record failures.
- Avoid duplicate notifications.

Implement the notification integration instead of displaying a fake sent confirmation.

---

# 9. REGISTRATION FEES MANAGEMENT

Create four tabs:

1. Paid
2. Awaiting
3. Fees
4. Payment Details

## 9.1 Paid

Display all verified registration payments.

Filters:

- All.
- Islamiyya.
- Tahfiz.
- Extra Lesson.

Clicking a payment opens its details page showing:

- Student information.
- Department.
- Registration number.
- Payment amount.
- Submission date and time.
- Payment verification date and time.
- Proof of payment.
- Verification status.

## 9.2 Awaiting

Display unverified payment submissions.

Filters:

- All.
- Tahfiz.
- Islamiyya.
- Extra Lesson.

Each payment must show:

- Student information.
- Submission date.
- Submission time.
- Amount.
- Uploaded payment proof.

Actions:

**Verify**

- Verify the submitted payment.
- Record the verifying administrator.
- Record verification date and time.
- Activate the registration where all required registration steps are complete.
- Move it into the Paid section.

**Not Received**

- Change the payment status to not received.
- Record the administrator's action.
- Notify the student.
- Allow the student to submit a new payment proof.

## 9.3 Fees

Display three department configuration cards.

Each card contains:

- Registration fee or school fee amount.
- Payment duration in days.
- Department.

Allow Admin to edit and save these values.

Each fee configuration must be independently stored.

The duration must be calculated from the actual payment cycle or enrollment/payment date, according to the configured school policy.

Display:

- Remaining days.
- Due date.
- Overdue status.

## 9.4 Payment Details

Fields:

- Bank name.
- Account name.
- Account number.

Add Save Changes.

The student payment page must automatically display the latest saved payment account details.

Never use hardcoded bank information.

---

# 10. CONTACT MANAGEMENT

Create a complete Contacts management page.

Display all existing contacts in cards.

Each contact must have:

- Contact type.
- Information.
- Label.
- Edit.
- Delete.

Supported contact types:

- Email.
- TikTok.
- Facebook.
- Instagram.
- Telegram.
- X.

Fields:

- Contact type.
- Contact information.
- Optional display label.

If a label is entered, display that label instead of the raw contact information where appropriate.

Functional links:

- Email opens `mailto:`.
- Phone opens `tel:`.
- Social media opens the corresponding profile.

All changes must immediately update the public Contact page.

---

# 11. SUGGESTIONS MANAGEMENT

Create a page displaying all public suggestions.

Display:

- Sender name.
- Email.
- Suggestion.
- Submission date.
- Status.

Allow authorized administrators to:

- View full suggestions.
- Mark as reviewed.
- Mark as resolved.
- Archive.
- Delete according to retention policy.

Keep a record of administrative actions.

---

# 12. STAFF DIRECTORY MANAGEMENT

Create a complete staff management system.

Display existing staff in a professional grid.

Each staff member can be opened in a separate details page.

Actions:

- Edit.
- Delete.
- Publish/unpublish.

### Add staff fields

1. Name.
2. Rank.
3. Description.
4. Contact type.
5. Contact information.
6. Optional label.
7. Image (where available).

All published staff records must automatically appear on the public Staff Directory page.

---

# 13. PHOTO GALLERY MANAGEMENT

Create an operational image gallery manager.

Features:

- Upload multiple images.
- Image preview.
- Label/caption.
- Delete.
- Publish/unpublish.
- Upload progress.
- Persistent cloud storage.

Support common image formats.

Each image must have a real storage path and corresponding database record.

Deleting a gallery item must handle its associated storage file safely.

The public gallery must update from the published records.

---

# 14. NEWS MANAGEMENT

Create a complete News management system.

News dashboard:

- List all news.
- Search.
- Edit.
- Delete.
- Publish/unpublish.
- Add News.

### Add News fields

1. Header image.
2. Image cropping before upload.
3. Title.
4. Description.
5. Full contents.

## IMPORTANT: RICH TEXT EDITOR REPOSITORY INTEGRATION

Repository:

[https://github.com/2008amir/eco-registration](https://github.com/2008amir/eco-registration)

Before implementing the editor:

1. Inspect the complete repository.
2. Examine its actual editor source code, components, CSS, toolbar, extensions and content rendering implementation.
3. Identify how the editor is initialized.
4. Identify its upload functionality.
5. Identify how content is saved.
6. Identify how saved content is rendered on the display page.
7. Identify all available toolbar tools and interactions.

Integrate the actual editor implementation from the repository into this project.

**Do not merely create an editor that looks similar. Do not substitute a basic textarea or a generic rich-text package.**

Preserve the repository's editor interface, toolbar, functionality, editing experience and content display design as closely as technically possible.

Adapt its dependencies and backend upload functionality to this project's architecture without removing its existing capabilities.

If the repository has licensing or dependency restrictions, identify them and implement a legally usable integration without pretending that restricted code has been copied.

### Editor functionality

Preserve all available repository features, including:

- Text formatting.
- Headings.
- Lists.
- Alignment.
- Links.
- Images.
- Tables.
- Media.
- Toolbar controls.
- Editing and preview behaviour.
- Other existing tools.

Do not invent a feature list without inspecting the actual source.

### Content saving and rendering

- Save complete editor content persistently.
- Preserve formatting.
- Preserve embedded images.
- Preserve tables and links.
- Do not destroy content during editing.
- Display published content using the repository's own rendering approach.
- Ensure responsive rendering.
- Sanitize untrusted HTML safely without destroying legitimate formatting.

### Publishing

The Post button must:

1. Validate the title and contents.
2. Upload the header image.
3. Save the article.
4. Save its complete formatted content.
5. Record the author and publication date.
6. Publish the news.
7. Make it available on the public website.

Draft and published news must remain separate.

---

# 15. PROGRAMMES MANAGEMENT

Create a page for managing school programmes.

Admin and Headmaster can:

- Add programme.
- Upload image.
- Add title.
- Add description.
- Add complete details.
- Edit.
- Delete.
- Publish/unpublish.

All published programmes must appear on the public website.

Each programme opens a separate full details page.

---

# 16. HEADMASTER PANEL

The Headmaster must have a separate dashboard and login.

The Headmaster receives the school-management capabilities described for Admin, subject to permissions assigned by Admin.

Include:

- Dashboard.
- Teachers.
- Students.
- Graduated Students.
- Results.
- Fees.
- Contacts.
- Suggestions.
- Staff Directory.
- Gallery.
- News.
- Registration Fees.

The Headmaster can perform authorized operational tasks without being able to manage system-wide administrative privileges or access protected security settings.

### Permission requirements

Admin must be able to control what the Headmaster can:

- View.
- Add.
- Edit.
- Delete.
- Publish.
- Verify.

Enforce these permissions through backend authorization policies.

Headmaster and Admin must operate on the same database.

Never create separate datasets for the two panels.

---

# 17. TEACHERS PANEL

Create a dedicated teacher dashboard.

### Teacher dashboard

Display:

- Teacher name.
- Assigned departments.
- Number of assigned subjects.
- Total assigned students.
- Number of students per class.
- Pending result submissions.
- Examination status.

All data must be derived from actual teacher assignments.

## 17.1 Department access

Teachers must only see the results sections for departments to which they have been assigned.

- Islamiyya Results.
- Tahfiz Results.
- Extra Lesson Results.

If a teacher is not assigned to a department, that department must not appear in their navigation or be accessible through a direct URL.

## 17.2 Results entry

Each department uses the same result submission workflow.

Display the assigned students in a functional table.

Columns:

- Class.
- Registration Number.
- Student Name.
- Subject.
- CA.
- Exam.
- Total.
- Grade.
- Submission Status.

### New examination

Add a New Exam button.

When authorized:

- Create a new examination record.
- Start a new result-entry cycle.
- Do not overwrite previous examination records.
- Mark the new examination's entries as pending/not uploaded.
- Preserve previous published results.

### Upload results

When Upload is pressed:

- Display the eligible students in a table.
- Allow filtering by class, registration number and name.
- Allow CA and Exam marks to be entered.
- Validate numeric input.
- Enforce the configured maximum marks.
- Calculate totals and grades automatically.
- Save the result entries to the database.

### Result calculation

Use the configured grading system.

CA and Exam must be separate fields.

Total must be calculated using the configured assessment structure.

Do not allow a teacher to submit marks outside their assigned subject, department or examination.

### Submission status

Use meaningful statuses:

- Not Started.
- Draft.
- Submitted.
- Returned for Correction.
- Approved.

Teachers must be able to save drafts and submit completed entries.

Submitted results must be available to Admin and Headmaster for review.

Prevent duplicate submissions for the same student, subject and examination.

### Result History

Display previous examination submissions.

Filters:

- Date.
- Examination.
- Department.
- Class.
- Submission status.

Teachers must not be able to modify published historical results without an authorized correction process.

---

# 18. STUDENT PANEL

Create a separate student portal.

Students can only view their own information.

Navigation:

- Dashboard.
- Results.
- Fees/Registration.
- Contact.
- News.

## 18.1 Student dashboard

Display:

- Welcome message.
- Student full name.
- Registration number.
- Department.
- Current academic year.
- Header image.
- Total assigned subjects/courses.

Below the header, display the latest published examination result.

Each result card contains:

- Examination date.
- Total score.
- Position.
- Academic year.

Clicking a card opens the complete result.

Display historical academic years where records exist.

## 18.2 Results page

Display the latest published result.

Use a real result table containing:

- Subject.
- Position.
- CA.
- Exam.
- Grade.

Include:

- Total score.
- Overall position.
- Examination.
- Academic year.
- Publication date.

Add a See All Results button.

It must open all the student's published examination records.

Never expose unpublished results.

## 18.3 Fees/Registration page

Display:

- Current payment status.
- Amount due.
- Amount paid.
- Outstanding amount.
- Next payment due date.
- Remaining days.
- Payment history.

### Payment workflow

When payment becomes due, display a Pay button.

When pressed:

1. Fetch the latest bank account details from the database.
2. Display the account name, bank and account number.
3. Provide a functional Copy Account Number button.
4. Allow the student to upload proof of payment.
5. Allow the student to submit the payment.
6. Record the submission date and time.
7. Change the payment status to Awaiting Verification.
8. Display the tracking status.

Payment statuses:

- Not Due.
- Due.
- Awaiting Verification.
- Verified.
- Not Received.

When Admin verifies the payment:

- Update the payment status.
- Update the payment ledger.
- Update the student's balance.
- Update the next due date.
- Show the verified transaction in Payment History.

When Admin marks it Not Received:

- Notify the student.
- Preserve the previous transaction attempt.
- Allow a new submission.

### Payment history

Display every transaction with:

- Amount.
- Date.
- Department.
- Payment period.
- Verification status.
- Proof of payment.
- Administrator verification date.

Never mark a payment as successful simply because a student uploads a receipt.

Only authorized verification can confirm a payment.

## 18.4 Contact

Display actual published school contacts.

## 18.5 News

Display all published school news.

Each card contains:

- Image.
- Title.
- Description.
- Publication date.
- Read More.

Read More opens the complete article with its formatted content.

---

# 19. ADMINISTRATIVE REPORTING AND DOCUMENTS

Implement real data exports and printable records.

Support:

- Student lists.
- Teacher lists.
- Department statistics.
- Examination results.
- Fee collection reports.
- Outstanding payment reports.
- Registration payment reports.
- Graduated student records.

Provide appropriate print and PDF export functionality.

Use actual database information.

Include school name and Arabic identity on official result documents.

---

# 20. NOTIFICATIONS

Implement persistent in-app notifications.

Notification events should include:

- Student registration.
- Teacher account creation.
- Result publication.
- Payment submission.
- Payment verification.
- Payment rejection/not received.
- Fee reminders.
- Student suspension.
- Student graduation.

Notifications must be linked to the correct recipient.

Provide read/unread status.

For external email, SMS or messaging:

- Integrate an actual provider when configured.
- Use server-side credentials.
- Record delivery status.
- Handle failed delivery.
- Never display a successful delivery status if the provider did not confirm it.

---

# 21. DATA SECURITY AND AUDIT

This system contains sensitive school, student and financial information.

Implement:

- PostgreSQL Row Level Security.
- Secure authentication.
- Server-side role verification.
- Least-privilege permissions.
- Input validation.
- Secure file upload validation.
- Private storage for payment proofs.
- Signed URLs for protected files.
- Password hashing through Supabase Auth.
- Rate limiting for sensitive operations.
- Audit logs.
- Protection against unauthorized record modification.
- Protection against students viewing other students' records.

Every important administrative operation must be recorded in an audit log.

Include:

- User.
- Action.
- Record affected.
- Timestamp.
- Previous value where appropriate.
- New value where appropriate.

Never expose passwords, privileged keys or private payment proofs publicly.

---

# 22. DESIGN AND RESPONSIVENESS

The entire system must be fully responsive.

Test and optimize:

- Desktop.
- Laptop.
- Tablet.
- Android mobile.
- iPhone mobile.

### Private dashboard

Create:

- Professional sidebar.
- Responsive navigation.
- Top navigation bar.
- Search functionality.
- User profile menu.
- Notification panel.
- Page titles.
- Data tables.
- Statistical cards.
- Pagination.
- Filter controls.
- Functional modals.
- Confirmation dialogs.

On mobile, use a suitable navigation drawer or bottom navigation without breaking the desktop layout.

Do not allow tables to overflow uncontrollably.

Use responsive data-table layouts or horizontal scrolling where appropriate.

All buttons must have meaningful hover, focus, disabled and loading states.

---

# 23. CRITICAL BUSINESS RULES

The following rules must be implemented consistently across the entire application.

1. One student must have one permanent registration number.
2. Promoting a student must not change their registration number.
3. Suspended students cannot access their portal.
4. Graduated students cannot access their portal.
5. Previous results must never be overwritten when creating a new examination.
6. Unpublished results must remain private.
7. Students can only view their own records.
8. Teachers can only manage assigned students, departments and subjects.
9. Admin and Headmaster must share the same records, subject to permissions.
10. Fee payments must have a complete transaction history.
11. Outstanding fees must not disappear after a later payment.
12. Payment proof uploads do not equal payment verification.
13. Registration numbers must be generated without duplication.
14. Published news must immediately become available on the public website.
15. Deleted or unpublished content must no longer appear publicly.
16. Every important action must be auditable.
17. Financial calculations must use exact numeric values, not formatted display strings.
18. Examination results must be calculated consistently across all departments.
19. All dashboards must reflect actual records.
20. No fake success messages or simulated external actions.

---

# 24. IMPLEMENTATION REQUIREMENTS — NO DEMO MODE

This section overrides any default tendency to build only a frontend prototype.

You must implement every described module as an operational feature.

### Database

Create all required tables, migrations, indexes, relationships and constraints.

### Authentication

Implement real login and session management for all four roles.

### Storage

Implement actual image, document and payment-proof uploads.

### Forms

Every form must validate and save to the database.

### Tables

Every table must load real records and support its specified operations.

### Search and filters

Search and filters must operate on real database queries, not only filter a few hardcoded frontend records.

### Charts

Charts must calculate values from real database information.

### Buttons

Every button must have a fully implemented action.

### Navigation

Every navigation item must lead to its actual page.

### Permissions

Implement backend permission checks for every protected operation.

### Error handling

Display actual errors when an operation fails. Do not show false success messages.

### Persistence

All information must survive browser refreshes, logout and device changes.

### Empty states

If the database contains no records, show a professional empty state and appropriate Add action. Never insert fake records to make a dashboard look populated.

---

# 25. TESTING AND ACCEPTANCE CRITERIA

Do not declare the project complete until the following tests pass.

## Authentication tests

- Admin can log in.
- Headmaster can log in.
- Teacher can log in using assigned credentials.
- Student can log in using their registration number.
- Suspended students cannot log in.
- Graduated students cannot log in.
- Unauthorized users cannot access protected routes.
- Logout invalidates the session.

## Student management tests

- Add a student.
- Generate a correct registration number.
- Prevent duplicate registration numbers.
- Edit student information.
- Promote a student.
- Suspend a student.
- Graduate a student.
- Verify that historical records remain intact.

## Teacher tests

- Create teacher.
- Assign departments.
- Assign subjects/classes.
- Log in using the generated account.
- Verify restricted department access.
- Verify that teachers cannot access unauthorized students.

## Results tests

- Create an examination.
- Enter CA marks.
- Enter exam marks.
- Calculate totals.
- Calculate grades.
- Calculate student positions.
- Submit results.
- Verify completeness.
- Publish results.
- Verify that students can see only published results.
- Verify historical results remain intact.

## Fees tests

- Configure fees.
- Submit payment proof.
- Verify payment.
- Reject payment.
- Verify payment history.
- Verify outstanding balances.
- Verify that older outstanding periods are paid first.
- Verify that reminders are recorded and delivered only through configured channels.

## Public website tests

- Publish news.
- Confirm it appears on the homepage.
- Open news details.
- Publish gallery images.
- Confirm they appear publicly.
- Publish programmes.
- Confirm public visibility.
- Add staff.
- Confirm public directory updates.
- Submit a suggestion.
- Confirm it appears in Admin Suggestions.

## Persistence tests

- Refresh the browser.
- Log out and log in again.
- Open the application on another device.
- Verify that all authorized records remain available.

## Security tests

- Attempt unauthorized access.
- Attempt to access another student's result.
- Attempt to access private payment proofs.
- Attempt to modify records without permissions.
- Attempt duplicate submissions.
- Attempt invalid marks.
- Verify database policies prevent unauthorized operations.

---

# 26. REQUIRED DEVELOPMENT WORKFLOW

Do not attempt to finish everything by generating superficial pages in one pass.

Work systematically.

### Phase 1 — Foundation

- Inspect existing Lovable project.
- Establish architecture.
- Connect Supabase.
- Create migrations.
- Configure authentication.
- Implement role-based security.
- Establish shared design system.

### Phase 2 — Administration

- Admin dashboard.
- Teachers.
- Students.
- Academic years.
- Graduated students.
- Contacts.
- Staff.
- Gallery.
- News.
- Programmes.
- Suggestions.

### Phase 3 — Academic operations

- Teacher assignments.
- Examinations.
- Marks entry.
- Grading.
- Ranking.
- Result publication.
- Student result history.

### Phase 4 — Financial operations

- Registration fees.
- School fee configuration.
- Payment submissions.
- Payment verification.
- Transaction history.
- Outstanding balances.
- Reminders.

### Phase 5 — Other portals

- Headmaster.
- Teachers.
- Students.

### Phase 6 — Public website

- Homepage.
- About.
- News.
- Gallery.
- Programmes.
- Staff directory.
- Contact.
- Suggestions.

### Phase 7 — Quality assurance

- Test all workflows.
- Test security.
- Test persistence.
- Test responsive design.
- Fix all errors.
- Verify every button and form.

You may work in stages, but do not replace unimplemented functionality with demo screens.

---

# 27. FINAL NON-NEGOTIABLE INSTRUCTION

I do not want a prototype.

I do not want a demo.

I do not want a static dashboard.

I do not want fake student records.

I do not want fake financial transactions.

I do not want buttons that merely look functional.

I do not want frontend-only functionality.

I want a complete, working school management system that Albani Katsina can genuinely use to manage its students, teachers, academic activities, examination results, payments, news, public website and administrative operations.

**Implement the actual backend and connect every interface to it.**

If you cannot complete a module in the current implementation stage, explicitly identify it as unfinished. Never disguise an unfinished feature as a completed feature.

Do not stop after generating the UI. Continue implementing the database, backend functions, authentication, permissions, storage, workflows and tests.

**The final acceptance standard is simple: every feature must work as described, with real data, real persistence, correct permissions and verifiable results.**

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/7e97556c-f1aa-4fea-8bc4-185f428db1d2).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
