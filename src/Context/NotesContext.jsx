
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState
} from "react";

import axios from "axios";

const NotesContext = createContext(null);

const API_URL = "http://localhost:5000/notes";

export function NotesProvider({ children }) {

  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const activeRequests = useRef(0);

  function startLoading() {
    activeRequests.current++;
    setLoading(true);
  }

  function stopLoading() {
    activeRequests.current = Math.max(
      0,
      activeRequests.current - 1
    );

    setLoading(activeRequests.current > 0);
  }

  // Normalize notes
  function normalizeNote(note) {
    const tags = Array.isArray(note.tags)
      ? note.tags
      : note.tag
        ? [note.tag]
        : [];

    return {
      ...note,
      tag: note.tag || tags[0] || "",
      tags,
      color: note.color || "#432342",
      archived: note.archived ?? false,
      favorite: note.favorite ?? false,
      pinned: note.pinned ?? false,
      trashed: note.trashed ?? false,
      stock: note.stock ?? 0
    };
  }

  // GET - Fetch notes
  async function fetchNotes() {
    startLoading();
    setError(null);

    try {
      const response = await axios.get(API_URL);

      setNotes(response.data.map(normalizeNote));

    } catch (err) {
      setError("Failed to fetch notes. Check JSON Server.");
    } finally {
      stopLoading();
    }
  }

  useEffect(() => {
    fetchNotes();
  }, []);

  // POST - Create note
  async function createNote(note) {
    startLoading();
    setError(null);

    const now = new Date().toISOString();

    const newNote = {
      title: note.title || "",
      content: note.content || "",
      color: note.color || "#432342",
      tag: note.tag || "",
      tags: note.tags || [],
      archived: false,
      stock: note.stock ?? 0,
      pinned: note.pinned ?? false,
      favorite: note.favorite ?? false,
      trashed: note.trashed ?? false,
      createdAt: now,
      updatedAt: now
    };

    try {
      const response = await axios.post(API_URL, newNote);

      setNotes(old => [
        normalizeNote(response.data),
        ...old
      ]);

      return response.data;

    } catch (err) {
      setError("Failed to create note");
      throw err;
    } finally {
      stopLoading();
    }
  }

  // PUT - Update note
  async function updateNote(id, updates) {
    startLoading();
    setError(null);

    try {
      const existingNote = notes.find(
        n => String(n.id) === String(id)
      );

      if (!existingNote) {
        throw new Error("Note not found");
      }

      const updatedNote = {
        ...existingNote,
        ...updates,
        updatedAt: new Date().toISOString()
      };

      const response = await axios.put(
        `${API_URL}/${id}`,
        updatedNote
      );

      setNotes(old =>
        old.map(n =>
          String(n.id) === String(id)
            ? normalizeNote(response.data)
            : n
        )
      );

      return response.data;

    } catch (err) {
      setError("Failed to update note");
      throw err;
    } finally {
      stopLoading();
    }
  }

  // PATCH - Archive note
  async function toggleArchive(id) {
    startLoading();
    setError(null);

    try {
      const note = notes.find(
        n => String(n.id) === String(id)
      );

      if (!note) {
        throw new Error("Note not found");
      }

      const response = await axios.patch(
        `${API_URL}/${id}`,
        {
          archived: !note.archived,
          updatedAt: new Date().toISOString()
        }
      );

      setNotes(old =>
        old.map(n =>
          String(n.id) === String(id)
            ? normalizeNote(response.data)
            : n
        )
      );

      return response.data;

    } catch (err) {
      setError("Failed to archive note");
      throw err;
    } finally {
      stopLoading();
    }
  }

  // DELETE - Delete note
  async function deleteNote(id) {
    startLoading();
    setError(null);

    try {
      await axios.delete(`${API_URL}/${id}`);

      setNotes(old =>
        old.filter(n => String(n.id) !== String(id))
      );

    } catch (err) {
      setError("Failed to delete note");
      throw err;
    } finally {
      stopLoading();
    }
  }

  // Search notes
  function searchNotes(query) {
    const term = query.toLowerCase().trim();

    if (!term) return notes;

    return notes.filter(note =>
      `${note.title} ${note.content} ${note.tag} ${note.tags.join(" ")}`
        .toLowerCase()
        .includes(term)
    );
  }

  return (
    <NotesContext.Provider
      value={{
        notes,
        loading,
        error,
        createNote,
        updateNote,
        deleteNote,
        toggleArchive,
        searchNotes,
        fetchNotes
      }}
    >
      {children}
    </NotesContext.Provider>
  );
}

// Custom hook
export function useNotes() {
  const context = useContext(NotesContext);

  if (!context) {
    throw new Error(
      "useNotes must be used inside NotesProvider"
    );
  }

  return context;
}
