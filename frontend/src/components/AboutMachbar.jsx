import './AboutMachbar.css';

const official = 'https://www.ptw.tu-darmstadt.de/studium/machbar_ptw/index.de.jsp';

const tourUrl = 'https://www.360grad.ptw.tu-darmstadt.de/?athx=356.55&atvx=14.11&fovx=115.00&startscene=scene_b0115';

const equipment = [
 ['⚡','Elektroarbeitsplatz','Lötstation und Messtechnik','Electronics workstation','Soldering station and measurement equipment'],
 ['💻','PC-Arbeitsplätze','Konstruktions- und Designsoftware','PC workstations','Engineering and design software'],
 ['▣','3D-Drucker','Bambu Lab H2D, Bambu Lab X1C, Ultimaker S5','3D printers','Bambu Lab H2D, Bambu Lab X1C, Ultimaker S5'],
 ['✦','Lasercutter','100-W-CO₂-Laser, 100 × 60 cm','Laser cutter','100 W CO₂ laser, 100 × 60 cm'],
 ['🔧','Metallbearbeitung','Säulenbohrmaschine, Schleifbock, Handwerkzeuge, Winkelschleifer, Schlagschrauber, Multifunktionswerkzeug','Metalworking','Pillar drill, bench grinder, hand tools, angle grinder, impact driver, multitool'],
 ['🪚','Holzbearbeitung','Mobile Tischkreissäge, Schwingschleifer, Oberfräse','Woodworking','Portable table saw, orbital sander, router'],
 ['▤','Verbrauchsmaterial','M3–M10 Normteile, Holzschrauben, Widerstände 1 Ω–1 MΩ, Kondensatoren 10–50 V / 0,1–1000 µF, Dioden 2,7–1000 V, 0,25-mm²-Kabel, Schrumpfschlauch, Crimp-Werkzeug und Aderendhülsen','Consumables','M3–M10 fasteners, wood screws, resistors, capacitors, diodes, 0.25 mm² cable, heat shrink tubing, crimp tools and ferrules'],
 ['⌁','Versuchsaufbauten','Rigol DS1104Z-S Plus, ESP/Arduino Kits, Netzteil 0–30 V / 0–5 A, Messwerkzeuge, Multimeter','Experimental setups','Rigol DS1104Z-S Plus, ESP/Arduino kits, power supply 0–30 V / 0–5 A, measuring tools, multimeters'],
 ['✓','Schutzausrüstung (PSA)','Vorhanden, möglichst selbst mitbringen.','Personal protective equipment','Available; bring your own if possible.']
];

const team = [
 ['jan.png','Jan Schulz-Nigmann M.Sc.','Leiter der machBAR@PTW','Wissenschaftlicher Mitarbeiter am PTW und Ansprechpartner für Projekte und Organisation.','Head of machBAR@PTW','Research associate and contact for projects and organisation.'],
 ['sophie.png','Dr.-Ing. Sophie Sandner','Geschäftsmodell','Wissenschaftliche Mitarbeiterin am PTW und Ansprechpartnerin für Fragen und Projekte zum Geschäftsmodell.','Business model','Research associate and contact for business model questions and projects.'],
 ['christoph.png','Christoph Schwarz','Versuchsfeldtechniker','Unterstützt dich bei Maschinen, Werkzeugen und technischen Projekten.','Workshop technician','Supports you with machines, tools and technical projects.']
];

const faq = [
 ['Für wen ist die Nutzung der machBAR vorgesehen?','Who can use machBAR?'],
 ['Wie funktioniert die Terminbuchung?','How do I book an appointment?'],
 ['Gibt es regelmäßige Öffnungszeiten und wann sind diese?','What are the opening hours?'],
 ['Was kostet mich die Nutzung der machBAR?','How much does it cost?'],
 ['Was ist die Voraussetzung für die Nutzung der Infrastruktur?','What are the requirements for using the facilities?'],
 ['Wie erhalte ich die maschinenspezifischen Einweisungen?','How do I receive machine-specific training?'],
 ['Welches Material ist vor Ort verfügbar?','What materials are available?'],
 ['Wie erfolgt die Abrechnung von Verbrauchsmaterial?','How are consumables charged?'],
 ['Entstehen zusätzliche Kosten für Maschinennutzung oder Werkzeugverbrauch?','Are there additional machine or tool usage fees?','Nein, vorerst entstehen hierfür keine zusätzlichen Kosten.','No, there are currently no additional charges.'],
 ['Welche Software wird vor Ort bereitgestellt?','What software is available?','Zwei PC-Arbeitsplätze mit temporärem Nutzungskonto: Cura, Bambu Studio, Orca, Lightburn und Revoscan.','Two PC workstations with temporary accounts: Cura, Bambu Studio, Orca, Lightburn and Revoscan.']
];

