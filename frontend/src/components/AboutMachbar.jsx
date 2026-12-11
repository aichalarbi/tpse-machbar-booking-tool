import { useEffect, useState } from 'react';

const official = 'https://www.ptw.tu-darmstadt.de/studium/machbar_ptw/index.de.jsp';

const tourUrl = 'https://www.360grad.ptw.tu-darmstadt.de/?athx=356.55&atvx=14.11&fovx=115.00&startscene=scene_b0115';

const moodleUrl = 'https://moodle.tu-darmstadt.de/course/view.php?id=43885';

const equipment = [
    ['⚡', 'Elektroarbeitsplatz', 'Lötstation und Messtechnik', 'Electronics workstation', 'Soldering station and measurement equipment'],
    ['💻', 'PC-Arbeitsplätze', 'Konstruktions- und Designsoftware', 'PC workstations', 'Engineering and design software'],
    ['▣', '3D-Drucker', 'Bambu Lab H2D, Bambu Lab X1C, Ultimaker S5', '3D printers', 'Bambu Lab H2D, Bambu Lab X1C, Ultimaker S5'],
    ['✦', 'Lasercutter', '100-W-CO₂-Laser, 100 × 60 cm', 'Laser cutter', '100 W CO₂ laser, 100 × 60 cm'],
    ['🔧', 'Metallbearbeitung', 'Säulenbohrmaschine, Schleifbock, Handwerkzeuge, Winkelschleifer, Schlagschrauber, Multifunktionswerkzeug', 'Metalworking', 'Pillar drill, bench grinder, hand tools, angle grinder, impact driver, multitool'],
    ['🪚', 'Holzbearbeitung', 'Mobile Tischkreissäge, Schwingschleifer, Oberfräse', 'Woodworking', 'Portable table saw, orbital sander, router'],
    ['▤', 'Verbrauchsmaterial', 'M3–M10 Normteile, Holzschrauben, Widerstände 1 Ω–1 MΩ, Kondensatoren 10–50 V / 0,1–1000 µF, Dioden 2,7–1000 V, 0,25-mm²-Kabel, Schrumpfschlauch, Crimp-Werkzeug und Aderendhülsen', 'Consumables', 'M3–M10 fasteners, wood screws, resistors, capacitors, diodes, 0.25 mm² cable, heat shrink tubing, crimp tools and ferrules'],
    ['⌁', 'Versuchsaufbauten', 'Rigol DS1104Z-S Plus, ESP/Arduino Kits, Netzteil 0–30 V / 0–5 A, Messwerkzeuge, Multimeter', 'Experimental setups', 'Rigol DS1104Z-S Plus, ESP/Arduino kits, power supply 0–30 V / 0–5 A, measuring tools, multimeters'],
    ['✓', 'Schutzausrüstung (PSA)', 'Vorhanden, möglichst selbst mitbringen.', 'Personal protective equipment', 'Available; bring your own if possible.']
];

const team = [
    [
        'jan.png',
        'Jan Schulz-Nigmann M.Sc.',
        'Leiter der machBAR@PTW',
        'Wissenschaftlicher Mitarbeiter am PTW und Ansprechpartner für Projekte und Organisation.',
        'Head of machBAR@PTW',
        'Research associate and contact for projects and organisation.'
    ],
    [
        'sophie.png',
        'Dr.-Ing. Sophie Sandner',
        'Geschäftsmodell',
        'Wissenschaftliche Mitarbeiterin am PTW und Ansprechpartnerin für Fragen und Projekte zum Geschäftsmodell.',
        'Business model',
        'Research associate and contact for business model questions and projects.'
    ],
    [
        'christoph.png',
        'Christoph Schwarz',
        'Versuchsfeldtechniker',
        'Unterstützt dich bei Maschinen, Werkzeugen und technischen Projekten.',
        'Workshop technician',
        'Supports you with machines, tools and technical projects.'
    ]
];

