# JARVIS Assistant

JARVIS Assistantは、PCに常駐する汎用AIアシスタントを目指すプロジェクトです。

最初のMVPでは、何でも自動で実行するAIではなく、音声またはテキストで質問すると、PC上のOverlay UIで短く答えてくれるアシスタントを作ります。

将来的には、カレンダー確認、メール確認、画面認識などを追加し、ユーザーのPC作業を横で支える存在にしていきます。

## MVPで目指すこと

- PC画面の上に小さく表示されるOverlay UI
- 音声またはテキストで質問できる対話体験
- 今日の予定、未読メール、表示中の画面などを扱える設計
- ユーザーの作業を邪魔しない常駐体験
- 将来の外部連携を追加しやすい構成

## 将来的に重視するユースケース

### カレンダー確認

- 今日の予定を確認する
- 次の予定を確認する
- 会議前に予定内容を整理する

### メール確認

- 未読メールを確認する
- 重要そうなメールを抽出する
- メール本文を要約する
- 返信案を作る

### 画面認識

- 今表示している画面を理解する
- 表示内容を要約する
- 作業内容に対して助言する

### 音声・テキスト対話

- 音声またはテキストで質問する
- PC上のOverlay UIで回答を確認する

## MVPでまだやらないこと

- Gmailの本実装
- Google Calendarの本実装
- 画面認識の本実装
- Slack連携
- 外部サービスへの自動投稿
- タスクの自動実行
- 複雑なワークフロー自動化

## ドキュメント

- [PRD](docs/PRD.md): 何を作るか
- [ROADMAP](docs/ROADMAP.md): どの順番で作るか
- [UI_SPEC](docs/UI_SPEC.md): 画面と操作の考え方
- [ARCHITECTURE](docs/ARCHITECTURE.md): 技術構成の全体像
- [AGENTS](docs/AGENTS.md): AIエージェントの役割

## 基本方針

JARVIS Assistantは、最初から大きな自動化ツールとして作りません。

まずは「ユーザーが質問し、アシスタントが短く理解しやすく答える」ことに集中します。
その土台を作ったうえで、カレンダー、メール、画面認識を後から追加できる設計にします。

## 技術スタック

MVPでは、初心者が進めやすい構成を優先します。

- Electron
- React
- TypeScript
- Vite

## 起動方法

最初に依存パッケージをインストールします。

```bash
npm install
```

開発用にアプリを起動します。

```bash
npm run dev
```

起動すると、デスクトップ右下にJarvis AssistantのOverlay風ウィンドウが表示されます。

### macOSでの起動前確認

Node.jsとnpmが使えることを確認します。

```bash
node -v
npm -v
```

依存パッケージが未インストールの場合は、先にインストールします。

```bash
npm install
```

`.env` はOpenAI API接続を使う場合だけ必要です。ブックマーク機能やモック応答の確認だけなら、`.env` がなくても起動できます。

OpenAI APIキー未設定時も、general intentはモック応答で動きます。

### Electronが起動しない場合

まず、テストとビルドが通るか確認します。

```bash
npm test
npm run build
```

依存関係を入れ直します。

```bash
rm -rf node_modules package-lock.json
npm install
```

Electronだけを再インストールしたい場合は、次を実行します。

```bash
npm install electron
```

macOS側で確認すること:

- ターミナルから `npm run dev` を実行しているか
- macOSの「システム設定」>「プライバシーとセキュリティ」でブロックされていないか
- セキュリティ確認ダイアログが出ていないか
- 別のElectronプロセスや開発サーバーが残っていないか

Codex実行環境では、Electron GUIが `SIGABRT` などで起動できない場合があります。これはコードの失敗とは限りません。最終的なGUI操作、Overlay表示、デフォルトブラウザ起動は、開発者本人のローカルmacOSデスクトップ環境で確認してください。

問題が出た場合は、次の情報を記録してください。

- 実行したコマンド
- 表示されたエラーメッセージ
- macOSのバージョン
- Node.jsのバージョン
- `npm run build` の結果
- `npm test` の結果

## テスト方法

単体テストを実行します。

```bash
npm test
```

現在は、intent分類とassistantServiceの基本動作をテストしています。

## 環境変数

OpenAI API接続には `.env` を使います。
APIキー未設定時は、AI回答はモック応答で動きます。

`.env.example` を参考に `.env` を作成します。

```bash
cp .env.example .env
```

`.env` に必要な値を設定します。

```bash
OPENAI_API_KEY=your_api_key_here
OPENAI_MODEL=gpt-4.1-mini
WEB_SEARCH_API_KEY=your_tavily_api_key_here
WEB_SEARCH_PROVIDER=tavily
```

