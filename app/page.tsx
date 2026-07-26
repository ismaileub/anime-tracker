"use client";

import { useEffect, useState } from "react";

type AnimeStatus = "ongoing" | "finished";

type AnimeItem = {
  id: string;
  animeName: string;
  status: AnimeStatus;
  notes: string;
};

function statusLabel(status: AnimeStatus) {
  return status === "ongoing" ? "Ongoing" : "Ended";
}

function StatusBadge({ status }: { status: AnimeStatus }) {
  return (
    <span className="inline-flex rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-cyan-200">
      {statusLabel(status)}
    </span>
  );
}

export default function Home() {
  const [animeList, setAnimeList] = useState<AnimeItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newAnimeName, setNewAnimeName] = useState("");
  const [editingAnime, setEditingAnime] = useState<AnimeItem | null>(null);
  const [editStatus, setEditStatus] = useState<AnimeStatus>("ongoing");
  const [deleteAnime, setDeleteAnime] = useState<AnimeItem | null>(null);

  async function loadAnime(currentSearch: string, signal?: AbortSignal) {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `/api/anime?search=${encodeURIComponent(currentSearch)}`,
        {
          signal,
        },
      );

      if (!response.ok) {
        throw new Error("Failed to load anime.");
      }

      const data = (await response.json()) as { anime: AnimeItem[] };
      setAnimeList(data.anime);
    } catch (fetchError) {
      if (
        fetchError instanceof DOMException &&
        fetchError.name === "AbortError"
      ) {
        return;
      }

      setError(
        fetchError instanceof Error
          ? fetchError.message
          : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void loadAnime(search, controller.signal);
    }, 200);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [search]);

  function openAddModal() {
    setError("");
    setNewAnimeName("");
    setIsAddOpen(true);
  }

  function closeAddModal() {
    setIsAddOpen(false);
    setNewAnimeName("");
  }

  function openEditModal(anime: AnimeItem) {
    setError("");
    setEditingAnime(anime);
    setEditStatus(anime.status);
  }

  function closeEditModal() {
    setEditingAnime(null);
    setEditStatus("ongoing");
  }

  async function handleAddSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = newAnimeName.trim();

    if (!trimmedName) {
      setError("Anime name is required.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const response = await fetch("/api/anime", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ animeName: trimmedName }),
      });

      if (!response.ok) {
        const result = (await response.json().catch(() => null)) as {
          message?: string;
        } | null;
        throw new Error(result?.message ?? "Could not add anime.");
      }

      closeAddModal();
      await loadAnime(search);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Something went wrong.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleEditSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingAnime) {
      return;
    }

    try {
      setSaving(true);
      setError("");

      const response = await fetch(`/api/anime/${editingAnime.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: editStatus }),
      });

      if (!response.ok) {
        const result = (await response.json().catch(() => null)) as {
          message?: string;
        } | null;
        throw new Error(result?.message ?? "Could not update anime.");
      }

      closeEditModal();
      await loadAnime(search);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Something went wrong.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      setError("");

      const response = await fetch(`/api/anime/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const result = (await response.json().catch(() => null)) as {
          message?: string;
        } | null;
        throw new Error(result?.message ?? "Could not delete anime.");
      }

      if (editingAnime?.id === id) {
        closeEditModal();
      }

      if (deleteAnime?.id === id) {
        setDeleteAnime(null);
      }

      await loadAnime(search);
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Something went wrong.",
      );
    }
  }

  function openDeleteModal(anime: AnimeItem) {
    setError("");
    setDeleteAnime(anime);
  }

  function closeDeleteModal() {
    setDeleteAnime(null);
  }

  return (
    <main className="min-h-screen bg-linear-to-b from-slate-950 via-slate-900 to-slate-950 px-4 py-10 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <section className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl shadow-black/20 backdrop-blur">
          <p className="text-sm uppercase tracking-[0.3em] text-cyan-300/80">
            Personal Anime Tracker
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Keep track of what you have watched
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
            Add an anime with one click, keep the list in a simple table, and
            change the status when you finish it.
          </p>
        </section>

        <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-xl shadow-black/15">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold">Anime List</h2>
              <p className="mt-1 text-sm text-slate-400">
                Use the add button for new anime and edit status from the action
                column.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <label className="grid gap-2 text-sm font-medium text-slate-200 sm:w-80">
                Search by name
                <input
                  className="rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-400"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search anime"
                />
              </label>

              <button
                type="button"
                onClick={openAddModal}
                className="rounded-2xl bg-cyan-400 px-5 py-3 font-medium text-slate-950 transition hover:bg-cyan-300"
              >
                Add Anime
              </button>
            </div>
          </div>

          {error ? (
            <p className="mt-5 rounded-2xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">
              {error}
            </p>
          ) : null}

          <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-slate-950/40">
            {loading ? (
              <p className="px-4 py-6 text-sm text-slate-400">
                Loading anime...
              </p>
            ) : animeList.length === 0 ? (
              <p className="px-4 py-6 text-sm text-slate-400">
                No anime found.
              </p>
            ) : (
              <>
                <div className="divide-y divide-white/10 md:hidden">
                  {animeList?.map((anime) => (
                    <div
                      key={anime.id}
                      className="flex flex-col gap-2 px-4 py-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="wrap-break-word text-sm font-medium text-slate-100 sm:text-base">
                            {anime.animeName}
                          </p>
                          <div className="mt-2">
                            <StatusBadge status={anime.status} />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(anime)}
                          className="rounded-xl border border-white/10 px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/5"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteModal(anime)}
                          className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-sm font-medium text-rose-200 transition hover:bg-rose-400/20"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hidden md:block">
                  <table className="min-w-full divide-y divide-white/10">
                    <thead className="bg-slate-950/60">
                      <tr className="text-left text-xs uppercase tracking-[0.25em] text-slate-400">
                        <th className="px-4 py-4 font-medium">Anime Name</th>
                        <th className="px-4 py-4 font-medium">Status</th>
                        <th className="px-4 py-4 font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {animeList.map((anime) => (
                        <tr key={anime.id} className="align-middle">
                          <td className="px-4 py-4 text-sm font-medium text-slate-100">
                            {anime.animeName}
                          </td>
                          <td className="px-4 py-3 text-sm text-slate-300">
                            <StatusBadge status={anime.status} />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => openEditModal(anime)}
                                className="rounded-xl border border-white/10 px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/5"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => openDeleteModal(anime)}
                                className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-sm font-medium text-rose-200 transition hover:bg-rose-400/20"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </section>
      </div>

      {isAddOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-4 py-6 backdrop-blur-sm"
          onClick={closeAddModal}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900 p-6 shadow-2xl shadow-black/30"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-semibold">Add Anime</h3>
                <p className="mt-1 text-sm text-slate-400">
                  Enter only the anime name. Status starts as ongoing.
                </p>
              </div>
              <button
                type="button"
                onClick={closeAddModal}
                className="rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-300 transition hover:bg-white/5"
              >
                Close
              </button>
            </div>

            <form className="mt-6 grid gap-4" onSubmit={handleAddSubmit}>
              <label className="grid gap-2 text-sm font-medium text-slate-200">
                Anime Name
                <input
                  className="rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-400"
                  value={newAnimeName}
                  onChange={(event) => setNewAnimeName(event.target.value)}
                  placeholder="Attack on Titan"
                  autoFocus
                />
              </label>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-2xl bg-cyan-400 px-5 py-3 font-medium text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {saving ? "Saving..." : "Add Anime"}
                </button>
                <button
                  type="button"
                  onClick={closeAddModal}
                  className="rounded-2xl border border-white/10 px-5 py-3 font-medium text-slate-200 transition hover:bg-white/5"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {editingAnime ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-4 py-6 backdrop-blur-sm"
          onClick={closeEditModal}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900 p-6 shadow-2xl shadow-black/30"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-semibold">Edit Status</h3>
                <p className="mt-1 text-sm text-slate-400">
                  Change the status for {editingAnime.animeName}.
                </p>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
                className="rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-300 transition hover:bg-white/5"
              >
                Close
              </button>
            </div>

            <form className="mt-6 grid gap-4" onSubmit={handleEditSubmit}>
              <label className="grid gap-2 text-sm font-medium text-slate-200">
                Status
                <select
                  className="rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-slate-100 outline-none transition focus:border-cyan-400"
                  value={editStatus}
                  onChange={(event) =>
                    setEditStatus(event.target.value as AnimeStatus)
                  }
                >
                  <option value="ongoing">Ongoing</option>
                  <option value="finished">Ended</option>
                </select>
              </label>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-2xl bg-cyan-400 px-5 py-3 font-medium text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {saving ? "Saving..." : "Update Status"}
                </button>
                <button
                  type="button"
                  onClick={closeEditModal}
                  className="rounded-2xl border border-white/10 px-5 py-3 font-medium text-slate-200 transition hover:bg-white/5"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {deleteAnime ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-4 py-6 backdrop-blur-sm"
          onClick={closeDeleteModal}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900 p-6 shadow-2xl shadow-black/30"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-semibold text-rose-200">
                  Delete Anime
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Are you sure you want to delete{" "}
                  <span className="font-medium text-slate-100">
                    {deleteAnime.animeName}
                  </span>
                  ?
                </p>
              </div>
              <button
                type="button"
                onClick={closeDeleteModal}
                className="rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-300 transition hover:bg-white/5"
              >
                Close
              </button>
            </div>

            <p className="mt-5 rounded-2xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">
              This action cannot be undone.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  void handleDelete(deleteAnime.id);
                }}
                className="rounded-2xl bg-rose-400 px-5 py-3 font-medium text-slate-950 transition hover:bg-rose-300"
              >
                Delete Anime
              </button>
              <button
                type="button"
                onClick={closeDeleteModal}
                className="rounded-2xl border border-white/10 px-5 py-3 font-medium text-slate-200 transition hover:bg-white/5"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
