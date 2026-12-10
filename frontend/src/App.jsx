import AboutMachbar from "./components/AboutMachbar";
import Sidebar from "./components/Sidebar";
import StudentDashboard from "./components/StudentDashboard";
import Terminbuchung from "./components/Terminbuchung";
import MeineBuchungen from "./components/MeineBuchungen";
import MeineSchulungen from "./components/MeineSchulungen";
import Home from "./components/Home";
import Login from "./components/Login";
import { useState } from "react";
import translations from "./translations.js";
import HiwiDashboard from "./components/HiwiDashboard";
import AdminDashboard from "./components/AdminDashboard";

function App() {
  const [language, setLanguage] = useState(
    localStorage.getItem("language") || "de"
  );

  function changeLanguage(newLanguage) {
    localStorage.setItem("language", newLanguage);
    setLanguage(newLanguage);
  }



  const t = translations[language];

  const path = window.location.pathname;

  const navigation = performance.getEntriesByType("navigation")[0];
  if (navigation && navigation.type === "reload" && path !== "/" && path !== "/machbar") {
    window.location.replace("/");
    return null;
  }

  if (path === "/machbar") {
    return <AboutMachbar language={language} setLanguage={changeLanguage} t={t} />;
  }

  if (path === "/") {
    return (
      <Home
        language={language}
        setLanguage={changeLanguage}
        t={t}
      />
    );
  }
  let page;

  if (path === "/dashboard") {
    page = <StudentDashboard language={language} t={t} />;
  } else if (path === "/hiwi-dashboard") {
    page = <HiwiDashboard language={language} t={t} />;
  } else if (path === "/admin-dashboard") {
    page = <AdminDashboard language={language} t={t} />;
  } else if (path === "/buchungen") {
    page = <MeineBuchungen language={language} t={t} />;
  } else if (path === "/schulungen") {
    page = <MeineSchulungen language={language} t={t} />;
  } else if (path === "/neuer-termin") {
    page = <Terminbuchung language={language} t={t} />;
  } else if (path === "/anmelden") {
    page = (
      <Login
        language={language}
        t={t}
        onSelectRole={(role) => {
          if (role === "Student") {
            window.location.href = "/dashboard";
          } else if (role === "HiWi") {
            window.location.href = "/hiwi-dashboard";
          } else if (role === "Admin") {
            window.location.href = "/admin-dashboard";
          }
        }}
      />
    );
  } else {
    page = (
      <Home
        language={language}
        setLanguage={changeLanguage}
        t={t}
      />
    );
  }

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        backgroundColor: "#f3f8fa",
      }}
    >
      <Sidebar language={language} t={t} />
      <div style={{ flex: 1, minWidth: 0 }}>
        {page}
      </div>
    </div>
  );
}

export default App;