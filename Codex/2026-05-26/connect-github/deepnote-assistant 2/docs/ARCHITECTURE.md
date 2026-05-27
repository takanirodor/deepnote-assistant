# ARCHITECTURE

## 全体像

JARVIS Assistant MVPは、PC上で動く常駐アプリとして考えます。

最初の構成はシンプルにします。

```text
Voice / Text Input
  ↓
Intent Router
  ↓
Assistant Brain
  ↓
Overlay UI
```

将来的には、カレンダー、メール、画面認識を追加します。

```text
Calendar Connector
Mail Connector
Screen Context Provider
        ↓
Context Layer
        ↓
Assistant Brain
        ↓
Overlay UI
```

## 主要コンポーネント

### 1. Desktop App

PC上で常駐するアプリです。

役割:

- アプリを起動する
- Overlay UIを表示する
- マイク入力を扱う
- テキスト入力を扱う
- アシスタントの状態を管理する

### 2. Overlay UI

ユーザーの画面上に表示される小さなUIです。

役割:

- 現在の状態を表示する
- ユーザーの質問を受け取る
- アシスタントの回答を表示する
- 将来的に予定、メール、画面要約を表示する

### 3. Voice / Text Input

ユーザーからの質問を受け取る部分です。

役割:

- マイク音声を受け取る
- 音声をテキストに変換する
- テキスト入力を受け取る
- ユーザーの依頼文を作る

### 4. Intent Router

ユーザーの依頼が何に関するものかを振り分ける部分です。

役割:

- カレンダー確認の依頼を見分ける
- メール確認の依頼を見分ける
- 画面認識の依頼を見分ける
- Web検索、ニュース、天気、URLを開く依頼を見分ける
- 一般的な質問を見分ける

### 5. Assistant Service

UIとアシスタント処理の間に入るサービス層です。

役割:

- UIからユーザー入力を受け取る
- Intent Routerで依頼の種類を判定する
- MVPではモック応答を返す
- calendar、email、screenの依頼を各Connectorへ振り分ける
- webSearch、news、weather、openUrlの依頼をWeb系Connectorへ振り分ける
- generalの依頼をLLM Connectorへ振り分ける

### 6. Connector Layer

外部サービスやPC上の文脈を取得するための入口です。

MVPでは実際の外部接続は行わず、`ConnectorResult` としてmock状態の結果を返します。

役割:

- Calendar Connectorが予定に関する文脈を取得する
- Email Connectorがメールに関する文脈を取得する
- Screen Context Connectorが画面内容に関する文脈を取得する
- Web Search ConnectorがWeb検索結果に関する文脈を取得する
- News Connectorがニュース情報に関する文脈を取得する
- Weather Connectorが天気情報に関する文脈を取得する
- Browser ConnectorがURLを開く操作を扱う
- LLM Connectorが一般的な質問への回答を生成する
- 将来のAPI接続や権限管理をUIから分離する

ConnectorResultの役割:

- 表示する本文を `message` として持つ
- どのconnectorが返した結果かを `connector` として持つ
- 接続状態を `status` として持つ
- 将来のエラー情報、参照元データ、メタ情報を扱えるようにする

AssistantReplyResultの役割:

- Assistant ServiceがUIへ返せる結果の形を定義する
- 表示用の本文を `message` として持つ
- 元になったconnectorの結果を `connectorResult` として保持する
- 将来UI側でconnector名、接続状態、エラー、参照元データを使えるようにする
- 現在のUIは本文を主表示にしつつ、Assistantメッセージにconnector名とstatusを小さく表示できる
- 内部のメッセージデータにはconnector名、status、errorを保持できる
- connector/statusの表示ラベルとCSS class生成は、専用の表示関数で管理する

エラー時の方針:

- connectorが `status: error` を返した場合、UIには安全なメッセージを表示する
- connectorの `message` が空の場合も、空文字ではなく安全なメッセージを表示する
- connectorが例外を投げた場合も、Assistant Serviceが受け止めて `AssistantReplyResult` を返す

### 7. Context Layer

アシスタントが使う情報をまとめる部分です。

MVPでは最小構成にしますが、将来は次の情報を扱います。

