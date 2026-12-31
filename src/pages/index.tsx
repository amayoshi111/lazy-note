import { FileQuestion } from "../components/atoms/icons";
import { CardSkeleton } from "../components/common/CardSkeleton";
import { EmptyState } from "../components/common/EmptyState";
import { Layout } from "../components/layouts/Layout";
import { HomePage } from "../components/pages/HomePage";
import { usePosts } from "../hooks/usePosts";
import {
  LOAD_ERROR_RELOAD_HINT,
  POST_LIST_LOAD_ERROR_TITLE,
} from "../lib/i18nLiterals";

const Index = () => {
  const { posts, loading, error } = usePosts();

  // 失敗を 0 件と取り違えないよう、HomePage の 0 件表示もヘッダーの件数も出さない
  if (error) {
    return (
      <Layout>
        <EmptyState
          icon={FileQuestion}
          title={POST_LIST_LOAD_ERROR_TITLE}
          description={LOAD_ERROR_RELOAD_HINT}
        />
      </Layout>
    );
  }

  return (
    <Layout postCount={loading ? undefined : posts.length}>
      {loading ? <CardSkeleton /> : <HomePage posts={posts} />}
    </Layout>
  );
};

export default Index;
