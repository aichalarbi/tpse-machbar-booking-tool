import { useState } from "react";
import { createPortal } from "react-dom";

function Login() {
    const [formularOffen, setFormularOffen] = useState(true);
    return (
       <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >

        
        {formularOffen &&
                createPortal(
                  <div
                    style={{
                      position: "fixed",
                      top: 0,
                      left: 0,
                      width: "100vw",
                      height: "100vh",
                      background: "white",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      zIndex: 1000,
                    }}
                  >
                    {/* Pop-up-Fenster */}
                    <div
                      style={{
                        position: "relative",
                        width:450,
                        height:300,
                        maxWidth: "90vw",
                        maxHeight: "90vh",
                        background: "red",
                        borderRadius: 20,
                        padding: 0,
                        boxSizing: "border-box",
                        overflowY: "auto",
                      }}
                    >
                <button
                  onClick={() => setFormularOffen(false)}
                  style={{
                    backgroundColor: "black",
                    color: "white",
                    padding: "12px 24px",
                    border: "none",
                    borderRadius: "8px",
                    fontSize: "16px",
                    cursor: "pointer",
                  }}
                >
                  X
                </button>

                <button
         onClick={() => window.location.href = "/start"}
          style={{
            backgroundColor: "black",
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
          zurück
        </button>
              </div>
            
                </div>,
                document.body
                )
        }
        </div>
    

    );
}

export default Login;
