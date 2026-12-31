import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseMarkdown } from "../../lib/markdown";
import { sanitizePostHtml } from "../../lib/sanitize";
import { useCodeBlockCopy } from "../useCodeBlockCopy";

describe("useCodeBlockCopy", () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);

    // navigator.clipboardをモック
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    document.body.removeChild(container);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  /**
   * containerRefを作成してrenderHookで実フックを起動するヘルパー
   */
  const setupHook = (element: HTMLDivElement) => {
    const ref = { current: element };
    return renderHook(() => useCodeBlockCopy(ref));
  };

  it("コピーボタンクリック時に同じラッパー内のコードがclipboard.writeTextに渡される", async () => {
    container.innerHTML = `
      <div class="code-block-wrapper">
        <button class="copy-btn">コピー</button>
        <pre><code>console.log("hello")</code></pre>
      </div>
    `;

    setupHook(container);

    const button = container.querySelector(".copy-btn") as HTMLElement;

    await act(async () => {
      button.click();
    });

    await vi.waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        'console.log("hello")',
      );
    });
  });

  it("コピー成功時にボタンテキストが「コピー済み!」に変わる", async () => {
    vi.useFakeTimers();

    container.innerHTML = `
      <div class="code-block-wrapper">
        <button class="copy-btn">コピー</button>
        <pre><code>test code</code></pre>
      </div>
    `;

    setupHook(container);

    const button = container.querySelector(".copy-btn") as HTMLElement;

    await act(async () => {
      button.click();
    });

    await vi.waitFor(() => {
      expect(button.textContent).toBe("コピー済み!");
    });

    // 2秒後に元に戻る
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(button.textContent).toBe("コピー");
  });

  it("表示が戻る前にもう一度押しても、ボタンテキストが「コピー」に戻る", async () => {
    vi.useFakeTimers();

    container.innerHTML = `
      <div class="code-block-wrapper">
        <button class="copy-btn">コピー</button>
        <pre><code>test code</code></pre>
      </div>
    `;

    setupHook(container);

    const button = container.querySelector(".copy-btn") as HTMLElement;

    await act(async () => {
      button.click();
    });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    await act(async () => {
      button.click();
    });
    expect(button.textContent).toBe("コピー済み!");

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(button.textContent).toBe("コピー");
  });

  it("コピー失敗時にボタンテキストが「コピー失敗」に変わる", async () => {
    vi.useFakeTimers();

    // clipboard.writeTextを失敗させる
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: vi.fn().mockRejectedValue(new Error("Permission denied")),
      },
      writable: true,
      configurable: true,
    });

    container.innerHTML = `
      <div class="code-block-wrapper">
        <button class="copy-btn">コピー</button>
        <pre><code>test code</code></pre>
      </div>
    `;

    setupHook(container);

    const button = container.querySelector(".copy-btn") as HTMLElement;

    await act(async () => {
      button.click();
    });

    await vi.waitFor(() => {
      expect(button.textContent).toBe("コピー失敗");
    });

    // 2秒後に元に戻る
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(button.textContent).toBe("コピー");
  });

  it("コード中のHTMLエンティティはデコードした文字列でコピーされる", async () => {
    container.innerHTML = `
      <div class="code-block-wrapper">
        <button class="copy-btn">コピー</button>
        <pre><code>const x = &quot;hello&quot; &amp;&amp; &#39;world&#39;</code></pre>
      </div>
    `;

    setupHook(container);

    const button = container.querySelector(".copy-btn") as HTMLElement;

    await act(async () => {
      button.click();
    });

    await vi.waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        "const x = \"hello\" && 'world'",
      );
    });
  });

  it("HTMLElementでないターゲットのクリックでは何も起きない", async () => {
    container.innerHTML = `
      <div class="code-block-wrapper">
        <button class="copy-btn">コピー</button>
        <pre><code>test</code></pre>
      </div>
    `;

    setupHook(container);

    // SVG 要素は HTMLElement ではない（SVGElement）。
    // instanceof HTMLElement narrowing が null/非要素ターゲットを弾くことを固定する。
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    container.appendChild(svg);

    expect(svg instanceof HTMLElement).toBe(false);

    await act(async () => {
      svg.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(navigator.clipboard.writeText).not.toHaveBeenCalled();
  });

  it("copy-btnクラスを持たない要素のクリックでは何も起きない", async () => {
    container.innerHTML = `
      <div class="code-block-wrapper">
        <button class="copy-btn">コピー</button>
        <pre><code>test</code></pre>
      </div>
      <button class="other-btn">他のボタン</button>
    `;

    setupHook(container);

    const otherButton = container.querySelector(".other-btn") as HTMLElement;

    await act(async () => {
      otherButton.click();
    });

    expect(navigator.clipboard.writeText).not.toHaveBeenCalled();
  });

  it("code-block-wrapperの外にあるcopy-btnのクリックでは別の場所のコードをコピーしない", async () => {
    container.innerHTML = `
      <p><code>inline</code></p>
      <button class="copy-btn">コピー</button>
    `;

    setupHook(container);

    const button = container.querySelector(".copy-btn") as HTMLElement;

    await act(async () => {
      button.click();
    });

    expect(navigator.clipboard.writeText).not.toHaveBeenCalled();
  });

  describe("本番と同じ変換 (parseMarkdown → sanitizePostHtml) を通したHTML", () => {
    /**
     * 記事のコードブロックを本番と同じ経路で HTML にするヘルパー
     */
    const renderCodeBlock = (code: string): string => {
      const markdown = ["## 本文", "```ts", code, "```"].join("\n");
      return sanitizePostHtml(
        parseMarkdown(markdown, "20240101000000").content,
      );
    };

    it("`]>` を含むコードもコピーできる", async () => {
      const code = "const m: Map<string, string[]> = new Map();";
      container.innerHTML = renderCodeBlock(code);

      setupHook(container);

      const button = container.querySelector(".copy-btn") as HTMLElement;

      await act(async () => {
        button.click();
      });

      await vi.waitFor(() => {
        expect(navigator.clipboard.writeText).toHaveBeenCalledWith(code);
      });
    });

    it("`-->` を含むコードもコピーできる", async () => {
      const code = "<!-- note -->";
      container.innerHTML = renderCodeBlock(code);

      setupHook(container);

      const button = container.querySelector(".copy-btn") as HTMLElement;

      await act(async () => {
        button.click();
      });

      await vi.waitFor(() => {
        expect(navigator.clipboard.writeText).toHaveBeenCalledWith(code);
      });
    });
  });
});

/**
 * フックのexport確認テスト
 */
describe("useCodeBlockCopy export", () => {
  it("関数としてエクスポートされている", () => {
    expect(typeof useCodeBlockCopy).toBe("function");
  });
});
