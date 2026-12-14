# CLAUDE.md

## 開発コマンド

コマンドはリポジトリのルートで実行する。`bun run` と `bun test` は実行したディレクトリにある `bunfig.toml` しか読み込まないため、`src/` などのサブディレクトリから実行すると `run.bun` が効かず（Node.js が入っている環境では Node.js で動く）、`bun test` の取り違え防止も働かない。

- `bun install` - 依存関係のインストール。`git pull` やブランチの切り替えで `bun.lock` が変わったら、`bun run` の前に必ず実行する（`bun run` は `node_modules` が `bun.lock` と合っているかを確認しないため、古い依存のまま警告なしに動く）
- `bun run test:run` - テストを 1 回実行（`bun run test:run <ファイルパス>` で 1 ファイルだけ実行）
- `bun run lint` / `bun run fmt` - Biome によるリント / フォーマット
- `bun run type-check` / `bun run type-check:test` / `bun run type-check:scripts` - 型チェック。CI は 3 つとも実行する
- `bun run build` - lint・テスト・型チェック（`type-check` と `type-check:scripts`。`type-check:test` は含まない）を通した後、Panda CSS 生成 → Vite ビルド
- `bun run dev` - 開発サーバー起動（Panda CSS ウォッチモード付き）
- `bun run prepare` - Panda CSS コード生成（`styled-system/` は生成物なので編集しない）

**スクリプトは必ず `bun run <名前>` で実行すること**。`bun test` と `bun build` は Bun 組み込みのテストランナーとバンドラを起動するコマンドで、`package.json` の `test`（Vitest）/ `build` は実行されない。`bun test` は取り違え防止のため、案内を出して失敗するようにしてある（`bunfig.toml` の `test.preload` → `scripts/bunTestGuard.ts`）。

`node_modules/.bin` の CLI を直接使うときも `bun run <CLI 名>`（例: `bun run biome lint src/lib/markdown.ts`）で実行する。`bunx` には `bunfig.toml` の `run.bun` が効かないため、Node.js が入っている環境では Node.js で動いてしまう。また、ローカルに無いパッケージを自動で取得する。

ランタイム / パッケージマネージャは Bun のみ（Node.js と pnpm は使わない）。CI が使う Bun のバージョンは `package.json` の `packageManager` で決まる。Bun 自身はこの値を検査しないため、手元の Bun は同じバージョンに揃える。

## 依存関係の注意事項

`bunfig.toml` で次を設定している（理由は同ファイルのコメント）。

- 公開から 1 日未満のバージョンを新規解決の対象から外す（`install.minimumReleaseAge`）
- `node_modules` は isolated レイアウト。`package.json` に書いていない推移依存は import できない（`install.linker`）
- 依存パッケージのライフサイクルスクリプトは `package.json` の `trustedDependencies` に載せたものだけが実行される（現在は空で、どのパッケージのスクリプトも実行しない）

外部ライブラリ（devDependencies を含む）は原則追加しない。追加するのは inline 実装で代替できない場合だけ。

## アーキテクチャ

- ルートは `src/main.tsx` の `<Routes>` に手動で登録する。`src/pages/` はルートごとの入口（データを読み込み、`src/components/pages/` の表示コンポーネントに渡す）。自動ルート生成方式（`vite-plugin-pages` 等）は導入しない（判断根拠は `docs/ROUTING.md`）。過去の Issue / PR の「ファイルベースルーティング」「vite-plugin-pages」も、この手動登録方式を指すものとして読む

### datasources の記事フォーマット

`datasources/` に置く記事 Markdown は、以下の節構成で書く。各セクションの値はリスト形式（`- 値`）で記述する。記事フォーマットの規約はこのブロックだけに書く。

```markdown
# 記事タイトル

## 投稿日時

- 2026/06/06 12:00

## 筆者名

- amayoshi111

## 本文

ここから本文（Markdown 記法が使える）。

## 更新日時

- 2026/06/10 09:30
```

- **`## 投稿日時` / `## 筆者名` / `## 本文`** は必須セクション。`## 更新日時` は**任意**セクションで、加筆したときだけ書く。
- **本文中で `##` 見出しを使える**（h2 として目次にも入る）。ただし節名（`投稿日時` / `筆者名` / `本文` / `更新日時`）で始まる `##` 見出しは、本文の終わりとみなされるため使えない。
- **日時の書式は `YYYY/MM/DD HH:MM`**（`## 投稿日時` と同形式）。パーサは互換目的で区切りの `-` も受理するが、`/` に統一する。

## スタイリング

スタイルは Panda CSS の `css()` で書く。`cva` recipe を使うのは、Tripwire テストの中核となる atom で、かつ variant / size の組み合わせが多く recipe にまとめると見通しが良くなる場合だけ（現状は `Button` と `Link` のみ）。variant があるだけでは `cva` にしない（例: `PostRow` は `css()` のスタイルオブジェクト lookup）。

### 文字・余白・レイアウトの規定（デジタル庁デザインシステム）

