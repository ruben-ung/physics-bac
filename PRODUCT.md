# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Romanian high-school students (11th–12th grade) preparing for the physics baccalaureate, plus teachers who send the site to their classes or use it in lessons. Students study alone, often on a phone, in short sessions, and want to know what to study next and whether they are ready.

## Product Purpose

A free study site for the physics bac (Fizică, profil real/tehnologic): short lessons per chapter, quizzes after each lesson and per chapter, interactive labs, worked problems, per-chapter formula sheets, and the official bac variants from past years with subject and barem, usable on paper or as a quiz. Success means a student can follow one clear route from the first lesson to doing real exam subjects.

## Positioning

Built around the actual Romanian bac: the four exam areas A–D (Mecanică, Termodinamică, Curent continuu, Optică), the exam's constants sheet, and 22 official variants (2020–2026) with their barem, parsed into quizzes. Learning is visual: live labs, p–V diagrams, and a 3D piston engine synchronised with its thermodynamic cycle (Otto, Diesel, Carnot).

## Operating Context

Static site (no build step, ES modules) deployed on Vercel from GitHub (ruben-ung/physics-bac), installable as a PWA, works offline after the first visit. Progress (lessons read, best scores, wrong answers) lives only in the visitor's browser (localStorage); there are no accounts. Content is in Romanian. Math is rendered with KaTeX.

## Capabilities and Constraints

- Hash-routed sections: home with learning route, chapter overviews, lessons with mini-quizzes, labs, problems, tests (chapter, mixed final test, quick quiz, "Greșelile mele"), bac models by year, formula sheets.
- Official bac PDFs live in `bac/`; the UVT didactic source PDFs must not be committed.
- Must keep working on phones (bottom navigation on mobile) and with reduced motion.

## Brand Commitments

- Name: "fizicăbac".
- The user explicitly wants to keep: the dark theme, the 3D engine, and all graphs/visualisations that help learning. The user finds the current fonts, letterforms and colour scheme generic and "AI-looking" and wants them replaced.
- Redesign scope set by the user: the home page may change a lot; other pages change minimally (type, colour, details), keeping their structure.

## Evidence on Hand

Real content only: lessons and quizzes in `data.js`, 88 parsed bac entries in `bac.js`, official PDFs in `bac/`. No testimonials, user counts, or endorsements exist; do not invent any.

## Product Principles

- One clear route: the student always knows the next step.
- Exam truth first: content and notation match the official bac.
- Show, don't just tell: visual models where they explain physics.
- Useful for a teacher projecting it in class as much as for a student on a phone.

## Accessibility & Inclusion

Romanian diacritics (ă, â, î, ș, ț) must render in every typeface used. Respect prefers-reduced-motion. Readable on small phones.
