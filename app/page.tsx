"use client";

import { useEffect, useMemo, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import { supabase } from "@/lib/supabaseClient";

type Bookmark = {
  id: string;
  user_id: string;
  title: string;
  url: string;
  created_at: string;
};

export default function Home() {
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingBookmarks, setLoadingBookmarks] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userAvatarUrl, setUserAvatarUrl] = useState<string | null>(null);

  const isAuthed = useMemo(() => Boolean(sessionUserId), [sessionUserId]);

  useEffect(() => {
    let mounted = true;

    const loadSession = async () => {
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;
      setSessionUserId(data.session?.user.id ?? null);
      setUserEmail(data.session?.user.email ?? null);
      setUserAvatarUrl(
        (data.session?.user.user_metadata?.avatar_url as string | undefined) ??
          null
      );
    };

    loadSession();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSessionUserId(session?.user.id ?? null);
        setUserEmail(session?.user.email ?? null);
        setUserAvatarUrl(
          (session?.user.user_metadata?.avatar_url as string | undefined) ?? null
        );
      }
    );

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const fetchBookmarks = async () => {
    if (!sessionUserId) return;
    setLoadingBookmarks(true);
    const { data, error } = await supabase
      .from("bookmarks")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setStatus(error.message);
      toast.error("Failed to load bookmarks.");
      setLoadingBookmarks(false);
      return;
    }

    setBookmarks(data ?? []);
    setLoadingBookmarks(false);
  };

  useEffect(() => {
    if (!sessionUserId) {
      setBookmarks([]);
      return;
    }

    fetchBookmarks();

    const channel = supabase
      .channel("realtime-bookmarks")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bookmarks",
        },
        () => {
          fetchBookmarks();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [sessionUserId]);

  const loginWithGoogle = async () => {
    setStatus(null);
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/`,
      },
    });
  };

  const logout = async () => {
    await supabase.auth.signOut();
  };

  const normalizeUrl = (value: string) => {
    if (!value) return value;
    if (value.startsWith("http://") || value.startsWith("https://")) {
      return value;
    }
    return `https://${value}`;
  };

  const addBookmark = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!sessionUserId) return;

    const trimmedTitle = title.trim();
    const trimmedUrl = normalizeUrl(url.trim());

    if (!trimmedTitle || !trimmedUrl) {
      setStatus("Title and URL are required.");
      return;
    }

    setLoading(true);
    setStatus(null);

    const { error } = await supabase.from("bookmarks").insert({
      title: trimmedTitle,
      url: trimmedUrl,
      user_id: sessionUserId,
    });

    setLoading(false);

    if (error) {
      setStatus(error.message);
      toast.error("Failed to add bookmark.");
      return;
    }

    setTitle("");
    setUrl("");
    toast.success("Bookmark added!");
  };

  const deleteBookmark = async (id: string) => {
    setStatus(null);
    const { error } = await supabase.from("bookmarks").delete().eq("id", id);
    if (error) {
      setStatus(error.message);
      toast.error("Failed to delete bookmark.");
      return;
    }
    toast.success("Bookmark deleted!");
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,#fdf2f8,#f1f5f9)] text-slate-900">
      <Toaster position="top-right" />
      {!isAuthed ? (
        <div className="mx-auto w-full max-w-6xl px-6 py-10">
          <nav className="flex items-center justify-between">
            <div className="flex items-center gap-3">

              <span className="text-3xl font-semibold leading-tight text-slate-900 sm:text-4xl">
              Smart Bookmark App</span>
            </div>
            <button
                type="button"
                onClick={loginWithGoogle}
                className="rounded-full bg-yellow-400 px-6 py-3 text-sm font-semibold text-slate-900 shadow-sm hover:bg-yellow-300"
              >
                Sign Up
              </button>
          </nav>

          <div className="mt-14 grid items-center gap-12 lg:grid-cols-2">
            <div className="space-y-6">
              <h1 className="text-5xl font-semibold leading-tight text-slate-900 sm:text-6xl">
                Save.
                <br />
                Share.
                <br />
                Discover.
              </h1>
              <p className="max-w-md text-base text-slate-600">
                Save your favorite links privately, organize them fast, and stay
                in sync across tabs with realtime updates.
              </p>
              <button
                type="button"
                onClick={loginWithGoogle}
                className="rounded-full bg-yellow-400 px-6 py-3 text-sm font-semibold text-slate-900 shadow-sm hover:bg-yellow-300"
              >
                Sign Up
              </button>
            </div>

            <div className="relative mx-auto h-[480px] w-full max-w-lg">
              <div className="absolute -right-16 -top-10 h-[520px] w-[420px] rotate-12 rounded-[64px] bg-linear-to-br from-indigo-400 via-violet-500 to-purple-600 shadow-2xl" />
              <div className="absolute right-[30px] top-[40px] h-[440px] w-[360px] rotate-12 rounded-[56px] bg-white/60 shadow-lg backdrop-blur-sm" />
              <div className="absolute right-8 top-12 z-10 w-[300px] rounded-3xl bg-white p-5 shadow-xl">
              <div className="absolute right-24 top-60 z-10 w-[300px] rounded-3xl bg-white p-5 shadow-xl">
                <p className="text-xs font-semibold text-slate-900">
                  Kafka on the Shore
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                https://en.wikipedia.org/wiki/Kafka_on_the_Shore
                </p>
              </div>
              </div>
              <div className="absolute right-24 top-60 z-10 w-[300px] rounded-3xl bg-white p-5 shadow-xl">
                <p className="text-xs font-semibold text-slate-900">
                  Atomic Habits
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                https://jamesclear.com/atomic-habits
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative flex min-h-screen w-full flex-col lg:flex-row">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.18),transparent_55%),radial-gradient(circle_at_20%_60%,rgba(14,165,233,0.14),transparent_50%),radial-gradient(circle_at_80%_80%,rgba(236,72,153,0.12),transparent_45%)]"
          />
          <aside className="w-full border-b border-slate-200 bg-linear-to-br from-indigo-300 via-violet-300 to-purple-300 text-slate-900 lg:h-screen lg:w-1/4 lg:min-w-[300px] lg:border-b-0 lg:border-r">
            <div className="mx-6 mt-6 rounded-2xl border border-white/60 bg-white/90 p-6 text-black shadow-lg">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-700">
                 All Bookmarks
                <span className="rounded-full bg-gray-200 px-2 py-1 text-xs text-gray-600">
                  {bookmarks.length}
                </span>
              </h2>
              <div className="mt-4 space-y-4 text-black">
              {loadingBookmarks ? (
                <p className="text-slate-400 animate-pulse">
                  Loading bookmarks...
                </p>
              ) : bookmarks.length === 0 ? (
                <div className="mt-6 text-center text-slate-400">
                  <p className="text-lg">No bookmarks yet</p>
                  <p className="mt-1 text-sm">
                    Start by adding your first bookmark 🚀
                  </p>
                </div>
              ) : (
                bookmarks.map((bookmark) => (
                  <div
                    key={bookmark.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 text-base transition hover:border-indigo-200 hover:bg-indigo-50/60"
                  >
                    <a
                      href={bookmark.url}
                      target="_blank"
                      rel="noreferrer"
                      className="block"
                    >
                      <p className="truncate font-semibold text-slate-900">
                        {bookmark.title}
                      </p>
                    </a>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <a
                        href={bookmark.url}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate text-sm text-slate-500 hover:underline"
                      >
                        {bookmark.url}
                      </a>
                      <a
                        href={bookmark.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-200 text-sm text-slate-500 transition hover:border-indigo-200 hover:text-indigo-600"
                        aria-label={`Open ${bookmark.title}`}
                      >
                        &gt;
                      </a>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => deleteBookmark(bookmark.id)}
                        className="text-xs font-semibold text-red-500 hover:text-red-600"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
              </div>
            </div>
          </aside>

          <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-6 py-10">
            <header className="mb-8 flex flex-wrap items-center justify-between gap-6">
              <div>
                <h1 className="text-4xl font-bold tracking-tight text-gray-800">
                  Smart Bookmark App
                </h1>
                {userEmail && (
                  <p className="mt-1 text-sm text-gray-500">{userEmail}</p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full shadow-md">
                  {userAvatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={userAvatarUrl}
                      alt="User avatar"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-br from-pink-500 to-purple-600 text-sm font-semibold text-white">
                      {(userEmail?.[0] ?? "U").toUpperCase()}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-full bg-yellow-400 px-5 py-2 text-sm font-semibold text-slate-900 shadow-sm hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Sign out
                </button>
              </div>
            </header>
            <hr className="my-6 border-gray-200" />

            <div className="w-full space-y-6">
              <form
                onSubmit={addBookmark}
                className="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-xl backdrop-blur"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-medium">Add a bookmark</h2>
                    
                  </div>
                 
                </div>
                <div className="mt-6 grid gap-6 md:grid-cols-2">
                  <div className="md:col-span-1">
                    <label className="text-sm font-medium text-slate-700">
                      Title
                    </label>
                    <input
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                      className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none"
                      placeholder="Supabase Docs"
                    />
                  </div>
                  <div className="md:col-span-1">
                    <label className="text-sm font-medium text-slate-700">
                      URL
                    </label>
                    <input
                      value={url}
                      onChange={(event) => setUrl(event.target.value)}
                      className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none"
                      placeholder="https://supabase.com/docs"
                    />
                  </div>
                </div>
                <div className="mt-6 flex items-center justify-between">
                 
                  <button
                    type="submit"
                    disabled={loading}
                    className="rounded-full bg-yellow-400 px-6 py-2.5 text-sm font-semibold text-slate-900 shadow-sm hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? "Adding..." : "Add bookmark"}
                  </button>
                </div>
            </form>

              {status && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  {status}
                </div>
              )}

             
            </div>
          </main>
        </div>
      )}
    </div>
  );
}
