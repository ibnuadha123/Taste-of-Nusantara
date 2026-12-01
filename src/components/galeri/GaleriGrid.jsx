function GaleriGrid({ items, pudar, onPilih, onJeda, onLanjut }) {
  return (
    <div
      onMouseEnter={onJeda}
      onMouseLeave={onLanjut}
      onFocus={onJeda}
      onBlur={onLanjut}
      className={`mt-8 grid grid-cols-2 gap-3 transition-opacity duration-500 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 ${
        pudar ? "opacity-0" : ""
      }`}
    >
      {items.map((item) => (
        <figure key={item.id} className="relative aspect-square overflow-hidden rounded-xl bg-nusa-krem shadow-md">
          <button
            type="button"
            onClick={() => onPilih(item)}
            className="block h-full w-full cursor-pointer focus:outline-none focus:ring-2 focus:ring-inset focus:ring-nusa-emas"
            aria-label={`Perbesar foto ${item.keterangan}`}
          >
            <img
              src={item.src}
              alt={item.keterangan}
              loading="lazy"
              className="h-full w-full object-cover transition duration-500 hover:scale-110"
              onError={(e) => { e.currentTarget.style.display = "none"; }}
            />
          </button>
          <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 bg-nusa-cokelat/70 px-3 py-2 text-sm font-medium text-white">
            {item.keterangan}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

export default GaleriGrid;
