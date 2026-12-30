# Gift Moment · New Year 2027

A seven-chapter interactive gift in Chinese. Start a record, watch the clock strike midnight, catch memories in a claw machine, explore a globe, scratch three rewards, launch a wish and trace a heart to open a letter.

![Gift Moment](docs/record1366.png?v=2027)

Use Node.js 20+. Open the repository with a coding assistant and ask it to follow [SKILL.md](skills/new-year-gift/SKILL.md), or try the sample locally.

```sh
cd skills/new-year-gift
node scripts/gift.mjs init ../../../my-gift
node scripts/gift.mjs preview ../../../my-gift
```

Open the printed loopback URL. Stop with Ctrl+C. Edit gift.json in the new project, then run preview again. Import pictures with FFmpeg installed using `node scripts/gift.mjs import ../../../my-gift "photo.jpg"`. Copy the returned media path into opening.photo. Use the same command for a local MP3 and set opening.bgm. The sample includes sound effects and no song.

Run `node scripts/gift.mjs package ../../../my-gift` to produce a static ZIP. Keep private projects outside the repository. Anyone who can access a public deployment can read the letter and download its assets.

[MIT](LICENSE) · [Third-party notices](skills/new-year-gift/assets/template/THIRD_PARTY_NOTICES.md)
