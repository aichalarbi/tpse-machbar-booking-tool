
function MeineSchulungen() {
  // Empty for now. Later, training records will come from the backend.
  const schulungen = [];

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
          Meine Schulungen
        </h1>

        <p style={{ color: "#475569", fontSize: "17px" }}>
          Hier finden Sie eine Übersicht über alle Ihre
          absolvierten Schulungen.
        </p>
      </div>

      {/* Training card */}
      <section
        style={{
          backgroundColor: "white",
          borderRadius: "18px",
          maxWidth: "1150px",
          overflow: "hidden",
          boxShadow: "0 6px 20px rgba(0,0,0,0.07)",
        }}
      >
        {/* Card heading */}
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
            Meine Schulungen
          </h2>
        </div>

        <div style={{ padding: "30px" }}>
          {schulungen.length === 0 ? (
            <p
              style={{
                color: "#718096",
                padding: "20px 0",
              }}
            >
              Sie haben noch keine Schulungen absolviert.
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
                  <tr style={{ backgroundColor: "#eaf4f8" }}>
                    {[
                      "Schulung",
                      "Abgeschlossen am",
                      "Gültig bis",
                      "Status",
                    ].map((titel) => (
                      <th
                        key={titel}
                        style={{
                          padding: "18px",
                          fontSize: "15px",
                        }}
                      >
                        {titel}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {schulungen.map((schulung) => (
                    <tr
                      key={schulung.id}
                      style={{
                        borderBottom: "1px solid #e2e8f0",
                      }}
                    >
                      <td style={{ padding: "18px" }}>
                        {schulung.name}
                      </td>

                      <td style={{ padding: "18px" }}>
                        {schulung.abgeschlossenAm}
                      </td>

                      <td style={{ padding: "18px" }}>
                        {schulung.gueltigBis}
                      </td>

                      <td style={{ padding: "18px" }}>
                        <span
                          style={{
                            backgroundColor:
                              schulung.status === "Gültig"
                                ? "#d9fbe7"
                                : "#fef3c7",
                            color:
                              schulung.status === "Gültig"
                                ? "#15803d"
                                : "#92400e",
                            padding: "8px 14px",
                            borderRadius: "20px",
                            fontWeight: "bold",
                          }}
                        >
                          {schulung.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

export default MeineSchulungen;