
import NoteCard from "./NoteCard";

function NoteList({
  notes,
  page,
  view,
  selected,
  onSelect,
  onPin,
  onFavorite,
  onTrash,
  onRestore,
  onDeleteForever,
  onEdit,
  onArchive,
  onCreate,
  onEmptyTrash,
  hasTrashNotes,
}) {
  // Empty state
  if (notes.length === 0) {
    return (
      <div className="flex min-h-85 flex-col items-center justify-center text-center text-slate-200">
        <div className="mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-indigo-950 text-3xl text-violet-300">
          {page === "trash" ? "♜" : "✧"}
        </div>

        <h2 className="mb-2 text-xl font-bold">
          Nothing here yet
        </h2>

        <p className="mb-5 text-sm text-slate-400">
          {page === "trash"
            ? "Your trash is empty."
            : "Create a note and keep your thoughts in one place."}
        </p>

        {page !== "trash" ? (
          <button
            type="button"
            className="rounded-xl bg-linear-to-r from-violet-500 to-indigo-600 px-5 py-3 font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:brightness-110"
            onClick={onCreate}
          >
            ＋ Create your first note
          </button>
        ) : hasTrashNotes ? (
          <button
            type="button"
            className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-600"
            onClick={onEmptyTrash}
          >
            Empty Trash
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <>
      {/* Trash heading */}
      {page === "trash" && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-800 px-4 py-3 text-sm text-slate-200">
          <span>Deleted notes</span>

          <button
            type="button"
            className="rounded-lg bg-rose-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-600"
            onClick={onEmptyTrash}
          >
            Empty Trash
          </button>
        </div>
      )}

      {/* Notes grid or list */}
      <section
        className={
          view === "grid"
            ? "grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
            : "flex flex-col gap-4"
        }
      >
        {notes.map((note) => (
          <NoteCard
            key={note.id}
            note={note}
            page={page}
            selected={selected.includes(note.id)}
            onSelect={onSelect}
            onPin={onPin}
            onFavorite={onFavorite}
            onTrash={onTrash}
            onRestore={onRestore}
            onDeleteForever={onDeleteForever}
            onEdit={onEdit}
            onArchive={onArchive}
          />
        ))}
      </section>
    </>
  );
}

export default NoteList;