const faq = [
    [
        'Für wen ist die Nutzung der machBAR vorgesehen?',
        'Who can use machBAR?',
        'Für alle Mitglieder der TU Darmstadt mit einer TU-ID, die im Moodle-Kurs eingeschrieben sind und die sich zu den angebotenen Terminen anmelden.',
        'All members of TU Darmstadt with a TU-ID who are enrolled in the Moodle course and register for the available appointments.'
    ],
    [
        'Wie funktioniert die Terminbuchung?',
        'How do I book an appointment?',
        'Die Terminbuchung erfolgt über unseren Moodle-Kurs, der darüber hinaus sowohl zur Ankündigung zukünftiger Termine als auch für die Bereitstellung weiterführender Informationen dient.\n\nZur Zeit bieten wir drei Arten von Terminen an. „Schnuppertage“ bieten euch die Möglichkeit, im Rahmen einer Führung die machBAR unverbindlich kennenzulernen und eure Fragen loszuwerden. „Ready, Set, Make!“ dient dazu, euch möglichst effizient in den Maschinen einzuweisen, sodass ihr sie eigenständig nutzen könnt. „Freies Werkeln“ gibt euch die Möglichkeit, unsere Infrastruktur eigenständig für eure Projekte zu nutzen.',
        'Appointments are booked through our Moodle course, which is also used to announce upcoming appointments and provide further information.\n\nWe currently offer three types of appointments. "Schnuppertage" allow you to explore machBAR through a guided tour and ask questions without any obligation. "Ready, Set, Make!" provides efficient machine-specific training so that you can use the machines independently. "Freies Werkeln" allows you to use our facilities independently for your own projects.'
    ],
    [
        'Gibt es regelmäßige Öffnungszeiten und wann sind diese?',
        'Are there regular opening hours?',
        'Regelmäßige Öffnungszeiten können wir aufgrund der Betreuungskoordination und den anderen Aktivitäten in der FlowFactory nur eingeschränkt gewährleisten. Wir setzen uns jetzt zum Anfang das Ziel, nach Möglichkeit jeden Montag und Donnerstag mindestens halbtags ein Terminangebot auf die Beine zu stellen. Die konkret angebotenen Termine könnt ihr über Moodle in der Regel mit einem Vorlauf von ca. einem Monat einsehen.',
        'Due to supervision arrangements and other activities in the FlowFactory, regular opening hours can only be guaranteed to a limited extent. Our initial goal is to offer appointments for at least half a day every Monday and Thursday whenever possible. Available appointments can usually be viewed on Moodle approximately one month in advance.'
    ],
    [
        'Was kostet mich die Nutzung der machBAR?',
        'How much does it cost to use machBAR?',
        'Da das Projekt aktuell aus PTW-Mitteln finanziert wird, entstehen für euch für die Nutzung vorerst keine Kosten. Ausschließlich für von uns gestelltes Material bitten wir euch, einen Unkostenbeitrag zu leisten. Da sich die machBAR langfristig jedoch auch selbst tragen soll, wird sich das Geschäftsmodell mittelfristig ggf. ändern. Sollte dieser Fall eintreten, werden wir euch frühzeitig über etwaige Änderungen informieren.',
        'As the project is currently funded by PTW, using machBAR is free of charge for the time being. We only ask for a contribution towards materials provided by us. Since machBAR aims to become financially self-sustaining in the long term, the business model may change in the future. If this happens, we will inform you in advance.'
    ],
    [
        'Was ist die Voraussetzung dafür, dass ich die Infrastruktur im Makerspace nutzen kann?',
        'What are the requirements for using the makerspace facilities?',
        'Wenn ihr das erste Mal im Makerspace seid, müsst ihr zunächst einen Haftungsausschluss unterzeichnen und eine kurze, ca. 5-minütige allgemeine Sicherheitsunterweisung zu den Räumlichkeiten absolvieren. Ab dann dürft ihr euch zu den angebotenen Terminen frei in der machBar bewegen. Für die Nutzung fast aller Maschinen und Gerätschaften sind darüber hinaus maschinenspezifische Einweisungen zu durchlaufen, bevor ihr sie nutzen dürft.',
        'When visiting the makerspace for the first time, you must sign a liability waiver and complete a short general safety briefing of approximately five minutes. Afterwards, you may move freely around machBAR during the available appointments. Almost all machines and equipment also require machine-specific training before you are allowed to use them.'
    ],
    [
        'Wie erhalte ich die maschinenspezifischen Einweisungen?',
        'How do I receive machine-specific training?',
        'Dafür ist die Terminserie „Ready, Set, Make!“ vorgesehen. Im Rahmen des dreistündigen Termins schaffen wir es in der Regel, Einweisungen für einen Großteil unserer Infrastruktur anzubieten.',
        'The "Ready, Set, Make!" appointment series is designed for this purpose. During the three-hour session, we can usually provide training for a large part of our equipment and facilities.'
    ],
    [
        'Welches Material ist vor Ort für euch verfügbar?',
        'What materials are available on site?',
        'Grundsätzlich solltet ihr das Material, das ihr für eure Projekte benötigt, selbst besorgen und mitbringen. Für einzelne Tätigkeiten halten wir das Material jedoch vor Ort für euch bereit. Beispielsweise haben wir eine Menge verschiedener Filamente für den 3D-Druck sowie ein umfangreiches Normteilesortiment vor Ort auf Lager.',
        'Generally, you should obtain and bring the materials required for your projects yourself. However, we provide materials on site for certain activities. For example, we stock a variety of filaments for 3D printing and an extensive range of standard components.'
    ],
    [
        'Wie erfolgt die Abrechnung von Verbrauchsmaterial?',
        'How are consumables charged?',
        'Wir haben den verschiedenen Materialien einen groben Kostenrahmen zugeordnet und bitten euch, den entstandenen Unkostenbeitrag über eine Barkasse vor Ort zu begleichen.',
        'We have assigned approximate prices to the different materials and ask you to pay the corresponding contribution using the cash box on site.'
    ],
    [
        'Entstehen zusätzliche Kosten für die Maschinennutzung, Werkzeugverbrauch etc.?',
        'Are there additional costs for machine usage or tool wear?',
        'Nein, vorerst entstehen hierfür keine zusätzlichen Kosten.',
        'No, there are currently no additional charges.'
    ],
    [
        'Welche Software wird vor Ort bereitgestellt?',
        'What software is available on site?',
        'Wir bieten euch zwei PC-Arbeitsplätze zur Nutzung vor Ort an. Dafür können wir euch vor Ort innerhalb von wenigen Minuten ein temporäres Nutzungskonto erstellen. An den Arbeitsplätzen stellen wir euch unter anderem die Nutzung von verschiedenen Slicern für den 3D-Druck (Cura, Bambu Studio, Orca), Lightburn (Lasercutter), Revoscan (3D-Scanner) bereit.',
        'We provide two PC workstations for use on site. A temporary user account can be created within a few minutes. The workstations provide various software applications, including slicers for 3D printing (Cura, Bambu Studio, Orca), Lightburn (laser cutter), and Revoscan (3D scanner).'
    ]
];

