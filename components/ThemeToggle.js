"use client";

import { useSyncExternalStore } from "react";

function subscribe(onStoreChange) {
    window.addEventListener("transparencia-theme", onStoreChange);
    return () => window.removeEventListener("transparencia-theme", onStoreChange);
}

function getTheme() {
    return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

export default function ThemeToggle() {
    const theme = useSyncExternalStore(subscribe, getTheme, () => "dark");

    function toggle() {
        const next = theme === "dark" ? "light" : "dark";
        document.documentElement.dataset.theme = next;
        window.localStorage.setItem("transparencia-theme", next);
        window.dispatchEvent(new Event("transparencia-theme"));
    }

    return (
        <button type="button" className="btn btn-secondary" onClick={toggle}>
            {theme === "dark" ? "Modo claro" : "Modo escuro"}
        </button>
    );
}