- カレンダー情報
- メール情報
- 画面上の情報
- ユーザーとの最近の会話

### 8. Assistant Brain

AIとして返答や提案を作る部分です。

役割:

- ユーザーの依頼を理解する
- 必要な情報をContext Layerから受け取る
- Overlay UIに出す内容を短く整える
- 実行が必要な依頼は、勝手に実行せず確認を返す

## 将来追加するConnector

### Calendar Connector

Google Calendarなどから予定情報を取得するための部品です。

将来の役割:

- 今日の予定を取得する
- 次の予定を取得する
- 会議前に予定内容を整理する

### Mail Connector

Gmailなどからメール情報を取得するための部品です。

将来の役割:

- 未読メールを取得する
- 重要そうなメールを抽出する
- メール本文を要約する
- 返信案の作成に必要な情報を渡す

### Screen Context Provider

今表示している画面を理解するための部品です。

将来の役割:

- 表示中の画面情報を取得する
- 画面内容を要約する
- 作業内容に対して助言できる材料を渡す

### Web系Connector

Web検索、ニュース、天気、URLを開く依頼を扱うための部品です。

`webSearch` intentでは、Tavily Search APIを使って検索結果を取得し、OpenAI APIで短く要約します。検索結果は最大3件に絞り、タイトル、URL、本文抜粋を扱います。参照URLは `ConnectorResult.sources` と `metadata.sources` に保持します。

`WEB_SEARCH_API_KEY` が未設定の場合は、外部検索を行わず `webSearch / mock` としてモック応答を返します。検索APIまたはLLM要約に失敗した場合は `webSearch / error` とし、UI側では安全なメッセージへフォールバックできます。

ニュース取得、天気取得はまだ未接続メッセージを返します。これにより、Web系依頼をgeneralのOpenAI回答へ直接流さず、将来の連携に差し替えやすくします。

Web検索設定:

- `WEB_SEARCH_PROVIDER=tavily`
- `WEB_SEARCH_API_KEY` にTavily APIキーを設定する
- APIキーはrendererへ直接渡さず、preloadの最小APIからmain processへ依頼する
- main process側でTavily APIへ接続する
- renderer側のWeb Search Connectorは検索結果とLLM要約結果を `ConnectorResult` にまとめる

Web検索の処理フロー:

```text
User Input
  ↓
Intent Router
  ↓ webSearch
Web Search Connector
  ↓
preload IPC
  ↓
main process
  ↓
Tavily Search API
  ↓
Web Search Connector
  ↓
OpenAI LLM要約
  ↓
ConnectorResult
  ↓
Overlay UI
```

回答は「結論」「要点3つ」「参照URL 最大3件」を基本形にします。検索APIキーが未設定の場合は `mock`、検索または要約に失敗した場合は `error` として扱います。

Browser Connectorは例外的に、http / https URLを含む `openUrl` intent の場合だけ、Electronのmain processへIPCで依頼し、`shell.openExternal` でデフォルトブラウザを開きます。rendererから直接 `shell` へはアクセスしません。URLはconnector側とmain process側の両方で検証し、`file:`、`javascript:`、`data:` などの危険なスキームは拒否します。

URLが入力に含まれない場合は、JSON設定ファイルで管理する固定ブックマーク辞書から登録済みサイト名だけを解決します。外部検索やAI推論でURLを作ることはしません。直接URLがある場合は、ブックマークより直接URLを優先します。

ユーザーが「何を開ける？」「ブックマーク一覧」のように聞いた場合は、Bookmark Connectorが同じブックマーク辞書から登録済みサイト一覧を返します。外部接続ではなくローカル辞書を正常に読めた状態なので、statusは `connected` として扱います。

ブックマーク設定:

- 設定ファイルは `src/features/connectors/bookmarks.json`
- `bookmarks.ts` はJSONを読み込み、一覧取得、ラベル取得、ブックマーク解決を提供する
- JSON由来URLも `http:` / `https:` のみ有効として扱う
- 読み込み時にkey、label、url、aliasesを検証し、有効な項目だけを使う
- 壊れた項目や危険なURLはアプリを落とさず除外する
- keyが重複した場合は最初の有効項目を使い、重複aliasは後続aliasを除外する
- `bookmarkStorage.ts` は将来の追加・削除前に、検証済みの安全な配列へ整形する保存前サービス層として使う
- Electron main processの `bookmarkStore.ts` が `app.getPath("userData")/bookmarks.json` に保存する
- 初回起動時に保存ファイルがなければ、初期ブックマークを検証して保存する
- 読み込み時にJSONが壊れている場合は、アプリを落とさず初期ブックマークへフォールバックする
- 書き込み時は `bookmarkStorage.ts` で検証済みの項目だけに整形し、一時ファイルを書いてからrenameする
- rendererはfsへ直接アクセスせず、preloadの `window.jarvis.bookmarks.read()` / `write()` からIPCでmain processへ依頼する
- renderer側の `bookmarkManager.ts` はpreload APIを使って読み込み、追加、削除、ラベル一覧取得を行う
- `bookmarkManager.ts` は `bookmarkStorage.ts` の検証済み追加・削除ロジックを再利用し、危険URLや重複keyを保存しない
- preload APIが使えないテスト環境では、初期JSONの有効なブックマークへフォールバックする
- 会話経由の追加・削除は固定コマンド形式だけに対応する
- 追加形式は `ブックマークに追加 key label https://example.com`、`bookmark add key label https://example.com`、`サイト追加 key label https://example.com`
- 削除形式は `ブックマークから削除 key`、`bookmark remove key`、`サイト削除 key`
- コマンドは `bookmarkCommandParser.ts` で解析し、`bookmarkCommandConnector.ts` が `bookmarkManager.ts` を通して保存する
- 手動確認では、追加、一覧確認、登録済みサイトを開く、削除、削除後の一覧確認を会話欄だけで行う
- 成功時は `bookmark / connected` または `browser / connected`、失敗時は `bookmark / error` または `browser / error` をAssistantメッセージに表示する
- UIからの追加・削除はまだ実装しない

初期ブックマーク:

- OpenAI
- ChatGPT
- Google
- GitHub
- Gmail
- Google Calendar
- YouTube
- X / Twitter

将来の役割:

- Web検索結果を取得する
- 最新ニュースを取得する
- 天気情報を取得する
- 指定URLをブラウザで開く
- 参照元URLを保持する
- 検索結果をLLM Connectorへ渡して短く整理する

### LLM Connector

OpenAI APIなどのLLMへ接続するための部品です。

APIキーが設定されていない場合はモック応答を返し、APIキーが設定されている場合はOpenAI APIへ接続します。

OpenAI APIへ渡すsystem promptは専用ファイルで管理します。ここでは、Jarvis AssistantがPC常駐AIアシスタントとして短く実用的に答えること、見えていない画面・メール・カレンダー情報を見えているふりをしないこと、できない操作はできないと言うことを定義します。

将来の役割:

- 一般的な質問に回答する
- ユーザーの依頼を短く分かりやすく整理する
- Calendar、Email、Screenの情報を受け取って自然な回答文に整える

## データの流れ

1. ユーザーが音声またはテキストで質問する
2. 入力をテキストとして整理する
3. Assistant Serviceが処理を受け取る
4. Intent Routerが依頼の種類を判定する
5. 必要ならConnector Layerから情報を取得する
6. 必要ならContext Layerで情報を整理する
7. Assistant Brainが短い回答を作る
8. 回答をOverlay UIに表示する

## MVPで保存するデータ

最初は保存するデータを少なくします。

- ユーザーの直近の質問
- アシスタントの直近の回答
- アプリの表示状態
- 将来機能の接続状態

メール本文、予定情報、画面内容などは個人情報や機密情報を含む可能性があります。
そのため、本実装時には保存方針と権限管理を慎重に決めます。

## MVPで本実装しない外部機能

MVPでは以下の本実装は行いません。

- Gmail
- Google Calendar
- 画面認識
- Slack
- Notion
- タスク管理ツール

ただし、あとで追加できるように、Connectorの入口は設計しておきます。

## 設計の考え方

JARVIS Assistantでは、入力、理解、表示、実行を分けて考えます。

MVPでは「入力」「理解」「表示」までに集中します。
「外部サービス連携」や「実行」は信頼性と安全性が必要なため、後の段階で追加します。