const teal = '#08799b';
const orange = '#e65405';
const pale = '#e1f0f3';

const paragraph = {
    lineHeight: 1.55,
    color: '#454545'
};

const card = {
    boxSizing: 'border-box',
    border: '1px solid #dce5e8',
    borderRadius: 12,
    padding: 20,
    background: 'white',
    boxShadow: '0 2px 6px #00000008'
};

const heading = {
    fontSize: 28,
    margin: '0 0 18px'
};

const cardHeading = {
    margin: '10px 0',
    fontSize: 18
};

const cardParagraph = {
    ...paragraph,
    fontSize: 15,
    marginBottom: 0
};

const navLink = {
    color: 'inherit',
    textDecoration: 'none',
    padding: 8,
    borderRadius: 5
};

const navButton = {
    font: 'inherit',
    color: 'inherit',
    border: 0,
    background: 'transparent',
    cursor: 'pointer',
    padding: 8,
    borderRadius: 5
};

const button = {
    display: 'inline-block',
    background: orange,
    color: 'white',
    textDecoration: 'none',
    padding: '13px 22px',
    borderRadius: 7,
    fontWeight: 600,
    boxSizing: 'border-box'
};

const section = {
    margin: '48px 0'
};

const link = {
    color: '#006d8c'
};

function SectionHeading({ children, accent = true }) {
    return (
        <h2 style={heading}>
            {children}

            {accent && (
                <span
                    aria-hidden="true"
                    style={{
                        display: 'block',
                        width: 52,
                        height: 4,
                        background: orange,
                        marginTop: 8,
                        borderRadius: 2
                    }}
                />
            )}
        </h2>
    );
}

