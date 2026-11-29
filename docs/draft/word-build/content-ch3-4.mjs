// Chapters Three and Four — rewritten to the Orwell/ASD-STE100 prose rules;
// tables, figures and citations unchanged.
export const blocks = [
  { t: "h1", text: "Chapter Three: Development Methodology" },

  { t: "h2", text: "3.1 Introduction" },
  { t: "p", text: "This chapter describes the methodology used to design, implement and evaluate the web-based Admin and Moderation System for the digital workforce marketplace platform. It details the research paradigm, the software development life cycle, and the analysis and modelling methods that turn high-level platform requirements into a secure, production-grade architecture. It also outlines the functional and non-functional requirements, the development tools, the domain of execution, and the deliverables that make up the platform's control plane. The chapter defines the diagrams used in the system design phase; they are described here and presented in Chapter Four, following established UML conventions (Rumbaugh et al., 2003). The methodology ensures that the module gives stakeholders a resilient, transparent and accountable trust infrastructure that protects platform participants and scales with growth." },

  { t: "h2", text: "3.2 Research Paradigm" },
  { t: "p", text: "This study applies an experimental engineering paradigm to the governance deficits of unmoderated digital labour platforms. The approach fits because the governance components — especially the authorization middleware and the immutable logging pipeline — behave deterministically, and only controlled tests confirm their correctness. The paradigm separates data acquisition, preprocessing, model training and validation, so the project verifies every architectural decision before it delivers the system to the industry partner. The full behavioural-flagging pipeline, in which a trained classifier would auto-triage incoming flags, remains a later extension. The delivered system does include a suggestion-only classifier trained on synthetic data (Chapter Five), and the governance pipeline supplies the human-in-the-loop foundation that ingests data, enforces rule-based workflows, and collects the labelled data future classifiers need." },

  { t: "h3", text: "3.2.1 Data Acquisition" },
  { t: "p", text: "Primary data collection maps the industry partner's terms of service, regional compliance guidelines and content policies into deterministic rules that route the moderation queue. A strict Non-Disclosure Agreement protects the partner's live user data, so development and testing use synthetic datasets generated in the development environment. A data generation tool populates the persistence layer with simulated data: user profiles with representative credentials, roles and locations; gig listings with text prone to simulated policy violations; moderation flags with varied user-reported severity; and behavioural anomalies such as compromised accounts, login spikes and payment circumvention. These payloads match the structure of live production data and are sufficient for functional and security testing." },

  { t: "h3", text: "3.2.2 Data Preprocessing" },
  { t: "p", text: "The payloads are normalised and structured before they reach the application server or the persistence layer. Raw strings and simulated reports become structured JSON objects that the Node.js API gateway parses strictly. The pipeline strips nulls from required fields, formats every timestamp as UTC, and maps qualitative values such as severity categories and account standing types to defined database enumerations. Operator authorization attributes become signed claims in the session metadata, forming the token payload the JWT-based authorization middleware requires." },

  { t: "h3", text: "3.2.3 Model Training" },
  { t: "p", text: "The delivered system trains two models on synthetic data generated with a fixed seed. The first is a Random Forest classifier that predicts, for each moderation flag, a severity class and a suggested action with a confidence score; it is compared against logistic regression and simple majority-class and keyword-rule baselines. The second is an Isolation Forest model that scores operator-activity windows for anomalies. Both components are advisory by design: they never change a flag, an account or a setting, and the operator always decides. The full behavioural-flagging pipeline, in which a trained classifier auto-triages incoming flags, remains a later extension. The delivered pipeline keeps flagged records in indexed database structures ready for algorithmic ingestion, and records the labelled decisions — model version, suggestion, and whether the operator followed or overrode it — that future models need, with no architectural rework." },

  { t: "h3", text: "3.2.4 Model Validation and Testing" },
  { t: "p", text: "Unit, integration and security tests validate the architecture in the development environment. Validation measures determinism and authorization strictness, not accuracy scores alone. The tests trigger simulated edge cases. They verify that flags above the risk threshold reach the high-priority moderator queue, that middleware blocks unauthorized access on every protected API endpoint, and that the audit engine captures every state change without loss or corruption. For immutability specifically, database-level tests issue unauthorized UPDATE and DELETE commands against the audit log table and confirm that the write-once constraint holds." },

  { t: "h2", text: "3.3 Software Development Methodology" },
  { t: "p", text: "The system was implemented with an Agile software development methodology over a ten-week sprint cycle. Agile fits because governance requirements track the evolving marketplace: the project needs fast prototyping, continuous feedback and incremental delivery to limit deployment risk. Agile breaks the module's broad requirements into independent feature sets that the project builds, reviews and improves in iterations. Stakeholder feedback resolves unclear requirements, while the four formal submission milestones keep completion predictable." },
  { t: "fig", caption: "Figure 3.1: Agile Software Process Template", file: "image2.png", widthCm: 14.5 },

  { t: "h3", text: "3.3.1 Requirements Elicitation" },
  { t: "p", text: "Development starts with structured requirements sessions with the industry partner's technical directors and operational team, plus a review of the existing participant-facing modules. Functional requirements are captured as Agile epics and user stories. The stories define each operator persona's exact capabilities; for example, one story states that a Moderator can escalate a high-stakes transaction dispute to a Super Admin without touching the historical logs. Non-functional requirements — performance thresholds, security expectations, availability targets — are captured separately and mapped to architectural decisions in the tools section." },

  { t: "h3", text: "3.3.2 Sprint Planning" },
  { t: "p", text: "The ten-week engineering lifecycle runs as five two-week sprints. Each sprint starts with planning: the team pulls deliverables from the product backlog, estimates them in story points and maps them to the four formal milestones. Priorities follow component dependencies: the database schema and JWT authentication middleware come first, because user management and the moderation queue depend on a working access control layer." },

  { t: "h3", text: "3.3.3 Iterative Development" },
  { t: "p", text: "Each sprint builds functional slices of the system. Development runs across the stack at once: Node.js and Express carry the REST API while React carries the matching interface views. At each sprint's end, a functional, testable panel increment is available for the partner to review in the staging environment. Sprint reviews give immediate feedback: usability problems, layout issues and data-display defects are caught early and added to the next sprint's backlog." },

  { t: "h3", text: "3.3.4 Coding and Development" },
  { t: "p", text: "Engineering tasks follow the architectural specifications strictly. Frontend engineers build reusable React.js components; backend engineers build modular, role-gated Node.js middleware chains for asynchronous requests. Security configurations, route gates and database constraints are implemented by hand and reviewed before merging. Database operations run inside transactions so no write is partial, and configuration lives in environment variables so credentials never reach the code. All version control follows the Git feature-branch workflow with conventional commit prefixes." },

  { t: "h3", text: "3.3.5 Testing and Deployment" },
  { t: "p", text: "A multi-tier test plan guards quality before each sprint deployment. Sanity checks confirm the code compiles without regressions. Functional black-box testing verifies user management operations and moderation queue routing. Performance logging watches API response times under simulated concurrent load. When the criteria are met, the verified increment deploys to the Azure Virtual Private Server and staging opens for partner review. A complete end-to-end verification of all three operator roles preceded the final deployment before the panel submission." },

  { t: "h3", text: "3.3.6 Justification of the Methodology" },
  { t: "p", text: "Agile fits this project because the governance module's requirements track a live marketplace that other teams build in parallel. Waterfall would demand a frozen specification before work starts; Agile accepts that the modules this module governs are still changing under separate teams. The sprint structure lets the module absorb interface changes without architectural rework. The partner's technical directors consult weekly, so each sprint review folds their expertise into the build and lowers the risk of delivering a technically correct but operationally wrong governance system (Alsaqqa et al., 2020)." },

  { t: "h2", text: "3.4 System Analysis and Design" },
  { t: "p", text: "System analysis and design connect business requirements to the software design. The module applies Object-Oriented Analysis and Design (OOAD), which breaks the architecture into reusable objects and central controllers. This approach supports scalability, security and maintainability. OOAD fits this project because the administrative domain has clearly defined, real-world entities (users, roles, flags, audit events and settings) that map naturally onto object-oriented classes and relational database tables (Shangaranarayanee & Sankar, 2016). The following subsections describe each diagram; the diagrams themselves are presented in Chapter Four." },

  { t: "h3", text: "3.4.1 Use Case Diagram" },
  { t: "p", text: "The Use Case Diagram sets the operational boundaries of the administration system and maps the three operator personas to the core workflows. The Viewer holds read-only permissions: this actor uses only the dashboard analytics and the read-only audit log filters. The Moderator is the primary human-in-the-loop enforcer: this actor can approve, reject and escalate items in the content moderation queue and can suspend non-administrative accounts. The Super Admin is the system authority: this actor assigns roles across all tiers, bans accounts permanently and changes global configuration in the settings panel." },

  { t: "h3", text: "3.4.2 Class Diagram" },
  { t: "p", text: "The Class Diagram gives a static view of the backend code: the properties, public methods and relationships of the core logic classes. The central entities include UserAccountManager, which handles account state changes such as suspensions and role assignments; ModerationEngine, which processes content flags — routing, prioritisation and escalation; and AuditLogger, an isolated service class that writes non-repudiable governance events to the persistence layer. Supporting classes include AuthController, which validates credentials and issues JWTs, and SettingsController, which reads and writes platform configuration keys. Each class declares private attributes and public methods, so encapsulation holds and modules do not leak into each other." },

  { t: "h3", text: "3.4.3 Entity Relationship Diagram (ERD)" },
  { t: "p", text: "The ERD shows the relational topology of the persistence layer: its entities and their cardinality. A one-to-many relationship links each flagged item in the flags table back to the reporting user. A role_permissions junction table bridges roles and permissions, and a user_roles junction table assigns roles to users. The audit_log entity sits outside every application cascade path: its rows survive account deletions, so no one can rewrite history, which implements the immutability requirement from the literature review (Yavuz, 2018; Han et al., 2024). The system_settings table holds key/value pairs with no dependency on the user model, so settings change without user context." },

  { t: "h3", text: "3.4.4 Database Schema" },
  { t: "p", text: "The physical schema follows the entities in the ERD and is optimised for integrity, query performance and append-only constraints. Primary keys are Universally Unique Identifiers, which prevents resource enumeration attacks. Indexes cover the foreign keys most used in filters — flag_status and log_timestamp — so date-range filtering and dashboard analytics stay fast. The audit_log schema defaults created_at to a server-generated UTC timestamp, so the application cannot backdate events. User emails are unique, and soft-delete flags replace hard deletes so related tables keep their references." },

  { t: "h3", text: "3.4.5 System Architecture" },
  { t: "p", text: "The system uses a decoupled, three-tier web architecture that separates presentation, logic and persistence. The presentation layer is a React.js single-page application that talks to the API with asynchronous JSON payloads over HTTPS. The application layer is a Node.js Express router that acts as the central control plane: every request passes through authentication, rate-limiting and RBAC authorisation middleware before it reaches a controller. The persistence layer is a PostgreSQL instance whose explicit role permissions enforce row-level security boundaries and write-once access paths on the audit log. Production runs on an Azure Virtual Private Server with Nginx as the reverse proxy for TLS termination, load distribution and transport-layer filtering." },

  { t: "h3", text: "3.4.6 Wireframes" },
  { t: "p", text: "Wireframes map the panel's data hierarchy, navigation layout and interaction patterns before implementation. A persistent left rail gives instant access to the four primary domains: Dashboard Analytics, User Control Centre, Moderation Queue and Audit Explorer. Destructive actions such as permanent account bans and system feature toggles sit behind two-step confirmation dialogs, so an operator cannot change state by accident. The wireframes are presented in Chapter Four, Section 4.2.6." },

  { t: "h2", text: "3.5 System Development Tools and Techniques" },
  { t: "p", text: "The stack choices maximise data integrity, align with the wider platform, and handle high-volume, I/O-bound security events efficiently. Table 3.1 lists each tool and technique, the system section it serves, and its purpose in the architecture." },
  { t: "table", caption: "Table 3.1: System Development Tools and Techniques", small: true,
    header: ["Tool/Technique", "Section", "Description"],
    widths: [22, 14, 64],
    rows: [
      ["React 19 + Vite 8 + Tailwind CSS 4", "Frontend",
       "Component-driven UI framework for the admin dashboard, moderation queue and audit log interfaces, styled with Tailwind CSS 4, which carries the design tokens from the design export. Vite provides hot module replacement during development, which shortens iteration."],
      ["Node.js + Express", "Backend API",
       "Asynchronous, non-blocking runtime for concurrent operator requests. Express provides a lightweight router for sequential middleware pipelines for authentication, rate-limiting and RBAC checks."],
      ["PostgreSQL", "Database",
       "Enterprise-grade relational DBMS. ACID transactions protect complex account state changes. INSERT-only constraints on the audit_log table enforce governance-grade immutability."],
      ["JSON Web Tokens (JWT)", "Authorization",
       "Stateless token-based session management. Signed JWTs carry role claims that middleware validates on every protected API request, so privilege boundaries hold without server-side session storage."],
      ["bcrypt", "Security",
       "Password hashing applied to all operator credentials before storage. Keeps plaintext credentials out of reach if the database leaks."],
      ["Python 3.12 + scikit-learn", "Model service",
       "Trains and serves the suggestion-only Random Forest severity/action classifier and the Isolation Forest operator-activity check; pandas and joblib support the data pipeline."],
      ["FastAPI + Uvicorn", "Model service",
       "HTTP layer for the model service. It binds to the loopback interface only and is never published through the web server."],
      ["Jest + Supertest", "Testing (API)",
       "Unit and integration tests for all Node.js API route handlers. Supertest issues HTTP requests without a running server instance. An 80% line-coverage target was set at design time; coverage was not measured in the delivered build."],
      ["Vitest + React Testing Library; pytest", "Testing (frontend, model)",
       "Component and client tests for the React interface, including the model client's timeout and failure paths; pytest covers the model service's data generation and prediction schema."],
      ["Figma", "UI Design",
       "High-fidelity wireframing for all administrative interface screens. The Double Diamond UX process defined operator workflows before implementation."],
      ["Git + GitHub", "Version Control",
       "Feature-branch workflow with conventional commit prefixes (feat:, fix:, test:, docs:, chore:), with requirement identifiers named in commit messages."],
      ["Azure VPS + Nginx", "Deployment",
       "Azure Virtual Private Server hosting with firewall configuration. Nginx acts as the reverse proxy for TLS termination, load distribution and security header injection."],
      ["Agile (Scrum-lite)", "Methodology",
       "Five two-week sprints aligned to formal submission gates. Sprint planning, review and retrospective cycles keep stakeholders aligned."],
    ] },

  { t: "h2", text: "3.6 System Deliverables" },
  { t: "p", text: "The project gives the industry partner a verified platform control plane: five core software modules plus operational documentation." },

  { t: "h3", text: "3.6.1 System Documentation" },
  { t: "p", text: "The codebase ships with a full technical specification. It maps the component topology and server routes, documents every API endpoint with its request payloads and response models (OpenAPI/Swagger), and gives step-by-step deployment guides, environment configuration schemas and data migration instructions. An operator manual covers standard moderation procedures, escalation criteria and risk controls for the three operator tiers." },

  { t: "h3", text: "3.6.2 Authentication Module" },
  { t: "p", text: "A stateless authentication module secures platform access. It manages operator login, hashes credentials with bcrypt and signs compact JWTs that carry role claims. It handles token refresh, invalidates compromised sessions, and provides the security context every administrative action needs. The authentication module is included as supporting context that completes the functional loop, consistent with the scope in Chapter One." },

  { t: "h3", text: "3.6.3 User Management Module" },
  { t: "p", text: "This module gives high-tier operators direct control over participant profiles. It searches accounts by name, role or status, updates account state, and suspends or permanently bans malicious or fraudulent profiles. Accounts are reviewed and their state controlled; they are not created or deleted here, because accounts originate in the marketplace platform. Only Super Admins assign roles; Moderators may suspend. The Audit Logging Module captures every action, so the record of account state changes is complete and immutable." },

  { t: "h3", text: "3.6.4 Content Moderation Queue Module" },
  { t: "p", text: "The moderation queue gathers flagged gig listings, abusive reviews, portfolio violations and disputed transactions in one prioritised list. Each entry shows its history beside the reported content, so operators decide with full context. Operators approve items to keep them visible, reject entries to remove them at once, or escalate complex disputes to a senior supervisor. Bulk approve and bulk reject reduce workload during high-volume flag events. Every moderation action is captured in the audit log." },

  { t: "h3", text: "3.6.5 Immutable Audit Logging Module" },
  { t: "p", text: "The audit log is the system's permanent record of administrative activity. It captures every operator action with the operator's identity, a server-generated UTC timestamp, the action type and the target entity, together with the outcome, the source address and a correlation identifier. The module is an INSERT-only table with no UPDATE or DELETE privileges granted to the application's database role, which satisfies the non-repudiation requirements in the literature review (Yavuz, 2018). The interface is read-only, with date-range and actor filters. CSV export is restricted to Moderators and Super Admins, enforced on the server, and gives filtered results for audit compliance and partner review." },

  { t: "h3", text: "3.6.6 System Settings Panel Module" },
  { t: "p", text: "The settings panel lets Super Admins change platform-wide state through a key/value interface. Feature toggles switch functions on or off without a deployment, and values such as queue thresholds or session timeouts adjust in the interface. The source documents define the settings interface but name no concrete configuration keys, so the demonstration uses clearly-labelled sample configuration rather than invented platform settings. The audit log captures every settings change, so modifications are traceable and attributable." },

  { t: "h1", text: "Chapter Four: System Analysis, Design and Architecture" },

  { t: "h2", text: "4.1 Introduction" },
  { t: "p", text: "This chapter presents the analysis, design and architecture of the Web-based Admin and Moderation System and its advisory machine-learning suggestion service. It outlines the requirements, user interactions, data flow and structure that define how the system works. The use case, sequence, ERD, class and activity diagrams show how users interact with the system, how processes flow and how data is organised; the architecture diagram and the wireframes complete the picture." },

  { t: "h2", text: "4.2 System Analysis and Design" },
  { t: "p", text: "The analysis identifies where traditional platform moderation falls short and states the functional and non-functional requirements that answer it. The design then defines how the solution operates, how users interact with it and how data is organised (Schuldt, 2017)." },
  { t: "p", text: "The use case diagram shows functions and user interactions, the sequence diagram shows activity flow, the ERD shows the database structure, the class diagram shows the system's objects, attributes and relationships, and the activity diagram models the moderation workflow end to end (Alyami et al., 2023; Kalinga, 2017)." },

  { t: "h3", text: "4.2.1 Use Case Diagram" },
  { t: "p", text: "The use case diagram shows the functional requirements, how the three operators (Super Admin, Moderator and Viewer) interact with the system, and what each needs for access." },
  { t: "fig", caption: "Figure 4.1: Use Case Diagram", file: "image3.png", widthCm: 11.5 },

  { t: "h3", text: "4.2.2 Sequence Diagram" },
  { t: "p", text: "Sequence diagrams show how operations run: they order the messages between components on a vertical time axis. In this system, the operator signs in and opens the dashboard, selects a flagged item in the moderation queue, and the system fetches an advisory severity and action suggestion from the machine-learning model service. The operator reviews the item, decides, and the decision is recorded immutably in the PostgreSQL database with its audit event. If the model service is unavailable, the queue still works and the suggestion area says so, so the model never blocks moderation. Figure 4.2 also shows the alternative flows: an unauthenticated request ends in HTTP 401 and an unauthorised one in HTTP 403." },
  { t: "fig", caption: "Figure 4.2: Sequence Diagram", file: "image4.png", widthCm: 15.8 },

  { t: "h3", text: "4.2.3 Entity Relation Diagram" },
  { t: "p", text: "An entity relationship diagram (ERD) depicts the relationships among the people, objects, concepts and events in an information technology system. This system's ERD uses Crow's Foot notation (Information Engineering notation), which shows cardinality — one-to-many, many-to-many — clearly, so the relationships behind the access control rules, the moderation pipeline and the immutable audit log are easy to read." },
  { t: "fig", caption: "Figure 4.3: Entity Relationship Diagram", file: "image5.png", widthCm: 15.2 },

  { t: "h3", text: "4.2.4 Class Diagram" },
  { t: "p", text: "The class diagram shows the system's main users and objects, their attributes and behaviours as classes, and the relationships between them (inheritance, composition and the rest)." },
  { t: "fig", caption: "Figure 4.4: Class Diagram", file: "image6.png", widthCm: 15.2 },

  { t: "h3", text: "4.2.5 Activity Diagram" },
  { t: "p", text: "The activity diagram models the moderation workflow as built. The system ingests a flagged item, scores it with the rule-based severity matrix and queues it. The Moderator reviews it and approves, rejects or escalates it. An escalated item moves to the Super Admin workflow, which either upholds the escalation with a ban or overrules it and approves the content. Every path ends in the transactional persistence layer, which commits the state change and the audit event together." },
  { t: "fig", caption: "Figure 4.5: Activity Diagram", file: "image7.png", widthCm: 11.5 },

  { t: "h3", text: "4.2.6 Wireframes" },
  { t: "p", text: "The wireframes blueprint the five operator-facing screens: login, dashboard, user management, moderation queue and audit explorer. They were redrawn on 24 November 2026 from the implemented layouts, after the visual upgrade (D-112), so they match the delivered interface; photographs appear as grey blocks under a scrim, and the text that sits over a photograph is shown in place. Implementation made two changes, recorded here: the role-switching control was removed because the session determines the operator's role and it must not be self-selectable, and the export's placeholder brand became the product brand, PamojaView. Each wireframe shows the persistent left-hand navigation rail, every console screen opens with a page head that carries its title and one sentence of purpose, and destructive actions such as permanent account bans sit behind a two-step confirmation pattern." },
  { t: "fig", caption: "Figure 4.6: Login Page Wireframe, Showing the Form Beside a Photograph with an Overlay Card", file: "image9.png", widthCm: 12.8 },
  { t: "fig", caption: "Figure 4.7: Dashboard Wireframe, Showing the Greeting Hero, Photo Shortcut Cards, Summary Metric Cards and a Recent Activity Feed", file: "image10.png", widthCm: 12.8 },
  { t: "fig", caption: "Figure 4.8: User Management Wireframe, Showing a Page Head, a Searchable Account Table and an Account Record Panel", file: "image11.png", widthCm: 12.8 },
  { t: "fig", caption: "Figure 4.9: Moderation Queue Wireframe, Showing a Page Head, a Filterable Table with Approve, Reject, and Escalate Actions and a Bulk Action Toolbar", file: "image12.png", widthCm: 12.8 },
  { t: "fig", caption: "Figure 4.10: Audit Log Explorer Wireframe, Showing a Page Head, Date-range Filters, a Paginated Read-only Table, and a CSV Export Control", file: "image13.png", widthCm: 12.8 },

  { t: "h3", text: "4.2.7 System Architecture" },
  { t: "p", text: "The architecture diagram shows the deployed three-tier environment: the React single-page application behind an Nginx reverse proxy on the Azure virtual private server, the Node.js and Express tier with its authentication, RBAC and rate-limiting middleware, and the PostgreSQL tier whose INSERT-only constraint protects the audit ledger. The diagram also marks the advisory model service, reachable only from the application tier and never exposed through the web server." },
  { t: "fig", caption: "Figure 4.11: System Architecture Diagram", file: "image8.png", widthCm: 15.8 },
];
