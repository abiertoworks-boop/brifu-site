# サーバーへの自動アップロード（GitHub Actions）

`main` に反映（公開）されるたびに、サイトのファイルをお使いのサーバーへ自動でアップロードします。
仕組みは `.github/workflows/deploy-server.yml` にあります。

- サーバーのパスワードは、GitHub の「Secrets（暗号化された保管場所）」に登録したものだけを使います。このリポジトリのファイルにも、実行の記録（ログ）にも、パスワードは出ません。
- 接続情報が登録されていないあいだは、何もせずに終わります（失敗の扱いにはなりません）。
- サーバーに送るのはサイトの本体（HTML・CSS・JS・画像・動画）だけです。`*.md`、`.claude/`、`.github/`、`tools/` などの作業用ファイルは送りません。
- サーバーにある、このサイト以外のファイルは消しません。

## 1. サーバーの管理画面で、次の5つを確かめる

| 確かめること | 例 |
| --- | --- |
| FTP（または SFTP）のホスト名 | `sv12345.example.jp` |
| FTP のユーザー名 | `brifu` |
| FTP のパスワード | （管理画面で確認・再発行） |
| 接続の種類 | FTP（暗号化あり）／ SFTP |
| アップロード先のフォルダ | `/brifu.co.jp/public_html/` |

アップロード先のフォルダは、サーバー会社や契約によって違います。FTP ソフトで接続したときに、今のホームページのファイル（`index.html` など）が入っているフォルダです。

## 2. GitHub に接続情報を登録する

1. GitHub でこのリポジトリ（brifu-site）を開く
2. 上のタブの **Settings** → 左のメニューの **Secrets and variables** → **Actions**
3. **New repository secret** を押し、次の名前で1つずつ登録する

| 名前（Name） | 中身（Secret） | 必須 |
| --- | --- | --- |
| `DEPLOY_HOST` | ホスト名 | 必須 |
| `DEPLOY_USER` | ユーザー名 | 必須 |
| `DEPLOY_PASSWORD` | パスワード | 必須 |
| `DEPLOY_DIR` | アップロード先のフォルダ（例：`/brifu.co.jp/public_html/`） | 必須 |
| `DEPLOY_PROTOCOL` | `ftp`（暗号化ありの FTP。省略したときもこれ）／ `sftp` ／ `ftps`（ポート990の FTPS）／ `ftp-plain`（暗号化なし。おすすめしない） | 任意 |
| `DEPLOY_PORT` | 標準と違うポートを使うときだけ（例：SFTP が `10022` など） | 任意 |

登録した中身は、登録した本人も含めて、あとから画面で見ることはできません（上書きはできます）。

## 3. 試しに実行する（ファイルは送らない）

1. リポジトリの **Actions** タブ → 左の **サーバーへアップロード**
2. **Run workflow** → 「試しに実行」にチェックが入ったまま → **Run workflow**
3. 実行が終わったら開き、「サーバーへアップロードする」の記録に、送る予定のファイルの一覧が出ていれば接続は成功です

## 4. 本番のアップロード

- 手動：同じ画面で「試しに実行」のチェックを外して **Run workflow**
- 自動：以後は、`main` に反映（公開）されるたびに自動でアップロードされます

## 困ったとき

| 記録に出る内容 | 考えられる原因と対処 |
| --- | --- |
| `Login failed` / `Login incorrect` | ユーザー名・パスワードの誤り。Secrets を上書きして再実行 |
| `Name or service not known` | ホスト名の誤り |
| `Certificate verification` / `certificate` | 暗号化の証明書が、ホスト名と合っていない。管理画面に書かれた「FTPS 用のホスト名」を `DEPLOY_HOST` に使う |
| `Connection refused` / タイムアウト | 接続の種類（`DEPLOY_PROTOCOL`）やポート番号の誤り。または、サーバー側で海外からの FTP 接続を制限している（管理画面の「海外アクセス制限」「FTP 制限」を確認） |
| `Access failed: ... No such file or directory` | `DEPLOY_DIR` のフォルダ名の誤り |

## 注意

- リポジトリから削除したファイルは、サーバーには残ります。不要になったファイルは、FTP ソフトやサーバーの管理画面で消してください。
- GitHub Pages（`https://abiertoworks-boop.github.io/brifu-site/`）での公開も、これまでどおり続きます。
- 独自ドメインに切り替えたら、全ページの `og:image`（SNS で共有したときの画像）の URL を新しいドメインに書き換えてください（README.md 参照）。
