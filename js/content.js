/* ==========================================================================
   EVERYTHING YOU SEE IN THE ROOM IS WRITTEN HERE.
   Edit the text below, save, and push to GitHub. No other file needs to change.
   - Add a project: copy one block in `channels` and change the text.
   - Links: put the full https:// address in quotes. Leave "" to hide a link.
   - Live Tableau dashboards: paste your Tableau Public share link into `embed`.
   ========================================================================== */
window.CONTENT = {
  name: "Parker Dingle",
  title: "Data Analyst · CS Senior at Georgia Southern",
  location: "Savannah, GA",
  lookingFor: "Data analyst, BI, data science and tech consulting roles: internship or new grad. Open to relocating anywhere, or remote.",

  contact: {
    email: "parkerdingle2005@gmail.com",
    linkedin: "https://www.linkedin.com/in/parker-dingle",
    github: "https://github.com/ParkerDingle",
    resume: "assets/Parker_Dingle_Resume.pdf"
  },

  skills: ["Python", "SQL", "Excel", "Tableau", "pandas", "NumPy", "scikit-learn", "Matplotlib", "Seaborn",
           "Flask", "A/B testing", "PivotTables", "XLOOKUP", "Java", "C++", "C#", "Git"],

  /* ------------------------------------------------------------------ TV CHANNELS
     kind: "about" | "project" | "resume"
     chart: the little pixel graphic drawn on the channel ("candles", "scatter", "bars", "line", "split", "dash", "octagon", "cup")
     embed: { type: "iframe", url: "https://..." } shows a live site or Tableau Public dashboard on the TV */
  channels: [
    {
      num: "01", id: "welcome", kind: "about", title: "WELCOME", short: "Whose room is this?",
      chart: "dash",
      summary: "Hey, I'm Parker. I'm a Computer Science senior at Georgia Southern (May 2027, minor in Management) who turns messy data into answers people can act on.",
      bullets: [
        "Data Analytics Intern with Podium Education's Global Career Accelerator, analyzing real website data for The Recording Academy.",
        "Last summer I built SCADA control systems as a Controls Engineer Intern at Southern Flow.",
        "I work in Python, SQL, Excel and Tableau."
      ],
      howto: [
        "Click the TV to watch, then flip channels with ▲ ▼ (or your arrow keys).",
        "The VHS tapes under the TV are my jobs.",
        "The patches on my letterman jacket are my clubs.",
        "The trophies are my certifications.",
        "The phone on the floor is how to reach me.",
        "And that's Whiskey. He likes being pet.",
        "Water the plant and watch it grow."
      ]
    },
    {
      num: "02", id: "fightcamp", kind: "project", title: "FIGHT CAMP", short: "Self-updating fantasy UFC league",
      chart: "octagon",
      tags: ["Python", "SQLite", "Web scraping", "GitHub Actions"],
      summary: "A fantasy UFC league that runs itself. A Python scraper pulls fight results into SQLite, scores every pick and projects the season, and GitHub Actions rebuilds the site every night.",
      bullets: [
        "End-to-end pipeline: scrape, clean, store in SQLite, score, publish.",
        "Rebuilt nightly by GitHub Actions, so nobody has to run it by hand.",
        "Live site you can click around below."
      ],
      links: [
        { label: "Live site", url: "https://parkerdingle.github.io/fight-camp/" },
        { label: "Code", url: "https://github.com/ParkerDingle/fight-camp" }
      ],
      embed: { type: "iframe", url: "https://parkerdingle.github.io/fight-camp/" }
    },
    {
      num: "03", id: "trading", kind: "project", title: "TRADING BOT", short: "Python bot that traded for ~6 months",
      chart: "candles",
      tags: ["Python", "SQL", "Flask", "Alpaca API", "Discord"],
      summary: "An automated trading bot that ran around the clock for about 6 months on Alpaca paper accounts, after backtesting thousands of trades on market data going back to 2020.",
      bullets: [
        "I was the system architect on a team of four.",
        "Connected Alpaca's market-data and order API, a Python strategy engine, a SQL trade log and a Flask web app.",
        "A live dashboard and Discord alerts meant it could run unattended and report problems on its own."
      ],
      links: []
    },
    {
      num: "04", id: "titanic", kind: "project", title: "ML CLASSIFIER", short: "KNN survival model, end to end",
      chart: "scatter",
      tags: ["Python", "scikit-learn", "pandas", "NumPy", "Seaborn"],
      summary: "An end-to-end machine learning pipeline that predicts Titanic passenger survival with k-nearest neighbors.",
      bullets: [
        "Data cleaning, feature engineering and scaling.",
        "5-fold GridSearchCV over 120 hyperparameter settings, then evaluation on held-out data.",
        "Evaluation metrics and a heat map visualization of the results."
      ],
      links: [
        { label: "Code", url: "https://github.com/ParkerDingle/Titanic-ML-Project" }
      ]
    },
    {
      num: "05", id: "youtube", kind: "project", title: "YOUTUBE TRENDS", short: "What makes a video trend?",
      chart: "bars",
      tags: ["Python", "pandas", "Data visualization"],
      summary: "Analyzed 6,000+ trending YouTube videos across 15 categories to find the drivers of views and engagement.",
      bullets: [
        "Looked across categories for the drivers of views and engagement.",
        "Turned the findings into data-driven recommendations to boost content reach."
      ],
      links: []
    },
    {
      num: "06", id: "grammys", kind: "project", title: "GRAMMY.COM SPLIT", short: "Internship · The Recording Academy",
      chart: "split",
      tags: ["Excel", "PivotTables", "SUMIFS", "XLOOKUP", "KPIs"],
      summary: "For my Global Career Accelerator internship, I'm measuring what happened when The Recording Academy split Grammy.com and RecordingAcademy.com into two sites in 2022.",
      bullets: [
        "Analyzing 3,000+ rows of real website data from both sites.",
        "Calculating engagement KPIs and mobile visitor rates with PivotTables, SUMIFS, AVERAGEIFS and XLOOKUP.",
        "Measuring the business impact of the 2022 website split."
      ],
      links: []
    },
    {
      num: "07", id: "intel", kind: "project", title: "INTEL BRAND STUDY", short: "Internship · Tableau",
      chart: "line",
      tags: ["Tableau", "Data visualization", "Recommendations"],
      summary: "A Tableau project on a real-world Intel sustainability brand case, turning the data into recommendations.",
      bullets: [
        "Building Tableau visuals to show the story in the data.",
        "Delivering data-driven recommendations as part of my internship team."
      ],
      links: [],
      embed: null   /* paste a Tableau Public link here when it's published, e.g. { type: "iframe", url: "https://public.tableau.com/views/...?:showVizHome=no&:embed=true" } */
    },
    {
      num: "08", id: "casestudies", kind: "project", title: "CASE STUDY MARATHON", short: "Five quick analyses",
      chart: "dash",
      tags: ["Tableau", "Excel", "A/B testing", "SQL joins"],
      summary: "Five shorter analyses that each answer one business question.",
      bullets: [
        "NYC taxi trips (Tableau): calculated fields, histograms and bar charts on fares, rate types, distance and tipping per mile.",
        "Super Bowl: joined multi-source data on TV ratings, ad costs and how close the games were, to judge ad value over time.",
        "Food delivery: delivery time, order volume and cuisine preferences across major U.S. markets.",
        "Customer survey: XLOOKUP and PivotTables to find the top products and purchase factors behind online sales.",
        "Email A/B test: ran and analyzed a test of promotional subject lines to improve engagement in a seasonal campaign."
      ],
      links: []
    },
    {
      num: "09", id: "coffee", kind: "project", title: "COFFEE FORECAST", short: "In progress · demand & staffing",
      chart: "cup",
      tags: ["Python", "Forecasting", "Staffing"],
      summary: "I'm building a demand forecasting and staffing model for Tosa Coffee Company, where I'm a shift lead, using real sales and time-card data the owner shared with me.",
      bullets: [
        "Early finding: sales per labor hour climbed steadily from spring to fall while counter staffing stayed flat.",
        "Next: forecast busy hours and suggest schedules that match staffing to demand."
      ],
      links: []
    },
    {
      num: "10", id: "resume", kind: "resume", title: "RESUME", short: "The one-page version",
      chart: "dash",
      summary: "Everything on one page. Download it below.",
      bullets: []
    }
  ],

  /* ------------------------------------------------------------------ VHS TAPES (work experience)
     The label shows role + dates. Clicking a tape plays the highlights on the TV. */
  tapes: [
    {
      id: "gca", label: "GCA", color: "#CC8B77",
      company: "Global Career Accelerator (Podium Education)", role: "Data Analytics Intern",
      dates: "Aug 2026 – Present", where: "Remote",
      highlights: [
        "For-credit data analytics internship in a 10,000+ student cohort spanning 60+ countries, with weekly live labs in Excel and Tableau.",
        "Analyzing 3,000+ rows of Grammy.com and RecordingAcademy.com data (PivotTables, SUMIFS, AVERAGEIFS, XLOOKUP) to measure the impact of the 2022 website split.",
        "Applying Tableau to a real-world Intel sustainability brand project to deliver data-driven recommendations."
      ]
    },
    {
      id: "sfc", label: "SFC", color: "#96B686",
      company: "Southern Flow", role: "Controls Engineer Intern",
      dates: "May 2026 – Aug 2026", where: "Alpharetta, GA",
      highlights: [
        "Built custom SCADA systems for 5 client installations, assembling and wiring 27 control panels from wiring diagrams and panel layouts.",
        "Terminated field wiring and landed I/O, then ran loop checks before systems shipped.",
        "Partnered with 10 engineers to configure devices and test communication between field hardware and the SCADA interface."
      ]
    },
    {
      id: "tosa", label: "TOSA", color: "#91C8CA",
      company: "Tosa Coffee Company", role: "Shift Lead",
      dates: "Sep 2024 – Present", where: "Savannah, GA",
      highlights: [
        "Run day-to-day operations for a team of 5 baristas on shifts generating about $9,000 in sales.",
        "Trained and mentored 4 new baristas.",
        "Streamlined peak-hour workflows by reworking how tasks are assigned."
      ]
    }
  ],

  /* ------------------------------------------------------------------ LETTERMAN JACKET */
  education: {
    school: "Georgia Southern University",
    degree: "B.S. Computer Science · Minor in Management",
    grad: "Expected May 2027",
    gpa: "3.5",
    where: "Savannah, GA",
    coursework: ["Linear Algebra", "Data Structures", "Database Systems", "Algorithm Design and Analysis", "Theoretical Foundations"]
  },
  patches: [
    {
      id: "tda", name: "Tech Developers Association", role: "Secretary", dates: "Jan 2025 – Present",
      detail: "I run communications for a 30-member club, keep the meeting records, design the marketing that grew event attendance, and co-organize 8 professional development workshops every semester."
    },
    {
      id: "pickleball", name: "Pickleball Club", role: "President", dates: "Jan 2026 – Present",
      detail: "I lead a club of about 60 members, organize our tournaments and clinics (5 to date), and design the promotions that grew player turnout."
    }
  ],

  /* ------------------------------------------------------------------ TROPHIES (certifications) */
  trophies: {
    trophy_chart: {
      name: "Data Analysis Certification", issuer: "Global Career Accelerator", date: "Oct 2026", id: "Credential ID 197766385",
      detail: "Earned by analyzing real Recording Academy and GRAMMY data in Excel: XLOOKUP joins, PivotTables and PivotCharts, A/B tests and hypothesis testing, and a business memo with my recommendations."
    },
    trophy_cup: { name: "Foundations of Coding Front-End", issuer: "Microsoft", date: "Apr 2025", detail: "Front-end web coding fundamentals." },
    trophy_star: { name: "Microsoft Office Suite", issuer: "Microsoft", date: "", detail: "Certified in PowerPoint, Word and Excel." }
  },

  /* ------------------------------------------------------------------ LITTLE EXTRAS */
  // Favorite films. The posters in the room are original pixel designs; these details show on hover and in the film card.
  films: [
    { id: "poster_noir", title: "John Wick", year: 2014, director: "Chad Stahelski", stars: "Keanu Reeves",
      why: "One of my favorite films. I designed this pixel poster as a nod to it.", link: "https://www.imdb.com/title/tt2911666/" },
    { id: "poster_grid", title: "Tron: Legacy", year: 2010, director: "Joseph Kosinski", stars: "Jeff Bridges, Garrett Hedlund, Olivia Wilde",
      extra: "Score by Daft Punk", why: "One of my favorite films. I designed this pixel poster as a nod to it.", link: "https://www.imdb.com/title/tt1104001/" }
  ],

  // Visitor ratings (the door asks "how'd I do?").
  // Empty: a rating opens an email to you with the stars and comment filled in (the visitor presses send).
  // To collect ratings automatically, paste ONE of these here (see README, "Collecting ratings"):
  //   - your Google Apps Script web app URL (https://script.google.com/macros/s/.../exec): saved to a Google Sheet + emailed to you
  //   - a Formspree form URL (https://formspree.io/f/xxxxxxx): emailed to you + kept in Formspree for 30 days
  rating: { formEndpoint: "" },
  dog: { name: "Whiskey", breed: "Pit bull / lab mix" }
};