`.env` はGitにコミットしないでください。`.gitignore` で除外しています。

設定後、開発用にアプリを起動します。

```bash
npm run dev
```

`OPENAI_MODEL` は使用するOpenAIモデル名です。未設定の場合は `gpt-4.1-mini` を使います。

`WEB_SEARCH_API_KEY` はWeb検索用のTavily APIキーです。未設定の場合、Web検索はモック応答で動きます。
`WEB_SEARCH_PROVIDER` は現在 `tavily` を指定します。

## Web検索API接続

Jarvis Assistantは、`〇〇について調べて` や `〇〇について検索して` を `webSearch` intentとして扱います。

現在の推奨プロバイダーはTavilyです。Tavilyは検索結果のタイトル、URL、本文抜粋を取得しやすく、LLM要約に渡しやすいため、MVPのWeb検索に向いています。

`.env` に次を設定します。

```bash
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4.1-mini
WEB_SEARCH_PROVIDER=tavily
WEB_SEARCH_API_KEY=your_tavily_api_key_here
```

APIキーの注意点:

- APIキーをGitHubにコミットしない
- APIキーをCodexチャットに貼らない
- APIキーをスクリーンショットに映さない
- `.env` が `.gitignore` に含まれていることを確認する

`.env` がGit管理されていないことは、次で確認できます。

```bash
git status --short
```

`.env` が表示されなければ、Git管理されていません。

起動します。

```bash
npm install
npm run dev
```

動作確認に使える質問例:

```text
OpenAIについて調べて
今日のAIニュースを調べて
東京のスタートアップ資金調達について調べて
```

Web検索APIキーが未設定の場合:

- `webSearch / mock`
- モック応答が返る
- 実際の検索APIは呼ばれない

Web検索APIキーが設定済みの場合:

- Tavily Search APIで検索結果を取得する
- 最大3件のタイトル、URL、本文抜粋を使う
- OpenAI APIで短く要約する
- 成功時は `webSearch / connected`
- 失敗時は `webSearch / error`

成功時は次の形式の回答が返ります。

```text
結論: ...

要点:
1. ...
2. ...
3. ...

参照URL:
1. ...
2. ...
3. ...
```

うまく動かない場合の確認項目:

- `.env` がプロジェクト直下にあるか
- `WEB_SEARCH_API_KEY` が空ではないか
- `OPENAI_API_KEY` が空ではないか
- `WEB_SEARCH_PROVIDER` が `tavily` になっているか
- APIキーの前後に余計な空白や引用符がないか
- `.env` を変更したあとに `npm run dev` を再起動したか
- ネットワーク接続が有効か
- TavilyまたはOpenAIのAPI利用制限、課金設定に問題がないか

DevTools Consoleで確認すること:

- `assistantService` のdebugログで `intent: webSearch` になっているか
- `webSearch / connected`、`webSearch / mock`、`webSearch / error` のどれが表示されているか
- APIキーそのものはConsoleに出さない

失敗時も、UIには安全なエラーメッセージが表示されます。

## OpenAI API接続の手動確認

`.env` は、このREADMEや `package.json` と同じプロジェクト直下に作成します。

```text
deepnote-assistant/.env
```

`.env` の例:

```bash
OPENAI_API_KEY=your_api_key_here
OPENAI_MODEL=gpt-4.1-mini
```

APIキーはGitHub、Issue、Pull Request、Codexチャット、スクリーンショットに貼らないでください。

起動します。

```bash
npm run dev
```

general intentとして扱われる質問で確認します。

```text
こんにちは
Jarvis Assistantについて短く説明して
今日の作業をどう進めるべき？
```

正常にOpenAI APIへ接続できている場合:

- 実際のAI回答が返る
- Assistantメッセージに `llm / connected` バッジが表示される

APIキー未設定の場合:

- モック応答が返る
- Assistantメッセージに `llm / mock` バッジが表示される

エラー時の確認ポイント:

- `.env` がプロジェクト直下にあるか
- `OPENAI_API_KEY` が空ではないか
- APIキーの前後に余計な空白や引用符がないか
- `OPENAI_MODEL` のモデル名が正しいか
- ネットワーク接続が有効か
- API利用制限や課金設定に問題がないか

エラー時もアプリは壊れず、安全なメッセージへフォールバックします。Assistantメッセージには `llm / error` バッジが表示されます。

確認後、`.env` がGit管理されていないことを確認します。

```bash
git status --short
```

`.env` が表示されなければ、Git管理されていません。

