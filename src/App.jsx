
import { useEffect, useMemo, useRef, useState } from "react";
import NoteList from "./Components/NoteList";
import { useNotes } from "./Context/NotesContext";

const COLORS = [
  { name: "Purple", value: "#432342" },
  { name: "Brown", value: "#403522" },
  { name: "Blue", value: "#292D55" },
  { name: "Teal", value: "#103F43" },
  { name: "Green", value: "#244735" },
  { name: "Rose", value: "#512D3D" },
];

function App() {
  // Get notes and functions from Context API
  const {
    notes,
    loading,
    error: apiError,
    createNote,
    updateNote: updateNoteAPI,
    deleteNote,
    toggleArchive,
  } = useNotes();

  // Toast notification
  const [toast, setToast] = useState("");

  function notify(message) {
    setToast(message);

    window.clearTimeout(window.__notesToastTimer);

    window.__notesToastTimer = window.setTimeout(() => {
      setToast("");
    }, 2500);
  }

  // Theme
  const [theme, setTheme] = useState(
    () => localStorage.getItem("notes-theme") || "dark"
  );

  const [page, setPage] = useState("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [view, setView] = useState("grid");

  // Form states
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tag, setTag] = useState("");
  const [color, setColor] = useState(COLORS[0].value);
  const [error, setError] = useState("");

  const [selected, setSelected] = useState([]);

  const contentRef = useRef(null);

  // Save theme to localStorage
  useEffect(() => {
    localStorage.setItem("notes-theme", theme);
  }, [theme]);

  // Open new note form
  function openNewForm() {
    setTitle("");
    setContent("");
    setTag("");
    setColor(COLORS[0].value);
    setEditId(null);
    setError("");
    setShowForm(true);
  }

  // Close form
  function closeForm() {
    setShowForm(false);
    setTitle("");
    setContent("");
    setTag("");
    setEditId(null);
    setError("");
  }

  // Save or update note using Axios and Context API
  async function handleSave() {
    if (!content.trim()) {
      return setError("Please write something in your note.");
    }

    if (
      title.length > 100 ||
      content.length > 5000 ||
      tag.length > 30
    ) {
      return setError("Please check the character limits.");
    }

    // Check duplicate notes
    const duplicate = notes.some(
      (n) =>
        String(n.id) !== String(editId) &&
        !n.trashed &&
        n.title.trim().toLowerCase() === title.trim().toLowerCase() &&
        n.content.trim().toLowerCase() === content.trim().toLowerCase()
    );

    if (duplicate) {
      return setError("This note already exists.");
    }

    const noteData = {
      title: title.trim(),
      content: content.trim(),
      tag: tag.trim(),
      tags: tag.trim() ? [tag.trim()] : [],
      color,
    };

    try {
      if (editId !== null) {
        // PUT - Update note
        await updateNoteAPI(editId, noteData);

        notify("Note updated successfully");
      } else {
        // POST - Create note
        await createNote({
          ...noteData,
          pinned: false,
          favorite: false,
          archived: false,
          trashed: false,
          stock: 0,
        });

        notify("Note created successfully");
      }

      closeForm();

    } catch (err) {
      setError(
        "Unable to save note. Please check that JSON Server is running."
      );
    }
  }

  // Edit note
  function handleEdit(note) {
    setTitle(note.title || "");
    setContent(note.content || "");
    setTag(note.tag || note.tags?.[0] || "");
    setColor(note.color || COLORS[0].value);
    setEditId(note.id);
    setError("");
    setShowForm(true);
  }

  // Update note through Context API
  async function updateNote(id, changes, showMessage = true) {
    try {
      await updateNoteAPI(id, changes);

      if (showMessage) {
        notify("Note updated successfully");
      }

    } catch (err) {
      notify("Unable to update note");
      throw err;
    }
  }

  // Move note to Trash
  async function moveToTrash(id) {
    if (window.confirm("Move this note to Trash?")) {
      try {
        await updateNote(id, {
          trashed: true,
          pinned: false,
        });

        setSelected((old) =>
          old.filter((x) => String(x) !== String(id))
        );

        notify("Note moved to Trash");

      } catch (err) {
        // Error notification is shown by updateNote
      }
    }
  }

  // Restore note
  async function restoreNote(id) {
    try {
      await updateNote(id, {
        trashed: false,
      });

      notify("Note restored");

    } catch (err) {
      // Error notification is shown by updateNote
    }
  }

  // Permanently delete note
  async function permanentlyDelete(id) {
    if (window.confirm("Delete this note permanently?")) {
      try {
        await deleteNote(id);

        notify("Note deleted permanently");

      } catch (err) {
        notify("Unable to delete note");
      }
    }
  }

  // Empty Trash
  async function emptyTrash() {
    if (
      window.confirm("Permanently delete all notes in Trash?")
    ) {
      try {
        const trashNotes = notes.filter((n) => n.trashed);

        await Promise.all(
          trashNotes.map((note) => deleteNote(note.id))
        );

        setSelected([]);

        notify("Trash emptied");

      } catch (err) {
        notify("Unable to empty Trash");
      }
    }
  }

  // Archive / Unarchive note using PATCH
  async function handleArchive(id) {
    try {
      const note = notes.find(
        (n) => String(n.id) === String(id)
      );

      await toggleArchive(id);

      notify(
        note?.archived
          ? "Note unarchived"
          : "Note archived"
      );

    } catch (err) {
      notify("Unable to change archive status");
    }
  }

  // Select notes
  function toggleSelected(id) {
    setSelected((old) =>
      old.includes(id)
        ? old.filter((x) => x !== id)
        : [...old, id]
    );
  }

  // Bulk move notes to Trash
  async function bulkDelete() {
    if (!selected.length) return;

    if (
      window.confirm(
        `Move ${selected.length} selected note(s) to Trash?`
      )
    ) {
      try {
        await Promise.all(
          selected.map((id) =>
            updateNote(
              id,
              {
                trashed: true,
                pinned: false,
              },
              false
            )
          )
        );

        setSelected([]);

        notify("Selected notes moved to Trash");

      } catch (err) {
        notify("Unable to move selected notes");
      }
    }
  }

  // Text formatting
  function addFormat(type) {
    const textarea = contentRef.current;

    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    const chosen = content.substring(start, end);

    const before =
      type === "bold"
        ? "**"
        : type === "italic"
          ? "*"
          : "- ";

    const after =
      type === "bold"
        ? "**"
        : type === "italic"
          ? "*"
          : "";

    const updated =
      content.substring(0, start) +
      before +
      chosen +
      after +
      content.substring(end);

    setContent(updated);

    requestAnimationFrame(() => {
      textarea.focus();

      textarea.setSelectionRange(
        start + before.length,
        start + before.length + chosen.length
      );
    });
  }

  // Keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e) {
      if (e.ctrlKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        openNewForm();
      }

      if (e.key === "Escape" && showForm) {
        closeForm();
      }

      if (e.ctrlKey && e.key === "Enter" && showForm) {
        e.preventDefault();
        handleSave();
      }
    }

    window.addEventListener("keydown", onKeyDown);

    return () =>
      window.removeEventListener("keydown", onKeyDown);
  });

  // Filter and sort notes
  const visibleNotes = useMemo(() => {
    let result = notes.filter((n) => {
      if (page === "trash") return n.trashed;

      if (n.trashed) return false;

      if (page === "favorites") {
        return n.favorite && !n.archived;
      }

      if (page === "archive") return n.archived;

      return !n.archived;
    });

    // Search notes
    result = result.filter((n) =>
      `${n.title} ${n.content} ${n.tag || ""} ${(n.tags || []).join(" ")}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );

    // Sorting
    result.sort((a, b) => {
      if (page !== "trash" && a.pinned !== b.pinned) {
        return a.pinned ? -1 : 1;
      }

      if (sortBy === "title") {
        return (a.title || "").localeCompare(b.title || "");
      }

      if (sortBy === "color") {
        return (a.color || "").localeCompare(b.color || "");
      }

      return (
        new Date(b.updatedAt || b.createdAt) -
        new Date(a.updatedAt || a.createdAt)
      );
    });

    return result;
  }, [notes, page, search, sortBy]);

  // Page title
  const pageTitle = {
    all: "All Notes",
    favorites: "Favorites",
    archive: "Archived Notes",
    trash: "Trash",
  }[page];

  const isLight = theme === "light";

  return (
    <div
      className={`flex min-h-screen flex-col gap-5 p-3 transition-colors duration-300 sm:gap-7 sm:p-5 lg:flex-row lg:p-7 ${
        isLight
          ? "bg-[#f7f7fc] text-[#25243a]"
          : "bg-[#0b1020] text-[#f4f4fb]"
      }`}
    >
      {/* SIDEBAR */}
      <aside
        className={`flex w-full shrink-0 flex-col rounded-2xl border p-4 shadow-xl sm:p-6 lg:min-h-[calc(100vh-56px)] lg:w-60 ${
          isLight
            ? "border-[#e5e5f0] bg-linear-to-br from-white to-[#f0efff]"
            : "border-white/10 bg-linear-to-br from-[#1b2940] to-[#172238]"
        }`}
      >
        {/* Logo */}
        <div className="mb-5 ml-2 flex items-center gap-3 text-xl font-bold sm:mb-8 sm:text-2xl">
          <span className="text-3xl leading-none text-violet-400">
            ☆
          </span>

          <span>Notes App</span>
        </div>

        {/* Navigation */}
        <nav className="flex flex-wrap gap-2 lg:flex-col">
          {[
            { id: "all", icon: "⌕", label: "All Notes" },
            { id: "favorites", icon: "☆", label: "Favorites" },
            { id: "archive", icon: "▣", label: "Archive" },
            { id: "trash", icon: "♜", label: "Trash" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setPage(item.id);
                setSelected([]);
              }}
              className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition sm:gap-3 sm:px-4 ${
                page === item.id
                  ? "bg-linear-to-r from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/20"
                  : isLight
                    ? "text-[#4b4a62] hover:bg-[#e9e8fb]"
                    : "text-[#d5dced] hover:bg-white/10"
              }`}
            >
              <span className="w-5 text-center text-xl">
                {item.icon}
              </span>

              {item.label}
            </button>
          ))}
        </nav>

        {/* Sidebar bottom */}
        <div
          className={`mt-auto hidden px-2 pt-5 text-xs lg:block ${
            isLight ? "text-[#85839b]" : "text-[#8491aa]"
          }`}
        >
          Your thoughts, safely saved.
        </div>
      </aside>

      {/* MAIN PANEL */}
      <main className="mx-auto min-w-0 w-full max-w-375 flex-1 lg:pt-2">

        {/* HEADER */}
        <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p
              className={`mb-1.5 text-[10px] font-bold tracking-[0.15em] ${
                isLight ? "text-[#77749a]" : "text-[#8b91ad]"
              }`}
            >
              YOUR PERSONAL SPACE
            </p>

            <h1 className="text-3xl font-bold tracking-tight sm:text-[34px]">
              {pageTitle}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">

            {/* Theme toggle */}
            <button
              type="button"
              onClick={() =>
                setTheme(theme === "dark" ? "light" : "dark")
              }
              className={`rounded-xl border px-3 py-3 text-xs font-semibold transition hover:border-violet-400 sm:px-4 ${
                isLight
                  ? "border-[#e2e2ef] bg-white text-[#4b4965]"
                  : "border-white/10 bg-[#151f35] text-[#dce3f3]"
              }`}
            >
              {isLight ? "☾ Dark mode" : "☀ Light mode"}
            </button>

            {/* New note button */}
            <button
              type="button"
              onClick={openNewForm}
              className="rounded-xl bg-linear-to-r from-violet-500 to-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:-translate-y-0.5 hover:brightness-110"
            >
              ＋ New Note
            </button>
          </div>
        </header>

        {/* SEARCH AND TOOLBAR */}
        <section className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-center">

          {/* Search */}
          <div
            className={`flex h-12 min-w-0 flex-1 items-center gap-3 rounded-xl border px-4 ${
              isLight
                ? "border-[#e2e2ef] bg-white text-[#77749a]"
                : "border-white/10 bg-[#111a2e] text-[#8c98b3]"
            }`}
          >
            <span className="text-2xl">⌕</span>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes..."
              className={`min-w-0 flex-1 bg-transparent text-sm outline-none ${
                isLight
                  ? "text-[#25243a] placeholder:text-[#9997ad]"
                  : "text-[#f4f4fb] placeholder:text-[#7f8aa4]"
              }`}
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="text-xl transition hover:text-violet-400"
              >
                ×
              </button>
            )}
          </div>

          {/* Sort and view */}
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort notes"
              className={`min-h-12 rounded-xl border px-3 text-xs outline-none ${
                isLight
                  ? "border-[#e2e2ef] bg-white text-[#45435e]"
                  : "border-white/10 bg-[#151f35] text-[#dce3f3]"
              }`}
            >
              <option value="date">Sort by date</option>
              <option value="title">Sort by title</option>
              <option value="color">Sort by color</option>
            </select>

            <button
              type="button"
              onClick={() =>
                setView(view === "grid" ? "list" : "grid")
              }
              className={`min-h-12 rounded-xl border px-4 text-xs transition hover:border-violet-400 ${
                isLight
                  ? "border-[#e2e2ef] bg-white text-[#45435e]"
                  : "border-white/10 bg-[#151f35] text-[#dce3f3]"
              }`}
            >
              {view === "grid" ? "☷ List" : "▦ Grid"}
            </button>
          </div>
        </section>

        {/* BULK ACTIONS */}
        {selected.length > 0 && page !== "trash" && (
          <div
            className={`mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
              isLight
                ? "border-[#e5e4f0] bg-white text-[#45435e]"
                : "border-white/10 bg-[#151f35] text-[#dce3f3]"
            }`}
          >
            <span>{selected.length} selected</span>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={bulkDelete}
                className="rounded-lg bg-rose-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-rose-600"
              >
                Move to Trash
              </button>

              <button
                type="button"
                onClick={() => setSelected([])}
                className="rounded-lg bg-slate-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-500"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* CREATE / EDIT NOTE MODAL */}
        {showForm && (
          <div
            className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm"
            onMouseDown={(e) =>
              e.target === e.currentTarget && closeForm()
            }
          >
            <section
              className={`my-auto max-h-[calc(100vh-32px)] w-full max-w-142.5 overflow-y-auto rounded-2xl border p-5 shadow-2xl sm:p-7 ${
                isLight
                  ? "border-[#e4e2f0] bg-white text-[#292741]"
                  : "border-white/10 bg-[#172238] text-[#f4f4fb]"
              }`}
            >
              {/* Modal heading */}
              <div className="mb-5 flex items-start justify-between">
                <div>
                  <p
                    className={`mb-1.5 text-[10px] font-bold tracking-widest ${
                      isLight ? "text-[#77749a]" : "text-[#8b91ad]"
                    }`}
                  >
                    MAKE IT MEMORABLE
                  </p>

                  <h2 className="text-2xl font-bold">
                    {editId !== null ? "Edit note" : "Create a note"}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={closeForm}
                  className={`text-3xl transition hover:text-violet-400 ${
                    isLight ? "text-[#5d5a75]" : "text-[#cbd3e6]"
                  }`}
                >
                  ×
                </button>
              </div>

              {/* Title */}
              <input
                value={title}
                maxLength={100}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Title (optional)"
                className={`mb-2 w-full rounded-xl border px-4 py-3 text-base font-semibold outline-none transition focus:border-violet-500 ${
                  isLight
                    ? "border-[#e2e1ee] bg-[#f8f8fc] text-[#292741] placeholder:text-[#9997aa]"
                    : "border-white/10 bg-[#101a2e] text-[#f4f4fb] placeholder:text-[#7f8aa4]"
                }`}
              />

              <div
                className={`mb-3 text-right text-[10px] ${
                  isLight ? "text-[#9290a5]" : "text-[#78849d]"
                }`}
              >
                {title.length}/100
              </div>

              {/* Tag */}
              <input
                value={tag}
                maxLength={30}
                onChange={(e) => setTag(e.target.value)}
                placeholder="Add a tag (optional)"
                className={`mb-3 w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-violet-500 ${
                  isLight
                    ? "border-[#e2e1ee] bg-[#f8f8fc] text-[#292741] placeholder:text-[#9997aa]"
                    : "border-white/10 bg-[#101a2e] text-[#f4f4fb] placeholder:text-[#7f8aa4]"
                }`}
              />

              {/* Formatting toolbar */}
              <div className="mb-2 mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => addFormat("bold")}
                  className={`min-w-9 rounded-lg border px-3 py-2 text-sm transition hover:border-violet-400 ${
                    isLight
                      ? "border-[#e2e1ee] bg-[#f0eff8] text-[#514e6a]"
                      : "border-white/10 bg-[#202d46] text-[#e6e8f4]"
                  }`}
                >
                  <b>B</b>
                </button>

                <button
                  type="button"
                  onClick={() => addFormat("italic")}
                  className={`min-w-9 rounded-lg border px-3 py-2 text-sm transition hover:border-violet-400 ${
                    isLight
                      ? "border-[#e2e1ee] bg-[#f0eff8] text-[#514e6a]"
                      : "border-white/10 bg-[#202d46] text-[#e6e8f4]"
                  }`}
                >
                  <i>I</i>
                </button>

                <button
                  type="button"
                  onClick={() => addFormat("list")}
                  className={`rounded-lg border px-3 py-2 text-sm transition hover:border-violet-400 ${
                    isLight
                      ? "border-[#e2e1ee] bg-[#f0eff8] text-[#514e6a]"
                      : "border-white/10 bg-[#202d46] text-[#e6e8f4]"
                  }`}
                >
                  • List
                </button>
              </div>

              {/* Note content */}
              <textarea
                ref={contentRef}
                value={content}
                maxLength={5000}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Start typing your note..."
                rows={7}
                className={`mb-2 min-h-33.75 w-full resize-y rounded-xl border px-4 py-3 text-sm leading-relaxed outline-none transition focus:border-violet-500 ${
                  isLight
                    ? "border-[#e2e1ee] bg-[#f8f8fc] text-[#292741] placeholder:text-[#9997aa]"
                    : "border-white/10 bg-[#101a2e] text-[#f4f4fb] placeholder:text-[#7f8aa4]"
                }`}
              />

              <div
                className={`text-right text-[10px] ${
                  isLight ? "text-[#9290a5]" : "text-[#78849d]"
                }`}
              >
                {content.length}/5000
              </div>

              {/* Color selection */}
              <p
                className={`mb-3 mt-5 text-sm font-semibold ${
                  isLight ? "text-[#514e6a]" : "text-[#dce3f3]"
                }`}
              >
                Choose a card colour
              </p>

              <div className="flex flex-wrap gap-4">
                {COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    title={c.name}
                    aria-label={`Choose ${c.name} colour`}
                    aria-pressed={color === c.value}
                    onClick={() => setColor(c.value)}
                    className={`h-8 w-8 rounded-full border-2 transition hover:scale-110 ${
                      color === c.value
                        ? "outline-2 outline-solid outline-offset-4 outline-violet-400"
                        : "border-white/30"
                    }`}
                    style={{ background: c.value }}
                  />
                ))}
              </div>

              {/* Error message */}
              {error && (
                <p className="mt-4 text-xs font-medium text-rose-400">
                  {error}
                </p>
              )}

              {/* Modal actions */}
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={loading}
                  className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500"
                >
                  {loading
                    ? "Saving..."
                    : editId !== null
                      ? "Update Note"
                      : "Save Note"}
                </button>

                <button
                  type="button"
                  onClick={closeForm}
                  className={`rounded-xl px-5 py-3 text-sm font-semibold transition ${
                    isLight
                      ? "bg-[#ecebf4] text-[#514e6a] hover:bg-[#e1dfed]"
                      : "bg-[#303d55] text-[#d4d9e8] hover:bg-[#3b4963]"
                  }`}
                >
                  Cancel
                </button>
              </div>

              <p
                className={`mt-4 text-[10px] ${
                  isLight ? "text-[#9290a5]" : "text-[#78849d]"
                }`}
              >
                Ctrl + Enter to save · Esc to close
              </p>
            </section>
          </div>
        )}

        {/* Loading indicator */}
        {loading && (
          <div className="mb-4 flex items-center gap-2 text-sm text-violet-400">
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-violet-400 border-t-transparent" />
            Loading notes...
          </div>
        )}

        {/* API error */}
        {apiError && (
          <p className="mb-4 rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-400">
            {apiError}
          </p>
        )}

        {/* Toast notification */}
        {toast && (
          <div
            role="status"
            className="fixed bottom-5 right-5 z-100. rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-2xl"
          >
            {toast}
          </div>
        )}

        {/* NOTES LIST */}
        <NoteList
          notes={visibleNotes}
          page={page}
          view={view}
          selected={selected}
          onSelect={toggleSelected}

          onPin={(id) =>
            updateNote(id, {
              pinned: !notes.find((n) => n.id === id)?.pinned,
            })
          }

          onFavorite={(id) =>
            updateNote(id, {
              favorite: !notes.find((n) => n.id === id)?.favorite,
            })
          }

          onTrash={moveToTrash}
          onRestore={restoreNote}
          onDeleteForever={permanentlyDelete}
          onEdit={handleEdit}
          onArchive={handleArchive}
          onCreate={openNewForm}
          onEmptyTrash={emptyTrash}
          hasTrashNotes={notes.some((n) => n.trashed)}
        />

        {/* FOOTER */}
        <footer
          className={`mb-3 mt-10 text-center text-[11px] ${
            isLight ? "text-[#89879e]" : "text-[#68758e]"
          }`}
        >
          Notes App
          <span className="px-2 text-violet-400">•</span>
          Your notes are safely saved in the database.
        </footer>
      </main>
    </div>
  );
}

export default App;
