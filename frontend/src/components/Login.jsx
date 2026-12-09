
import { useState } from "react";
import { createPortal } from "react-dom";
import { Eye, EyeOff } from "lucide-react";

function Login({ language, t }) {
  const [formularOffen, setFormularOffen] = useState(true);
  const [passwortSichtbar, setPasswortSichtbar] = useState(false);

  return (
    <div>
      {formularOffen &&
        createPortal(
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              width: "100vw",
              height: "100vh",
              background: "rgba(0, 0, 0, 0.5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1000,
            }}
          >
            {/* Login-Fenster */}
            <div
              style={{
                position: "relative",
                width: 500,
                minHeight: 580,
                maxWidth: "90vw",
                maxHeight: "90vh",
                background: "white",
                borderRadius: 20,
                padding: 35,
                boxSizing: "border-box",
                overflowY: "auto",
              }}
            >
              {/* Schließen-Button */}
              <button
                onClick={() => setFormularOffen(false)}
                style={{
                  position: "absolute",
                  top: 15,
                  right: 15,
                  background: "transparent",
                  border: "none",
                  fontSize: 24,
                  cursor: "pointer",
                }}
              >
                X
              </button>

              {/* Überschrift */}
              <h2
                style={{
                  textAlign: "center",
                  marginTop: 25,
                  marginBottom: 10,
                  color: "black",
                  fontSize: 28,
                }}
              >
                {t.welcomeBack}
              </h2>

              <p
                style={{
                  textAlign: "center",
                  color: "#666",
                  marginBottom: 30,
                }}
              >
                {t.loginDescription}
              </p>

              {/* TU Darmstadt SSO */}
              <button
                onClick={() => console.log("SSO-Anmeldung starten")}
                style={{
                  width: "100%",
                  padding: 14,
                  background: "#087fa8",
                  color: "white",
                  border: "none",
                  borderRadius: 8,
                  fontSize: 16,
                  cursor: "pointer",
                }}
              >
                {t.loginWithTU}
              </button>

              {/* Trennlinie */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  margin: "25px 0",
                  color: "#888",
                }}
              >
                <div style={{ flex: 1, height: 1, background: "#ddd" }} />
                {t.or}
                <div style={{ flex: 1, height: 1, background: "#ddd" }} />
              </div>

              {/* E-Mail */}
              <label style={{ display: "block", marginBottom: 8 }}>
                {t.email}
              </label>

              <input
                type="email"
                placeholder="name@example.com"
                style={{
                  width: "100%",
                  padding: 13,
                  boxSizing: "border-box",
                  border: "1px solid #ccc",
                  borderRadius: 8,
                  marginBottom: 20,
                  fontSize: 15,
                }}
              />


              {/* Passwort */}
              <label style={{ display: "block", marginBottom: 8 }}>
                {t.password}
              </label>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  border: "1px solid #ccc",
                  borderRadius: 8,
                  marginBottom: 10,
                }}
              >
                <input
                  type={passwortSichtbar ? "text" : "password"}
                  placeholder={t.enterPassword}
                  style={{
                    flex: 1,
                    padding: 13,
                    border: "none",
                    outline: "none",
                    fontSize: 15,
                    background: "transparent",
                  }}
                />

                <button
                  type="button"
                  onClick={() => setPasswortSichtbar(!passwortSichtbar)}
                  style={{
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    padding: "10px 13px",
                    fontSize: 20,
                  }}
                >
                  {passwortSichtbar ? (
                    <Eye size={20} />
                  ) : (
                    <EyeOff size={20} />
                  )}
                </button>
              </div>


              {/* Passwort vergessen */}
              <p
                style={{
                  textAlign: "right",
                  color: "black",
                  fontSize: 14,
                  cursor: "pointer",
                  marginTop: 10,
                }}
              >
                {t.forgotPassword}
              </p>

              {/* Anmelden */}
              <button
                style={{
                  width: "100%",
                  padding: 14,
                  background: "#087fa8",
                  color: "white",
                  border: "none",
                  borderRadius: 8,
                  fontSize: 16,
                  cursor: "pointer",
                  marginTop: 10,
                }}
              >
                {t.login}
              </button>


              {/* Zurück */}
              <button
                onClick={() => (window.location.href = "/")}
                style={{
                  display: "block",
                  margin: "20px auto 0",
                  background: "transparent",
                  color: "black",
                  border: "none",
                  cursor: "pointer",
                  fontSize: 14,
                }}
              >
                {t.backToHome}
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

export default Login;
