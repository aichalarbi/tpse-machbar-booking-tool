
import { useState, useEffect } from "react";

const API_URL = "http://localhost:3000";



// Geräte nach Terminart
const geraeteNachArt = {
  "Freies Werkeln": [
    "3D-Drucker Bambu Lab H2D",
    "3D-Drucker Bambu Lab X1C",
    "3D-Drucker Ultimaker S5",
    "Lasercutter",
    "Tischkreissäge",
    "Säulenbohrmaschine",
    "Schleifbock",
    "Oberfräse",
    "Lötstation",
    "Oszilloskop"
  ],

  "Ready, Set, Make": [
    "3D-Drucker Bambu Lab X1C",
    "Lasercutter",
    "Lötstation"
  ]
};


// ===== HILFSFUNKTIONEN =====

function alsText(d) {
  const monat = String(d.getMonth() + 1).padStart(2, "0");
  const tag = String(d.getDate()).padStart(2, "0");

  return `${d.getFullYear()}-${monat}-${tag}`;
}

function inTagen(x) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + x);

  return d;
}

function fehlerText(error, t) {
  if (error instanceof TypeError) {
    return t.serverUnreachable;
  }

  return error.message;
}


function istVorbei(termin) {
  const heute = alsText(new Date());

  if (termin.date < heute) {
    return true;
  }

  if (termin.date > heute) {
    return false;
  }

  const jetzt = new Date();

  const [stunden, minuten] = termin.endTime
    .split(":")
    .map(Number);

  return (
    stunden * 60 + minuten <=
    jetzt.getHours() * 60 + jetzt.getMinutes()
  );
}


// ===== DESIGN =====

const karte = {
  backgroundColor: "white",
  padding: "22px",
  borderRadius: "12px",
  marginBottom: "18px",
  border: "1px solid #e5eaf0"
};

const feld = {
  flex: "1 1 220px",
  minWidth: "200px"
};

const eingabe = {
  width: "100%",
  boxSizing: "border-box",
  padding: "12px",
  border: "1px solid #d5dce5",
  borderRadius: "8px",
  fontSize: "14px",
  backgroundColor: "white"
};

function knopf(aktiv) {
  return {
    padding: "12px 18px",
    marginRight: "8px",
    marginBottom: "8px",
    borderRadius: "8px",
    border: aktiv ? "1px solid #0789b5" : "1px solid #d5dce5",
    backgroundColor: aktiv ? "#0789b5" : "white",
    color: aktiv ? "white" : "#24445d",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "14px"
  };
}

// ===== KALENDER =====

