import { useState } from "react";

function SearchBar({ onSearch, suggestions = [] }) {
  const [value, setValue] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (value.trim()) onSearch(value.trim());
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", gap: 8 }}>
      <input
        list="shipment-ids"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Shipment ID (e.g. CNT-1001)"
        style={{ flex: 1, padding: "10px 12px", border: "1px solid #d5d9e3", borderRadius: 8, fontSize: 14 }}
      />
      <datalist id="shipment-ids">
        {suggestions.map((id) => <option key={id} value={id} />)}
      </datalist>
      <button type="submit" style={{ padding: "10px 18px", background: "#4f46e5", color: "#fff", border: "none", borderRadius: 8, fontWeight: 700, cursor: "pointer" }}>
        Look up
      </button>
    </form>
  );
}

export default SearchBar;