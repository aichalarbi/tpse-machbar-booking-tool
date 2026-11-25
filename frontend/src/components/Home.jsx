import { useEffect } from "react";
function Home({onLogin}){

  useEffect(() => {
  document.body.style.margin = "0";
  document.body.style.padding = "0";
  document.body.style.backgroundColor = "black";
  document.documentElement.style.margin = "0";
}, []);

  const items = [
    {
      icon: "📅",
      title: "Einfache Buchung",
      text: "Termine schnell und unkompliziert reservieren",
    },
    {
      icon: "🎓",
      title: "Schulungsnachweise",
      text: "Qualifikationen verwalten (12 Monate gültig)",
    },
    {
      icon: "🔧",
      title: "Verschiedene Maschinen",
      text: "3D-Drucker, Laser Cutter, Holz- und Metallbearbeitung",
    },
    {
      icon: "📊",
      title: "Nutzungsübersicht",
      text: "Transparente Informationen zur Auslastung",
    },
  ];

    return(
    <div
        style={{
          backgroundColor:"#f5f8fa",
          minHeight: "100vh",
          width: "100%",
          fontFamily: "Arial, sans-serif",
          display: "flex",
          justifyContent: "flex-start",
          flexDirection:"column",
          alignItems: "center",
          padding :0,
          margin:0,
          boxSizing: "border-box",
          overflowX: "hidden",
        }}
      >
      <div
        style={{
            display: "flex",
            alignItems: "center",
            padding :0,
            marginBottom:"50px"
        }}
      >

            <img
          src="images/tu darmstadt-logo.png"
          alt="tu darmstadt"
          style={{
            width:"120px",
            height:"auto",
          }}
          />
          <div
          style={{
            width: "2px",
            height: "60px",
            background: "#c5d3e0",
            flexShrink: 0,
         }}
        />

          <img
          src="images/machbar-logo.png"
          alt="machbar"
          style={{
            width:"80px",
            height:"auto",
          }}
          />

        <div
        style={{
            display: "flex",
            alignItems: "center",
            padding :0,
            gap:"20px",
            marginLeft:"1000px",
            cursor: "pointer",
            marginBottom:"50px",
        }}
        >
        <a
        href="/" style={{
          textDecoration:"none",
          color:"black",
        }}>Start</a>

        <a href="/anmelden" style={{
          textDecoration:"none",
          color:"black",
        }}>Anmelden</a>

             
        <a href="/über die machbar" style={{
                textDecoration: "none", 
                color: "black" 
                }}>Über die machBAR
            </a>
            
            <p>DE | EN</p>
        </div>
        </div>
        <div
        style={{
            display: "flex",
            justifyContent:"space-between",
            alignItems:"center",
            gap:"30px",
            width:"100%",
            padding:"10px 9px",
            marginTop:"-70px",
            boxSizing: "border-box",
        }}
        >
        <div
        style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
        }}
        >
            <p
            style={{
                fontFamily: "Arial, sans-serif",
                fontSize:"90px",
                fontWeight:"700",
                color:"#08799b",
                marginTop: "-80px",
                marginLeft:"30px",
                letterSpacing: "-2px",

            }}>
              machBAR<span style={{ color: "#e65405" }}>@</span>PTW
            </p>
            <p
            style={{
                fontFamily: "Arial, sans-serif",
                fontSize:"50px",
                fontWeight:"bold",
                color:"black",
                marginTop: "-60px",
                marginLeft:"30px",

            }}>Die offene Werkstatt der TU Darmstadt
            </p>
            <p
            style={{
              fontFamily: "Arial, sans-serif",
              fontSize:"18px",
              fontWeight:"400px",
              color:"grey",
              marginTop: "-15px",
              marginLeft:"30px",
              lineHeight:"1,5",
              maxWidth:"650px",

            }}>
            Maschinen nutzen, eigene Projekte umsetzen und Ideen realisieren ,<br/> jetzt einfach online buchen.</p>
            </div>

            <img
          src="images/machbar.png"
          alt="machbarr"
          style={{
            width:"1000px",
            height:"auto",
          }}
          />      
          
        </div>
      <div
        style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap:"30px",
            width: "100%",
            paddingLeft: "0px",
            marginLeft: "-30px",
            marginTop:"-200px",
        }}>
        <button
         onClick={() => window.location.href = "/neuer-termin"}
          style={{
            backgroundColor: "#e65405",
            color: "white",
            padding: "12px 24px",
            border: "none",
            borderRadius: "8px",
            fontSize: "16px",
            cursor: "pointer",
            marginTop: "70px",
            marginLeft:"100px"
          }}  
        >
          Termin buchen
        </button>
        <button
         onClick={() => window.location.href = "/schulungen"}
          style={{
            backgroundColor: "white",
            color: "#08799b",
            padding: "12px 24px",
             border: "2px solid #08799b",
            borderRadius: "8px",
            fontSize: "16px",
            cursor: "pointer",
            marginTop: "70px",
            marginRight:"1100px"
          }}
        >
          Schulungen buchen
        </button>
      </div>
      <div
        style={{
          backgroundColor:"#e5f0f3",
          width:"100%",
          height:"150px",
          display: "flex",
          justifyContent:"space-around",
          padding :"20px",
          marginTop:"100px",
        }}
        >
        {items.map((item) => (
        <div key={item.title} style={{ textAlign: "center", width: 200 }}>
          <div style={{ fontSize: 32 }}>{item.icon}</div>
          <h3>{item.title}</h3>
          <p style={{ color: "gray", fontSize: 14 }}>{item.text}</p>
        </div>
      ))}
        </div>
      </div>
    )
}
export default Home ;