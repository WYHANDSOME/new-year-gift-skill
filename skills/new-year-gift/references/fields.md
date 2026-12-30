# gift.json 编辑手册

把初始化生成的完整示例当作字段表。保留技术字段。文字用纯文本，照片用相对于工程的 media/文件名，示例图使用各章节自己的 assets/viewN.svg。不要填外链或绝对路径。

| 字段 | 编辑方法 |
| --- | --- |
| opening | name 为昵称，photo 为封面，bgm 为 MP3 路径或空字符串，blessing 为贺卡祝福。保留 occasion 为 newyear-2027。 |
| claw | 每球保留原 id、x、y、tone、mark，改 title、caption、text、alt 和 photo。先用三球布局，素材不足时询问是否用插画补位。 |
| globe | 按行程排序，可增删。city 为中文地名，name 为英文，lat、lon 为十进制度。改 date、title、text、alt、note 和 photo。只用确认的城市中心坐标。 |
| ticket | destination 是下一站，可以是「我们的下一个春天」。 |
| scratch | 固定三项，各有 title 和 message。先写奖励名，再写兑现方式。 |
| fireworks | blessing 写一句主祝福，line 写一句落到日常的小愿望。 |
| letter | salutation、paragraphs 段落数组、signature、date.value 日期和 date.text 展示文案。检查署名与昵称。 |

多图在 claw 或 globe 的单个条目中增加以下字段，cover 从 0 起算，最多 9 张。改回单图时移除 photos 和 cover。

```json
{"cover":0,"photos":[{"src":"media/a.webp","fit":"contain"},{"src":"media/b.webp","fit":"contain"}]}
```

文案先问一个具体细节，例如「你还记得那天她说了什么吗？」。用户只说去过重庆，就写「下次去重庆，还想和你一起。」不要擅自补上第一次见面、天气或承诺。
