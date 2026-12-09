
import { useState } from "react";

// ===== EINSTELLUNGEN =====

const oeffnungstage = [2, 3, 4]; // Dienstag, Mittwoch, Donnerstag

const uhrzeiten = [
  "14:00 - 15:00",
  "15:00 - 16:00",
  "16:00 - 17:00"
];

const ausgebucht = ["2027-01-06", "2027-01-13"];

const startMontag = new Date(2027, 0, 4);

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

// Ready, Set, Make: Dienstag -> Mittwoch -> Donnerstag
function istReadySetMakeTag(d) {
  const montag = new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate() - ((d.getDay() + 6) % 7)
  );

  const wochen = Math.round(
    (montag - startMontag) / (7 * 24 * 60 * 60 * 1000)
  );

  const nummer = ((wochen % 3) + 3) % 3;

  return d.getDay() === oeffnungstage[nummer];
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


// ===== HAUPTKOMPONENTE =====

function Terminbuchung({ language, t }) {

  const [art, setArt] = useState("Freies Werkeln");
  const [datumText, setDatumText] = useState("");
  const [zeit, setZeit] = useState("");
  const [auswahl, setAuswahl] = useState([]);
  const [meldung, setMeldung] = useState("");
  const [boxOffen, setBoxOffen] = useState(false);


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


  // Prüfen, ob ein Datum buchbar ist
  function istBuchbar(d) {

    if (!oeffnungstage.includes(d.getDay())) return false;

    if (d < inTagen(0)) return false;

    if (ausgebucht.includes(alsText(d))) return false;

    return true;
  }

  const gewaehlt = datumText
    ? new Date(datumText + "T00:00:00")
    : null;

  const datum =
    gewaehlt && istBuchbar(gewaehlt) ? gewaehlt : null;


  // Terminart wechseln
  function artWaehlen(neueArt) {

    setArt(neueArt);
    setDatumText("");
    setZeit("");
    setAuswahl([]);
    setMeldung("");
    setBoxOffen(false);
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

    if (!datum || zeit === "") {
      setMeldung(t.chooseDateAndTime);
      return;
    }

    const terminArt =
      art === "Freies Werkeln"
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

            <button
              type="button"
              style={{ ...knopf(art === "Freies Werkeln"), flex: 1 }}
              onClick={() => artWaehlen("Freies Werkeln")}
            >
              🔧 {t.freeWorkshop}
            </button>

            <button
              type="button"
              style={{ ...knopf(art === "Ready, Set, Make"), flex: 1 }}
              onClick={() => artWaehlen("Ready, Set, Make")}
            >
              🎓 {t.readySetMake}
            </button>

          </div>

        </div>


        {/* 2. Datum und Uhrzeit */}

        <div style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "18px"
        }}>

          <div style={{ ...karte, ...feld }}>

            <h3>{t.date}</h3>

            <input
              type="date"
              value={datumText}
              min={alsText(inTagen(0))}
              onChange={(e) => {
                setDatumText(e.target.value);
                setZeit("");
                setMeldung("");
              }}
              style={eingabe}
            />

            {datumText && !datum && (

              <p style={{ color: "#dc2626", fontSize: "13px" }}>
                {t.unavailableDate}
              </p>

            )}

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

                {uhrzeiten.map((u) => (

                  <button
                    type="button"
                    key={u}
                    style={knopf(zeit === u)}
                    onClick={() => {
                      setZeit(u);
                      setMeldung("");
                    }}
                  >
                    🕒 {u}
                  </button>

                ))}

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

              {geraeteNachArt[art].map((g) => (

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
