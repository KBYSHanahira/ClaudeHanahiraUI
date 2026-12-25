<div align="center">

<img src="docs/banner.png" alt="Hanahira Claude UI" width="100%">

<h3>セッションのすべてをひと目で。Claude は、より少ない手数でより多くを。</h3>

![Version](https://img.shields.io/badge/version-2.1.5-d97757?style=for-the-badge)
![Skills](https://img.shields.io/badge/skills-Version_39-b23a63?style=for-the-badge)
![Themes](https://img.shields.io/badge/themes-40-6d4ab5?style=for-the-badge)
![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-262624?style=for-the-badge)

**日本語** &nbsp;·&nbsp; [English](README.en.md)

[はじめに](#はじめに) &nbsp;·&nbsp; [バンド](#バンド) &nbsp;·&nbsp; [テーマ](#テーマ) &nbsp;·&nbsp; [スキル](#スキル) &nbsp;·&nbsp; [設定](#設定) &nbsp;·&nbsp; [インストール](#インストール) &nbsp;·&nbsp; [アップデート](#アップデート)

</div>

<br>

<img src="docs/preview.png" alt="プロンプトの上のバンド：エージェントカード、タコ、レベルの切り替え、数字の列" width="100%">

## はじめに

Claude Code の **ターミナル** で実行します（デスクトップアプリのチャット欄ではありません）。

```text
/plugin install hanahira-claude-ui --marketplace KBYSHanahira/ClaudeHanahiraUI
```

1. マーケットプレイスの追加に `y` と答え、**User scope** を選びます。
2. 新しいセッションを開くと、バンドが表示されます。設定は不要です。
3. スキルを使うには、バンドの **Full** を押すか、`/Hanahira Claude UI on` を送ります。

SSH 接続の Desktop、ZIP ファイル、フォルダで使う場合は [インストール](#インストール) をご覧ください。

## バンド

プロンプトの上の、静かな一本の帯です。アプリのライト／ダーク表示に合わせて変わります。

| 部分 | 表示内容 |
| :-- | :-- |
| **ヘッダー** | プロジェクト名と git ブランチ、ターンの状態、レベルの切り替え、Save、Settings |
| **コンテキスト** | 使用量と残り。60% からサンド色、85% からブリック色 |
| **制限** | 5 時間制限と 7 日制限、それぞれのリセットまでの時間 |
| **速度** | 1 秒あたりのトークン数。現在の値と最高値 |
| **合計** | 費用、トークン、作業時間、モデル |
| **エージェントカード** | バックグラウンドのエージェントとコマンドの、モデル、effort、速度 |

タコは Claude と一緒に働き、使用中のスキルごとに仲間が一匹ずつ増えます。ターンがうまく終わると喜び、エラーでは顔をしかめ、誰もいなくなると眠ります。

> [!NOTE]
> **表示するのは実際の値だけです。** わからないものは推測せずに省きます。費用の概算には `≈` が付きます。

<details>
<summary><b>トークン数が大きく見えるのはなぜ？</b></summary>
<br>

Tokens は、応答ごとの入力・出力・キャッシュ読み込み・キャッシュ書き込みをすべて足した累計です。長いセッションでは同じ文脈が応答のたびにキャッシュから読み直されるため、数億に達することがあります。キャッシュ読み込みは、通常の入力よりずっと安価です。

</details>

<details>
<summary><b>実行前に止めるコマンド</b></summary>
<br>

Compose のボリュームの削除（`docker compose down -v` または `--volumes`。`docker-compose` と Podman も）と `ufw enable` をブロックします。`bash -c`、`ssh host …`、ヒアドキュメント、同じ行で書いてすぐ実行するスクリプトの中でも同じです。コミットメッセージ、検索、書き込むファイルの中の同じ言葉は通します。うっかりを防ぐシートベルトであってサンドボックスではなく、実行時に組み立てられるコマンドは通り抜けます。

</details>

## テーマ

ウィンドウ全体の見た目を 40 種類から選べます（場所、日本の季節の行事、空と海、絵本の 4 グループに 10 種類ずつ）。それぞれに配色、メッセージの見た目、手描きの風景があり、昼と夜の姿を持っています。風景はゆっくり動き、Claude が書いている間は動きが増えます。**Settings → Theme** で選びます。

<img src="docs/themes.png" alt="40 種類のテーマの昼と夜：桜、紫陽花、藤、マリーゴールド、松、墨、紅葉、雪椿、蓮池、夜の街、正月、節分、ひな祭り、こどもの日、七夕、夏祭り、花火、お盆の灯籠、お月見、クリスマス、オーロラ、銀河、環のある惑星、月面基地、珊瑚礁、深海、嵐の灯台、砂漠の夕暮れ、火山島、極地の氷、猫の家、小さなパン屋、お菓子の国、ドット絵ゲーム、レトロな夕日、竜の城、魔女の書斎、古い図書館、ロボット工房、熱気球" width="100%">

<div align="center">

桜 · 紫陽花 · 藤 · マリーゴールド · 松<br>墨 · 紅葉 · 雪椿 · 蓮池 · 夜の街<br><br>正月 · 節分 · ひな祭り · こどもの日 · 七夕<br>夏祭り · 花火 · お盆の灯籠 · お月見 · クリスマス<br><br>オーロラ · 銀河 · 環のある惑星 · 月面基地 · 珊瑚礁<br>深海 · 嵐の灯台 · 砂漠の夕暮れ · 火山島 · 極地の氷<br><br>猫の家 · 小さなパン屋 · お菓子の国 · ドット絵ゲーム · レトロな夕日<br>竜の城 · 魔女の書斎 · 古い図書館 · ロボット工房 · 熱気球

</div>

テーマ、効果、レベルは Claude のアカウントごとに記憶されるので、同じマシンを使う人もそれぞれの設定を保てます（[だれの設定か](#whose-settings)）。選ぶまでは Claude 本来の見た目のままです。

**Settings → Effects** で細かく調整できます。

| 効果 | 選択肢 |
| :-- | :-- |
| **Scene behind the chat**（背景の風景） | オン、またはオフ（配色だけ） |
| **Falling petals**、**Rain**、**Flying leaves** など（舞うもの） | テーマの中で降ったり舞ったりするもの。オフにしても背景の絵は残ります。テーマごとに記憶 |
| **Smoothness**（なめらかさ） | 毎秒 12、30、60、120 フレーム、または Unlimited（画面が表示できるだけ） |
| **Rest when idle**（休止） | 90 秒間作業がなければ静止、または動き続ける |
| **Answer as Claude writes**（反応） | 風景、新しい言葉、スピナーが反応する、または静かなまま |
| **Message shapes**（メッセージの形） | テーマの形、またはアプリの形 |

> [!TIP]
> **性能の低いパソコンでは：** バンドの負荷はごくわずかです。風景の描き直しは、変更しないかぎり毎秒 12〜16 回だけで、90 秒間作業がなければ静止します。それでも重いときは **Settings → Effects** で風景をオフにしてください。配色はそのまま残ります。

## スキル

*Hanahira Claude UI モード* は、自分でオンにする働き方です。仕事全体を満たすいちばん小さな変更を行い、一度確認し、あなたが書いた言語で短く報告します。勝手にオンになることはありません。

| レベル | 送るコマンド（バンドのボタンでも可） | 働き方 |
| :-- | :-- | :-- |
| **Lite** | `/Hanahira Claude UI lite` | 頼まれたとおりに作り、説明はいつもどおり |
| **Full** | `/Hanahira Claude UI on` | 仕事全体を満たすいちばん小さな変更。返答は 8 行以内 |
| **Ultra** | `/Hanahira Claude UI ultra` | Full から、手間に見合わない部分を省いたもの。返答は 2〜3 文 |
| **Off** | `/Hanahira Claude UI off` | いつもの Claude |

**Save** を押すと、表示中のレベルが、このプロジェクトの新しいチャットの開始レベルになります。いまのレベルは `/Hanahira Claude UI status` で確認できます。

**どのレベルでも削らないもの：** 外部入力の検証、アクセス制御、アクセシビリティ、誰かの作業が失われるエラーへの備え。削除、送信、デプロイは、あなたが名指ししたときだけ行います。

### 仲間たち

10 のコンパニオンが、Web、モバイル、デスクトップ、ターミナル、サーバー、ゲーム、スクリプトなど、あらゆる種類のプログラムを手伝います。必要なものは Claude が呼ぶので、名前を覚える必要はありません。

| コンパニオン | | 得意なこと |
| :-- | :-: | :-- |
| **Design** | <img src="docs/crew/design.svg" width="62" alt=""> | レイアウト、配色、書体（タイ語と日本語も）、動き、アクセシビリティ、デザインの変更 |
| **Code** | <img src="docs/crew/code.svg" width="62" alt=""> | 順序が整い、コメントに頼らず読めるコード、既存コードの整理と分割 |
| **UX/UI** | <img src="docs/crew/ux-ui.svg" width="62" alt=""> | 操作の流れ、画面、フォーム、入力、エラー、UI テスト |
| **Cyber Security** | <img src="docs/crew/cyber-security.svg" width="62" alt=""> | セキュリティレビュー、ログイン、権限、シークレット、堅牢化、漏えいと侵入への対応 |
| **Bug Hunter** | <img src="docs/crew/bug-hunter.svg" width="62" alt=""> | エラー、クラッシュ、誤った結果、フリーズ、失敗するテスト、未知のバグ探し |
| **Infrastructure** | <img src="docs/crew/infrastructure.svg" width="62" alt=""> | ルーティング、DNS、VPN、ファイアウォール、プロキシ、Wi-Fi、クラウドとコンテナのネットワーク |
| **Performance** | <img src="docs/crew/performance.svg" width="62" alt=""> | 遅い起動・画面・クエリ・ビルド、メモリの増加、カクつき、プロファイル |
| **Data Analysis** | <img src="docs/crew/data-analysis.svg" width="62" alt=""> | データベース設計、インデックス、データの移行と整理、レポート、統計 |
| **Release** | <img src="docs/crew/release.svg" width="62" alt=""> | バージョン、インストーラー、データを守るアップデート、デプロイ、ロールバック、リリースノート |
| **Integration** | <img src="docs/crew/integration.svg" width="62" alt=""> | API、Webhook、決済、外部サービスでのサインイン、キュー、リトライ、重複 |

## 設定

バンドの **Settings** を押します。

- **使用量：** プロジェクト、セッション、日ごとの費用・時間・トークンを、7 日、30 日、90 日、全期間で表示します。Claude Code がこのマシンに残しているチャットからマシン上で集計し、外部には何も送りません。
- **テーマと Effects：** 上の 40 種類と、その動き方。
- **レベル：** 使用中のレベルと、このプロジェクトの新しいチャットが始まるレベル。
- <a id="whose-settings"></a>**だれの設定か：** Claude Code はサインインしている人をプラグインに知らせないため、Desktop が各セッションに渡すアカウント ID（`CLAUDE_CODE_ACCOUNT_UUID`）を読みます。保存するのはそこから作った符号だけで、このマシンの外には送りません。ID のないセッション（ターミナルなど）は、ログインごとに一組の設定を共有します。2.1.1 より前の共有設定は、最初にセッションを開いたアカウントが引き継ぎます。
- **履歴の削除：** 確認のうえ、選んだプロジェクトのチャットをこのマシンから削除します。元には戻せません。プロジェクト自体のファイルは残ります。

使用量を初めて開くときは履歴全体を読むため、1 GB あたり数秒かかります。次からは変わった分だけを読みます。`perl` が必要です（macOS と多くの Linux には入っています）。

## インストール

インターフェース mod に対応した Claude Code が必要です。2.1.353 から 2.1.355 で検証済みです。

| 方法 | 手順 |
| :-- | :-- |
| **マーケットプレイス**（おすすめ） | ターミナルで `/plugin install hanahira-claude-ui --marketplace KBYSHanahira/ClaudeHanahiraUI`。User scope で入れると、同じマシンのデスクトップアプリのセッションでも読み込まれます。 |
| **ZIP ファイル** | クローンの中で `git archive --format=zip -o hanahira-claude-ui.zip HEAD` を実行し、アプリの **設定 → Plugins → Upload a plugin** で選びます。 |
| **フォルダ** | `claude --plugin-dir /path/to/hanahira-claude-ui`。常に使うなら `export CLAUDE_CODE_PLUGIN_DIRS=/path/to/hanahira-claude-ui`。 |

リポジトリが非公開の場合は、先にそのマシンで GitHub にサインインしてください（`gh auth login` または SSH キー）。

<details>
<summary><b>SSH 接続の Desktop で使う</b></summary>
<br>

Claude Code は **接続先のマシン** で動きます。Desktop がそこへコピーするプラグインには `hooks/` フォルダが含まれないため、バンドが表示されません。接続先のマシン自体にコピーを入れます。

```bash
git clone https://github.com/KBYSHanahira/ClaudeHanahiraUI.git
cd ClaudeHanahiraUI
scripts/install-ssh.sh
```

その後、Desktop で **新しいセッション** を開きます。

- バンドのフッターには `v2.1.5` とともに、このコピーのスキルを使うときは `SSH`、アカウントのスキルを使うときは `Account` が表示されます。
- スキルはこのクローンのもの（`hanahira-claude-ui-ssh:` の名前）になります。アカウントのコピーは、このホストでだけ無効になります。
- スキルをアカウントのものに戻すには `HANAHIRA_SSH_SKILLS=0 scripts/install-ssh.sh` を実行します。選択は記憶され、`HANAHIRA_SSH_SKILLS=1` で取り消せます。

</details>

## アップデート

マーケットプレイスから入れた場合と、SSH 接続先：

```bash
curl -fsSL https://raw.githubusercontent.com/KBYSHanahira/ClaudeHanahiraUI/main/scripts/update.sh | bash
```

その後、**新しいセッション** を開きます。変わらないときは、Claude Code を一度終了して開き直してください。

<details>
<summary><b>手動で更新する</b></summary>
<br>

| 入れ方 | 更新方法 |
| :-- | :-- |
| マーケットプレイス | `/plugin marketplace update hanahira-plugins` のあと `/plugin update hanahira-claude-ui@hanahira-plugins` |
| ZIP ファイル | 最新のファイルをもう一度アップロード |
| フォルダ | そのフォルダで `git pull` |
| SSH 接続先 | クローンで `git pull` のあと `scripts/install-ssh.sh` |

</details>

### 2.1.5 の新しい点

- 新しいコンパニオン「Code」：上から下へ一度読めば分かる順序と名前でコードを書き、コメントは最小限にします。既存コードの整理や分割も手伝います

### 2.1.4 の新しい点

- テーマを 20 種類追加：「Sky & sea」（オーロラ、銀河、珊瑚礁など）と「Storybook」（猫の家、竜の城、ロボット工房など）。全部で 40 種類になり、Theme ページは 4 グループになりました
- 設定ページを新しいデザインに：大きなボタンと枠付きのカード、プロジェクトごとの推移を示す小さなグラフ
- バンドの目盛りがビーズになり、レベルの切り替えに区切り線が付きました
- 七夕テーマの重さを解消しました。以前は CPU のコアを 3 つ以上使うことがありました

### 2.1.3 の新しい点

- 不具合の修正：プラグインの一部をオフにしてもモード全体がオフにならないように。ガードは `git`、`env`、`trap` に渡されるコマンドと Monitor のコマンドも確認します。バックグラウンドのコマンドで時計が動き続けないように。設定ページは押した内容がすぐ反映され、狭いウィンドウでもセッション名が表示されます
- 行事テーマ：主な絵がバンドの後ろに隠れず、その上に立つようになりました
- スキル：8 つのコンパニオンの誤りを修正しました

### 2.1.2 の新しい点

- 正月からクリスマスまで、日本の季節の行事のテーマを 10 種類追加。それぞれに動く風景があります
- Theme ページは「Places」と「Festivals」の 2 グループになりました

### 2.1.1 の新しい点

- 同じマシンやサーバーのログインを共有する人も、テーマ、効果、保存したレベルをそれぞれ持てます。以前は一人の選択が全員に反映されていました

### 2.1.0 の新しい点

- Effects：テーマの風景のなめらかさを選び、風景、その中で舞うもの（花びら、雨、葉など）、ほかの効果を一つずつオフにできます
- 枝や花びらの揺れがよりなめらかに

### 2.0.0 の新しい点

> [!IMPORTANT]
> **1.x をお使いだった方へ：** スキルをすべて新しく書き直しました。19 あったコンパニオンは 9 になり、`review`、`audit`、`debt` のコマンドはなくなりました。「この変更をレビューして」のように自分の言葉で頼んでください。プロンプトやスクリプトで以前のコンパニオンを名指ししている場合は、[仲間たち](#仲間たち) のものに変えてください。保存したレベルはそのまま残ります。

- 設定ページ、10 種類のテーマ、タコ、バンドの新しい見た目
- 性能の低いパソコンでも軽く
- まとめて届いた文字のせいで、ありえない最高速度が表示される問題を修正

## 開発者向け

<details>
<summary><b>見た目と動作を変える</b></summary>
<br>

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

</details>

<details>
<summary><b>テストの実行と画像の描き直し</b></summary>
<br>

```bash
bun test                                        # 実際のエンジンが必要なもの以外の全テスト
claude plugin test /path/to/hanahira-claude-ui   # hooks/*.test.ts(x) を実際のエンジンで実行
claude plugin validate /path/to/hanahira-claude-ui
bun scripts/preview.ts                          # docs/ の画像とアイコンを描き直す
```

`scripts/test-preload.ts` は `bun test` でエンジンのモジュールの代わりをします。`scripts/repo.spec.ts` は `plugin.json`・`hooks/version.ts`・プレビュー・両方の README のバージョンが一致していることを確かめ、`install-ssh.sh` が書き換える文字列を固定しています。

変更はターンの終わりにホットリロードされます。SSH 接続の Desktop セッションでは `/reload-plugins` と入力してください。読み込まれないときは、会話ログに `reload failed` の行がないか確認します。

</details>

<details>
<summary><b>SSH 接続先でのホットリロード</b></summary>
<br>

Desktop は空の `hanahira-claude-ui` をすべてのセッションに同期し、それが同じ名前の `--plugin-dir` より先に読み込まれるため、リポジトリをそのまま読み込むことはできません。`scripts/dev.ts` は名前を変えたコピー `hanahira-claude-ui-dev` を `~/.claude/hanahira-dev/` に置き、保存のたびに同期します。

1. `~/.claude/settings.json` に `"env": { "CLAUDE_CODE_PLUGIN_DIRS": "/root/.claude/hanahira-dev/hanahira-claude-ui-dev", "CLAUDE_CODE_PLUGIN_DIR_WATCH": "1" }` を追加し（`/root` は自分のホームに）、`enabledPlugins` で `"hanahira-claude-ui-ssh@hanahira-ssh": false` にします。そうしないとバンドが 2 つ描かれます。
2. `bun scripts/dev.ts` を起動したままにして、新しいセッションを一度開きます。再起動後も動かし続けるには `scripts/systemd/hanahira-claude-ui-dev.service` を入れます（手順はファイル冒頭）。
3. 保存したら、開いているセッションで `/reload-plugins` と入力します。SSH 接続の Desktop セッションは、フォルダを自動では監視しません。

やめるときは `env` の 2 つのキーを消し、`-ssh` をオンに戻します。

</details>

<details>
<summary><b>ファイルの場所</b></summary>
<br>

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
  festivals.ts      季節の行事の風景
  skies.ts          空と海の風景
  stories.ts        絵本の風景
  tones.ts          2 グループの風景の色（scripts/themes.ts が書き出す）
  themes.ts         40 種類のテーマの配色（scripts/themes.ts が書き出す）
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
  preview.ts        docs/ の画像とプラグインのアイコンを描く
  themes.ts         テーマの配色を計算
  test-preload.ts   bun test 用のエンジンの代役
  *.spec.ts         リポジトリのファイルとスクリプトのテスト
  bench/            モード本体の有無を並べて比べるベンチ（トークンを使います）
types/index.d.ts    状態（$.state）の形
```

</details>

## ライセンス

[Hanahira Claude UI License 1.0](LICENSE) · Copyright © 2026 Hanahira

| できること | できないこと |
| :-- | :-- |
| 無料での利用（商用の作業でも可） | 改変版や派生物の公開 |
| 改変していない完全なコピーの共有（クレジットとライセンスを付けて） | 名前を変えての再パッケージや、自作としての公開 |
| 自分だけで使うための改変 | スキルの文章・コード・イラストの、別のプラグインや製品への流用 |

<br>

<div align="center">

<img src="docs/crew/core.svg" width="82" alt="">

Made with 🌸 by **Hanahira**

**日本語** &nbsp;·&nbsp; [English](README.en.md)

</div>
