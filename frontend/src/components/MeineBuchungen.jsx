import { useState, useEffect } from "react";

const API_URL = "http://localhost:3000";

function fehlerText(error, t) {
  if (error instanceof TypeError) {
    return t.serverUnreachable;
  }

  return error.message;
}

function MeineBuchungen({ language, t }) {

  const [buchungen, setBuchungen] = useState([]);
  const [laden, setLaden] = useState(true);
  const [fehler, setFehler] = useState("");

  useEffect(() => {
    async function buchungenLaden() {
      try {
        setLaden(true);
        setFehler("");

        const response = await fetch(`${API_URL}/api/bookings`);

        if (!response.ok) {
          throw new Error(t.bookingsLoadError);
        }

        const data = await response.json();

        setBuchungen(
          Array.isArray(data) ? data : data.bookings || []
        );

      } catch (error) {
        setFehler(fehlerText(error, t));
      } finally {
        setLaden(false);
      }
    }

    buchungenLaden();
  }, []);

  return (
    <main
      style={{
        minHeight: "100vh",
        backgroundColor: "#f3f8fa",
        padding: "40px",
        boxSizing: "border-box",
        fontFamily: "Arial, sans-serif",
        color: "#24333a",
      }}
    >
      {/* Page heading */}
      <div style={{ marginBottom: "35px" }}>
        <h1
          style={{
            color: "#08799b",
            fontSize: "34px",
            margin: "0 0 10px",
          }}
        >
          {t.myBookings}
        </h1>

        <p style={{ color: "#475569", fontSize: "17px" }}>
          {t.plannedAppointments}
        </p>
      </div>

      {/* Bookings card */}
      <section
        style={{
          backgroundColor: "white",
          borderRadius: "18px",
          maxWidth: "1150px",
          overflow: "hidden",
          boxShadow: "0 6px 20px rgba(0,0,0,0.07)",
        }}
      >
        {/* Dark blue header */}
        <div
          style={{
            backgroundColor: "#08799b",
            padding: "25px 30px",
          }}
        >
          <h2
            style={{
              color: "white",
              fontSize: "26px",
              margin: 0,
            }}
          >
            {t.myBookings}
          </h2>
        </div>

        {/* White content area */}
        <div style={{ padding: "30px" }}>
          {laden && (
            <p style={{ color: "#08799b" }}>
              {t.loadingBookings}
            </p>
          )}

          {fehler && (
            <p style={{ color: "red" }}>
              {fehler}
            </p>
          )}
          {!laden && !fehler && (
            buchungen.length === 0 ? (
              <p
                style={{
                  color: "#718096",
                  padding: "20px 0",
                }}
              >
                {t.noBookings}
              </p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    textAlign: "left",
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        backgroundColor: "#eaf4f8",
                      }}
                    >
                      {[
                        t.dateTime,
                        t.appointmentType,
                        t.status,
                        t.action,
                      ].map((titel) => (
                        <th
                          key={titel}
                          style={{
                            padding: "18px",
                            color: "#24333a",
                            fontSize: "15px",
                          }}
                        >
                          {titel}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {buchungen.map((buchung) => (
                      <tr
                        key={buchung.id}
                        style={{
                          borderBottom: "1px solid #e2e8f0",
                        }}
                      >
                        <td style={{ padding: "18px" }}>
                          {buchung.datum}
                          <br />
                          {buchung.uhrzeit} - {buchung.endTime}
                        </td>

                        <td style={{ padding: "18px" }}>
                          {buchung.typ || "-"}
                        </td>

                        <td style={{ padding: "18px" }}>
                          <span
                            style={{
                              backgroundColor: "#d9fbe7",
                              color: "#15803d",
                              padding: "8px 14px",
                              borderRadius: "20px",
                              fontWeight: "bold",
                            }}
                          >
                            {buchung.status || "-"}
                          </span>
                        </td>

                        <td style={{ padding: "18px" }}>
                          <button
                            type="button"
                            disabled
                            title={t.cancellationLater}
                            style={{
                              backgroundColor: "white",
                              color: "#dc2626",
                              border: "1px solid #dc2626",
                              borderRadius: "8px",
                              padding: "9px 16px",
                              opacity: 0.6,
                              cursor: "not-allowed",
                            }}
                          >
                            {t.cancel}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

        </div>
      </section>
    </main>
  );
}

export default MeineBuchungen;