export default function AboutMachbar({ language, setLanguage, t }) {

    const [mobile, setMobile] = useState(
        () => typeof window !== 'undefined' &&
            window.matchMedia('(max-width: 750px)').matches
    );

    useEffect(() => {
        const query = window.matchMedia('(max-width: 750px)');
        const update = () => setMobile(query.matches);

        update();
        query.addEventListener('change', update);

        const previous = {
            margin: document.body.style.margin,
            background: document.body.style.background
        };

        document.body.style.margin = '0';
        document.body.style.background = 'white';

        return () => {
            query.removeEventListener('change', update);
            document.body.style.margin = previous.margin;
            document.body.style.background = previous.background;
        };
    }, []);

    const grid = {
        display: 'grid',
        gridTemplateColumns: mobile
            ? '1fr'
            : 'repeat(3, minmax(0, 1fr))',
        gap: 16,
        margin: '20px 0'
    };

    const de = language === 'de';
    const tr = (a, b) => de ? a : b;

    return (
        <div
            lang={language}
            style={{
                fontFamily: 'Arial, sans-serif',
                color: '#171717',
                background: 'white',
                minHeight: '100vh'
            }}
        >

            <header style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '20px 3%',
                gap: 20,
                flexWrap: 'wrap'
            }}>

                <a
                    style={{
                        display: 'flex',
                        alignItems: 'center'
                    }}
                    href="/"
                >
                    <img
                        style={{
                            width: 120,
                            borderRight: '2px solid #c5d3e0',
                            paddingRight: 10,
                            boxSizing: 'border-box'
                        }}
                        src="/images/tu darmstadt-logo.png"
                        alt="TU Darmstadt"
                    />

                    <img
                        style={{ width: 80 }}
                        src="/images/machbar-logo.png"
                        alt="machBAR"
                    />
                </a>

                <nav
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: mobile ? 4 : 16,
                        flexWrap: 'wrap'
                    }}
                    aria-label={tr(
                        'Hauptnavigation',
                        'Main navigation'
                    )}
                >

                    <a style={navLink} href="/">
                        {t.start}
                    </a>

                    <a style={navLink} href="/anmelden">
                        {t.login}
                    </a>

                    <a
                        style={{
                            ...navLink,
                            background: '#d9f1fa'
                        }}
                        href="/machbar"
                        aria-current="page"
                    >
                        {t.about}
                    </a>

                    <button
                        style={{
                            ...navButton,
                            background: de
                                ? '#d9f1fa'
                                : 'transparent'
                        }}
                        aria-pressed={de}
                        onClick={() => setLanguage('de')}
                    >
                        DE
                    </button>

                    <span>|</span>

                    <button
                        style={{
                            ...navButton,
                            background: !de
                                ? '#d9f1fa'
                                : 'transparent'
                        }}
                        aria-pressed={!de}
                        onClick={() => setLanguage('en')}
                    >
                        EN
                    </button>

                </nav>
            </header>

            <section style={{
                display: 'grid',
                gridTemplateColumns: mobile
                    ? '1fr'
                    : '1fr 1fr',
                alignItems: 'center',
                gap: 24,
                padding: mobile
                    ? 20
                    : '24px 0 24px 4%'
            }}>

                <div>

                    <div style={{
                        fontSize: 'clamp(35px, 5vw, 80px)',
                        fontWeight: 700,
                        color: teal,
                        letterSpacing: -2
                    }}>
                        machBAR
                        <span style={{ color: orange }}>@</span>
                        PTW
                    </div>

                    <h1 style={{
                        fontSize: 'clamp(26px, 3vw, 44px)',
                        margin: '14px 0'
                    }}>
                        {tr(
                            'Die machBAR@PTW der FlowFactory',
                            'machBAR@PTW at the FlowFactory'
                        )}
                    </h1>

                    <p style={paragraph}>
                        {tr(
                            'Die machBAR@PTW in der FlowFactory ist dein Ort zum Tüfteln, Bauen und Ausprobieren. Hier triffst du auf andere Studierende und Lehrende der TU Darmstadt, kannst Ideen teilen und eigene Projekte Wirklichkeit werden lassen.',
                            'machBAR@PTW is your place to build, experiment and create. Meet students and teaching staff at TU Darmstadt, share ideas and bring your own projects to life.'
                        )}
                    </p>

                    <a style={button} href="/neuer-termin">
                        {t.bookNow}
                    </a>

                </div>

                <img
                    style={{
                        width: '100%',
                        display: 'block'
                    }}
                    src="/images/machbar.png"
                    alt={tr(
                        'Einblick in die machBAR',
                        'Inside machBAR'
                    )}
                />

            </section>

            <div style={{
                display: 'grid',
                gridTemplateColumns: mobile
                    ? 'repeat(2, 1fr)'
                    : 'repeat(4, 1fr)',
                background: pale,
                padding: '24px 4%',
                gap: 12,
                textAlign: 'center'
            }}>

                {[
                    ['📐', 'Rund 150 m²', 'Around 150 m²'],
                    ['🔧', 'Moderne Ausstattung', 'Modern equipment'],
                    ['💡', 'Projekte umsetzen', 'Bring ideas to life'],
                    ['🤝', 'Kreativer Austausch', 'Creative collaboration']
                ].map(([i, a, b]) => (
                    <div key={a}>

                        <span style={{
                            display: 'block',
                            fontSize: 30,
                            marginBottom: 8
                        }}>
                            {i}
                        </span>

                        <strong>{tr(a, b)}</strong>

                    </div>
                ))}

            </div>

            <main style={{
                maxWidth: 1200,
                margin: 'auto',
                padding: mobile
                    ? '0 18px'
                    : '0 28px',
                boxSizing: 'border-box'
            }}>

                <section style={section}>

                    <SectionHeading>
                        {tr('Über uns', 'About us')}
                    </SectionHeading>

                    <p style={paragraph}>
                        {tr(
                            'Auf rund 150 Quadratmetern findest du moderne Maschinen und hochwertige Werkzeuge für die Holz-, Metall- und Kunststoffbearbeitung sowie für Elektronikarbeiten. Egal ob erster Prototyp, Uni-Projekt oder fertiges Modell – hier kannst du deine Ideen direkt umsetzen.',
                            'Around 150 square metres offer modern machines and quality tools for wood, metal, plastics and electronics. From a first prototype to a university project or finished model, you can turn your ideas into reality.'
                        )}
                    </p>

                    <SectionHeading>
                        {tr(
                            'Das machBAR-Team',
                            'The machBAR team'
                        )}
                    </SectionHeading>

                    <div style={grid}>

                        {team.map(([photo, name, role, desc, er, ed]) => (
                            <article style={card} key={name}>

                                <img
                                    style={{
                                        display: 'block',
                                        width: 180,
                                        height: 180,
                                        maxWidth: '100%',
                                        objectFit: 'contain',
                                        margin: '0 auto 16px'
                                    }}
                                    src={`/images/${photo}`}
                                    alt={name}
                                />

                                <h3 style={cardHeading}>
                                    {name}
                                </h3>

                                <strong>{tr(role, er)}</strong>

                                <p style={cardParagraph}>
                                    {tr(desc, ed)}
                                </p>

                            </article>
                        ))}

                    </div>

                </section>

                <section style={section}>

                    <SectionHeading>
                        {tr(
                            'Wie ist die machBAR ausgestattet?',
                            'What equipment is available?'
                        )}
                    </SectionHeading>

                    <p style={paragraph}>
                        {tr(
                            'Eine Social Area mit Präsentationsmöglichkeiten, Whiteboards und Arbeitsplätzen bietet Raum für kreative Zusammenarbeit. Der Werkstattbereich bietet moderne Ausstattung für handwerkliche Kleinprojekte.',
                            'A social area with presentation facilities, whiteboards and workspaces supports collaboration. The workshop provides modern equipment for small practical projects.'
                        )}
                    </p>

                    <div style={grid}>

                        {equipment.map(([i, a, b, c, d]) => (
                            <article
                                style={{
                                    ...card,
                                    borderLeft: `4px solid ${teal}`
                                }}
                                key={a}
                            >

                                <span style={{
                                    fontSize: 26,
                                    color: teal
                                }}>
                                    {i}
                                </span>

                                <h3 style={cardHeading}>
                                    {tr(a, c)}
                                </h3>

                                <p style={cardParagraph}>
                                    {tr(b, d)}
                                </p>

                            </article>
                        ))}

                    </div>

                </section>

                <section style={{
                    ...section,
                    background: teal,
                    color: 'white',
                    padding: 28,
                    borderRadius: '24px 8px',
                    display: 'flex',
                    alignItems: mobile
                        ? 'flex-start'
                        : 'center',
                    flexDirection: mobile
                        ? 'column'
                        : 'row',
                    justifyContent: 'space-between',
                    gap: 20
                }}>

                    <div>

                        <SectionHeading accent={false}>
                            {tr(
                                'Entdecke die machBAR im 360°-Rundgang!',
                                'Discover machBAR in a 360° tour!'
                            )}
                        </SectionHeading>

                        <p style={{
                            ...paragraph,
                            color: 'white',
                            margin: 0
                        }}>
                            {tr(
                                'Erkunde die machBAR virtuell auf der offiziellen Website.',
                                'Explore machBAR virtually on the official website.'
                            )}
                        </p>

                    </div>

                    <a
                        style={button}
                        href={tourUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        {tr(
                            'Zum Rundgang ↗',
                            'Explore the tour ↗'
                        )}
                    </a>

                </section>

                <section style={section}>

                    <SectionHeading>FAQ</SectionHeading>

                    {faq.map(([a, b, c, d], index) => (
                        <details
                            key={a}
                            style={{
                                border: '1px solid #dce5e8',
                                borderRadius: 7,
                                margin: '8px 0',
                                padding: '14px 18px'
                            }}
                        >

                            <summary style={{
                                cursor: 'pointer',
                                fontWeight: 600
                            }}>
                                {tr(a, b)}
                            </summary>

                            <p style={{
                                ...paragraph,
                                whiteSpace: 'pre-line'
                            }}>
                                {tr(c, d)}
                            </p>

                            {index === 1 && (
                                <a
                                    style={link}
                                    href={moodleUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    {tr(
                                        'Zum Moodle-Kurs ↗',
                                        'Open Moodle course ↗'
                                    )}
                                </a>
                            )}

                        </details>
                    ))}

                </section>

                <section style={section}>

                    <SectionHeading>
                        {tr(
                            'Erfahre mehr über uns und das PTW!',
                            'Learn more about us and PTW!'
                        )}
                    </SectionHeading>

                    <h3 style={cardHeading}>
                        {tr(
                            'Forsche mit uns für die Produktion von morgen!',
                            'Research with us for the production of tomorrow!'
                        )}
                    </h3>

                    <p style={paragraph}>
                        {tr(
                            'Mehr als 70 wissenschaftliche Mitarbeiter:innen forschen in den Gruppen TEC, ETA, CiP und MiP. Unsere Vision: nachhaltige Produktion durch Resilienz, Reaktionsfähigkeit und Ressourceneffizienz.',
                            'More than 70 researchers work in TEC, ETA, CiP and MiP. Our vision is sustainable production through resilience, responsiveness and resource efficiency.'
                        )}
                    </p>

                    <div style={grid}>

                        {[
                            [
                                'Forschung',
                                'Praxisnahe Lösungen mit wissenschaftlichen Methoden und im Dialog mit der Industrie.',
                                'Research',
                                'Practical solutions through scientific methods and industry dialogue.'
                            ],
                            [
                                'Lehre',
                                'Anwendungsbezogene Lehre und Förderung der Problemlösungskompetenz.',
                                'Teaching',
                                'Applied teaching and problem-solving skills.'
                            ],
                            [
                                'Transfer',
                                'Gemeinsame Innovation und Qualifizierung von Fach- und Führungskräften.',
                                'Transfer',
                                'Joint innovation and professional development.'
                            ]
                        ].map(([a, b, c, d]) => (
                            <article style={card} key={a}>

                                <h3 style={cardHeading}>
                                    {tr(a, c)}
                                </h3>

                                <p style={cardParagraph}>
                                    {tr(b, d)}
                                </p>

                            </article>
                        ))}

                    </div>

                    <h3 style={cardHeading}>
                        {tr(
                            'Unsere Lern- und Forschungsumgebung',
                            'Our learning and research environment'
                        )}
                    </h3>

                    <div style={grid}>

                        {[
                            [
                                'Prozesslernfabrik CiP',
                                'Center für industrielle Produktivität',
                                'Center for industrial productivity'
                            ],
                            [
                                'ETA-Fabrik',
                                'Energietechnologien und Anwendungen in der Produktion',
                                'Energy technologies and applications in production'
                            ],
                            [
                                'FlowFactory',
                                'Forschungsneubau der Zukunft',
                                'Future research facility'
                            ],
                            [
                                'TEC-Lab',
                                'Versuchsfeld Fertigungstechnik',
                                'Manufacturing technology laboratory'
                            ],
                            [
                                'AMC',
                                'Additive Manufacturing Center',
                                'Additive Manufacturing Center'
                            ]
                        ].map(([a, b, c]) => (
                            <article style={card} key={a}>

                                <h3 style={cardHeading}>
                                    {a}
                                </h3>

                                <p style={cardParagraph}>
                                    {tr(b, c)}
                                </p>

                            </article>
                        ))}

                    </div>

                </section>

            </main>

            <footer style={{
                background: pale,
                padding: '40px max(5%, calc((100% - 1144px) / 2))'
            }}>

                <SectionHeading>
                    {tr(
                        'Du hast noch Fragen?',
                        'Any questions?'
                    )}
                </SectionHeading>

                <p style={paragraph}>
                    {tr(
                        'Dann melde dich gerne bei:',
                        'Get in touch with:'
                    )}
                </p>

                <strong>Jan Schulz-Nigmann</strong>

                <p style={paragraph}>
                    {tr(
                        'Wissenschaftlicher Mitarbeiter am PTW',
                        'Research associate at PTW'
                    )}
                </p>

                <a
                    style={link}
                    href={official}
                    target="_blank"
                    rel="noreferrer"
                >
                    {tr(
                        'Kontakt und Anfahrt auf der offiziellen Website',
                        'Contact and directions on the official website'
                    )} ↗
                </a>

                <h3 style={{ color: teal }}>
                    {tr(
                        'Wir freuen uns auf Dich!',
                        'We look forward to seeing you!'
                    )}
                </h3>

            </footer>

        </div>
    );
}