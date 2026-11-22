import Sidebar from "./components/Sidebar";
import StudentDashboard from "./components/StudentDashboard";
import TerminFormular from "./components/TerminFormular";
import MeineBuchungen from "./components/MeineBuchungen";
import MeineSchulungen from "./components/MeineSchulungen";

function App() {
  const path = window.location.pathname;

  let page;

  if (path === "/dashboard") {
    page = <StudentDashboard />;
  } else if (path === "/buchungen") {
    page = <MeineBuchungen />;
  } else if (path === "/schulungen") {
    page = <MeineSchulungen />;
  } else {
    page = <TerminFormular />;
  }

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        backgroundColor: "#f3f8fa",
      }}
    >
      <Sidebar />

      <div style={{ flex: 1, minWidth: 0 }}>
        {page}
      </div>
    </div>
  );
}

export default App;