export default function AboutMachbar({ language, setLanguage, t }) {
 const de = language === 'de';
 const tr = (a, b) => de ? a : b;

 return (
  <div className="mb-about" lang={language}>

   <header className="mb-header">
    <a className="mb-logos" href="/">
     <img src="/images/tu darmstadt-logo.png" alt="TU Darmstadt"/>
     <img src="/images/machbar-logo.png" alt="machBAR"/>
    </a>

    <nav aria-label={tr('Hauptnavigation','Main navigation')}>
     <a href="/">{t.start}</a>
     <a href="/anmelden">{t.login}</a>
     <a className="mb-active" href="/machbar" aria-current="page">
      {t.about}
     </a>

     <button aria-pressed={de} onClick={() => setLanguage('de')}>
      DE
     </button>

     <span>|</span>

     <button aria-pressed={!de} onClick={() => setLanguage('en')}>
      EN
     </button>
    </nav>
   </header>

   <section className="mb-hero">
    <div>
     <div className="mb-brand">
      machBAR<span>@</span>PTW
     </div>

     <h1>
      {tr(
       'Die machBAR@PTW der FlowFactory',
       'machBAR@PTW at the FlowFactory'
      )}
     </h1>

     <p>
      {tr(
       'Die machBAR@PTW in der FlowFactory ist dein Ort zum Tüfteln, Bauen und Ausprobieren. Hier triffst du auf andere Studierende und Lehrende der TU Darmstadt, kannst Ideen teilen und eigene Projekte Wirklichkeit werden lassen.',
       'machBAR@PTW is your place to build, experiment and create. Meet students and teaching staff at TU Darmstadt, share ideas and bring your own projects to life.'
      )}
     </p>

     <a className="mb-button" href="/neuer-termin">
      {t.bookNow}
     </a>
    </div>

    <img
     src="/images/machbar.png"
     alt={tr('Einblick in die machBAR','Inside machBAR')}
    />
   </section>

   <div className="mb-highlights">
    {[
     ['📐','Rund 150 m²','Around 150 m²'],
     ['🔧','Moderne Ausstattung','Modern equipment'],
     ['💡','Projekte umsetzen','Bring ideas to life'],
     ['🤝','Kreativer Austausch','Creative collaboration']
    ].map(([i,a,b]) => (
     <div key={a}>
      <span>{i}</span>
      <strong>{tr(a,b)}</strong>
     </div>
    ))}
   </div>

   <main className="mb-content">

    <section>
     <h2>{tr('Über uns','About us')}</h2>

     <p>
      {tr(
       'Auf rund 150 Quadratmetern findest du moderne Maschinen und hochwertige Werkzeuge für die Holz-, Metall- und Kunststoffbearbeitung sowie für Elektronikarbeiten. Egal ob erster Prototyp, Uni-Projekt oder fertiges Modell – hier kannst du deine Ideen direkt umsetzen.',
       'Around 150 square metres offer modern machines and quality tools for wood, metal, plastics and electronics. From a first prototype to a university project or finished model, you can turn your ideas into reality.'
      )}
     </p>

     <h2>{tr('Das machBAR-Team','The machBAR team')}</h2>

     <div className="mb-grid">
      {team.map(([photo,name,role,desc,er,ed]) => (
       <article className="mb-card" key={name}>
        <img className="mb-team-photo" src={`/images/${photo}`} alt={name} />
        <h3>{name}</h3>
        <strong>{tr(role,er)}</strong>
        <p>{tr(desc,ed)}</p>
       </article>
      ))}
     </div>
    </section>

    <section>
     <h2>
      {tr(
       'Wie ist die machBAR ausgestattet?',
       'What equipment is available?'
      )}
     </h2>

     <p>
      {tr(
       'Eine Social Area mit Präsentationsmöglichkeiten, Whiteboards und Arbeitsplätzen bietet Raum für kreative Zusammenarbeit. Der Werkstattbereich bietet moderne Ausstattung für handwerkliche Kleinprojekte.',
       'A social area with presentation facilities, whiteboards and workspaces supports collaboration. The workshop provides modern equipment for small practical projects.'
      )}
     </p>

     <div className="mb-grid">
      {equipment.map(([i,a,b,c,d]) => (
       <article className="mb-card mb-equipment" key={a}>
        <span>{i}</span>
        <h3>{tr(a,c)}</h3>
        <p>{tr(b,d)}</p>
       </article>
      ))}
     </div>
    </section>

    <section className="mb-tour">
     <div>
      <h2>
       {tr(
        'Entdecke die machBAR im 360°-Rundgang!',
        'Discover machBAR in a 360° tour!'
       )}
      </h2>

      <p>
       {tr(
        'Erkunde die machBAR virtuell auf der offiziellen Website.',
        'Explore machBAR virtually on the official website.'
       )}
      </p>
     </div>

     <a
      className="mb-button"
      href={tourUrl}
      target="_blank"
      rel="noopener noreferrer"
     >
      {tr('Zum Rundgang ↗','Explore the tour ↗')}
     </a>
    </section>

    <section>
     <h2>FAQ</h2>

     {faq.map(([a,b,c,d]) => (
      <details key={a}>
       <summary>{tr(a,b)}</summary>

       <p>
        {c ? tr(c,d) : (
         <a
          href={official}
          target="_blank"
          rel="noreferrer"
         >
          {tr(
           'Antwort auf der offiziellen machBAR-Website',
           'Answer on the official machBAR website'
          )} ↗
         </a>
        )}
       </p>
      </details>
     ))}
    </section>

    <section>
     <h2>
      {tr(
       'Erfahre mehr über uns und das PTW!',
       'Learn more about us and PTW!'
      )}
     </h2>

     <h3>
      {tr(
       'Forsche mit uns für die Produktion von morgen!',
       'Research with us for the production of tomorrow!'
      )}
     </h3>

     <p>
      {tr(
       'Mehr als 70 wissenschaftliche Mitarbeiter:innen forschen in den Gruppen TEC, ETA, CiP und MiP. Unsere Vision: nachhaltige Produktion durch Resilienz, Reaktionsfähigkeit und Ressourceneffizienz.',
       'More than 70 researchers work in TEC, ETA, CiP and MiP. Our vision is sustainable production through resilience, responsiveness and resource efficiency.'
      )}
     </p>

     <div className="mb-grid">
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
      ].map(([a,b,c,d]) => (
       <article className="mb-card" key={a}>
        <h3>{tr(a,c)}</h3>
        <p>{tr(b,d)}</p>
       </article>
      ))}
     </div>

     <h3>
      {tr(
       'Unsere Lern- und Forschungsumgebung',
       'Our learning and research environment'
      )}
     </h3>

     <div className="mb-grid">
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
      ].map(([a,b,c]) => (
       <article className="mb-card" key={a}>
        <h3>{a}</h3>
        <p>{tr(b,c)}</p>
       </article>
      ))}
     </div>
    </section>

   </main>

   <footer className="mb-contact">
    <h2>{tr('Du hast noch Fragen?','Any questions?')}</h2>

    <p>{tr('Dann melde dich gerne bei:','Get in touch with:')}</p>

    <strong>Jan Schulz-Nigmann</strong>

    <p>
     {tr(
      'Wissenschaftlicher Mitarbeiter am PTW',
      'Research associate at PTW'
     )}
    </p>

    <a href={official} target="_blank" rel="noreferrer">
     {tr(
      'Kontakt und Anfahrt auf der offiziellen Website',
      'Contact and directions on the official website'
     )} ↗
    </a>

    <h3>
     {tr(
      'Wir freuen uns auf Dich!',
      'We look forward to seeing you!'
     )}
    </h3>
   </footer>

  </div>
 );
}