function Kalender({ language, t, buchbareTage, gewaehlt, onWaehlen }) {

  const [monat, setMonat] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [sprungErfolgt, setSprungErfolgt] = useState(false);

  const locale = language === "de" ? "de-DE" : "en-US";
  const heute = alsText(new Date());
  const jetzt = new Date();

  // Beim ersten Laden in den Monat mit dem ersten freien Tag springen
  useEffect(() => {
    if (sprungErfolgt || buchbareTage.length === 0) return;

    const erster = [...buchbareTage].sort()[0];
    const [j, m] = erster.split("-").map(Number);

    setMonat(new Date(j, m - 1, 1));
    setSprungErfolgt(true);
  }, [buchbareTage]);

  const jahr = monat.getFullYear();
  const monatIndex = monat.getMonth();

  const tageImMonat = new Date(jahr, monatIndex + 1, 0).getDate();

  // Montag = 0 ... Sonntag = 6
  const leereZellen = (new Date(jahr, monatIndex, 1).getDay() + 6) % 7;

  const zellen = [];

  for (let i = 0; i < leereZellen; i++) {
    zellen.push(null);
  }

  for (let tag = 1; tag <= tageImMonat; tag++) {
    zellen.push(new Date(jahr, monatIndex, tag));
  }

  // 1. Januar 2024 war ein Montag
  const wochentage = [];

  for (let i = 0; i < 7; i++) {
    wochentage.push(
      new Date(2024, 0, 1 + i).toLocaleDateString(locale, {
        weekday: "short"
      })
    );
  }

  const imAktuellenMonat =
    jahr * 12 + monatIndex <= jetzt.getFullYear() * 12 + jetzt.getMonth();

  function monatWechseln(schritt) {
    setMonat(new Date(jahr, monatIndex + schritt, 1));
  }

  function zellenStil(ausgewaehlt, istHeute, waehlbar) {
    return {
      height: "40px",
      borderRadius: "8px",
      fontSize: "14px",
      fontWeight: "400",
      border: ausgewaehlt
        ? "1px solid #075f80"
        : waehlbar
          ? "1px solid #d5dce5"
          : "1px solid transparent",
      backgroundColor: ausgewaehlt
        ? "#0789b5"
        : waehlbar
          ? "white"
          : "#f1f5f9",
      color: ausgewaehlt
        ? "white"
        : waehlbar
          ? "#24445d"
          : "#a0aec0",
      cursor: waehlbar ? "pointer" : "not-allowed",
      outline: istHeute && !ausgewaehlt ? "2px solid #94a3b8" : "none",
      outlineOffset: "-2px"
    };
  }

  const pfeil = (deaktiviert) => ({
    ...knopf(false),
    margin: 0,
    padding: "8px 14px",
    opacity: deaktiviert ? 0.4 : 1,
    cursor: deaktiviert ? "not-allowed" : "pointer"
  });

  return (
    <div>

      {/* Monat und Pfeile */}
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "12px"
      }}>

        <button
          type="button"
          aria-label={t.previousMonth}
          disabled={imAktuellenMonat}
          style={pfeil(imAktuellenMonat)}
          onClick={() => monatWechseln(-1)}
        >
          ‹
        </button>

        <strong>
          {monat.toLocaleDateString(locale, {
            month: "long",
            year: "numeric"
          })}
        </strong>

        <button
          type="button"
          aria-label={t.nextMonth}
          style={pfeil(false)}
          onClick={() => monatWechseln(1)}
        >
          ›
        </button>

      </div>

      {/* Wochentage */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(7, 1fr)",
        gap: "6px",
        marginBottom: "6px",
        textAlign: "center",
        fontSize: "12px",
        color: "#64748b"
      }}>
        {wochentage.map((w) => (
          <div key={w}>{w}</div>
        ))}
      </div>

      {/* Tage */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(7, 1fr)",
        gap: "6px"
      }}>

        {zellen.map((d, index) => {

          if (!d) {
            return <div key={"leer-" + index} />;
          }

          const text = alsText(d);
          const ausgewaehlt = text === gewaehlt;
          const waehlbar = text >= heute;   // nur vergangene Tage sind gesperrt

          return (
            <button
              key={text}
              type="button"
              disabled={!waehlbar}
              aria-pressed={ausgewaehlt}
              style={zellenStil(ausgewaehlt, text === heute, waehlbar)}
              onClick={() => onWaehlen(text)}
            >
              {d.getDate()}
            </button>
          );
        })}

      </div>

      {/* Legende */}
      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "14px",
        marginTop: "14px",
        fontSize: "12px",
        color: "#64748b"
      }}>

        <span>
          <span style={{
            display: "inline-block",
            width: "12px",
            height: "12px",
            borderRadius: "3px",
            backgroundColor: "white",
            border: "1px solid #d5dce5",
            verticalAlign: "middle",
            marginRight: "4px"
          }} /> {t.legendAvailable}
        </span>

        <span>
          <span style={{ color: "#cbd5e1" }}>■</span> {t.legendUnavailable}
        </span>

        <span>
          <span style={{ color: "#075f80" }}>■</span> {t.legendSelected}
        </span>

      </div>

    </div>
  );
}


// ===== HAUPTKOMPONENTE =====

