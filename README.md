<a href="https://rajsindhav.github.io/RajSindhav/"><img src="docs/og.jpg" alt="Raj Sindhav: QA Software Tester, AI Engineer and founder of ShivBit Infotech" width="100%"></a>

**QA Software Tester | AI Engineer | Founder, ShivBit Infotech**

I test software with 6+ years of QA experience and build local AI tools. I use LLMs to speed up test design, and I check every model's answers against independent tests. I'm based in Adipur, Kutch, Gujarat, and open to AI Engineer and QA roles.

[Portfolio](https://rajsindhav.github.io/RajSindhav/) | [Résumé (PDF)](https://rajsindhav.github.io/RajSindhav/resume.pdf) | [LinkedIn](https://www.linkedin.com/in/rajsindhav) | [rajsindhav77@gmail.com](mailto:rajsindhav77@gmail.com)

## Now

- **QA Software Tester at eClinicalWorks** (since April 2023, remote). I test EMR software: functional test cases, API validation and regression testing on every release, in a regulated healthcare setting.
- **Founder of ShivBit Infotech** (since December 2026). It builds mobile-first websites and online stores and tests apps. I built its Command Centre, where any AI agent action beyond drafting waits for my signed approval before it runs. [Visit ShivBit](https://shivbit-infotech.rajsindhav77.workers.dev)
- **Building VEDA**, a voice assistant designed to run offline on my laptop.

## Projects

- **VEDA** (in progress): offline voice assistant. Llama 3.1 through Ollama, faster-whisper for speech, and local memory. It opens apps, sets the volume and locks the screen.
- **Testing local AI systems**: I run models on the same tasks and check their answers against independent tests, tracking failures alongside speed and memory use. [Read the case study](https://rajsindhav.github.io/RajSindhav/local-ai-testing.html)
- **MantraOS** (in progress): my personal dashboard in Next.js, TypeScript, Prisma and SQLite, with a drag-and-drop task board.
- **Dragon Fruit Farm Store** (in progress): online shop for our farm near Gandhidham, Kutch. React, FastAPI and MongoDB, with Razorpay checkout and an admin panel.
- **NanoVolt Technologies**: my electronics startup for PCB test fixtures. The NV-01 Lite is designed in KiCad, with fabrication still to come, and the [website and RFQ portal](https://nanovolt-tech.rajsindhav77.workers.dev) run on Cloudflare Workers and D1.

## Career

| When | Where | Role |
| --- | --- | --- |
| 2026 – now | ShivBit Infotech | Founder |
| 2023 – now | eClinicalWorks | QA Software Tester |
| 2022 – 2023 | SpryBit | Software Test Engineer → QA Team Lead (promoted twice in a year) |
| 2020 – 2022 | StayinFront | Trainee → Software Test Engineer |
| 2019 – 2020 | CRB Tech Solutions | Quality Assurance Engineer |

B.Tech in Electronics and Communication Engineering, Birla Vishvakarma Mahavidyalaya. **ISTQB Foundation Level** certified.

## Toolbox

- **Testing:** functional testing (Android, iOS, web), black-box, API validation, regression, test case design
- **AI:** AI-assisted testing, prompt engineering, local LLMs (Ollama), Copilot Agent Builder
- **Code and tools:** Python, Node.js, Playwright and TestComplete (basics), Jira, Bitbucket, Sourcetree, Visual Studio

## How this repo is tested

[![Site checks](https://github.com/RajSindhav/RajSindhav/actions/workflows/site-checks.yml/badge.svg)](https://github.com/RajSindhav/RajSindhav/actions/workflows/site-checks.yml)

This repository is my portfolio site, and I test it the way I test anything else. Every pull request and push to main runs [22 automated checks](tests/site.test.js), most of them in a real browser with Playwright. They fail if:

- the page disagrees with the [résumé data](docs/src/data/resume.json)
- an in-page link or local file is missing, or the page throws an error
- the phone layout scrolls sideways or the menu stops working
- the PDF résumé is out of date or spills past two pages

[Site source](docs/index.html) | [Editing notes](docs/README.md)
