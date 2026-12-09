
function StudentDashboard({ language, t }) {
  // Example bookings - empty until connected to the backend
  const buchungen = [];

  // Example training records - empty until connected to the backend
  const schulungen = [];

  // Check whether the student has a valid training
  const hatGueltigeSchulung = schulungen.some(
    (schulung) => schulung.status === "Gültig"
  );

  return (
    <div
      style={{
        minHeight: "100vh",
        fontFamily: "Arial, sans-serif",
        backgroundColor: "#f3f8fa",
        color: "#24333a",
      }}
    >
      {/* Main content */}
      <main
        style={{
          padding: "40px",
          maxWidth: "1200px",
          boxSizing: "border-box",
        }}
      >
        {/* Welcome section */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "30px",
            gap: "20px",
            flexWrap: "wrap",
          }}
        >
          <div>
            <h1
              style={{
                color: "#08799b",
                marginBottom: "8px",
              }}
            >
              {t.yourArea}
            </h1>

            <p>
              {t.dashboardDescription}
            </p>
          </div>

          <span>{t.hello}, Max Mustermann 👋</span>
        </div>

        {/* Book appointment button */}
        <button
          type="button"
          onClick={() => {
            window.location.href = "/neuer-termin";
          }}
          style={{
            backgroundColor: "#e65405",
            color: "white",
            padding: "14px 26px",
            border: "none",
            borderRadius: "8px",
            fontSize: "16px",
            marginBottom: "35px",
            cursor: "pointer",
          }}
        >
          + {t.bookAppointment}
        </button>

        {/* Overview cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "24px",
          }}
        >
          {/* Upcoming bookings */}
          <section
            style={{
              backgroundColor: "white",
              borderRadius: "14px",
              padding: "25px",
              boxShadow: "0 4px 15px rgba(0,0,0,0.06)",
            }}
          >
            <h2 style={{ color: "#08799b" }}>
              {t.nextAppointments}
            </h2>

            {buchungen.length === 0 ? (
              <p
                style={{
                  color: "#718096",
                  marginTop: "24px",
                }}
              >
                {t.noUpcomingAppointments}.
              </p>
            ) : (
              buchungen.map((buchung, index) => (
                <div
                  key={index}
                  style={{
                    borderBottom: "1px solid #e5e5e5",
                    padding: "16px 0",
                  }}
                >
                  <strong>{buchung.typ}</strong>

                  <p style={{ marginBottom: "5px" }}>
                    {buchung.datum}
                  </p>

                  <span style={{ color: "#08799b" }}>
                    {buchung.uhrzeit}
                  </span>
                </div>
              ))
            )}
          </section>

          {/* Training */}
          <section
            style={{
              backgroundColor: "white",
              borderRadius: "14px",
              padding: "25px",
              boxShadow: "0 4px 15px rgba(0,0,0,0.06)",
            }}
          >
            <h2 style={{ color: "#08799b" }}>
              {t.myTrainings}
            </h2>

            {schulungen.length === 0 ? (
              <p
                style={{
                  color: "#718096",
                  marginTop: "24px",
                }}
              >
                {t.noTrainings}
              </p>
            ) : (
              schulungen.map((schulung, index) => (
                <div
                  key={index}
                  style={{
                    backgroundColor:
                      schulung.status === "Gültig"
                        ? "#e6f6ed"
                        : "#fff3e6",
                    padding: "18px",
                    borderRadius: "10px",
                    marginTop: "20px",
                  }}
                >
                  <strong>{schulung.name}</strong>

                  <p>
                    {t.validUntil}: {schulung.gueltigBis}
                  </p>

                  <span
                    style={{
                      color:
                        schulung.status === "Gültig"
                          ? "#198754"
                          : "#b45309",
                    }}
                  >
                    {schulung.status}
                  </span>
                </div>
              ))
            )}
          </section>
        </div>

        {/* Information banner */}
        <div
          style={{
            backgroundColor: "#e5f3f8",
            padding: "20px",
            borderRadius: "12px",
            marginTop: "28px",
            color: "#07506b",
          }}
        >
          {hatGueltigeSchulung
            ? `ℹ ${t.validTraining}`
            : `ℹ ${t.noValidTraining}`}
        </div>
      </main>
    </div>
  );
}

export default StudentDashboard;