## ブックマーク操作の手動確認

Jarvis Assistantでは、会話欄から固定形式のコマンドでブックマークを追加・削除できます。

アプリを起動します。

```bash
npm run dev
```

### 1. ブックマークを追加する

入力欄に次のように入力します。

```text
ブックマークに追加 notion Notion https://notion.so
```

期待される表示:

- `Notionをブックマークに追加しました。`
- Assistantメッセージに `bookmark / connected`

### 2. 登録済み一覧を確認する

次のどちらかを入力します。

```text
何を開ける？
```

```text
ブックマーク一覧
```

期待される表示:

- 登録済みサイト一覧に `Notion` が含まれる
- Assistantメッセージに `bookmark / connected`

### 3. 追加したブックマークを開く

次のどちらかを入力します。

```text
Notionを開いて
```

```text
notionを開いて
```

期待される表示:

- デフォルトブラウザでNotionが開く
- Assistantメッセージに `browser / connected`

### 4. ブックマークを削除する

次のように入力します。

```text
ブックマークから削除 notion
```

期待される表示:

- `notionをブックマークから削除しました。`
- Assistantメッセージに `bookmark / connected`

### 5. 削除後に確認する

一覧をもう一度確認します。

```text
ブックマーク一覧
```

期待される表示:

- 登録済みサイト一覧から `Notion` が消えている

さらに、削除したブックマークを開こうとします。

```text
Notionを開いて
```

期待される表示:

- 未登録サイトとして扱われる
- Assistantメッセージに `browser / error`

### 失敗ケースの確認

危険URLは追加できません。

```text
ブックマークに追加 bad Bad javascript:alert(1)
```

期待される表示:

- `安全でないURLのため、ブックマークに追加できませんでした。`
- Assistantメッセージに `bookmark / error`

形式が足りない場合も追加できません。

```text
ブックマークに追加 notion
```

期待される表示:

- `追加形式を確認してください。例：ブックマークに追加 openai OpenAI https://openai.com`
- Assistantメッセージに `bookmark / error`

既に登録されているkeyは追加できません。

```text
ブックマークに追加 google Google https://google.com
```

期待される表示:

- `google は既に登録されています。`
- Assistantメッセージに `bookmark / error`

### 注意点

- 登録できるURLは `http` / `https` のみです。
- AIがURLを勝手に推測して作ることはありません。
- サイト名だけで開けるのは登録済みブックマークだけです。
- rendererからファイルへ直接アクセスしません。
- 保存先はElectronの `userData` 配下です。

### 確認チェックリスト

- ブックマークを追加できる
- `ブックマーク一覧` に追加したサイトが表示される
- 追加したサイト名でデフォルトブラウザが開く
- ブックマークを削除できる
- 削除後に一覧から消える
- 削除後にサイト名で開こうとすると安全に失敗する
- 危険URLが拒否される
- 形式不足が拒否される
- 重複keyが拒否される

期待されるstatus badge:

- 追加成功、削除成功、一覧確認: `bookmark / connected`
- 追加失敗、削除失敗: `bookmark / error`
- URL起動成功: `browser / connected`
- 未登録サイト、危険URL、URLなし: `browser / error`

## 現在できること

- デスクトップアプリとして起動する
- 画面右下にOverlay風UIを表示する
- 初期状態では小さく常駐する
- 入力欄を選択すると会話履歴つきの拡張状態になる
- テキスト入力で質問する
- Sendボタンで質問を送る
- Enterキーで質問を送る
- Shift + Enterで入力欄内に改行を入れる
- Ready / Thinkingの状態を表示する
- ユーザー入力とAssistant回答を表示する
- 会話履歴をスクロールして確認する
- APIキー未設定時はモック回答を返す
- APIキー設定時はgeneral intentでOpenAI APIから回答を取得する

「カレンダー」「予定」「メール」「画面」という言葉を含む質問には、未接続メッセージを返します。

一般的な質問へのAI回答は、`OPENAI_API_KEY` が設定されている場合のみOpenAI APIへ接続します。
APIキー未設定時はモック応答で動きます。
カレンダー、メール、画面認識のconnectorは現在mock状態です。

## スクリーンショット取得方法

macOSでは、アプリ起動後に次のショートカットでスクリーンショットを取得できます。

- 画面全体: `Command + Shift + 3`
- 範囲選択: `Command + Shift + 4`
- ウィンドウ選択: `Command + Shift + 4` のあとに `Space`

## 現在まだ実装していないこと

- Gmail連携
- Google Calendar連携
- 画面認識
- 音声入力
- 常時マイク監視
- タスク自動実行
