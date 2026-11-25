
import { useState } from "react";

function Sidebar() {
  // Track which button the mouse is hovering over
  const [hoveredItem, setHoveredItem] = useState(null);

  // Navigation pages
  const navigation = [
    {
      label: "Dashboard",
      path: "/dashboard",
      icon: "⌂",
    },
    {
      label: "Termin buchen",
      path: "/neuer-termin",
      icon: "▣",
    },
    {
      label: "Meine Buchungen",
      path: "/buchungen",
      icon: "▤",
    },
    {
      label: "Meine Schulungen",
      path: "/schulungen",
      icon: "▱",
    },
  ];

  // Find which page is currently open
  const currentPath = window.location.pathname;

  return (
    <aside
      style={{
        width: "230px",
        minHeight: "100vh",
        flexShrink: 0,
        background:
          "linear-gradient(180deg, #08799b, #07506b)",
        color: "white",
        padding: "28px 18px",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        fontFamily: "Arial, sans-serif",
      }}
    >
      {/* Logo */}
      <h2
        style={{
          margin: "0 0 45px 10px",
          fontSize: "28px",
          fontWeight: "bold",
          color: "white",
        }}
      >
        machBAR
      </h2>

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
                gap: "12px",
                width: "100%",
                padding: "14px 12px",
                marginBottom: "10px",
                borderRadius: "8px",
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
                  fontSize: "20px",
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
      <div style={{ marginTop: "auto", paddingTop: "30px" }}>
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
          <span>Abmelden</span>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;