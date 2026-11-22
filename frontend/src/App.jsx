import TerminFormular from "./components/TerminFormular";
import Home from "./components/Home";
import Login from "./components/Login";
import { useState } from "react";

function App() {
    const [seite, setSeite] = useState("home");

  
   const path=window.location.pathname;
   if(path=="/buchen"){
    return <TerminFormular/>;
   }
   if(path=="/anmelden"){
    return <Login/>;
   }
   return<Home/>;
  
}

export default App;