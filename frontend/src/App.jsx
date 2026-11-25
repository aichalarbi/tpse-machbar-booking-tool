import Sidebar from "./components/Sidebar";
import StudentDashboard from "./components/StudentDashboard";
import TerminFormular from "./components/TerminFormular";
import MeineBuchungen from "./components/MeineBuchungen";
import MeineSchulungen from "./components/MeineSchulungen";
import Home from "./components/Home";
import Login from "./components/Login";

function App() {
  const path = window.location.pathname;

 const navigation = performance.getEntriesByType("navigation")[0];
  if (navigation && navigation.type === "reload" && path !== "/") {
    window.location.replace("/");
    return null;
  }
  if(path==="/"){
    return <Home/>
  }

  let page;

  if (path === "/dashboard" ||path === "/anmelden") {
    page = <StudentDashboard />;
  } else if (path === "/buchungen") {
    page = <MeineBuchungen />;
  } else if (path === "/schulungen") {
    page = <MeineSchulungen />;
  }
  else if (path === "/neuer-termin") {
    console.log("TERMIN-FORMULAR ROUTE ERREICHT!");
    page = <TerminFormular />;
  }else {
    page= <Home/>;
  }

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        backgroundColor: "#f3f8fa",
      }}
    >
      <Sidebar/>

      <div style={{ flex: 1, minWidth: 0 }}>
        {page}
      </div>
    </div>
  );
}

export default App;