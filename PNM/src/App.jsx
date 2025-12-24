import React, { useState, useEffect, useRef, useCallback } from "react";
import "./App.css";

const CATEGORIES = ["Personal", "Work", "Family", "Friends", "Other"];

function App() {
  // Form state
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState("Personal");
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);

  // Contacts state
  const [contacts, setContacts] = useState([]);

  // UI state
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterFavorites, setFilterFavorites] = useState(false);
  const [sortBy, setSortBy] = useState("dateDesc");
  const [deleteModal, setDeleteModal] = useState({ show: false, contact: null });
  const [toast, setToast] = useState({ show: false, message: "", type: "" });

  // Refs
  const nameInputRef = useRef(null);
  const fileInputRef = useRef(null);

  // Load contacts from localStorage on mount
  useEffect(() => {
    const savedContacts = localStorage.getItem("contacts");
    if (savedContacts) {
      setContacts(JSON.parse(savedContacts));
    }
  }, []);

  // Save contacts to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem("contacts", JSON.stringify(contacts));
  }, [contacts]);

  // Show toast notification
  const showToast = useCallback((message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "" }), 3000);
  }, []);

  // Format phone number for display
  const formatPhoneNumber = (phoneNumber) => {
    const digits = phoneNumber.replace(/\D/g, "");
    if (digits.length === 10) {
      return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
    }
    return phoneNumber;
  };

  // Check for duplicate phone number
  const isDuplicate = (phoneNumber, excludeId = null) => {
    const digits = phoneNumber.replace(/\D/g, "");
    return contacts.some(
      (contact) =>
        contact.id !== excludeId && contact.phone.replace(/\D/g, "") === digits
    );
  };

  // Add or update contact
  const saveContact = () => {
    if (name.trim() === "") {
      setError("Please enter a name");
      return;
    }

    const digitsOnly = phone.replace(/\D/g, "");
    if (digitsOnly.length !== 10) {
      setError("Phone number must be exactly 10 digits");
      return;
    }

    if (isDuplicate(phone, editingId)) {
      setError("This phone number already exists");
      return;
    }

    if (editingId !== null) {
      // Update existing contact
      setContacts(
        contacts.map((contact) =>
          contact.id === editingId
            ? { ...contact, name: name.trim(), phone, category }
            : contact
        )
      );
      showToast("Contact updated successfully");
      setEditingId(null);
    } else {
      // Add new contact
      const newContact = {
        id: Date.now(),
        name: name.trim(),
        phone,
        category,
        favorite: false,
        createdAt: new Date().toISOString(),
      };
      setContacts([...contacts, newContact]);
      showToast("Contact added successfully");
    }

    resetForm();
  };

  // Reset form
  const resetForm = () => {
    setName("");
    setPhone("");
    setCategory("Personal");
    setError("");
    setEditingId(null);
  };

  // Edit contact
  const editContact = (contact) => {
    setName(contact.name);
    setPhone(contact.phone);
    setCategory(contact.category);
    setEditingId(contact.id);
    setError("");
    nameInputRef.current?.focus();
  };

  // Delete contact
  const deleteContact = (contact) => {
    setDeleteModal({ show: true, contact });
  };

  const confirmDelete = () => {
    if (deleteModal.contact) {
      setContacts(contacts.filter((c) => c.id !== deleteModal.contact.id));
      if (editingId === deleteModal.contact.id) {
        resetForm();
      }
      showToast("Contact deleted successfully");
    }
    setDeleteModal({ show: false, contact: null });
  };

  // Toggle favorite
  const toggleFavorite = (id) => {
    setContacts(
      contacts.map((contact) =>
        contact.id === id ? { ...contact, favorite: !contact.favorite } : contact
      )
    );
  };

  // Delete all contacts
  const deleteAllContacts = () => {
    if (contacts.length === 0) return;
    setDeleteModal({
      show: true,
      contact: { id: "all", name: "all contacts" },
    });
  };

  const confirmDeleteAll = () => {
    setContacts([]);
    resetForm();
    showToast("All contacts deleted");
    setDeleteModal({ show: false, contact: null });
  };

  // Export contacts
  const exportContacts = (format) => {
    if (contacts.length === 0) {
      showToast("No contacts to export", "error");
      return;
    }

    let content, filename, type;

    if (format === "json") {
      content = JSON.stringify(contacts, null, 2);
      filename = "contacts.json";
      type = "application/json";
    } else {
      // CSV format
      const headers = ["Name", "Phone", "Category", "Favorite", "Created At"];
      const rows = contacts.map((c) => [
        c.name,
        c.phone,
        c.category,
        c.favorite ? "Yes" : "No",
        new Date(c.createdAt).toLocaleDateString(),
      ]);
      content = [headers, ...rows].map((row) => row.join(",")).join("\n");
      filename = "contacts.csv";
      type = "text/csv";
    }

    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Contacts exported as ${format.toUpperCase()}`);
  };

  // Import contacts
  const importContacts = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result;
        let importedContacts = [];

        if (file.name.endsWith(".json")) {
          importedContacts = JSON.parse(content);
        } else if (file.name.endsWith(".csv")) {
          const lines = content.split("\n");
          const headers = lines[0].split(",");
          for (let i = 1; i < lines.length; i++) {
            if (lines[i].trim()) {
              const values = lines[i].split(",");
              importedContacts.push({
                id: Date.now() + i,
                name: values[0],
                phone: values[1],
                category: values[2] || "Personal",
                favorite: values[3]?.toLowerCase() === "yes",
                createdAt: new Date().toISOString(),
              });
            }
          }
        }

        // Validate and add contacts
        let added = 0;
        let skipped = 0;
        importedContacts.forEach((contact) => {
          const digits = contact.phone?.replace(/\D/g, "") || "";
          if (contact.name && digits.length === 10 && !isDuplicate(contact.phone)) {
            setContacts((prev) => [
              ...prev,
              {
                ...contact,
                id: Date.now() + Math.random(),
                createdAt: contact.createdAt || new Date().toISOString(),
              },
            ]);
            added++;
          } else {
            skipped++;
          }
        });

        showToast(
          `Imported ${added} contacts${skipped > 0 ? `, ${skipped} skipped` : ""}`
        );
      } catch {
        showToast("Error importing file", "error");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  };

  // Filter and sort contacts
  const getFilteredContacts = () => {
    let filtered = [...contacts];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(query) ||
          c.phone.includes(query)
      );
    }

    // Category filter
    if (filterCategory !== "All") {
      filtered = filtered.filter((c) => c.category === filterCategory);
    }

    // Favorites filter
    if (filterFavorites) {
      filtered = filtered.filter((c) => c.favorite);
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "nameAsc":
          return a.name.localeCompare(b.name);
        case "nameDesc":
          return b.name.localeCompare(a.name);
        case "dateAsc":
          return new Date(a.createdAt) - new Date(b.createdAt);
        case "dateDesc":
        default:
          return new Date(b.createdAt) - new Date(a.createdAt);
      }
    });

    // Always show favorites first
    const favorites = filtered.filter((c) => c.favorite);
    const others = filtered.filter((c) => !c.favorite);
    return [...favorites, ...others];
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl/Cmd + N: Focus name input
      if ((e.ctrlKey || e.metaKey) && e.key === "n") {
        e.preventDefault();
        resetForm();
        nameInputRef.current?.focus();
      }
      // Escape: Cancel editing
      if (e.key === "Escape" && editingId !== null) {
        resetForm();
      }
      // Ctrl/Cmd + S: Save contact (when form has content)
      if ((e.ctrlKey || e.metaKey) && e.key === "s" && (name || phone)) {
        e.preventDefault();
        saveContact();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [name, phone, editingId]);

  const filteredContacts = getFilteredContacts();
  const favoriteCount = contacts.filter((c) => c.favorite).length;

  // Get initials for avatar
  const getInitials = (name) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <h1 className="app-title">Phone Book</h1>
        <p className="app-subtitle">Manage your contacts with ease</p>
      </header>

      {/* Stats Bar */}
      <div className="stats-bar">
        <div className="stat-item">
          <div className="stat-number">{contacts.length}</div>
          <div className="stat-label">Total</div>
        </div>
        <div className="stat-item">
          <div className="stat-number">{favoriteCount}</div>
          <div className="stat-label">Favorites</div>
        </div>
        <div className="stat-item">
          <div className="stat-number">
            {new Set(contacts.map((c) => c.category)).size}
          </div>
          <div className="stat-label">Categories</div>
        </div>
      </div>

      {/* Form Card */}
      <div className="form-card">
        <h3 className="form-title">
          {editingId !== null ? "Edit Contact" : "Add New Contact"}
        </h3>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Name</label>
            <input
              ref={nameInputRef}
              type="text"
              className={`form-input ${error && !name ? "error" : ""}`}
              placeholder="Enter full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && saveContact()}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Phone Number</label>
            <input
              type="tel"
              className={`form-input ${error && phone.replace(/\D/g, "").length !== 10 ? "error" : ""}`}
              placeholder="10-digit number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && saveContact()}
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Category</label>
            <select
              className="form-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="btn-group">
          <button className="btn btn-primary" onClick={saveContact}>
            {editingId !== null ? "Update Contact" : "Add Contact"}
          </button>
          {editingId !== null && (
            <button className="btn btn-secondary" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Controls Bar */}
      <div className="controls-bar">
        <div className="search-box">
          <span className="search-icon">&#128269;</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by name or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="filter-group">
          <select
            className="filter-select"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            className="filter-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="dateDesc">Newest First</option>
            <option value="dateAsc">Oldest First</option>
            <option value="nameAsc">Name A-Z</option>
            <option value="nameDesc">Name Z-A</option>
          </select>

          <button
            className={`btn btn-sm ${filterFavorites ? "btn-warning" : "btn-secondary"}`}
            onClick={() => setFilterFavorites(!filterFavorites)}
            title="Show favorites only"
          >
            {filterFavorites ? "★" : "☆"}
          </button>
        </div>
      </div>

      {/* Contacts Section */}
      <div className="contacts-section">
        <div className="section-header">
          <h3 className="section-title">Contacts</h3>
          <span className="contact-count">
            Showing {filteredContacts.length} of {contacts.length}
          </span>
        </div>

        {filteredContacts.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">&#128222;</div>
            <div className="empty-title">
              {contacts.length === 0
                ? "No contacts yet"
                : "No contacts match your search"}
            </div>
            <div className="empty-subtitle">
              {contacts.length === 0
                ? "Add your first contact using the form above"
                : "Try adjusting your filters"}
            </div>
          </div>
        ) : (
          <div className="contacts-list">
            {filteredContacts.map((contact) => (
              <div
                key={contact.id}
                className={`contact-card ${contact.favorite ? "favorite" : ""}`}
              >
                <div className="contact-avatar">{getInitials(contact.name)}</div>
                <div className="contact-info">
                  <div className="contact-name">
                    {contact.name}
                    {contact.favorite && <span>★</span>}
                  </div>
                  <div className="contact-phone">
                    {formatPhoneNumber(contact.phone)}
                  </div>
                  <div className="contact-meta">
                    <span className="contact-category">{contact.category}</span>
                    <span className="contact-date">
                      Added {new Date(contact.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <div className="contact-actions">
                  <button
                    className={`favorite-btn ${contact.favorite ? "active" : ""}`}
                    onClick={() => toggleFavorite(contact.id)}
                    title={contact.favorite ? "Remove from favorites" : "Add to favorites"}
                  >
                    {contact.favorite ? "★" : "☆"}
                  </button>
                  <button
                    className="btn btn-sm btn-success"
                    onClick={() => editContact(contact)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-sm btn-danger"
                    onClick={() => deleteContact(contact)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Export/Import Section */}
      <div className="export-import-section">
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => exportContacts("json")}
        >
          Export JSON
        </button>
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => exportContacts("csv")}
        >
          Export CSV
        </button>
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => fileInputRef.current?.click()}
        >
          Import
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.csv"
          style={{ display: "none" }}
          onChange={importContacts}
        />
        {contacts.length > 0 && (
          <button
            className="btn btn-danger btn-sm"
            onClick={deleteAllContacts}
          >
            Delete All
          </button>
        )}
      </div>

      {/* Keyboard Shortcuts Help */}
      <div className="shortcuts-help">
        <div className="shortcuts-title">Keyboard Shortcuts</div>
        <div className="shortcuts-list">
          <div className="shortcut">
            <span className="key">Ctrl</span>+<span className="key">N</span>
            <span>New contact</span>
          </div>
          <div className="shortcut">
            <span className="key">Ctrl</span>+<span className="key">S</span>
            <span>Save contact</span>
          </div>
          <div className="shortcut">
            <span className="key">Esc</span>
            <span>Cancel editing</span>
          </div>
          <div className="shortcut">
            <span className="key">Enter</span>
            <span>Submit form</span>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteModal.show && (
        <div className="modal-overlay" onClick={() => setDeleteModal({ show: false, contact: null })}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Confirm Delete</h3>
            <p className="modal-text">
              {deleteModal.contact?.id === "all"
                ? "Are you sure you want to delete all contacts? This action cannot be undone."
                : `Are you sure you want to delete "${deleteModal.contact?.name}"? This action cannot be undone.`}
            </p>
            <div className="modal-actions">
              <button
                className="btn btn-secondary"
                onClick={() => setDeleteModal({ show: false, contact: null })}
              >
                Cancel
              </button>
              <button
                className="btn btn-danger"
                onClick={deleteModal.contact?.id === "all" ? confirmDeleteAll : confirmDelete}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast.show && (
        <div className={`toast ${toast.type}`}>{toast.message}</div>
      )}
    </div>
  );
}

export default App;
