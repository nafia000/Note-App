
function formatDate(date) {
  if (!date) return "Today";
  return new Date(date).toLocaleDateString();
}

function renderContent(text = "") {
  return text.split("\n").map((line, index) => {
    const isBullet = line.startsWith("- ");

    const value = (isBullet ? line.slice(2) : line).split(
      /(\*\*.*?\*\*|\*.*?\*)/g
    );

    return (
      <p key={index} className="mb-1 whitespace-pre-wrap wrap-break-word">
        {isBullet ? "• " : ""}
        {value.map((part, i) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            return <strong key={i}>{part.slice(2, -2)}</strong>;
          }

          if (part.startsWith("*") && part.endsWith("*")) {
            return <em key={i}>{part.slice(1, -1)}</em>;
          }

          return part;
        })}
      </p>
    );
  });
}

function NoteCard({
  note,
  page,
  selected,
  onSelect,
  onPin,
  onFavorite,
  onTrash,
  onRestore,
  onDeleteForever,
  onEdit,
  onArchive,
}) {
  return (
    <article
      className="flex min-h-60 flex-col overflow-hidden rounded-2xl border border-white/10 p-5 text-[#f5f3f7] shadow-xl transition duration-200 hover:-translate-y-1 hover:shadow-2xl"
      style={{ background: note.color || "#432342" }}
    >
      {/* Top section */}
      <div className="flex min-h-5.5 items-center justify-between">
        {page !== "trash" && (
          <input
            className="h-3.75 w-3.75 accent-violet-500"
            type="checkbox"
            checked={selected}
            onChange={() => onSelect(note.id)}
            aria-label="Select note"
          />
        )}

        <div className="ml-auto flex gap-3">
          {page !== "trash" ? (
            <>
              <button
                type="button"
                title={note.pinned ? "Unpin" : "Pin"}
                className="text-lg transition hover:scale-110"
                onClick={() => onPin(note.id)}
              >
                {note.pinned ? "📌" : "♧"}
              </button>

              <button
                type="button"
                title={note.favorite ? "Remove favorite" : "Add favorite"}
                className="text-lg transition hover:scale-110"
                onClick={() => onFavorite(note.id)}
              >
                {note.favorite ? "★" : "☆"}
              </button>

              <button
                type="button"
                title="Move to Trash"
                className="text-lg transition hover:scale-110"
                onClick={() => onTrash(note.id)}
              >
                ♜
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                title="Restore note"
                className="text-lg transition hover:scale-110"
                onClick={() => onRestore(note.id)}
              >
                ↶
              </button>

              <button
                type="button"
                title="Delete permanently"
                className="text-lg transition hover:scale-110"
                onClick={() => onDeleteForever(note.id)}
              >
                ♜
              </button>
            </>
          )}
        </div>
      </div>

      {/* Note content */}
      <button
        type="button"
        className="my-3 w-full flex-1 bg-transparent p-0 text-left text-inherit disabled:cursor-default"
        onClick={() => page !== "trash" && onEdit(note)}
        disabled={page === "trash"}
      >
        <h2 className="mb-2 wrap-break-word text-[17px] font-bold leading-snug">
          {note.title || "Untitled note"}
        </h2>

        <div className="wrap-break-word text-[13px] leading-relaxed text-white/80">
          {renderContent(note.content)}
        </div>
      </button>

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-white/60">
        <span>
          {formatDate(note.updatedAt || note.createdAt)}
        </span>

        {note.tag && (
          <span className="rounded-full bg-white/10 px-2 py-1 text-white/90">
            #{note.tag}
          </span>
        )}
      </div>

      {/* Bottom actions */}
      {page !== "trash" && (
        <div className="mt-3 flex gap-3 border-t border-white/10 pt-3">
          <button
            type="button"
            className="text-[11px] text-white/80 transition hover:text-white hover:underline"
            onClick={() => onEdit(note)}
          >
            Edit note
          </button>

          <button
            type="button"
            className="text-[11px] text-white/80 transition hover:text-white hover:underline"
            onClick={() => onArchive(note.id)}
          >
            {note.archived ? "Unarchive" : "Archive"}
          </button>
        </div>
      )}
    </article>
  );
}

export default NoteCard;
