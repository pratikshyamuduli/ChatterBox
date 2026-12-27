import { useCallback, useEffect, useRef, useState } from "react";
import { api, getErrorMessage } from "../api/client.js";

const LOADING = { status: "loading", posts: [], nextCursor: null, error: "", entrance: "none" };

// Cards fade up only the first time posts appear, not on every tab change.
let introPlayed = false;

// Loads a list of posts page by page. Used by the feed and by profiles.
// status: "loading" | "error" (first page) | "ready" | "loadingMore" | "moreError" (later pages)
export function usePosts(path, sort) {
  const [list, setList] = useState(LOADING);
  const [attempt, setAttempt] = useState(0);
  const request = useRef(null); // lets us cancel: old answers must never overwrite a newer list
  const isLoadingMore = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    request.current = controller;
    isLoadingMore.current = false;
    setList(LOADING);

    api
      .get(path, { params: { sort }, signal: controller.signal })
      .then(({ data }) => {
        const entrance = introPlayed ? "none" : "fade";
        const loaded = new Set(data.posts.map((post) => post._id));
        // A post I shared while this was loading may be missing from the answer, so keep it on top.
        setList((old) => ({
          ...LOADING,
          ...data,
          posts: [...old.posts.filter((post) => !loaded.has(post._id)), ...data.posts],
          status: "ready",
          entrance,
        }));
        introPlayed = true;
      })
      .catch((error) => {
        if (!controller.signal.aborted) setList({ ...LOADING, status: "error", error: getErrorMessage(error) });
      });
    return () => controller.abort();
  }, [path, sort, attempt]);

  const { nextCursor } = list;
  const loadMore = useCallback(async () => {
    // A ref changes immediately, while state waits for the next render. So this stops double loading.
    if (!nextCursor || isLoadingMore.current) return;
    isLoadingMore.current = true;
    const { signal } = request.current;
    setList((old) => ({ ...old, status: "loadingMore", entrance: "none" }));
    try {
      const { data } = await api.get(path, { params: { sort, cursor: nextCursor }, signal });
      setList((old) => ({
        ...old,
        status: "ready",
        posts: [...old.posts, ...data.posts],
        nextCursor: data.nextCursor,
      }));
    } catch {
      if (!signal.aborted) setList((old) => ({ ...old, status: "moreError" }));
    } finally {
      if (!signal.aborted) isLoadingMore.current = false;
    }
  }, [path, sort, nextCursor]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  const addPost = useCallback((post) => {
    setList((old) => ({ ...old, posts: [{ ...post, isNew: true }, ...old.posts] }));
  }, []);

  // `change` receives the current post and returns only the fields that are different.
  const updatePost = useCallback((id, change) => {
    setList((old) => ({
      ...old,
      posts: old.posts.map((post) => (post._id === id ? { ...post, ...change(post) } : post)),
    }));
  }, []);

  return { ...list, loadMore, retry, addPost, updatePost };
}
