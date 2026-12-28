import { createPortal } from "react-dom";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { useEffect } from "react";

const formatDate = (dateString) =>
  dateString
    ? format(new Date(dateString), "dd MMMM yyyy", { locale: fr })
    : null;

//transforme date lel statut
const getStatut = (dateExpiration) => {
  if (!dateExpiration) return { label: "Inconnu", color: "gray" };
  const today = new Date();
  const exp = new Date(dateExpiration);
  const diffDays = Math.ceil((exp - today) / (1000 * 60 * 60 * 24));
  if (diffDays < 0)
    return { label: "Expiré", color: "red", days: Math.abs(diffDays) };
  if (diffDays <= 7)
    return { label: "Urgent", color: "orange", days: diffDays };
  return { label: "Actif", color: "green", days: diffDays };
};

const STATUT_STYLES = {
  green: {
    pill: "bg-emerald-50 text-emerald-700",
    dot: "#10b981",
    bar: "#10b981",
  },
  orange: {
    pill: "bg-amber-50 text-amber-700",
    dot: "#f59e0b",
    bar: "#f59e0b",
  },
  red: { pill: "bg-red-50 text-red-600", dot: "#ef4444", bar: "#ef4444" },
  gray: { pill: "bg-gray-100 text-gray-500", dot: "#9ca3af", bar: "#d1d5db" },
};

const Chip = ({ children }) => (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      padding: "2px 10px",
      borderRadius: "4px",
      fontSize: "12px",
      fontWeight: 500,
      border: "1px solid #e5e7eb",
      color: "#4b5563",
      background: "#ffffff",
    }}
  >
    {children}
  </span>
);

//ligne génerique evite repition de code
const Row = ({ label, value }) => {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: "24px",
        padding: "14px 0",
        borderBottom: "1px solid #f3f4f6",
      }}
    >
      <span
        style={{
          width: "180px",
          flexShrink: 0,
          fontSize: "11px",
          fontWeight: 600,
          color: "#9ca3af",
          textTransform: "uppercase",
          letterSpacing: "0.1em",
          paddingTop: "2px",
        }}
      >
        {label}
      </span>
      <span style={{ fontSize: "14px", color: "#1f2937", lineHeight: "1.6" }}>
        {String(value)}
      </span>
    </div>
  );
};

const Section = ({ title, children }) => {
  const kids = Array.isArray(children) ? children : [children];
  if (!kids.some(Boolean)) return null;
  return (
    <div style={{ marginBottom: "2.5rem" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          marginBottom: "4px",
        }}
      >
        <h2
          style={{
            fontSize: "11px",
            fontWeight: 700,
            color: "#9ca3af",
            textTransform: "uppercase",
            letterSpacing: "0.18em",
            whiteSpace: "nowrap",
            margin: 0,
          }}
        >
          {title}
        </h2>
        <div style={{ flex: 1, height: "1px", background: "#e5e7eb" }} />
      </div>
      <div>{children}</div>
    </div>
  );
};

