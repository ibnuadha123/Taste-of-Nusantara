import { useEffect, useRef } from "react";

function ModalGambar({ item, onTutup }) {
  const tombolTutup = useRef(null);

  useEffect(() => {
    const elemenSebelum = document.activeElement;
    tombolTutup.current?.focus();
    document.body.classList.add("overflow-hidden");

    function tekanTombol(e) {
      if (e.key === "Escape") onTutup();
      if (e.key === "Tab") {
        // fokus tetap di dalam modal (satu-satunya elemen fokus adalah tombol tutup)
        e.preventDefault();
        tombolTutup.current?.focus();
      }
    }
    document.addEventListener("keydown", tekanTombol);

    return () => {
      document.removeEventListener("keydown", tekanTombol);
      document.body.classList.remove("overflow-hidden");
      if (elemenSebelum && document.contains(elemenSebelum)) elemenSebelum.focus();
    };
  }, [onTutup]);

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onTutup(); }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau foto"
    >
      <div className="relative w-full max-w-3xl">
        <button
          ref={tombolTutup}
          type="button"
          onClick={onTutup}
          className="absolute -right-3 -top-3 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-nusa-emas text-2xl font-bold text-nusa-cokelat hover:bg-white"
          aria-label="Tutup foto"
        >
          &times;
        </button>
        <img src={item.src} alt={item.keterangan} className="max-h-[80vh] w-full rounded-xl object-contain" />
        <p className="mt-3 text-center font-judul text-lg text-white">{item.keterangan}</p>
      </div>
    </div>
  );
}

export default ModalGambar;
