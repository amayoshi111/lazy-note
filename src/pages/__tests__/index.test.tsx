import { render, screen } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as usePostsHook from "../../hooks/usePosts";
import Index from "../index";

// usePostsカスタムフックをモック
vi.mock("../../hooks/usePosts");

const mockUsePosts = vi.mocked(usePostsHook.usePosts);

// テスト用のモックデータ
const mockPosts = [
  {
    id: "20240102120000",
    title: "2つ目の記事",
    createdAt: "2024-01-02 12:00",
    content: "<p>2つ目の記事の内容です。</p>",
    author: "花子",
    rawContent:
      "# 2つ目の記事\n\n## 投稿日時\n- 2024-01-02 12:00\n\n## 筆者名\n- 花子\n\n## 本文\n2つ目の記事の内容です。",
    excerpt: "2つ目の記事の内容です。",
    readingTimeMinutes: 1,
  },
  {
    id: "20240101100000",
    title: "最初の記事",
    createdAt: "2024-01-01 10:00",
    content: "<p>最初の記事の内容です。</p>",
    author: "太郎",
    rawContent:
      "# 最初の記事\n\n## 投稿日時\n- 2024-01-01 10:00\n\n## 筆者名\n- 太郎\n\n## 本文\n最初の記事の内容です。",
    excerpt: "最初の記事の内容です。",
    readingTimeMinutes: 1,
  },
];

// テスト用のラッパーコンポーネント
const TestWrapper = ({ children }: { children: React.ReactNode }) => (
  <BrowserRouter>{children}</BrowserRouter>
);

describe("Indexコンポーネント", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("読み込み中にスケルトンローディングを表示する", async () => {
    // usePostsでローディング状態をモック
    mockUsePosts.mockReturnValue({
      posts: [],
      loading: true,
      error: null,
    });

    render(
      <TestWrapper>
        <Index />
      </TestWrapper>,
    );

    expect(screen.getByLabelText("記事を読み込み中")).toBeInTheDocument();
  });

  describe("記事が存在する場合の表示", () => {
    beforeEach(() => {
      mockUsePosts.mockReturnValue({
        posts: mockPosts,
        loading: false,
        error: null,
      });

      render(
        <TestWrapper>
          <Index />
        </TestWrapper>,
      );
    });

    it("ヘッダーとフッターにブランド名を表示できる", async () => {
      // R-4 (Issue #392) で Sparkles 装飾は削除済み。
      expect(screen.getAllByText("Lazy Note")).toHaveLength(2);
    });

    it("記事タイトルを見出しとして表示できる", async () => {
      expect(
        screen.getByRole("heading", { name: "2つ目の記事" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: "最初の記事" }),
      ).toBeInTheDocument();
    });

    it("記事の投稿日を時刻なしで表示できる", async () => {
      expect(screen.getByText("2024-01-02")).toBeInTheDocument();
      expect(screen.getByText("2024-01-01")).toBeInTheDocument();
      expect(screen.queryByText(/12:00/)).not.toBeInTheDocument();
    });

    it("記事の筆者名を表示できる", async () => {
      expect(screen.getByText("花子")).toBeInTheDocument();
      expect(screen.getByText("太郎")).toBeInTheDocument();
    });
  });

  it("記事がない場合に案内メッセージを表示する", async () => {
    mockUsePosts.mockReturnValue({
      posts: [],
      loading: false,
      error: null,
    });

    render(
      <TestWrapper>
        <Index />
      </TestWrapper>,
    );

    expect(screen.getByText("新しい記事をお楽しみに")).toBeInTheDocument();
  });

  describe("記事の読み込みに失敗した場合の表示", () => {
    beforeEach(() => {
      mockUsePosts.mockReturnValue({
        posts: [],
        loading: false,
        error: "ネットワークエラー",
      });

      render(
        <TestWrapper>
          <Index />
        </TestWrapper>,
      );
    });

    it("再読み込みを促すメッセージを表示する", () => {
      expect(
        screen.getByText("記事一覧の読み込みに失敗しました"),
      ).toBeInTheDocument();
      expect(
        screen.getByText("ページを再読み込みしてください。"),
      ).toBeInTheDocument();
    });

    it("記事が無いときの案内メッセージを表示しない", () => {
      expect(
        screen.queryByText("新しい記事をお楽しみに"),
      ).not.toBeInTheDocument();
    });

    it("ヘッダーに記事件数を表示しない", () => {
      expect(screen.queryByText("記事 0 件")).not.toBeInTheDocument();
    });
  });

  it("記事リンクを設定できる", async () => {
    mockUsePosts.mockReturnValue({
      posts: mockPosts,
      loading: false,
      error: null,
    });

    render(
      <TestWrapper>
        <Index />
      </TestWrapper>,
    );

    const firstPostLink = screen.getByRole("link", { name: "2つ目の記事" });
    const secondPostLink = screen.getByRole("link", { name: "最初の記事" });

    expect(firstPostLink).toHaveAttribute("href", "/posts/20240102120000");
    expect(secondPostLink).toHaveAttribute("href", "/posts/20240101100000");
  });

  it("記事が投稿日時の新しい順でソートされている", async () => {
    mockUsePosts.mockReturnValue({
      posts: mockPosts,
      loading: false,
      error: null,
    });

    render(
      <TestWrapper>
        <Index />
      </TestWrapper>,
    );

    // 新しい方が「最新の記事」(article)、古い方が「記事一覧」の行 (listitem) になる。
    const latest = screen.getByRole("article");
    const listRows = screen.getAllByRole("listitem");
    expect(listRows).toHaveLength(1);

    expect(latest).toHaveTextContent("2つ目の記事");
    expect(latest).toHaveTextContent("2024-01-02");
    expect(listRows[0]).toHaveTextContent("最初の記事");
    expect(listRows[0]).toHaveTextContent("2024-01-01");
  });
});
