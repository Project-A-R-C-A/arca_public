/** Esqueleto del panel: misma forma que la pantalla real, con brillo. */
export default function Loading() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4" role="status" aria-label="Cargando">
      <div className="grid gap-2">
        <span className="esq h-3 w-40" />
        <span className="esq h-8 w-56" />
        <span className="esq h-4 w-2/3 max-w-md" />
      </div>
      <div className="flex gap-2">
        {[0, 1, 2, 3].map((i) => <span key={i} className="esq h-9 w-32 shrink-0 !rounded-[10px]" />)}
      </div>
      <span className="esq h-11 !rounded-xl" />
      <div className="hero-dark grid gap-6 rounded-[20px] p-5 sm:px-7 sm:py-6 lg:grid-cols-[minmax(260px,0.9fr)_minmax(0,1.6fr)]">
        <div className="grid content-start gap-3">
          <span className="esq esq-dark h-3 w-32" />
          <span className="esq esq-dark h-11 w-48" />
          <span className="esq esq-dark mt-6 h-10 w-full" />
        </div>
        <span className="esq esq-dark h-40" />
      </div>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="grid gap-2 rounded-2xl border border-edge bg-white p-4">
            <span className="esq h-3 w-1/2" />
            <span className="esq h-7 w-3/4" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 rounded-2xl border border-edge bg-white p-5 lg:grid-cols-2">
        {[0, 1].map((c) => (
          <div key={c} className="grid gap-3">
            <span className="esq h-4 w-28" />
            {[0, 1, 2, 3].map((i) => <span key={i} className="esq h-8" />)}
          </div>
        ))}
      </div>
    </div>
  );
}
