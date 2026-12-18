<div align="center">

# 🌸 Hanahira Claude UI

**Claude Code をひと目で読めるダッシュボードに。そして、頼れる先輩のような働き方を。**

[![Language: 日本語](https://img.shields.io/badge/lang-日本語-e8825f?style=for-the-badge)](README.md)
[![Language: English](https://img.shields.io/badge/lang-English-9b8cf7?style=for-the-badge)](README.en.md)

![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-9b8cf7?style=flat-square)
![Version](https://img.shields.io/badge/version-1.19.0-d97757?style=flat-square)
![Skills](https://img.shields.io/badge/skills-Version_36-e8825f?style=flat-square)
![Interface mod](https://img.shields.io/badge/type-interface_mod-4aa3f0?style=flat-square)

**🇯🇵 日本語（このページ）** ｜ [🇬🇧 English](README.en.md)

<img src="docs/preview.png" alt="Hanahira Claude UI のステータスバンド：エージェントカード、レベル切り替え、コンテキストメーター、計器カード 2 枚" width="900">

</div>

---

ひとつのプラグインに 2 つの部分があります。

- **🖥️ インターフェース** — プロンプトの上のステータスバンド（コンテキスト、利用制限、費用、トークン、速度、エージェント）。常にオンで、設定は不要です。
- **🧠 スキル** — *Hanahira Claude UI モード*。自分でオンにする働き方で、Claude はタスクの大きさを見極め、必要なときだけ質問し、「完了」と言う前に確認し、事実を削らずに短く答えます。データ・デザイン・フロントエンド・バックエンド・セキュリティ・デバッグ・パフォーマンス・API・DevOps・リモート・ネットワーク・Windows・自動化・AI・MCP・モバイル・ブラウザ・リモート Claude 向けの 18 のコンパニオンがルールを加えます。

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
| 📊 | **ヘッダー** | プロジェクトと git ブランチ、レベルの切り替え（`Off` `Lite` `Full` `Ultra`。使用中のものはクレイ色のピル、保存済みなら ✓ saved）。左上は Claude のマーク（作業中はバーストが回る）。その下に状態の 1 行：ターンの状態（`Working` はクレイ、`Success` はモス、`Error` はブリック）、バージョン、スキルのバージョンと使用中のレベル、どのスキルのコピーを使っているか。 |
| ▮▮▮ | **コンテキスト** | コンテキスト使用率を、セリフ体の大きな数字と 12 マスのセグメントメーターで、残り量とウィンドウサイズも表示。60% でサンド色、85% を超えるとブリック色になります。 |
| ▬ | **ゲージタイル** | 5 時間制限、7 日制限、モデル速度（tok/s）。それぞれ数字の下に 12 マスのセグメントメーターが付きます。制限にはリセットまでの時間（`resets 3h 20m`）が出ます。アカウントがレート制限を報告する場合だけ表示されます。特定モデルだけの週間制限（`seven_day_fable`）も報告される場合は、7 日セルに 2 本目のメーター（`ALL` と `FABLE` のように名前付き）として表示されます。 |
| 💰 | **合計** | 費用（エンジンの報告値、`≈` つき）、トークン、作業時間、モデルのタイル。ゲージ（コンテキスト・制限・速度）と合計（費用・トークン・時間・モデル）の 2 つに分かれた 1 本の計器ストリップに並びます（幅が足りれば 1 本につながります）。各セルは中身に必要な幅を保ち、幅が足りないときはカードやセルが次の行に回り、文字が切れたり小さくなったりしません。 |
| ✦ | **スキル** | 使用中のスキルを、下部にチップで 1 つずつ表示。 |
| 🤖 | **エージェントカード** | バックグラウンドのサブエージェントとコマンドを2 行のカードで横並びに表示：1 行目にスプライト、名前、種類（`Agent` / `Bg app`）、2 行目にモデル、effort、速度。実行中は環が回ります。ツール数・トークン・概算費用は代替テキストに載ります。完了したカードは約 3 秒チェックを見せて消えます。 |


全体は Claude 自身の見た目から作っています：暖かいチャコール／紙の上にクレイオレンジ 1 色（`#d97757`、ライトでは濃い `#b5532f`）、モス・サンド・ブリック・スカイは値が意味を持つときだけ、細い線の丸いタイル、名前と数字はセリフ体、そのほかはシステムのサンセリフ（タイ語・日本語の書体を含む）。アプリのライト／ダークテーマに追従します。バージョンの行が、どのスキルのコピーを使っているかを示します：`Account`（claude.ai のアカウントから同期）または `SSH`（`install-ssh.sh` で SSH 接続先に入れたもの）。

> **正直さの原則：** エージェントカードの表示はすべて実際の値です。モデル名は API が返したもの、effort はエンジンが送った値だけで、不明なものは推測せず省略するか `model pending` と表示します。エージェントごとの費用は `hooks/agents.ts` の価格表からの **概算** で、`≈` を付けています。

> **トークン数が大きく見える理由：** Tokens は応答ごとの入力・出力・キャッシュ読み込み・キャッシュ書き込みをすべて足した累計です。長いセッションでは同じ文脈が毎回キャッシュから読み直されるため、数億になります。キャッシュ読み込みは通常の入力よりずっと安価です。

### 動き

動きは控えめに、何かが起きたことを伝えるときだけ。Claude の作業中、ピクセルのボットはいつもの姿のまま指揮者になり（右手の指揮棒で 4 拍子を振り、左手で拍を取り）、まばたきし、状態のドットが呼吸しながらやわらかく波紋を広げ、実行中のエージェントカードはリングを回しながらスプライトが跳ねます。ヘッダーでは Claude のボットたちがこちらを向いてノート PC（ふたに </> のマーク）を両手で打ち、ときどきコードの断片が浮かび上がり、その下の継ぎ目を光が走ります。人数はレベルで決まり（OFF は 1 体、Lite は 2 体、Full は 4 体、Ultra は 6 体）、誰が来るかは読み込まれたスキルで決まります。スキルごとに帽子が違い、コアはプログラマーとしてマスコットそのままの姿です。指揮はターンが終わるか止められるまで続き、しばらく何もしないと z を浮かべて眠ります。ターンが終わるとボットが喜び（エラーなら顔をしかめ）、ドットは結果に応じてはずむ・揺れる・ふわっと現れます。選んだレベルはばねのように収まり、エージェントカードは現れるときにすべり込み、終わったときに一度だけチェックを描きます。スキルが読み込まれるとそのチップがぽんと現れ、Context や上限のメーターが 80% を超えると三回やわらかく脈打ち、ターンの結果の色が継ぎ目を一度走ります。数値は動かず、その場で切り替わります。すべて各画像内の CSS で、画面のフレームレートで再生されます。動きの途中で再描画されても続きから進み、再読み込みで繰り返すこともなく、「視差効果を減らす」設定ではすべて止まります。

### 安全ガード

Compose のボリュームを削除する Bash コマンド（`docker compose down -v` / `--volumes`、`docker-compose` も）と `ufw enable` を、実行前にブロックします。

---

## 🧠 スキル — Hanahira Claude UI モード

このモードは **自分でオンにするもの** です。タスクの種類、ファイル、メモリ、貼り付けたテキストで勝手にオンになることはなく、頼んだときだけオンになり、オフにするか新しいチャットを始めるまで続きます。オンの間は毎回の返答が緑のバナーで始まり、入力したプロンプトごとにプラグインが短いメモを添えるので、長いチャットや要約のあともモードが続き、スキルはほかの作業より先に読み込まれます。自分の言葉でオフにすれば、メモより常にそちらが優先されます。

| コマンド | 内容 |
| :-- | :-- |
| `/Hanahira Claude UI on` | オン（標準レベル）。どの言語の「Hanahira Claude UI をオンにして」でも、スキル自身のスラッシュコマンド（`/hanahira-claude-ui`）でも同じです。 |
| `/Hanahira Claude UI ultra` | ウルトラレベルでオン：答えを要点だけに絞ります。ただし行動に必要な情報は削りません。 |
| `/Hanahira Claude UI lite` | ライトレベルでオン：安全のルールはそのまま、コードを減らすリストは提案にとどめ、ヘルパーとコンパニオンは控えめに使います。 |
| バンドのボタン **OFF · Lite · Full · Ultra · Save** | ワンクリックでレベルを選択（あなたの名前でコマンドとして送られます）。**Save** で表示中のレベルを、**このプロジェクト**の新しいチャットの開始レベルにします（プロジェクトごとに別々に記憶）。OFF で保存すると、従来どおり手動でオンにする方式に戻ります。 |
| `/Hanahira Claude UI status` | オンかどうかと、そのレベルを表示。 |
| `/Hanahira Claude UI off` | オフ。 |
| `/Hanahira Claude UI review` | オンにして、いまの変更（または指定したブランチ、プルリクエスト、ファイル）をレビュー。差分の周りのコードまで読み、指摘ごとに番号を付けて「何のコードか・何が起きるか・直し方・放置した場合」を書き、最後に結論を出します。選ぶまでコードは変えません。 |
| `/Hanahira Claude UI audit` | 同じチェックをリポジトリ全体（またはフォルダ）に。優先順に並べ、まず何を直すかを示します。 |
| `/Hanahira Claude UI debt` | リポジトリ（またはフォルダ）の `deferred:` コメントをすべて一覧にし、理由がもう古くなった制限を示します。選ぶまで何も変更しません。 |

**オンの間に変わること**

- **結果が変わるところに力を使う** — 本当の目的、確認、わかりやすい報告。儀式はありません。簡単な質問には答えだけを返し、必要のない作業の前に何かを読ませたり計画させたりしません。
- **質問は必要なときだけ** — 読み取りと頼まれた編集はすぐ実行。操作と対象を名指しした指示（「web-1 の nginx を再起動して」）は、その操作への了承です。先に確認するのは、元に戻せない操作や外部への送信が自分の発案だったとき、または見つけた状況が依頼の前提と違うときだけ。対象か迷うものは触らずに名前を挙げます。
- **コードは少なく、削らないものは削らない** — 書く前に、通用する最初の答えで止まります：そもそも不要か、コードベースに既にあるか、標準ライブラリやプラットフォーム、導入済みの依存、分かりやすい一行、それでもだめなら最小限の新しいコード。入力検証、エラー処理、セキュリティ、アクセシビリティは削らず、リスクのあるロジックには小さなテストを一つ残し、意図的に受け入れた制限には `deferred:` を付けます。
- **完了 ＝ 確認済み** — 最後の変更のあとに確認を実行するまで「直りました」「動くはずです」とは言いません。
- **短く、でも曖昧にしない** — 答えが先、編集は `file:line — 何を — なぜ`、正確な値はそのまま。
- **あなたの言語で** — タスクリストや要約も含め、読む文はすべて、あなたが書いた言語に合わせます。
- **あなたのモデルと effort で** — 作業はセッションで選んだモデルと effort で進めます。ごく小さな作業以外ではヘルパーエージェントが既定です。小さく見えるシステムでも、まず偵察役がコードを調べ、独立した作業は並行して進め、実際の変更はすべて別のレビュー役が確認します。作業が関わる分野のコンパニオンは最初の一歩の前に読み込みます。ヘルパーは手順まで書いた正確な指示を受けて low effort で動くため、同じ結果をより速く、より安く出します。

**コンパニオン** はモードがオンの間、作業の大部分がその分野にあるときに読み込まれます。

| コンパニオン | 対象 |
| :-- | :-- |
| **Data** | MySQL、PostgreSQL、SQLite、SQL Server、MongoDB — クエリ、マイグレーション、バックアップ、インデックス、一括更新 |
| **Design** | 見た目の方向性、配色、書体（タイ語の組版を含む）、レスポンシブレイアウト、デザイントークン、CSS、描画の確認 |
| **Security** | TLS と証明書、ファイアウォールとポート、認証とセッション、シークレット、ヘッダー、不安定な接続 |
| **Frontend** | React、Vue、Svelte、Angular、Next、Nuxt：コンポーネント、状態管理、ルーティング、データ取得、フォーム、SSR とハイドレーション、バンドラー、コンポーネントと E2E テスト |
| **Debug-Test** | バグの再現、根本原因、ログとトレース、不安定なテスト、修正の証明 |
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
| **2. ZIP / `.plugin`** | ターミナルを使わない | **設定 → Plugins → Upload a plugin** で `hanahira-claude-ui.zip`（または `.plugin`）を選びます。 |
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
- **どのコピーかはひと目でわかります** — バンドには `V1.19.0` と`SSH` の表示が付き、スキルのバナーは `V37 · SSH` になります。
- **`HANAHIRA_SSH_SKILLS=0 scripts/install-ssh.sh`** で元に戻せます（ここは hooks だけ、スキルはアカウントから）。

手元のマシンで使う場合はこの手順は不要で、方法 1 のままで動きます。

## 🔄 アップデート

どの方法で入れた場合も、この 1 行で更新できます（クローンのある SSH 接続先では `git pull` と `install-ssh.sh` も実行します）：

```bash
curl -fsSL https://raw.githubusercontent.com/KBYSHanahira/ClaudeHanahiraUI/main/scripts/update.sh | bash
```

手動で更新する場合：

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
| コンパクトなバンド（1 行ゲージの 2 段、既定でオン）か、従来のカードか | `hooks/register.tsx` の `THEME.compact` |
| 色、アイコン、リングの大きさ、バーの長さ、エージェントカードの数と完了カードの表示時間 | `hooks/register.tsx` 冒頭の `THEME` と `RING` |
| ブロックするコマンド | `hooks/register.tsx` の `dangerous` |
| バンドの画像（SVG、書式、チャート） | `hooks/chat.ts` |
| エージェントカードと価格表 | `hooks/agents.ts` |
| アイコン | `hooks/icons.ts` |

## 🧪 動作要件

- インターフェース mod（`hooks/hooks.json` の `modules`）に対応した Claude Code。
- 変更はターンの終わりにホットリロードされます。SSH 接続の Desktop セッションでは `/reload-plugins` と入力してください。読み込まれないときは、会話ログに `reload failed` の行がないか確認します。

## 🛠️ 開発

```bash
bun test                                        # 単体テスト（hooks/*.test.ts、scripts/repo.spec.ts）
claude plugin validate /path/to/hanahira-claude-ui
bun scripts/preview.ts                          # docs/preview.svg と .png を描き直す
```

`scripts/test-preload.ts` は `bun test` でエンジンのモジュールの代わりをします。`scripts/repo.spec.ts` は `plugin.json`・`hooks/version.ts`・プレビューのバージョンが一致していることを確かめ、`install-ssh.sh` が書き換える文字列を固定しています。

<details>
<summary><b>SSH 接続先でのホットリロード（Desktop）</b></summary>

Desktop は空の `hanahira-claude-ui` をすべてのセッションに同期し、それが同じ名前の `--plugin-dir` より先に読み込まれるため、リポジトリをそのまま読み込むことはできません。`scripts/dev.ts` は名前を変えたコピー `hanahira-claude-ui-dev` を `~/.claude/hanahira-dev/` に置き、保存のたびに同期します。

1. `~/.claude/settings.json` に `"env": { "CLAUDE_CODE_PLUGIN_DIRS": "/root/.claude/hanahira-dev/hanahira-claude-ui-dev", "CLAUDE_CODE_PLUGIN_DIR_WATCH": "1" }` を追加し（`/root` は自分のホームに）、`enabledPlugins` で `"hanahira-claude-ui-ssh@hanahira-ssh": false` にします。そうしないとバンドが 2 つ描かれます。
2. `bun scripts/dev.ts` を起動したままにして、新しいセッションを一度開きます。再起動後も動かし続けるには `scripts/systemd/hanahira-claude-ui-dev.service` を入れます（手順はファイル冒頭）。
3. 保存したら、開いているセッションで `/reload-plugins` と入力します。SSH 接続の Desktop セッションは、フォルダを自動では監視しません。

やめるときは `env` の 2 つのキーを消し、`-ssh` をオンに戻します。

</details>

```text
.claude-plugin/     plugin.json、marketplace.json
hooks/
  hooks.json        モジュールの登録
  register.tsx      フック本体：バンド、エージェント、安全ガード
  chat.ts           表示用の純粋関数（SVG、書式、チャート）
  agents.ts         エージェントカード、価格表
  icons.ts          線画アイコン
  version.ts        バンドに表示するバージョン
skills/
  hanahira-claude-ui/                 モード本体とその references/
  hanahira-claude-ui-data/            コンパニオン：データ、デザイン、
  hanahira-claude-ui-design/          セキュリティ、デバッグ・テスト、
  hanahira-claude-ui-security/        パフォーマンス、API、DevOps、
                                      リモート、ネットワーク、Windows、
                                      自動化、AI、モバイル
  hanahira-claude-ui-debug-test/
  hanahira-claude-ui-perf/
  hanahira-claude-ui-api/
  hanahira-claude-ui-devops/
  hanahira-claude-ui-remote/   …-network/  …-windows/
  hanahira-claude-ui-automation/  …-ai/  …-mobile/
  hanahira-claude-ui-browser/  …-claude-remote/  …-frontend/
  hanahira-claude-ui-backend/  …-mcp/  …-lang/
scripts/
  install-ssh.sh    SSH 接続先へのインストール
  update.sh         1 コマンドでアップデート
  dev.ts            ホットリロード用の名前を変えたコピー（systemd/ で常駐）
  preview.ts        docs/preview.svg / .png を描く
  test-preload.ts   bun test 用のエンジンの代役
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
