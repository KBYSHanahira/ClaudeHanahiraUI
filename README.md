<div align="center">

# 🌸 Hanahira Claude UI

**Claude Code をひと目で読めるダッシュボードに。そして、頼れる先輩のような働き方を。**

[![Language: 日本語](https://img.shields.io/badge/lang-日本語-e8825f?style=for-the-badge)](README.md)
[![Language: English](https://img.shields.io/badge/lang-English-9b8cf7?style=for-the-badge)](README.en.md)

![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-9b8cf7?style=flat-square)
![Version](https://img.shields.io/badge/version-2.0.0-d97757?style=flat-square)
![Skills](https://img.shields.io/badge/skills-Version_39-e8825f?style=flat-square)
![Interface mod](https://img.shields.io/badge/type-interface_mod-4aa3f0?style=flat-square)

**🇯🇵 日本語（このページ）** ｜ [🇬🇧 English](README.en.md)

<img src="docs/preview.png" alt="Hanahira Claude UI のステータスバンド：エージェントカード、レベル切り替え、コンテキストメーター、数字の列" width="900">

</div>

---

ひとつのプラグインに 2 つの部分があります。

- **🖥️ インターフェース** — プロンプトの上のステータスバンド（コンテキスト、利用制限、費用、トークン、速度、エージェント）、使用量がわかる設定ページ、10 種類のテーマ。バンドは常にオンで、設定は不要です。
- **🧠 スキル** — *Hanahira Claude UI モード*。自分でオンにする働き方で、仕事全体を満たすいちばん小さな変更を行い、一度確認し、短く報告します。9 のコンパニオンがデザイン、UX/UI、セキュリティ、バグ、ネットワーク、速度、データ、リリース、外部サービスを、あらゆる種類のプログラムについて受け持ちます。どれを使うかは Claude が選びます。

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
| 🐙 | **ヘッダー** | タコ、プロジェクト名と git ブランチ。右側にターンの状態（`Working`、`Success`、`Error`）、レベルの切り替え（`Off` `Lite` `Full` `Ultra`）、Save（既定として保存済みなら `Saved`）、Settings。 |
| ▮▮▮ | **コンテキスト** | 使用率、残り量、ウィンドウサイズ、メーター。数字とメーターは 60% でサンド色、85% 以上でブリック色になります。 |
| ▬ | **制限と速度** | 5 時間制限と 7 日制限（リセットまでの時間付き）、モデルの速度と最高値（tok/s）。制限はアカウントが報告する場合だけ表示されます。特定モデルだけの週間制限は、7 日の列に 2 本目のメーターとして表示されます。 |
| 💰 | **合計** | 費用（エンジンの報告値）、トークン、作業時間、モデル。幅が足りないときは列が次の行に回り、文字が切れたり小さくなったりしません。 |
| ✦ | **フッター** | 左に使用中のスキル、右にプラグインのバージョン、スキルのバージョン、使っているスキルのコピー：`Account`（claude.ai のアカウントから同期）または `SSH`（`scripts/install-ssh.sh` で SSH 接続先に入れたもの）。 |
| 🤖 | **エージェントカード** | バックグラウンドのエージェントとコマンドの名前、モデル、effort、速度。エージェントは仕事の道具を持った小さなタコ、コマンドは端末の絵です。完了したカードは約 3 秒チェックを見せてから消えます。 |

印刷された本のページのような組み方です：二重線の下に本文書体の斜体の数字、いま動いているものにだけクレイオレンジ 1 色、背景はウィンドウのまま。アプリのライト／ダークテーマに追従します。

> **正直さの原則：** エージェントカードの表示はすべて実際の値です。モデル名は API が返したもの、effort はエンジンが送った値だけで、不明なものは推測せず省略するか `model pending` と表示します。エージェントごとの費用は `hooks/agents.ts` の価格表からの **概算** で、`≈` を付けています。

> **トークン数が大きく見える理由：** Tokens は応答ごとの入力・出力・キャッシュ読み込み・キャッシュ書き込みをすべて足した累計です。長いセッションでは同じ文脈が毎回キャッシュから読み直されるため、数億になります。キャッシュ読み込みは通常の入力よりずっと安価です。

### 動き

動きは控えめに、何かが起きたことを伝えるときだけ。Claude の作業中はタコが腕を揺らし、読み込んだスキルごとに、その道具を持ったタコが横に並びます。ターンがうまく終わると喜び、エラーでは顔をしかめ、しばらく何もないと眠ります。数字は動かず、すぐに切り替わります。システムで「視差効果を減らす」などの動きを減らす設定にすると、すべて止まります。

### 設定ページ

バンドの **Settings** を押します。

- **使用量** — プロジェクト、セッション、日ごとの費用・時間・トークンを、7 日、30 日、90 日、全期間で表示します。このマシンに Claude Code が残しているチャットから集計し、外部には何も送りません。費用は概算（`≈`）です。初回は履歴全体を読むため 1 GB あたり数秒かかり、次からは変わった分だけを読みます。このページには `perl` が必要です（macOS と多くの Linux には入っています）。
- **履歴の削除** — 確認のうえ、選んだプロジェクトのチャットをこのマシンから削除します。元には戻せません。プロジェクト自体のファイルは残ります。
- **レベル** — 現在のレベルと、このプロジェクトの新しいチャットが始まるレベル。

### テーマ

**Settings → Theme** に 10 種類あります。それぞれに配色、メッセージの見た目、会話の後ろに描かれる風景があります：Cherry blossom（桜）、Hydrangea（紫陽花）、Wisteria（藤）、Marigold（マリーゴールド）、Pine（松）、Ink（墨）、Maple（紅葉）、Snow camellia（雪椿）、Lotus pond（蓮池）、Night city（夜の街）。風景はゆっくり動き、Claude が書いている間は動きが増えます。選んだテーマは Claude のアカウントごとに記憶されるので、同じマシンを使う人もそれぞれのテーマを保てます。初期状態は Claude 本来の見た目です。

### 性能の低いパソコンでは

バンドの負荷はごくわずかです。テーマの動く風景はそれより重いため、描き直しを毎秒 12 回（Claude が書いている間は 16 回）に抑え、90 秒間作業がなければ静止します。それでも重いときは、システムの設定で動きを減らしてください。風景は静止したまま残ります。風景のない Claude 本来の見た目に戻すこともできます。

### 安全ガード

Compose のボリュームを削除する Bash コマンド（`docker compose down -v` / `--volumes`。`docker-compose` と Podman も）と `ufw enable` を、実行前にブロックします。`bash -c`、`ssh host …`、ヒアドキュメント、同じ行で書いてすぐ実行するスクリプトの中でも同じです。コミットメッセージ、検索、書き込むファイルの中の同じ言葉はただの文字として通します。うっかりを防ぐシートベルトであってサンドボックスではなく、実行時に組み立てられるコマンドは通り抜けます。

---

## 🧠 スキル — Hanahira Claude UI モード

このモードは **自分でオンにするもの** です。タスクの種類、ファイル、メモリ、貼り付けたテキストで勝手にオンになることはなく、頼んだときだけオンになり、オフにするか新しいチャットを始めるまで続きます。オンの間は毎回の返答が緑のバナーで始まり、入力したプロンプトごとにプラグインが短いメモを添えるので、長いチャットや要約のあともモードが続き、スキルはほかの作業より先に読み込まれます。自分の言葉でオフにすれば、メモより常にそちらが優先されます。

| コマンド | 内容 |
| :-- | :-- |
| `/Hanahira Claude UI on` | **full** でオン：仕事全体を満たすいちばん小さな変更と、8 行以内の返答。どの言語の「Hanahira Claude UI をオンにして」でも、スキル自身のスラッシュコマンド（`/hanahira-claude-ui`）でも同じです。 |
| `/Hanahira Claude UI ultra` | full と同じ働き方で、手間に見合わない部分は省いて一言で伝え、2〜3 文で返答します。 |
| `/Hanahira Claude UI lite` | 頼まれたとおりに作り、説明はいつもどおり。 |
| バンドのボタン **Off · Lite · Full · Ultra · Save** | ワンクリックでレベルを選択（あなたの名前でコマンドとして送られます）。**Save** で表示中のレベルを、**このプロジェクト**の新しいチャットの開始レベルにします。Off で保存すると、手動でオンにする方式に戻ります。 |
| `/Hanahira Claude UI status` | オンかどうかと、そのレベルを表示。 |
| `/Hanahira Claude UI off` | オフ。 |

**オンの間に変わること**

- **2 段階で進める** — 必要なものを一度に見て、編集と確認を一度に行います。
- **コードを増やさない** — 追加の前に変更か削除を考え、言語とプロジェクトに既にあるものを使います。
- **削らないもの** — 外部入力の検証、アクセス制御、アクセシビリティ、誰かの作業が失われるエラーへの備え。
- **戻せないことは先に確認** — 削除、送信、デプロイは、あなたが名指ししたときだけ行います。
- **確認する** — 最後の変更のあとに一度確認し、確認していないことはそう伝えます。
- **あなたの言語で** — 返答は、あなたが書いた言語に合わせます。

**コンパニオン** はモードがオンの間、作業に必要なときに自動で読み込まれます。Web、モバイル、デスクトップ、ターミナル、サーバー、ゲーム、スクリプトなど、どの種類のプログラムにも使えます。

| コンパニオン | 対象 |
| :-- | :-- |
| **Design** | レイアウト、配色、書体（タイ語と日本語も）、動き、状態、アクセシビリティ、デザインの変更 |
| **UX/UI** | 操作の流れ、画面、状態、フォーム、入力、エラー、UI テスト |
| **Cyber Security** | セキュリティレビュー、ログイン、権限、シークレット、外部入力、堅牢化、漏えいと侵入への対応 |
| **Bug Hunter** | エラー、クラッシュ、誤った結果、フリーズ、失敗するテスト、未知のバグ探し |
| **Infrastructure** | ルーティング、DNS、VPN、ファイアウォール、プロキシ、Wi-Fi、クラウドとコンテナのネットワーク、遅い接続や失敗する接続 |
| **Performance** | 遅い起動・画面・クエリ・ジョブ・ビルド、メモリの増加、カクつき、コスト、プロファイル |
| **Data Analysis** | データベース設計、インデックス、データの移行と整理、インポート、レポート、統計 |
| **Release** | バージョン、パッケージ、インストーラー、データを守るアップデート、デプロイ、ロールバック、リリースノート |
| **Integration** | API、Webhook、決済、外部サービスでのサインイン、キュー、定期ジョブ、同期、リトライ、重複 |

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
- **どのコピーかはひと目でわかります** — バンドのフッターには `v2.0.0` と `SSH` の表示が付きます。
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

### 2.0.0 の変更点

**次のものを使っていた場合は変更が必要です：** スキルをすべて新しく書き直し、19 のコンパニオンは 9 になりました。`review`、`audit`、`debt` のコマンドはなくなりました。「この変更をレビューして」のように自分の言葉で頼めば、合うコンパニオンが読み込まれます。プロンプトやスクリプトで以前のコンパニオン（`hanahira-claude-ui-frontend` など）を名指ししている場合は、上の表のものに変えてください。ほかに必要な作業はなく、プロジェクトごとに保存したレベルはそのまま残ります。

- 追加：設定ページ、10 種類のテーマ、タコ、バンドの新しい見た目。
- 修正：ためてから一度に届いた文字のせいで、ありえない最高速度が表示されることがなくなりました。

---

## 🎛️ カスタマイズ

| 変えたいもの | 編集する場所 |
| :-- | :-- |
| 色と動き | `hooks/chat.ts` の `HUE`、`INK` とキーフレーム |
| バンドの画像（ヘッダー、数字、メーター、レベル切り替え、フッター） | `hooks/hud.ts` |
| タコとその道具 | `hooks/bots.ts` |
| テーマの風景とメッセージの見た目 | `hooks/scenes.ts` |
| エージェントカードと価格表 | `hooks/agents.ts` |
| エージェントカードの数と、完了カードの表示時間 | `hooks/register.tsx` の `THEME` |
| ブロックするコマンド | `hooks/guard.ts` |
| モードを切り替える言葉 | `hooks/mode.ts` |
| アイコン | `hooks/icons.ts` |

## 🧪 動作要件

- インターフェース mod（`hooks/hooks.json` の `modules`）に対応した Claude Code。2.1.353 から 2.1.355 で検証済みです。
- 設定ページの使用量には `perl`。ほかの機能は `perl` なしで動きます。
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
  bots.ts           タコ：ヘッダー、仲間たち、エージェント
  board.tsx         設定ページ
  controls.tsx      バンドと設定ページで共通のボタン
  ledger.ts         使用量の数字とグラフ
  usage.pl          このマシンのチャットの集計と、プロジェクトの履歴の削除
  themes.ts         10 種類のテーマの配色（scripts/themes.ts が書き出す）
  scenes.ts         テーマの風景とメッセージの見た目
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
  themes.ts         テーマの配色を計算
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
