<div align="center">

# 🌸 Hanahira Claude UI

**Claude Code をひと目で読めるダッシュボードに。そして、頼れる先輩のような働き方を。**

[![Language: 日本語](https://img.shields.io/badge/lang-日本語-e8825f?style=for-the-badge)](README.md)
[![Language: English](https://img.shields.io/badge/lang-English-9b8cf7?style=for-the-badge)](README.en.md)

![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-9b8cf7?style=flat-square)
![Version](https://img.shields.io/badge/version-1.20.0-d97757?style=flat-square)
![Skills](https://img.shields.io/badge/skills-Version_38-e8825f?style=flat-square)
![Interface mod](https://img.shields.io/badge/type-interface_mod-4aa3f0?style=flat-square)

**🇯🇵 日本語（このページ）** ｜ [🇬🇧 English](README.en.md)

<img src="docs/preview.png" alt="Hanahira Claude UI のステータスバンド：エージェントカード、レベル切り替え、コンテキストメーター、数字の列" width="900">

</div>

---

ひとつのプラグインに 2 つの部分があります。

- **🖥️ インターフェース** — プロンプトの上のステータスバンド（コンテキスト、利用制限、費用、トークン、速度、エージェント）。常にオンで、設定は不要です。
- **🧠 スキル** — *Hanahira Claude UI モード*。自分でオンにする働き方で、Claude はタスクの大きさを見極め、必要なときだけ質問し、「完了」と言う前に確認し、事実を削らずに短く答えます。データ・デザイン・フロントエンド・バックエンド・セキュリティ・デバッグ・パフォーマンス・API・DevOps・リモート・ネットワーク・Windows・自動化・AI・MCP・モバイル・ブラウザ・リモート Claude・プログラミング言語向けの 19 のコンパニオンがルールを加えます。

## 🚀 クイックスタート

Claude Code の **ターミナル** で（デスクトップアプリのチャット欄ではありません）：

```text
/plugin install hanahira-claude-ui --marketplace KBYSHanahira/ClaudeHanahiraUI
```

マーケットプレイスの追加に `y` と答え、**User scope** を選んでから、新しいセッションを開きます。プロンプトの上にバンドが現れます。働き方のモードをオンにするには `/Hanahira Claude UI on` を送ります。

SSH 接続先を含むほかの入れ方：[📦 インストール](#-インストール)

---

## 🖥️ インターフェース

### ステータスバンド

| | 部分 | 表示内容 |
| :-: | :-- | :-- |
| 📊 | **ヘッダー** | 1 行にまとめて表示：Claude のボット（作業中は指揮をする）、セリフ体のプロジェクト名とその後ろに git ブランチ、右側にターンの状態（`Working` はクレイ、`Success` はモス、`Error` はブリック）、レベルの切り替え（`Off` `Lite` `Full` `Ultra`。使用中のものはクレイ色のキー）、Save（既定として保存済みなら `Saved`）。 |
| ▮▮▮ | **コンテキスト** | コンテキスト使用率をバンドでいちばん大きな数字で表示し、残り量、ウィンドウサイズ、メーターを添えます。数字とメーターは 60% でサンド色、85% 以上でブリック色になり、それまで数字は通常の文字色です。 |
| ▬ | **ゲージ** | 5 時間制限、7 日制限、モデル速度（tok/s）。それぞれ下にメーターが付きます。制限にはリセットまでの時間（`resets 3h 20m`）が出ます。アカウントがレート制限を報告する場合だけ表示されます。特定モデルだけの週間制限（`seven_day_fable`）も報告される場合は、7 日の列に 2 本目のメーターとして表示され、同じ色の点の後ろに名前が付きます（`● Fable 41%`）。 |
| 💰 | **合計** | 費用（エンジンの報告値）、トークン、作業時間、モデル。ゲージと合計は 1 本の細い線の下に並ぶ列で、見出し・数字・補足の高さがすべての列でそろっています。各列は中身に必要な幅を保ち、幅が足りないときは列が次の行に回り（行ごとに線が付きます）、文字が切れたり小さくなったりしません。 |
| ✦ | **フッター** | 左に使用中のスキル、右にプラグインのバージョン、スキルのバージョン、どのスキルのコピーを使っているか。 |
| 🤖 | **エージェントカード** | バックグラウンドのサブエージェントとコマンドを 2 行のカードで列をそろえて表示。左は小さな舞台で、エージェントは effort の色をした助手のボットが、仕事（種類、次に名前から判断）に合った帽子と道具を持ってドット絵の夕日の前に立ち、バックグラウンドのコマンドは端末になります。続いて名前、その下にモデル、effort、速度。右は実行中に回る環と種類（`Agent` / `Bg app`）。終わると舞台が結果の色に変わります。ツール数・トークン・概算費用は代替テキストに載ります。完了したカードは約 3 秒チェックを見せて消えます。 |


全体は Claude 自身の見た目から作っています：暖かいチャコール／紙の上にクレイオレンジ 1 色（`#d97757`、ライトでは濃い `#b5532f`）、モス・サンド・ブリック・スカイは値が意味を持つときだけ、箱は使わず数字の上に細い線を 1 本だけ、名前と数字はセリフ体、そのほかはシステムのサンセリフ（タイ語・日本語の書体を含む）。アプリのライト／ダークテーマに追従します。フッターが、どのスキルのコピーを使っているかを示します：`Account`（claude.ai のアカウントから同期）または `SSH`（`install-ssh.sh` で SSH 接続先に入れたもの）。

> **正直さの原則：** エージェントカードの表示はすべて実際の値です。モデル名は API が返したもの、effort はエンジンが送った値だけで、不明なものは推測せず省略するか `model pending` と表示します。エージェントごとの費用は `hooks/agents.ts` の価格表からの **概算** で、`≈` を付けています。

> **トークン数が大きく見える理由：** Tokens は応答ごとの入力・出力・キャッシュ読み込み・キャッシュ書き込みをすべて足した累計です。長いセッションでは同じ文脈が毎回キャッシュから読み直されるため、数億になります。キャッシュ読み込みは通常の入力よりずっと安価です。

### 動き

動きは控えめに、何かが起きたことを伝えるときだけ。Claude の作業中、ピクセルのボットはいつもの姿のまま指揮者になり（右手の指揮棒で 4 拍子を振り、左手で拍を取り）、まばたきし、状態のドットが呼吸しながらやわらかく波紋を広げ、実行中のエージェントカードはリングを回しながらボットが働きます（バックグラウンドのコマンドは端末に行が流れます）。ヘッダーでは Claude のボットの仲間たちが並んで働き、その下の継ぎ目を光が走ります。レベルに関係なく、読み込まれたスキル 1 つにつき 1 体（モードが OFF のときは 1 体だけ。ヘッダーに入りきらない分は表示しません）。それぞれ職業に合った帽子と道具を持ち、デザインはベレー帽でイーゼルに向かい、セキュリティは盾を構え、デバッグは虫眼鏡で虫を探し、AI は魔法使いの帽子で水晶玉をのぞきます。コアはプログラマーとして、マスコットそのままの姿で画面に向かいます。指揮はターンが終わるか止められるまで続き、しばらく何もしないと z を浮かべて眠ります。ターンが終わるとボットが喜び（エラーなら顔をしかめ）、ドットは結果に応じてはずむ・揺れる・ふわっと現れます。選んだレベルはばねのように収まり、エージェントカードは現れるときにすべり込み、終わったときに一度だけチェックを描きます。スキルが読み込まれるとそのチップがぽんと現れ、Context や上限のメーターが 80% を超えると三回やわらかく脈打ち、ターンの結果の色が継ぎ目を一度走ります。数値は動かず、その場で切り替わります。すべて各画像内の CSS で、画面のフレームレートで再生されます。動きの途中で再描画されても続きから進み、再読み込みで繰り返すこともなく、「視差効果を減らす」設定ではすべて止まります。

### 安全ガード

Compose のボリュームを削除する Bash コマンド（`docker compose down -v` / `--volumes`。`docker-compose` と Podman も）と `ufw enable` を、実行前にブロックします。`bash -c`、`ssh host …`、ヒアドキュメント、同じ行で書いてすぐ実行するスクリプトの中でも同じです。コミットメッセージ、検索、書き込むファイルの中の同じ言葉はただの文字として通します。うっかりを防ぐシートベルトであってサンドボックスではなく、実行時に組み立てられるコマンドは通り抜けます。

---

## 🧠 スキル — Hanahira Claude UI モード

このモードは **自分でオンにするもの** です。タスクの種類、ファイル、メモリ、貼り付けたテキストで勝手にオンになることはなく、頼んだときだけオンになり、オフにするか新しいチャットを始めるまで続きます。オンの間は毎回の返答が緑のバナーで始まり、入力したプロンプトごとにプラグインが短いメモを添えるので、長いチャットや要約のあともモードが続き、スキルはほかの作業より先に読み込まれます。自分の言葉でオフにすれば、メモより常にそちらが優先されます。

| コマンド | 内容 |
| :-- | :-- |
| `/Hanahira Claude UI on` | オン（標準レベル）。どの言語の「Hanahira Claude UI をオンにして」でも、スキル自身のスラッシュコマンド（`/hanahira-claude-ui`）でも同じです。 |
| `/Hanahira Claude UI ultra` | ウルトラレベルでオン：答えを要点だけに絞ります。ただし行動に必要な情報は削りません。 |
| `/Hanahira Claude UI lite` | ライトレベルでオン：安全のルールはそのまま、頼まれたとおりに作って削る提案はせず、ヘルパーとコンパニオンは控えめに使います。 |
| バンドのボタン **OFF · Lite · Full · Ultra · Save** | ワンクリックでレベルを選択（あなたの名前でコマンドとして送られます）。**Save** で表示中のレベルを、**このプロジェクト**の新しいチャットの開始レベルにします（プロジェクトごとに別々に記憶）。OFF で保存すると、従来どおり手動でオンにする方式に戻ります。 |
| `/Hanahira Claude UI status` | オンかどうかと、そのレベルを表示。 |
| `/Hanahira Claude UI off` | オフ。 |
| `/Hanahira Claude UI review` | オンにして、いまの変更（または指定したブランチ、プルリクエスト、ファイル）をレビュー。まず結論、続いて番号付きの表で「どこで・いつ・何が起きるか・最小の直し方」を示します。選ぶまでコードは変えません。 |
| `/Hanahira Claude UI audit` | リポジトリ全体（またはフォルダ）の健康診断。間違いの代償が大きい場所をすべて読み、まず何を直すかを示します。 |
| `/Hanahira Claude UI debt` | 意図して受け入れた制限（`DEFERRED(…)` コメント）を一覧にし、いまの状態と照らして期限の来たものを示します。選ぶまで何も変更しません。 |

**オンの間に変わること**

- **結果が変わるところに力を使う** — 本当の目的、確認、わかりやすい報告。儀式はありません。簡単な質問には答えだけを返し、必要のない作業の前に何かを読ませたり計画させたりしません。
- **質問は必要なときだけ** — 読み取りと頼まれた編集はすぐ実行。操作と対象を名指しした指示（「web-1 の nginx を再起動して」）は、その操作への了承です。先に確認するのは、元に戻せない操作や外部への送信が自分の発案だったとき、または見つけた状況が依頼の前提と違うときだけ。対象か迷うものは触らずに名前を挙げます。
- **必要な変更をすべて、それだけを** — 編集の前に、変更箇所に依存しているものをすべて探します。新しく書く前にプロジェクトに既にあるものを使い、それ以外には触れません。外部入力の検証、アクセス制御、データの保全、アクセシビリティは残し、気づかれずに間違いうるロジックにはテストを付け、意図して受け入れた制限には `DEFERRED(<期限になる出来事>): <制限>` と書きます。
- **完了 ＝ 確認済み** — 最後の変更のあとに確認を実行するまで「直りました」「動くはずです」とは言いません。
- **短く、でも曖昧にしない** — 答えが先、編集は `file:line — 何を — なぜ`、正確な値はそのまま。
- **あなたの言語で** — タスクリストや要約も含め、読む文はすべて、あなたが書いた言語に合わせます。
- **あなたのモデルと effort で** — 作業はセッションで選んだモデルと effort で進めます。ごく小さな作業以外ではヘルパーエージェントが既定です。小さく見えるシステムでも、まず偵察役がコードを調べ、独立した作業は並行して進め、実際の変更はすべて別のレビュー役が確認します。作業が関わる分野のコンパニオンは最初の一歩の前に読み込みます。ヘルパーは手順まで書いた正確な指示を受けて low effort で動くため、同じ結果をより速く、より安く出します。

**コンパニオン** はモードがオンの間、ごく小さな作業を除き、作業がその分野に触れるときに読み込まれます。

| コンパニオン | 対象 |
| :-- | :-- |
| **Data** | MySQL、PostgreSQL、SQLite、SQL Server、MongoDB — クエリ、スキーマ設計、マイグレーション、バックアップ、インデックス、一括更新 |
| **Design** | 見た目の方向性、配色、書体（タイ語の組版を含む）、スマホからテレビまでのレスポンシブレイアウト、アクセシビリティ、デザイントークン、CSS、描画の確認 |
| **Security** | TLS と証明書、ファイアウォールとポート、SSH、認証とセッション、シークレット、ヘッダー、不安定な接続や遅い接続 |
| **Frontend** | React、Vue、Svelte、Angular、Next、Nuxt：コンポーネント、状態管理、ルーティング、データ取得、フォーム、SSR とハイドレーション、バンドラー、コンポーネントと E2E テスト |
| **Backend** | ハンドラーとサービス、バックグラウンドジョブとキュー、並行処理、キャッシュ、WebSocket、チャットボット、設定、安全な停止 |
| **Debug-Test** | バグの再現、根本原因、ログとトレース、テストの作成、不安定なテスト、修正の証明 |
| **Perf** | 変更前の計測、CPU とメモリのプロファイル、Core Web Vitals、遅いエンドポイントとクエリ、キャッシュ、負荷テスト |
| **API** | REST と GraphQL の設計、ステータスコード、ページング、バージョニング、冪等性、リトライ、Webhook、外部 API と SDK |
| **DevOps** | CI/CD、Docker と Compose、Kubernetes と Helm、Terraform、デプロイとロールバック、ログ・メトリクス・アラート |
| **Remote** | SSH でのサーバー操作、作業前のホスト確認、tmux での長時間ジョブ、rsync、トンネルと踏み台、Ansible、Windows ホスト |
| **Network** | DNS、アドレスとルーティング、NAT、リバースプロキシとロードバランサー、VPN、コンテナのネットワーク、dig/mtr/ss/tcpdump |
| **Windows** | PowerShell、サービスとタスク スケジューラ、IIS、イベントログ、レジストリ、ACL、Windows のネットワーク、WSL |
| **Automation** | 無人で動くスクリプト、cron と systemd タイマー、タスク スケジューラ、冪等なジョブ、ロック、アラート、バックアップと整理 |
| **AI** | Claude API などのモデル API、プロンプト、ツール使用とエージェント、構造化出力、RAG、評価、キャッシュ、コスト |
| **MCP** | MCP サーバーの作成（SDK、stdio と Streamable HTTP、ツール設計）、Claude Code などへの接続、スコープと `.mcp.json`、認証、ツールが出ないときの調査 |
| **Mobile** | React Native と Expo、Flutter、iOS と Android、ビルドと署名、プッシュ通知、ディープリンク、ストア公開 |
| **Browser** | Claude in Chrome と内蔵ブラウザ：ページの読み取り、フォーム、Web アプリの確認、コンソールとネットワーク、承認、別のマシンのブラウザ |
| **Claude Remote** | Remote Control、クラウドセッションと teleport、Desktop の SSH セッション、tmux での Claude Code、`claude -p`、権限とサンドボックス |
| **Languages** | TypeScript / JavaScript、Python、Java / Kotlin、C# / .NET、Rust：プロジェクトが固定したツールチェーン、慣用句、よくある落とし穴、パッケージとロックファイル、ビルドとテスト |

---

## 📦 インストール

| 方法 | こんなとき | 手順 |
| :-- | :-- | :-- |
| **1. マーケットプレイス**（おすすめ） | ほとんどの人 | ターミナルで `/plugin install hanahira-claude-ui --marketplace KBYSHanahira/ClaudeHanahiraUI`。User scope で入れると、同じマシンのデスクトップアプリのセッションでも読み込まれます。 |
| **2. ZIP / `.plugin`** | ターミナルを使わない | **設定 → Plugins → Upload a plugin** で `hanahira-claude-ui.zip`（または `.plugin`）を選びます。ファイルはクローンの中で `git archive --format=zip -o hanahira-claude-ui.zip HEAD` として作れます。 |
| **3. フォルダを指定** | お試し、開発 | `claude --plugin-dir /path/to/hanahira-claude-ui`。常に使うなら `export CLAUDE_CODE_PLUGIN_DIRS=/path/to/hanahira-claude-ui`。 |

> 🔒 **プライベート** リポジトリの場合、そのマシンが GitHub にアクセスできる状態でサインインしている必要があります（`gh auth login` または SSH キー）。

### 🌐 SSH 接続で使う（Claude Code Desktop）

Desktop で SSH 接続すると、Claude Code は **接続先のマシン** で動きます。Desktop はプラグインを接続先へ同期しますが **`hooks/` フォルダは含まれず**、同じ名前の空のコピーが通常のインストールを隠すため、バンドが表示されません。そこで接続先には別名 `hanahira-claude-ui-ssh` のコピーを入れます。**接続先のマシンで：**

```bash
git clone https://github.com/KBYSHanahira/ClaudeHanahiraUI.git
cd ClaudeHanahiraUI
scripts/install-ssh.sh
```

その後、Desktop で **新しいセッション** を開きます。

- **スキルはこのクローンのもの**（`hanahira-claude-ui-ssh:` の名前）になり、SSH セッションでは開発中のバージョンが動きます。スクリプトはアカウントから同期されるコピー（`hanahira-claude-ui@inline`）をこのホストでだけ無効にするので、スキルは 1 回だけ表示されます。手元のマシンのセッションでは、これまでどおりアカウントのコピーが使われます。
- **どのコピーかはひと目でわかります** — バンドのフッターには `v1.20.0` と `SSH` の表示が付き、スキルのバナーは `V38 · SSH` になります。
- **`HANAHIRA_SSH_SKILLS=0 scripts/install-ssh.sh`** で元に戻せます（ここは hooks だけ、スキルはアカウントから）。この選択は次回以降の実行と更新でも引き継がれ、`HANAHIRA_SSH_SKILLS=1` で取り消せます。

手元のマシンで使う場合はこの手順は不要で、方法 1 のままで動きます。

## 🔄 アップデート

マーケットプレイスから入れた場合と SSH 接続先は、この 1 行で更新できます（SSH 接続先では、インストールに使ったクローンで `git pull` をしてから `install-ssh.sh` を実行します）：

```bash
curl -fsSL https://raw.githubusercontent.com/KBYSHanahira/ClaudeHanahiraUI/main/scripts/update.sh | bash
```

手動で更新する場合と、ほかの 2 つの入れ方：

| 入れ方 | 更新方法 |
| :-- | :-- |
| マーケットプレイス | `/plugin marketplace update hanahira-plugins` のあと `/plugin update hanahira-claude-ui@hanahira-plugins`（または `/plugin` → **Marketplaces** → **Update**、続けて **Installed** → **Update**） |
| ZIP / `.plugin` | 最新のファイルを **設定 → Plugins → Upload a plugin** からもう一度アップロード |
| フォルダ | そのフォルダで `git pull` |
| SSH 接続先 | クローンで `git pull` のあと `scripts/install-ssh.sh` |

更新後は **新しいセッション** を開いてください（開いているセッションには反映されません）。変わらないときは Claude Code を一度終了して開き直します。入っているバージョンは `.claude-plugin/plugin.json` の `version` です。

---

## 🎛️ カスタマイズ

| 変えたいもの | 編集する場所 |
| :-- | :-- |
| 色と動き | `hooks/chat.ts` の `HUE`、`INK` とキーフレーム |
| バンドの画像（ヘッダー、数字、メーター、レベル切り替え、フッター） | `hooks/hud.ts` |
| ボットとその帽子・道具 | `hooks/bots.ts` |
| エージェントカードと価格表 | `hooks/agents.ts` |
| エージェントカードの数と、完了カードの表示時間 | `hooks/register.tsx` の `THEME` |
| ブロックするコマンド | `hooks/guard.ts` |
| モードを切り替える言葉 | `hooks/mode.ts` |
| アイコン | `hooks/icons.ts` |

## 🧪 動作要件

- インターフェース mod（`hooks/hooks.json` の `modules`）に対応した Claude Code。
- 変更はターンの終わりにホットリロードされます。SSH 接続の Desktop セッションでは `/reload-plugins` と入力してください。読み込まれないときは、会話ログに `reload failed` の行がないか確認します。

## 🛠️ 開発

```bash
bun test                                        # 実際のエンジンが必要なもの以外の全テスト
claude plugin test /path/to/hanahira-claude-ui   # hooks/*.test.ts(x) を実際のエンジンで実行
claude plugin validate /path/to/hanahira-claude-ui
bun scripts/preview.ts                          # docs/preview.svg と .png、アイコンを描き直す
```

`scripts/test-preload.ts` は `bun test` でエンジンのモジュールの代わりをします。`scripts/repo.spec.ts` は `plugin.json`・`hooks/version.ts`・プレビュー・両方の README のバージョンが一致していることを確かめ、`install-ssh.sh` が書き換える文字列を固定しています。

<details>
<summary><b>SSH 接続先でのホットリロード（Desktop）</b></summary>

Desktop は空の `hanahira-claude-ui` をすべてのセッションに同期し、それが同じ名前の `--plugin-dir` より先に読み込まれるため、リポジトリをそのまま読み込むことはできません。`scripts/dev.ts` は名前を変えたコピー `hanahira-claude-ui-dev` を `~/.claude/hanahira-dev/` に置き、保存のたびに同期します。

1. `~/.claude/settings.json` に `"env": { "CLAUDE_CODE_PLUGIN_DIRS": "/root/.claude/hanahira-dev/hanahira-claude-ui-dev", "CLAUDE_CODE_PLUGIN_DIR_WATCH": "1" }` を追加し（`/root` は自分のホームに）、`enabledPlugins` で `"hanahira-claude-ui-ssh@hanahira-ssh": false` にします。そうしないとバンドが 2 つ描かれます。
2. `bun scripts/dev.ts` を起動したままにして、新しいセッションを一度開きます。再起動後も動かし続けるには `scripts/systemd/hanahira-claude-ui-dev.service` を入れます（手順はファイル冒頭）。
3. 保存したら、開いているセッションで `/reload-plugins` と入力します。SSH 接続の Desktop セッションは、フォルダを自動では監視しません。

やめるときは `env` の 2 つのキーを消し、`-ssh` をオンに戻します。

</details>

```text
.claude-plugin/     plugin.json、marketplace.json、icon.png
hooks/
  hooks.json        モジュールの登録
  register.tsx      フック本体：エンジンから呼ばれる処理とバンドの配置
  hud.ts            バンドの画像：ヘッダー、数字の列、フッター、レベル切り替え
  bots.ts           ピクセルのボット：ヘッダー、仲間たち、エージェントの助手
  agents.ts         エージェントカード、価格表
  chat.ts           配色、動き、数値の書式
  icons.ts          線画アイコン
  mode.ts           モードがオンかどうかとレベルの読み取り
  guard.ts          Bash の安全ガード
  version.ts        バンドに表示するバージョン
  *.test.ts(x)      `bun test` と `claude plugin test` のテスト
  handlers.spec.ts  エンジンの代役でフックを動かすテスト
skills/
  hanahira-claude-ui/      モード本体とその references/
  hanahira-claude-ui-*/    コンパニオン（1 つにつき 1 フォルダ）
scripts/
  install-ssh.sh    SSH 接続先へのインストール
  update.sh         1 コマンドでアップデート
  dev.ts            ホットリロード用の名前を変えたコピー（systemd/ で常駐）
  preview.ts        docs/preview.svg / .png とプラグインのアイコンを描く
  test-preload.ts   bun test 用のエンジンの代役
  *.spec.ts         リポジトリのファイルとスクリプトのテスト
  bench/            モード本体の有無を並べて比べるベンチ（トークンを使います）
types/index.d.ts    状態（$.state）の形
```

## 📜 ライセンス

[Hanahira Claude UI License 1.0](LICENSE) — Copyright © 2026 Hanahira

- ✅ 無料で利用できます（商用の作業でも可）。改変していない完全なコピーは、クレジットとライセンスを付けて再配布できます。
- ✅ 自分だけで使うための改変は自由です。
- ❌ 改変版・派生物の配布や公開、名前を変えての再パッケージ、自作としての公開はできません。
- ❌ スキルの文章・コード・イラストを別のプラグインや製品に流用することはできません。

---

<div align="center">

Made with 🌸 by **Hanahira**

[日本語](README.md) ｜ [English](README.en.md)

</div>