function DetailPage({ offre, onClose }) {
  const statut = getStatut(offre.dateExpération);
  const styles = STATUT_STYLES[statut.color];

  // Block body scroll while open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Close on Escape
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  //pour barre de progression publication et expiration
  let timelineWidth = 0;
  if (offre.dateDePublication && offre.dateExpération) {
    const start = new Date(offre.dateDePublication).getTime();
    const end = new Date(offre.dateExpération).getTime();
    timelineWidth = Math.min(
      100,
      Math.max(0, ((Date.now() - start) / (end - start)) * 100),
    );
  }

  const backBtn = (color = "#6b7280") => ({
    display: "flex",
    alignItems: "center",
    gap: "6px",
    fontSize: "14px",
    color,
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: 0,
    fontFamily: "inherit",
  });

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 99999,
        backgroundColor: "#ffffff",
        overflowY: "auto",
        fontFamily: "'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* ── Top bar ── */}
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 100000,
          backgroundColor: "#ffffff",
          borderBottom: "1px solid #e5e7eb",
        }}
      >
        <div
          style={{
            maxWidth: "760px",
            margin: "0 auto",
            padding: "0 2rem",
            height: "56px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <button
            onClick={onClose}
            style={backBtn()}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#111827")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "#6b7280")}
          >
            <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
              <path
                d="M9 3L4.5 7.5 9 12"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Retour
          </button>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold ${styles.pill}`}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  backgroundColor: styles.dot,
                  display: "inline-block",
                }}
              />
              {statut.label}
            </span>
            {statut.days !== undefined && (
              <span style={{ fontSize: "12px", color: "#9ca3af" }}>
                {statut.color === "red"
                  ? `Expiré il y a ${statut.days} jour${statut.days > 1 ? "s" : ""}`
                  : `${statut.days} jour${statut.days > 1 ? "s" : ""} restants`}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ── Content ── */}
      <div
        style={{
          maxWidth: "760px",
          margin: "0 auto",
          padding: "3rem 2rem 4rem",
        }}
      >
        {/* Hero */}
        <div style={{ marginBottom: "2.5rem" }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "8px",
              marginBottom: "16px",
            }}
          >
            <span
              style={{
                fontFamily: "monospace",
                fontSize: "12px",
                background: "#f3f4f6",
                color: "#6b7280",
                padding: "3px 10px",
                borderRadius: "4px",
              }}
            >
              {offre.référence}
            </span>
            {offre.Avis && <Chip>{offre.Avis}</Chip>}
            {offre.type && <Chip>{offre.type}</Chip>}
            {offre.nature && <Chip>{offre.nature}</Chip>}
            {offre.source && <Chip>{offre.source}</Chip>}
          </div>

          <h1
            style={{
              fontSize: "22px",
              fontWeight: 600,
              color: "#111827",
              lineHeight: 1.45,
              margin: "0 0 12px 0",
            }}
          >
            {offre.titre || offre.description}
          </h1>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "8px",
              fontSize: "14px",
              color: "#6b7280",
            }}
          >
            {offre.promoteur && (
              <span style={{ fontWeight: 500, color: "#374151" }}>
                {offre.promoteur}
              </span>
            )}
            {offre.pays && (
              <>
                <span style={{ color: "#d1d5db" }}>·</span>
                <span>{offre.pays}</span>
              </>
            )}
            {offre.region && (
              <>
                <span style={{ color: "#d1d5db" }}>·</span>
                <span>{offre.region}</span>
              </>
            )}
            {offre.secteur && (
              <>
                <span style={{ color: "#d1d5db" }}>·</span>
                <span>{offre.secteur}</span>
              </>
            )}
          </div>
        </div>

        {/* Timeline */}
        {offre.dateDePublication && offre.dateExpération && (
          <div
            style={{
              marginBottom: "2.5rem",
              padding: "20px",
              background: "#f9fafb",
              borderRadius: "12px",
              border: "1px solid #f3f4f6",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "11px",
                color: "#9ca3af",
                marginBottom: "10px",
                fontWeight: 500,
              }}
            >
              <span>Publication — {formatDate(offre.dateDePublication)}</span>
              <span>Expiration — {formatDate(offre.dateExpération)}</span>
            </div>
            <div
              style={{
                height: "4px",
                background: "#e5e7eb",
                borderRadius: "999px",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${timelineWidth}%`,
                  backgroundColor: styles.bar,
                  borderRadius: "999px",
                }}
              />
            </div>
          </div>
        )}

        {/* Description */}
        {offre.description && (
          <Section title="Description">
            <p
              style={{
                marginTop: "12px",
                fontSize: "14px",
                color: "#374151",
                lineHeight: "1.75",
                whiteSpace: "pre-wrap",
              }}
            >
              {offre.description}
            </p>
          </Section>
        )}

        <Section title="Identification">
          <Row label="Référence" value={offre.référence} />
          <Row label="N° Consultation" value={offre.NumeroConsultation} />
          <Row label="Avis" value={offre.Avis} />
          <Row label="Type" value={offre.type} />
          <Row label="Nature" value={offre.nature} />
          <Row label="Source" value={offre.source} />
          <Row label="Promoteur" value={offre.promoteur} />
        </Section>

        <Section title="Localisation">
          <Row label="Pays" value={offre.pays} />
          <Row label="Région" value={offre.region} />
          <Row label="Secteur" value={offre.secteur} />
        </Section>

        <Section title="Calendrier">
          <Row
            label="Publication"
            value={formatDate(offre.dateDePublication)}
          />
          <Row
            label="Début soumissions"
            value={formatDate(offre.dateDébutDesSoumissions)}
          />
          <Row
            label="Ouverture des plis"
            value={formatDate(offre.dateOverturePlis)}
          />
          <Row label="Expiration" value={formatDate(offre.dateExpération)} />
          <Row label="Période de validité" value={offre.periodeDeValidité} />
        </Section>

        <Section title="Financement">
          <Row label="Source" value={offre.sourceDeFinancement} />
          <Row label="Type" value={offre.TypeDeSourceDeFinancmenet} />
          <Row label="Devise" value={offre.devise} />
          <Row
            label="Plusieurs devises"
            value={
              offre.plusieursDevisOuNon != null
                ? offre.plusieursDevisOuNon
                  ? "Oui"
                  : "Non"
                : null
            }
          />
        </Section>

        <Section title="Cahier de charges">
          <Row label="Retrait" value={offre.retraitDecahierDecharges} />
          <Row label="Prix" value={offre.prixDeCahierDeCharges} />
          <Row label="Caution" value={offre.caution} />
        </Section>

        <Section title="Système">
          <Row label="ID" value={offre._id} />
          <Row label="Créé le" value={formatDate(offre.createdAt)} />
          <Row label="Mis à jour" value={formatDate(offre.updatedAt)} />
        </Section>

        <Section title="Secteur">
          {offre.secteurs && offre.secteurs.length > 1 && (
            <div
              style={{
                padding: "14px 0",
                borderBottom: "1px solid #f3f4f6",
                display: "flex",
                gap: "24px",
              }}
            >
              <span
                style={{
                  width: "180px",
                  flexShrink: 0,
                  fontSize: "11px",
                  fontWeight: 600,
                  color: "#9ca3af",
                  textTransform: "uppercase",
                  letterSpacing: "0.1em",
                  paddingTop: "2px",
                }}
              >
                secteurs
              </span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {offre.secteurs.map((s, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: "13px",
                      color: "#1f2937",
                      background: i === 0 ? "#eff6ff" : "#f9fafb",
                      border: `1px solid ${i === 0 ? "#bfdbfe" : "#e5e7eb"}`,
                      borderRadius: "6px",
                      padding: "3px 10px",
                    }}
                  >
                    {s.secteur}
                    {s.sous_secteur ? ` — ${s.sous_secteur}` : ""}
                  </span>
                ))}
              </div>
            </div>
          )}
        </Section>

        {offre.imageDeOffre && (
          <img
            src={offre.imageDeOffre}
            alt="Visuel de l'offre"
            style={{
              width: "100%",
              maxHeight: "280px",
              objectFit: "cover",
              borderRadius: "12px",
              border: "1px solid #f3f4f6",
              marginBottom: "2.5rem",
            }}
          />
        )}

        {/* Footer */}
        <div style={{ paddingTop: "2rem", borderTop: "1px solid #f3f4f6" }}>
          <button
            onClick={onClose}
            style={backBtn("#9ca3af")}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#374151")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "#9ca3af")}
          >
            <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
              <path
                d="M9 3L4.5 7.5 9 12"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Retour aux appels d'offres
          </button>
        </div>
      </div>
    </div>
  );
}

//  Portal  monte le composant dans document.body, hors du layout sidebar
export function AppelOffreDetail({ offre, onClose }) {
  if (!offre) return null;
  return createPortal(
    <DetailPage offre={offre} onClose={onClose} />,
    document.body,
  );
}
