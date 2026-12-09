import { useEffect } from "react";

function Home({ language,setLanguage,t }) {

  useEffect(() => {
    document.body.style.margin = "0";
    document.body.style.padding = "0";
    document.body.style.backgroundColor = "black";
    document.documentElement.style.margin = "0";
  }, []);

  const items = [
    {
      icon: "📅",
      title: t.easyBooking,
      text: t.easyBookingText,
    },
    {
      icon: "🎓",
      title: t.trainingRecords,
      text: t.trainingRecordsText,
    },
    {
      icon: "🔧",
      title: t.differentMachines,
      text:t.differentMachinesText,
    },
    {
      icon: "📊",
      title:  t.usageOverview,
      text:  t.usageOverviewText,
    },
  ];

  return (
    <div
      style={{
        backgroundColor: "white",
        minHeight: "100vh",
        width: "100%",
        fontFamily: "Arial, sans-serif",
        display: "flex",
        justifyContent: "flex-start",
        flexDirection: "column",
        alignItems: "center",
        padding: 0,
        margin: 0,
        boxSizing: "border-box",
        overflowX: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 0,
          width: "100%",
          padding: "25px 35px 0",
          boxSizing: "border-box",
          marginBottom: "50px"
        }}
      >

        <img
          src="images/tu darmstadt-logo.png"
          alt="tu darmstadt"
          style={{
            width: "120px",
            height: "auto",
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
            width: "80px",
            height: "auto",
          }}
        />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "25px",
            cursor: "pointer",
            whiteSpace: "nowrap",
            marginLeft: "auto",
          }}
        >
          <a
            href="/" style={{
              textDecoration: "none",
              color: "black",
            }}>{t.start}</a>

          <a href="/anmelden" style={{
            textDecoration: "none",
            color: "black",
          }}>{t.login}</a>


          <a href="/machbar" style={{
            textDecoration: "none",
            color: "black"
          }}>{t.about}
          </a>


          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "5px",
            fontFamily: "Arial, sans-serif",
            fontSize: "16px",
            fontWeight: "normal",
          }}>
            <span
              onClick={() => setLanguage("de")}
              style={{
                cursor: "pointer",
                backgroundColor: language === "de" ? "#d9f1fa" : "transparent",
                color: "black",
                padding: "7px 10px",
                borderRadius: "5px",
              }}
            >
              DE
            </span>

            <span style={{ color: "gray" }}>|</span>

            <span
              onClick={() => setLanguage("en")}
              style={{
                cursor: "pointer",
                backgroundColor: language === "en" ? "#d9f1fa" : "transparent",
                color: "black",
                padding: "7px 10px",
                borderRadius: "5px",
              }}
            >
              EN
            </span>
          </div>

        </div>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "30px",
          width: "100%",
          padding: "10px 9px",
          marginTop: "-70px",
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
              fontSize: "90px",
              fontWeight: "700",
              color: "#08799b",
              marginTop: "-80px",
              marginLeft: "30px",
              letterSpacing: "-2px",

            }}>
            machBAR<span style={{ color: "#e65405" }}>@</span>PTW
          </p>
          <p
            style={{
              fontFamily: "Arial, sans-serif",
              fontSize: "50px",
              fontWeight: "bold",
              color: "black",
              marginTop: "-60px",
              marginLeft: "30px",

            }}>{t.homeTitle}
          </p>
          <p
            style={{
              fontFamily: "Arial, sans-serif",
              fontSize: "18px",
              fontWeight: "400px",
              color: "grey",
              marginTop: "-15px",
              marginLeft: "30px",
              lineHeight: "1,5",
              maxWidth: "650px",

            }}>
            {t.homeDescription}</p>
        </div>

        <img
          src="images/machbar.png"
          alt="machbarr"
          style={{
            width: "1000px",
            height: "auto",
          }}
        />

      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "30px",
          width: "100%",
          paddingLeft: "0px",
          marginLeft: "-30px",
          marginTop: "-200px",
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
            marginLeft: "100px"
          }}
        >
          {t.bookNow}
        </button>

      </div>
      <div
        style={{
          backgroundColor: "#e5f0f3",
          width: "100%",
          height: "150px",
          display: "flex",
          justifyContent: "space-around",
          padding: "20px",
          marginTop: "100px",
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
export default Home;