function Terminbuchung({ language, t }) {

  const [art, setArt] = useState("freies-werkeln");
  const [datumText, setDatumText] = useState("");
  const [zeit, setZeit] = useState("");
  const [slotId, setSlotId] = useState(null);
  const [auswahl, setAuswahl] = useState([]);
  const [meldung, setMeldung] = useState("");
  const [boxOffen, setBoxOffen] = useState(false);

  const [termine, setTermine] = useState([]);
  const [laden, setLaden] = useState(true);
  const [ladeFehler, setLadeFehler] = useState("");

  const [terminarten, setTerminarten] = useState([]);
  const [artenLaden, setArtenLaden] = useState(true);
  const [artenFehler, setArtenFehler] = useState("");

  const [geraete, setGeraete] = useState([]);
  const [geraeteLaden, setGeraeteLaden] = useState(true);
  const [geraeteFehler, setGeraeteFehler] = useState("");



  const termineFuerDatum = termine.filter(
    (termin) =>
      termin.date === datumText &&
      termin.availableSpots > 0 &&
      !istVorbei(termin)
  );

  const buchbareTermine = termine.filter(
    (termin) =>
      termin.availableSpots > 0 &&
      !istVorbei(termin)
  );

  const buchbareTage = [
    ...new Set(buchbareTermine.map((termin) => termin.date))
  ];

  useEffect(() => {
    if (
      slotId !== null &&
      !termineFuerDatum.some((termin) => termin.slotId === slotId)
    ) {
      setSlotId(null);
      setZeit("");
    }
  }, [termine, datumText]);



  // Termine vom Backend laden
  async function termineLaden() {
    try {
      setLaden(true);
      setLadeFehler("");

      const response = await fetch(`${API_URL}/api/slots`);

      if (!response.ok) {
        throw new Error(t.slotsLoadError);
      }

      const data = await response.json();

      setTermine(data);
    } catch (error) {
      setLadeFehler(fehlerText(error, t));
    } finally {
      setLaden(false);
    }
  }

  // Beim Öffnen der Seite Termine laden
  useEffect(() => {
    termineLaden();
  }, []);



  useEffect(() => {
    fetch(`${API_URL}/api/appointment-types`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(t.typesLoadError);
        }
        return response.json();
      })
      .then((data) => {
        setTerminarten(data);
        setArtenFehler("");
      })
      .catch((error) => {
        setArtenFehler(fehlerText(error, t));
      })
      .finally(() => {
        setArtenLaden(false);
      });
  }, []);


  useEffect(() => {
    fetch(`${API_URL}/api/machines`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(t.machinesLoadError);
        }
        return response.json();
      })
      .then((data) => {
        setGeraete(data);
        setGeraeteFehler("");
      })
      .catch((error) => {
        setGeraeteFehler(fehlerText(error, t));
      })
      .finally(() => {
        setGeraeteLaden(false);
      });
  }, []);


  // Maschinennamen übersetzen
  function geraeteName(name) {
    const namen = {
      "Lasercutter": t.laserCutter,
      "Tischkreissäge": t.tableSaw,
      "Säulenbohrmaschine": t.pillarDrill,
      "Schleifbock": t.benchGrinder,
      "Oberfräse": t.router,
      "Lötstation": t.solderingStation,
      "Oszilloskop": t.oscilloscope
    };

    return namen[name] || name;
  }


  const gewaehlt = datumText
    ? new Date(datumText + "T00:00:00")
    : null;

  const datum = gewaehlt;




  // Terminart wechseln
  function artWaehlen(neueArt) {

    setArt(neueArt);
    setDatumText("");
    setZeit("");
    setSlotId(null);
    setAuswahl([]);
    setMeldung("");
    setBoxOffen(false);
  }

  function datumWaehlen(text) {
    setDatumText(text);
    setZeit("");
    setSlotId(null);
    setMeldung("");
  }


  // Maschine auswählen
  function geraetWaehlen(name) {

    if (auswahl.includes(name)) {

      setAuswahl(auswahl.filter((g) => g !== name));

    } else {

      setAuswahl([...auswahl, name]);

    }

    setMeldung("");
  }


  // Termin speichern
  function terminSpeichern() {

    if (!datum || zeit === "" || slotId === null) {
      setMeldung(t.chooseDateAndTime);
      return;
    }
    const terminArt =
      art === "freies-werkeln"
        ? t.freeWorkshop
        : t.readySetMake;

    const datumFormatiert = datum.toLocaleDateString(
      language === "de" ? "de-DE" : "en-US"
    );

    const maschinen =
      auswahl.map((g) => geraeteName(g)).join(", ") || t.noMachines;

    setMeldung(
      `${t.testMessage}: ${terminArt} am ${datumFormatiert}, ${zeit}. ${t.selectedMachines} ${maschinen}`
    );
  }



  return (
    <div style={{
      backgroundColor: "#f3f6fa",
      minHeight: "100vh",
      padding: "25px",
      color: "#173b59",
      fontFamily: "Arial, sans-serif"
    }}>

      <div style={{
        maxWidth: "900px",
        margin: "0 auto"
      }}>

        {/* Meldungen */}

        {laden && <p>{t.loadingSlots}</p>}

        {ladeFehler && (
          <p style={{ color: "red" }}>{ladeFehler}</p>
        )}

        {!laden && !ladeFehler && buchbareTermine.length === 0 && (
          <p>{t.noSlots}</p>
        )}

        {/* Blauer Kopfbereich */}

        <div style={{
          backgroundColor: "#087fa8",
          color: "white",
          padding: "22px",
          borderRadius: "12px",
          marginBottom: "22px"
        }}>

          <h2 style={{ margin: "0 0 8px 0" }}>
            📅 {t.newAppointment}
          </h2>

          <p style={{ margin: 0, fontSize: "14px" }}>
            {t.chooseAppointment}
          </p>

        </div>

        {/* 1. Terminart */}

        <div style={karte}>

          <h3>{t.appointmentTypeStep}</h3>

          <div style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "10px"
          }}>

            {artenLaden && <p>{t.loadingTypes}</p>}

            {artenFehler && (
              <p style={{ color: "red" }}>{artenFehler}</p>
            )}

            {!artenLaden && !artenFehler && terminarten.map((terminart) => (

              <button
                key={terminart.id}
                type="button"
                style={{
                  ...knopf(art === terminart.id),
                  flex: 1
                }}
                onClick={() => artWaehlen(terminart.id)}
              >
                {terminart.id === "freies-werkeln" ? "🔧" : "🎓"}
                {" "}
                {terminart.id === "freies-werkeln"
                  ? t.freeWorkshop
                  : t.readySetMake}
              </button>

            ))}

          </div>

        </div>

        {/* 2. Datum und Uhrzeit */}

        <div style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "18px"
        }}>

          <div style={{ ...karte, flex: "1 1 320px", minWidth: "300px" }}>

            <h3>{t.date}</h3>

            <Kalender
              language={language}
              t={t}
              buchbareTage={buchbareTage}
              gewaehlt={datumText}
              onWaehlen={datumWaehlen}
            />

          </div>

          <div style={{ ...karte, ...feld }}>

            <h3>{t.time}</h3>

            {!datum && (
              <p style={{ color: "#718096", fontSize: "14px" }}>
                {t.chooseDateFirst}
              </p>
            )}

            {datum && (
              <div>

                {termineFuerDatum.length === 0 && (
                  <p style={{ color: "#718096", fontSize: "14px" }}>
                    {t.noSlotsForDate}
                  </p>
                )}

                {termineFuerDatum.map((termin) => {

                  const u = `${termin.startTime.slice(0, 5)} - ${termin.endTime.slice(0, 5)}`;

                  return (
                    <button
                      type="button"
                      key={termin.slotId}
                      style={knopf(zeit === u)}
                      onClick={() => {
                        setZeit(u);
                        setSlotId(termin.slotId);
                        setMeldung("");
                      }}
                    >
                      🕒 {u} ({termin.availableSpots} {termin.availableSpots === 1 ? t.spotFree : t.spotsFree})
                    </button>
                  );
                })}

              </div>
            )}

          </div>

        </div>

        {/* 4. Maschinen und Werkzeuge */}

        <div style={karte}>

          <h3>{t.machinesAndTools}</h3>

          <p style={{
            fontSize: "14px",
            color: "#64748b"
          }}>
            {t.whichMachines}
          </p>

          <button
            type="button"
            style={knopf(false)}
            onClick={() => setBoxOffen(!boxOffen)}
          >
            {auswahl.length === 0
              ? `${t.chooseMachines} ▾`
              : `${auswahl.length} ${t.selected} ▾`}
          </button>

          {boxOffen && (
            <div style={{
              maxWidth: "400px",
              border: "1px solid #d5dce5",
              borderRadius: "8px",
              padding: "15px",
              marginTop: "10px"
            }}>

              {geraeteFehler === t.serverUnreachable && (
                <p style={{ color: "red" }}>{geraeteFehler}</p>
              )}

              {geraeteNachArt[
                art === "freies-werkeln"
                  ? "Freies Werkeln"
                  : "Ready, Set, Make"
              ].map((g) => (

                <label
                  key={g}
                  style={{
                    display: "block",
                    padding: "8px",
                    cursor: "pointer"
                  }}
                >

                  <input
                    type="checkbox"
                    checked={auswahl.includes(g)}
                    onChange={() => geraetWaehlen(g)}
                  />

                  {" " + geraeteName(g)}

                </label>

              ))}

              <button
                type="button"
                style={knopf(true)}
                onClick={() => setBoxOffen(false)}
              >
                {t.done}
              </button>

            </div>
          )}

          {auswahl.length > 0 && (
            <div style={{
              marginTop: "15px",
              padding: "12px",
              backgroundColor: "#eff6ff",
              borderRadius: "8px"
            }}>

              <strong>{t.selectedMachines}</strong>

              <p style={{ marginBottom: 0 }}>
                {auswahl.map((g) => geraeteName(g)).join(", ")}
              </p>

            </div>
          )}

        </div>

        {/* Speichern */}

        <div style={{
          ...karte,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px"
        }}>

          <button
            type="button"
            onClick={terminSpeichern}
            style={{
              backgroundColor: "#e65b12",
              color: "white",
              padding: "13px 25px",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              fontWeight: "bold",
              fontSize: "15px"
            }}
          >
            {t.saveAppointment}
          </button>

        </div>

        {meldung && (
          <div style={{
            backgroundColor: "#fff7ed",
            color: "#c2410c",
            padding: "15px",
            borderRadius: "8px",
            marginBottom: "20px"
          }}>
            {meldung}
          </div>
        )}

      </div>
    </div>
  );

}

export default Terminbuchung;
