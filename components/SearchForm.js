export default function SearchForm({ defaultValue = "", large = false, id = "pesquisa" }) {
    return (
        <form action="/pesquisa" method="get" role="search" className="flex w-full flex-col gap-3 sm:flex-row">
            <label className="sr-only" htmlFor={id}>
                Nome da empresa, da entidade ou NIF
            </label>
            <input
                id={id}
                name="q"
                type="search"
                defaultValue={defaultValue}
                placeholder="Nome da empresa, da entidade ou NIF"
                autoComplete="off"
                className={`field ${large ? "sm:min-h-14 sm:text-lg" : ""}`}
            />
            <button type="submit" className="btn btn-primary sm:min-w-32">
                Pesquisar
            </button>
        </form>
    );
}
