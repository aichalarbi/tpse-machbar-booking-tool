
import { useState } from "react";

function Sidebar({ language, t }) {
  // Track which button the mouse is hovering over
  const [hoveredItem, setHoveredItem] = useState(null);

  // Navigation pages
  const navigation = [
    {
      label: t.overview,
      path: "/dashboard",
      icon: "⌂",
    },
    {
      label: t.bookAppointment,
      path: "/neuer-termin",
      icon: "▣",
    },
    {
      label: t.myBookings,
      path: "/buchungen",
      icon: "▤",
    },
    {
      label: t.myTrainings,
      path: "/schulungen",
      icon: "▱",
    },
  ];

  // Find which page is currently open
  const currentPath = window.location.pathname;
  if (
    currentPath === "/anmelden" ||
    currentPath === "/" ||
    currentPath === "/start" || currentPath === "/machbar" || 
    currentPath === "/hiwi-dashboard" || currentPath === "/admin-dashboard"
  ) {
    return null;
  }

  return (
    <aside
      style={{
        width: "250px",
        height: "100vh",
        minHeight: "100vh",
        position: "sticky",
        top: 0,
        margin: "0",
        flexShrink: 0,
        alignSelf: "stretch",
        background: "#087fa8",
        color: "white",
        padding: "28px 18px",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        fontFamily: "Arial, sans-serif",

      }}
    >
      {/* Logo */}
      <div
        style={{
          padding: "0px 10px 15px 10px",
          textAlign: "center",
        }}
      >
        <h2
          style={{
            textAlign: "center",
            fontSize: "29px",
            fontWeight: "bold",
            color: "white",
            fontFamily: "'Montserrat', sans-serif",
            letterSpacing: "0.5px",

          }}
        >
          machBAR
        </h2>
        <p
          style={{
            margin: "-3px 0 0 0",
            fontSize: "12px",
            color: "#d6edf5",
          }}
        >
          {t.workshopManagement}
        </p>
      </div>

      {/* Trennlinie */}
      <div
        style={{
          height: "1px",
          background: "rgba(255,255,255,0.2)",
          marginBottom: "25px",
        }}
      />


      {/* Navigation */}
      <nav>
        {navigation.map((item) => {
          const isActive =
            (item.path === "/dashboard" &&
              (currentPath === "/dashboard" || currentPath === "/anmelden")) ||
            (item.path === "/neuer-termin" &&
              currentPath === "/neuer-termin") ||
            (item.path === "/buchungen" &&
              currentPath === "/buchungen") ||
            (item.path === "/schulungen" &&
              currentPath === "/schulungen");
          const isHovered = hoveredItem === item.label;

          return (
            <button
              key={item.label}
              type="button"
              onMouseEnter={() => setHoveredItem(item.label)}
              onMouseLeave={() => setHoveredItem(null)}
              onClick={() => {
                console.log("Sidebar-Button wurde geklickt!");
                console.log("Name des Buttons:", item.label);
                console.log("Gewählter Pfad:", item.path);

                window.location.href = item.path;
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "13px",
                width: "100%",
                padding: "15px 12px",
                marginBottom: "9px",
                borderRadius: "9px",
                border: "none",
                backgroundColor:
                  isActive || isHovered
                    ? "#e65405"
                    : "transparent",
                color: "white",
                fontWeight:
                  isActive || isHovered
                    ? "bold"
                    : "normal",
                textAlign: "left",
                fontSize: "15px",
                cursor: "pointer",
                transition:
                  "background-color 0.2s ease",
              }}
            >
              <span
                style={{
                  fontSize: "21px",
                  width: "24px",
                  textAlign: "center",
                }}
              >
                {item.icon}
              </span>

              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom section */}
      <div style={{ marginTop: "auto" }}>

        {/* Trennlinie */}
        <div
          style={{
            height: "1px",
            background: "rgba(255,255,255,0.2)",
            marginBottom: "15px",
          }}
        />

        <div
          style={{
            padding: "14px 12px",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            color: "white",
            opacity: 0.8,
          }}
        >
          <span style={{ fontSize: "20px" }}>⇥</span>
          <span>{t.logout}</span>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;