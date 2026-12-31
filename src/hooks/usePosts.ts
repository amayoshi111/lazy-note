import { useEffect, useState } from "react";
import { getAllPostSummaries, type PostSummary } from "../lib/markdown";

interface UsePostsReturn {
  posts: PostSummary[];
  loading: boolean;
  error: string | null;
}

/**
 * 記事一覧を全件取得するカスタムフック
 * 高速化のためメタデータのみを取得（本文は含まない）
 *
 * useEffect の deps は空配列のため再 fetch は走らず race condition は発生しないが、
 * unmount 後に Promise が解決した際の setState を防止するため cancellation flag を
 * 併用する。
 *
 * @returns 記事一覧、ローディング状態、エラー状態
 */
export const usePosts = (): UsePostsReturn => {
  const [posts, setPosts] = useState<PostSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError(null);

    getAllPostSummaries()
      .then((summaries) => {
        if (cancelled) {
          return;
        }
        setPosts(summaries);
      })
      .catch((err) => {
        console.error("Failed to load posts:", err);
        if (cancelled) {
          return;
        }
        setError(
          err instanceof Error ? err.message : "記事の読み込みに失敗しました",
        );
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { posts, loading, error };
};
