import logo from "../assets/logo.png";

export default function Logo() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
      <img src={logo} alt="WoilaTech" style={{ width: 40 }} />
      <span style={{ fontWeight: "bold" }}>WoilaTech CRM</span>
    </div>
  );
}