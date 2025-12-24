import React, { useState } from "react";

function App() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [contacts, setContacts] = useState([]);
  const [error, setError] = useState("");
  const [editingIndex, setEditingIndex] = useState(null);

  const addContact = () => {
    if (name.trim() === "") {
      setError("Please enter a name");
      return;
    }

    // Remove any non-digit characters and check if exactly 10 digits
    const digitsOnly = phone.replace(/\D/g, "");
    if (digitsOnly.length !== 10) {
      setError("Phone number must be exactly 10 digits");
      return;
    }

    if (editingIndex !== null) {
      // Update existing contact
      const updatedContacts = [...contacts];
      updatedContacts[editingIndex] = { name, phone };
      setContacts(updatedContacts);
      setEditingIndex(null);
    } else {
      // Add new contact
      setContacts([...contacts, { name, phone }]);
    }
    setName("");
    setPhone("");
    setError("");
  };

  const editContact = (index) => {
    setName(contacts[index].name);
    setPhone(contacts[index].phone);
    setEditingIndex(index);
    setError("");
  };

  const cancelEdit = () => {
    setName("");
    setPhone("");
    setEditingIndex(null);
    setError("");
  };

  const deleteContact = (index) => {
    setContacts(contacts.filter((_, i) => i !== index));
    if (editingIndex === index) {
      cancelEdit();
    }
  };

  return (
    <div
      style={{
        textAlign: "center",
        maxWidth: "400px",
        width: "100%",
        padding: "20px",
      }}
    >
        <h2>Phone Number Management System</h2>

        <div style={{ marginBottom: "15px" }}>
          <input
            type="text"
            placeholder="Enter name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{
              padding: "10px",
              width: "100%",
              boxSizing: "border-box",
              marginBottom: "10px",
              borderRadius: "4px",
              border: "1px solid #ccc",
            }}
          />
          <input
            type="tel"
            placeholder="Enter phone number (10 digits)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            style={{
              padding: "10px",
              width: "100%",
              boxSizing: "border-box",
              borderRadius: "4px",
              border: "1px solid #ccc",
            }}
          />
        </div>

        {error && (
          <p style={{ color: "red", margin: "10px 0" }}>{error}</p>
        )}

        <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
          <button
            onClick={addContact}
            style={{
              padding: "10px 20px",
              cursor: "pointer",
              borderRadius: "4px",
              border: "none",
              backgroundColor: "#646cff",
              color: "white",
            }}
          >
            {editingIndex !== null ? "Update Contact" : "Add Contact"}
          </button>
          {editingIndex !== null && (
            <button
              onClick={cancelEdit}
              style={{
                padding: "10px 20px",
                cursor: "pointer",
                borderRadius: "4px",
                border: "none",
                backgroundColor: "#888",
                color: "white",
              }}
            >
              Cancel
            </button>
          )}
        </div>

        <ul style={{ listStyle: "none", padding: 0, marginTop: "20px" }}>
          {contacts.map((contact, index) => (
            <li
              key={index}
              style={{
                padding: "10px",
                marginBottom: "10px",
                backgroundColor: "#f5f5f5",
                borderRadius: "4px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                color: "#333",
              }}
            >
              <span>
                <strong>{contact.name}</strong> - {contact.phone}
              </span>
              <div style={{ display: "flex", gap: "5px" }}>
                <button
                  onClick={() => editContact(index)}
                  style={{
                    padding: "5px 10px",
                    cursor: "pointer",
                    borderRadius: "4px",
                    border: "none",
                    backgroundColor: "#4CAF50",
                    color: "white",
                  }}
                >
                  Edit
                </button>
                <button
                  onClick={() => deleteContact(index)}
                  style={{
                    padding: "5px 10px",
                    cursor: "pointer",
                    borderRadius: "4px",
                    border: "none",
                    backgroundColor: "#ff4444",
                    color: "white",
                  }}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
    </div>
  );
}

export default App;
