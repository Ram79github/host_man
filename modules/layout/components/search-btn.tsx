"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";

const SearchBar = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((current) => !current);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="relative flex flex-1 cursor-text items-center justify-between self-stretch rounded border border-zinc-800 bg-zinc-900 px-4 py-2 text-zinc-400 transition hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/50"
    >
      <span className="inline-flex flex-1 items-center">
        <Search size={16} className="mr-2" />
        <span className="text-xs text-left">Search</span>
      </span>
      {open ? null : (
        <span className="flex space-x-1">
          <kbd className="rounded bg-zinc-800 px-1 py-0.5 text-xs text-zinc-300">Ctrl</kbd>
          <kbd className="rounded bg-zinc-800 px-1 py-0.5 text-xs text-zinc-300">K</kbd>
        </span>
      )}
    </button>
  );
};

export default SearchBar;
