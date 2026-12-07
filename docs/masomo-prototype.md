# Masomo interactive prototype

Open `/masomo` in the frontend. This is an isolated, public DEMO route, not a
production school service. No existing STOXA routes or business API are replaced.

Includes learner dashboard, three colour themes, ten Grade 6 maths questions,
radio-based answers, confirmation of blank submissions, immutable submitted answers,
marked bubble sheet, explanatory review, browser print/save-as-PDF, and a teacher
view with title editing, publishing and feedback-release controls. Teacher snapshot
reflects the one fictional learner's current attempt.

All state is in React memory and resets on reload. No pupil data is collected,
saved or sent. Switching views is a demonstration, NOT authentication. Answers and
marking are client-side and inspectable; release controls illustrate UX only, not
exam security. There is no real question authoring, class management, exam timer,
PDF-generation service or image export. Print/save PDF uses the browser dialog.

Before use with real learners, build a separate authorised school data model/API,
server-side grading with withheld answer keys, teacher/learner authentication and
class membership checks, persistent attempts, publish/release enforcement, consent,
privacy/retention rules and accessibility testing. Confirm the intended Masomo
repository before integrating this into a real school platform.

Validation: frontend production build and targeted ESLint; direct marking checks
for full, empty and partial responses. Playwright specs cover submission, review,
teacher controls, themes and mobile overflow but require an installed browser.
