# Gift Moment · 给她做了个新年网站

[下载 Skill](https://github.com/WYHANDSOME/new-year-gift-skill/releases/latest/download/new-year-gift.zip)　/　[English](README_EN.md)　/　[下载源码](https://github.com/WYHANDSOME/new-year-gift-skill/archive/refs/heads/main.zip)　/　[照片与文案指南](skills/new-year-gift/references/fields.md)

![点一下唱片，开始这份礼物](docs/record1366.png)

**零点到了，2027 从钟面上落下来。** 接着，抓一颗球找回一段小事，转动地球看看走过的路。最后那封信，得由收礼的人亲手画一颗心才能打开。

| 01 · 点唱片 | 02 · 等零点 | 03 · 抓回忆 |
| --- | --- | --- |
| ![随身听](docs/record390.png) | ![新年贺卡](docs/card390.png) | ![回忆娃娃机](docs/claw390.png) |
| 放一首你们的歌 | 选一张最喜欢的照片 | 每个球里放一个故事 |

**04 回忆地球**　按旅行顺序翻照片，收下一张写着下一站的机票。<br>
**05 刮刮乐**　藏三份可以真的兑现的小惊喜。<br>
**06 许愿烟花**　把写下的愿望送上夜空。<br>
**07 一封信**　把想当面说又有点害羞的话，放在爱心下面。

## 用 AI 制作

将 Skill 压缩包解压。把 [new-year-gift](skills/new-year-gift) 整个文件夹复制到 Codex 的 `~/.agents/skills/` 或 Claude Code 的 `~/.claude/skills/`，重启客户端。也可以直接打开解压后的项目，让编程助手阅读 `skills/new-year-gift/SKILL.md` 后执行。

> 用 new-year-gift 帮我做一份 2027 新年礼物。先打开完整示例，再一章一章问我。我的照片和歌放在单独的文件夹里，生成的网站先只在本机预览。

## 先看示例

需要 Node.js 20 或更新版本。在仓库根目录运行以下命令。示例带有互动音效和原创插画，背景音乐留给你自己挑。

```sh
cd skills/new-year-gift
node scripts/gift.mjs init ../../../my-gift
node scripts/gift.mjs preview ../../../my-gift
```

打开终端打印的本地网址。按 Ctrl+C 停止预览。编辑新工程的 `gift.json` 后重新运行预览命令。保持当前目录，继续操作。

```sh
node scripts/gift.mjs import ../../../my-gift "你的照片.jpg" "你的歌.mp3"
node scripts/gift.mjs validate ../../../my-gift
node scripts/gift.mjs package ../../../my-gift
```

导入会输出新的相对路径。将对应路径填入 `opening.photo` 和 `opening.bgm` 后再校验和打包。照片转换需要 FFmpeg，最长边 1920px，导出 WebP。MP3 原样复制。Windows 使用系统 tar，macOS 和 Linux 打包需要 zip。只需静态文件夹时用 build 替代 package。

![2027 零点贺卡](docs/card1366.png)

## 送出之前

- 每次生成都会新建 site-* 快照。只分享最后确认过的版本。
- 公开静态网站里的信件、照片和音乐可以被下载。请把私人素材放在仓库外，确认有分享权限，再按[分享指南](skills/new-year-gift/references/share.md)操作。
- 成品不依赖账号或数据库。收礼人的愿望不会自动发给你。
- 运行 `node --test tests/build.test.mjs` 可在仓库根目录检查生成结果。

[MIT](LICENSE) · [地图与素材声明](skills/new-year-gift/assets/template/THIRD_PARTY_NOTICES.md) · [音效来源](skills/new-year-gift/assets/template/sound-credits.txt)