文字の大きさ・余白・レイアウトは、デジタル庁デザインシステム（β版 v2.18.3 を 2026-11 に確認）の規定に沿う。出典: [タイポグラフィ](https://design.digital.go.jp/dads/foundations/typography/) / [余白](https://design.digital.go.jp/dads/foundations/spacing/) / [レイアウト](https://design.digital.go.jp/dads/foundations/layout/)

- **文字は `textStyle` だけで指定する**: `fontSize` / `lineHeight` / `letterSpacing` を個別に書かない（`src/lib/__tests__/textStyles.test.ts` が検出する）。使えるスタイルは `src/lib/textStyles.ts` の一覧のみで、名前は同システムのトークン名（例: `std-16n-170` = Standard / 16px / Normal / 行間 170%）。本文と UI は 16px 以上、14px はフッターの著作権表記のみ
- **太さは 400 と 700 のみ**
- **余白は 5 段階のみ**: 基準単位 8px の 1・2・3・5・8 倍（トークン名 `1x` / `2x` / `3x` / `5x` / `8x` = 8 / 16 / 24 / 40 / 64px）。関連の強い要素どうしは狭く、弱い要素どうしは広く取る。5 段階という選び方は本プロジェクトの判断（同システムが定めるのは基準単位と考え方まで）
- **レイアウトは 12 カラム**: カラム 64px・段間 32px（`gutter`）・左右マージン 40px（768px 未満は 16px）。共通スタイルは `src/styles/layout.ts`。左 2 カラム（日付・戻るリンク）/ 中央 7 カラム（本文、640px = 全角約 39 字）/ 右 3 カラム（補助情報・目次）の 3 列で組む。3 列に分けるのは 1024px 以上（768〜1023px はカラムが細く左 2 カラムに日付が収まらないため 1 列に積む）
- **押せる要素は 44px 以上**（`sizes.target`）
- **書体は `"Noto Sans JP", sans-serif`**: Web フォントは配信しない（同システムは OS 標準の書体の使用を制限していない）。検証は `src/lib/__tests__/fontStack.test.ts`
- **線の色は辺を指定して書く**: `borderTop: "1px solid"` と `borderColor` を併用すると、生成される CSS の並び順によって線の色が文字色に戻ることがある。`borderTopColor` のように辺を指定する

### data-* 属性命名規約

Tripwire テスト用に出す data-* 属性は、次の種類に分ける。prop 由来なら `data-variant`、ドメインの分類なら enum 属性、個体の識別なら識別子属性、1 コンポーネント内の行の役割なら構造的行マーカー。

- **`data-token-*`**: Panda のトークン名だけを出す（`accent.link` / `border.subtle` 等）。`inherit` などの CSS キーワードは `data-color-inherit="true"` のような真偽属性に分ける。線の参照は `data-token-border`
- **`data-variant`**: コンポーネントの `variant` prop の値をそのまま出す。語彙はコンポーネントごとに違ってよい
- **`data-focus-ring`**: フォーカス状態（`default` / `on-accent` 等）
- **ドメイン固有 enum 属性（`data-tone` 等）**: ドメインの enum 値をそのまま出す（色やラベルに加工しない）。属性名はドメインの語彙そのままで、名前空間を付けない。同じ属性名は先に使ったドメインが占有し、後から同じ軸が要るドメインは `data-post-status` のように語彙を足す。表示前にフィルタで落ちて区別が見えない値は出さない（`Coordinate` は heavy を除外するので `data-tone` を出さない。`AnchorPage` は `showHeavy={true}` なら全 tone、既定では heavy を除いた残りの行に出す）
- **識別子属性（`data-post-id` 等）**: 名前にドメインを必ず付ける（`data-id` のような汎用名は使わない）。値は採番された識別子（timestamp / UUID / fixture が生成した値）だけで、タイトルなど利用者が入力した値は使わない
- **構造的行マーカー（`data-meta-field`）**: 1 コンポーネント内の行の役割を示す。現状は `MetaInfo` の更新日時行の `updated` のみで、他の行には付けない（`MetaInfo.test.tsx` の負回帰テストが固定）

## Gitブランチ運用ルール

- **main への直接コミット・直接マージ禁止**: ファイルを操作する前にブランチを切り、GitHub に push して Pull Request でマージする
- **ブランチ名**は英語で短く、プレフィックスを付ける: `feat/`（新機能）/ `fix/`（バグ修正）/ `chore/`（ドキュメント更新や自動生成ファイルの更新など）/ `refactor/`（リファクタリング）/ `update/`（ドキュメントや設定ファイルの更新）/ `posts/${yyyymmdd}`（今日の記事。例: `posts/20250101`）
- **rebase 禁止**: `git rebase` は使わない。main とコンフリクトしたら、作業ブランチに main を `git merge` して解決する
- **PR の内容**は `.github/pull_request_template.md` を元に作成する
- **既存ブランチへの無関係な変更禁止**: 既存のブランチ（特に dependabot などの自動生成ブランチ）に、そのブランチの目的と無関係な変更を追加しない。異なる目的の変更は、main から新しいブランチを切って別々の PR にする

### コミットメッセージ

なぜその変更をしたのか、目的と理由を書く。複数のファイルを変更した場合は、ファイルごとに変更理由を書く。

```
feat: ユーザー認証機能の実装

- src/auth/login.ts: ログイン処理のロジックを実装
- src/hooks/useAuth.ts: 認証状態管理のカスタムフックを実装
```

### `bun.lock` がコンフリクトした場合

コンフリクトマーカーが残った `bun.lock` に対して `bun install` を実行してはならない。Bun はロックファイルを読めないと、警告（`warn: Ignoring lockfile`）を 1 行出すだけで全依存を解決し直し、無関係なパッケージのバージョンまで変わった `bun.lock` を、エラーにせず保存する。次の順で解決すること:

1. `package.json` のコンフリクトを先に手動で解決する
2. `git checkout --theirs bun.lock` で main 側の `bun.lock` を採用する
3. `bun install` を実行する（`package.json` との差分だけが `bun.lock` に反映される）
4. `git diff main -- bun.lock` で、作業ブランチが変えた依存以外に差分が無いことを確認する

## TypeScript

- コメントは日本語で書き、関数・型などは JSDoc で説明する
- **null vs undefined**: 値が無いことは原則 `undefined` で表す。`null` は意図的に値が存在しないことを示すときだけ使う
- **過度に抽象化しない**: 単一ファイルで完結する定数・文言はそのファイル内に置き、複数ファイルから参照されるものだけを共通化する（文言は `src/lib/i18nLiterals.ts`）。書式が同じでも、役割の違うもの同士は共通化しない
- 型アサーションが必要な場合はアサーション関数（`asserts value is T`）を使う。`as` はテストコード内や、単一のファイル内で明白な場合だけ
- `any` はテストファイルのモックの戻り値に限り使ってよい。その行に `// biome-ignore lint/suspicious/noExplicitAny: テストファイルでのモックのため許可` を付ける

## テスト

テストは TDD（Red → Green → Refactor）で書く。着手前に検証したい振る舞いのリストを作り、1 サイクルで 1 つの振る舞いだけを扱う。実装詳細ではなく外部から観測できる振る舞いを検証する。手順は `.claude/skills/tdd/SKILL.md`。

- アサーションは Vitest の `expect` を使い、`describe` / `it` / `expect` / `vi` / `beforeEach` 等は `vitest` から import する（`node:assert` は Biome の lint が禁止している）
- テスト名は具体的な振る舞いと結果を「〜できる」「〜になる」「〜として機能する」の形で書く。「正しく」「適切に」は使わない（✅ `ボタンを非活性にできる` / ❌ `正しく表示される`）
- `aria-hidden="true"` の装飾要素（`—` / `↑` / `・` / `全 N 件` 等）を素の `getByText` だけで検証しない。1 要素なら `expect(screen.getByText("—")).toHaveAttribute("aria-hidden", "true")` のようにつなげ、複数なら `container.querySelectorAll('span[aria-hidden="true"]')` で取って `textContent` を検証する

### 実データ（記事）とテスト所有 fixture の分離

`datasources/*.md` は増え続けるコンテンツであって仕様ではない。

- テストは `datasources/*.md` を入力に取らない（`import.meta.glob("/datasources/*.md")` / `readdirSync("datasources")` を使わない）。記事の件数・ID・日付、特定記事の計算結果、実データから逆算した固定日付をアサートしない。実記事 ID をテストに書かない
- 入力はテストファイル内で定義した合成 fixture にする。合成の記事 ID は 2024 年以前の 14 桁（`20240101000000` 等。実記事は 2025-08 以降にしか無い）
- 期待値は手計算で書く。実装を実行して出力を写し取らない
- 座標・経過計算は次の同値クラスを検証する: 節目より前 / 節目当日（0 日目境界）/ 節目翌日 / 節目前日（未来除外の境界）、複数節目通過 / 全節目通過 / heavy のみ / 全節目が未来 / milestones 空、月跨ぎ・年跨ぎ・閏日跨ぎ
- 例外は次の 3 本だけで、増やさない。実データの変化を検知して人間に再評価を促すためのテストなので、件数・ID・日付ではなく不変条件（閾値・関係式・値域）だけをアサートし、失敗メッセージに再評価を促す旨と診断情報を書く
  - `src/lib/__tests__/anchorTriggers.allPosts.test.ts`: 実記事を読む唯一のテスト。実データを読む `*.allPosts.test.ts(x)` という名前は、この 1 本以外に使わない
  - `src/lib/__tests__/milestones.semantic.test.ts` / `src/lib/__tests__/milestonesSchema.test.ts`: 本番 `datasources/milestones.json` を直接 import する（記事は読まない）
- e2e（`e2e/a11y/*.spec.ts`）は実在記事 1 件を代表として URL を固定してよい。「最新記事に揃える」などの同期の決まりは作らない（差し替えるのは、その記事が削除されたときだけ）
