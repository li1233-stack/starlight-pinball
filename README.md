[![make.fun](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/c/best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/li1233-stack/starlight-pinball/rank.svg)](https://make.fun/c/best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/li1233-stack/starlight-pinball/reward.svg)](https://make.fun/c/best-pinball-game-20261208-1600)

# 星光弹珠台 · Starlight Pinball

一台原创 2D 弹珠台：星空主题的台面、左右挡板、三颗弹珠、三个 pop bumper、
一条高架 ramp、一排 S T A R L 目标灯和一条弹射道。纯静态文件，离线可玩，
不加载任何外部资源；音效全部由 WebAudio 合成。

An original 2D pinball table under a starfield: flippers, three balls, three
pop bumpers, a raised ramp, a row of S T A R L stand-up targets and a plunger
lane. Pure static files, playable offline, zero network requests; all sound
is synthesised with WebAudio.

## 玩法 / How to play

- **发射**：按住空格蓄力，松开发射弹珠。开局有 12 秒 ball save，漏球会
  救回来。
- **挡板**：Z / ← 控制左挡板，M / → 控制右挡板；也可以用鼠标点台面
  的左半边 / 右半边。
- **得分**：bumper 100 分，slingshot 50 分，目标灯 250 分，rollover 150 分，
  ramp 500 分起。
- **任务一 · STARL**：打亮 S T A R L 五盏灯，开启 multiball（三球同台），
  此时再上 ramp 可拿 5000 分 jackpot。
- **任务二 · Ramp 连击**：8 秒内连续上 ramp，combo 倍率 x2 → x3 → x4，
  bumper 和 ramp 得分都跟着翻倍。
- **规则**：3 个球，漏完即 game over，最高分存在浏览器本地。

- **Launch**: hold SPACE to charge the plunger, release to launch. A 12 s
  ball save after every launch returns a drained ball.
- **Flippers**: Z / ← left, M / → right; or click the left / right half of
  the table.
- **Scoring**: bumpers 100, slingshots 50, targets 250, rollovers 150,
  ramp 500+.
- **Mission 1 · STARL**: light S T A R L to open multiball (three balls at
  once); hit the ramp during multiball for a 5000-point jackpot.
- **Mission 2 · Ramp chain**: hit the ramp again within 8 s to raise the
  combo multiplier to x2, x3, x4 — bumper and ramp points multiply too.
- **Rules**: 3 balls; game over when they are all drained. Best score is
  kept in the browser.

## 操作 / Controls

| 按键 / Key | 作用 / Action |
| --- | --- |
| Z / ← | 左挡板 / Left flipper |
| M / → | 右挡板 / Right flipper |
| SPACE（按住 / hold） | 蓄力弹射 / Charge plunger, release to launch |
| 鼠标点击台面 / Mouse click | 左半边左挡板，右半边右挡板 / Flip by table half |
| P | 暂停 / Pause |
| R | 重新开始 / Restart |
| Shift+M | 静音 / Mute |

## 本地运行 / Run locally

```sh
node serve.ts
# 打开 http://localhost:8080
```

截图用 `?shot=cover|play|multiball|end&seed=1` 摆拍（见 `shots.json`），
同一 seed 每次渲染相同。

Screenshots are staged with `?shot=cover|play|multiball|end&seed=1` (see
`shots.json`); the same seed always renders the same frame.
