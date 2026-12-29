import Link from "next/link";

export default function Pager({ page, pages, hrefFor }) {
    if (!pages || pages <= 1) {
        return null;
    }

    return (
        <nav className="mt-4 flex items-center justify-between gap-3 text-sm" aria-label="Paginação">
            {page > 1 ? (
                <Link className="btn btn-secondary" href={hrefFor(page - 1)}>
                    Anterior
                </Link>
            ) : (
                <span />
            )}
            <span className="muted">
                Página {page} de {pages}
            </span>
            {page < pages ? (
                <Link className="btn btn-secondary" href={hrefFor(page + 1)}>
                    Seguinte
                </Link>
            ) : (
                <span />
            )}
        </nav>
    );
}
