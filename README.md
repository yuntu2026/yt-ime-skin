# YT 输入法皮肤工坊

![胡桃抱着键盘，展示电脑与手机输入法皮肤](readme-cover.webp)

选一张照片或插画，为搜狗拼音、微软拼音和安卓键盘设计一套同风格的皮肤。

| 想做什么 | 从这里开始 |
| --- | --- |
| 用自己的图做皮肤 | [下载 Skill 安装包](https://github.com/yuntu2026/yt-ime-skin/releases/latest/download/yt-ime-skin.zip) |
| 选择画风和键帽材质 | [第一次使用](#第一次使用) |
| 安装或恢复皮肤 | [安装和恢复](#安装和恢复) |

## 胡桃 · 搜狗动态皮肤

![梅灯夜话华丽档，胡桃抱着小幽灵眨眼、挥手](media/hu-tao-motion.png)

看「晚风」右边，胡桃会眨眼、挥手，再抱紧小幽灵。上方是同窗模式，下方是拼音和候选词分开显示的效果。

「梅灯夜话」华丽版用 APNG 循环播放这组动作。每次敲键不一定会从头播放。只有一张图时，默认让装饰动起来。要让角色眨眼或挥手，还需要[同画风的动作表](references/art.md)。

## 电脑和手机配成一套

| 胡桃 · 梅灯夜话 | 神里绫华 · 花时来信 |
| :---: | :---: |
| 国风 · 宣纸 · 华丽 | 赛璐璐 · 玻璃 · 华丽 |
| ![胡桃搜狗同窗、分窗与状态栏](media/plum-pc.webp) | ![神里绫华搜狗同窗、分窗与状态栏](media/letter-pc.webp) |
| ![胡桃梅花与灯笼九键](media/plum-keys.webp) | ![神里绫华信封与蝴蝶九键](media/letter-keys.webp) |

上面是选款页里的设计预览。电脑端可以导出搜狗皮肤。手机端导入底图只换背景，要换整套键帽和按下效果，需要兼容的百度输入法 DIY 项目。

<details>
<summary>看胡桃的 3∶4 小红书封面</summary>

![胡桃双端皮肤展示](media/hu-tao.webp)
</details>

## 第一次使用

把 yt-ime-skin 目录放入支持本地 Skill 的助手安装目录，保留 SKILL.md、scripts、templates 和 references 的相对位置。重新加载后，发一张自己有权使用的图片，再告诉助手希望看到的效果。

> 把这张插画做成一套奶油风的输入法皮肤。搜狗和微软拼音都要，再出五张小红书图。先看效果。

画风、材质、档位可以分开选。比如「像素人物，珐琅按键，华丽版」，或只说「像素风」，让助手按角色配色。画风决定人物和道具的画法，玻璃、奶油等材质决定面板质感。简约、普通和华丽决定装饰多少。需要重绘时依赖助手的图像生成能力。详见[角色绘制和选款](references/design.md)。

要比较多款，可先看「选款.html」。页面展示电脑同窗、分窗、状态栏、微软拼音背景，手机可切换全键、九键和单独底图。每套搭配默认提供三档，每档可切换静态和动态并单独下载。系统开启减少动态效果时，选款页默认显示静态，可手动切换。单款生成后打开成品目录的「预览.html」，分别选择短词、长句和九个候选词。观察最右侧的字有没有压住角色。

| 文件 | 用途 |
| --- | --- |
| 静态与动态 SSF | 搜狗同窗、分窗和状态栏。分窗让角色跟着拼音宽度移动 |
| Win11-文本输入.png | 1920 × 640 的系统主题背景，配色另存为 JSON |
| 安卓目录（可选） | [键盘底图、GIF 和实机测试](references/android.md)，通过手机输入法自定义入口使用 |
| 百度 DIY（实验功能） | 在本人制作的兼容安卓母包上生成简约、普通、华丽三档，改变键帽、角色图标与按键反馈。需在原手机上切换 |
| 安装助手.cmd | 在 Windows 检查、安装、切换和恢复 |
| 小红书目录 | 按需生成 1440 × 1920 的封面、平台对照、候选框、动效和安装图 |
| 成品 ZIP | 解压后可用，接收者无需安装生成工具 |

原图留在本地。常规转换和排版在本机完成。首次安装依赖、检查更新和下载输入法需要联网。如果让助手使用在线图像生成服务制作新姿势，参考图会交给相应服务。工具不会发布作品，不记录实际按键。图像生成服务的费用由使用的平台决定。

## 安装和恢复

先看预览。选好后告诉 Agent「安装这款」，它会检查当前系统并处理已选输入法。缺少搜狗时由你决定是否安装。Windows 10 只提供微软拼音背景预览。

手机可直接保存 Agent 发的单张图片，在百度输入法「皮肤 → 自定义 → 背景 → 图片 +GIF」选图，完成并使用。已授权的安卓手机可以让 Agent 代传和协助应用。导入图片只更换背景，完整键帽限兼容百度 DIY 项目。键盘设计模拟无需母包，详见[手机说明](references/android.md)。

离线手动安装 Windows 版时，解压完整成品包，运行「安装助手.cmd」。搜狗已安装时可直接选动态或静态版。缺少搜狗时选择安装、跳过或打开[搜狗官网](https://pinyin.sogou.com/)。如果已有搜狗安装记录但文件关联异常，助手会提示修复，避免重复安装。关联正常时也能双击 SSF。想让角色跟着拼音走，在搜狗外观中开启分窗口显示拼音和候选。

微软拼音缺失时，助手征得同意后添加键盘。Windows 11 由系统控制主题和裁切，助手会把背景保存到用户目录并打开文本输入设置。有桌面操作能力的助手可继续选择图片、保存并检查。手动使用时请在自定义主题中完成这几步。Windows 10 只预览图片。详见[系统条件和恢复步骤](references/windows.md)。

Win11 首次准备背景时会记录当前主题名称和编号，选项 6 可复查。记录不包含自定义主题的原图片，请勿覆盖需要保留的自定义项。要切回时，选择安装助手的恢复项，或直接在搜狗皮肤列表和 Windows 文本输入主题列表里选回。没有可备份的原皮肤文件时，使用列表恢复。

## 本地生成

使用 Node.js 22.15 或更高版本和 npm。生成宣传图需要本地 Edge，也可通过 YT_BROWSER 指定 Chromium 内核浏览器。Python 3.10 以上用于独立更新检查。开发者在独立副本中运行以下命令。

```shell
node scripts/runtime.cjs
node scripts/gallery.cjs portrait.png styles.html
node scripts/create.cjs portrait.png --name 春日来信 --art 原画 --material 玻璃 --level 普通 --out result --xhs
node scripts/series.cjs 选款.json 多款预览
```

第一条命令把依赖装入用户目录的 .cache/yt-ime-skin，保留 Skill 目录供更新器校验。第二条命令创建离线选款页。第三条在新的 result 目录里生成成品，已有目录不会覆盖。仓库测试可运行 `node tests/smoke.cjs`，用内置几何图案核对图片格式、八种配置、压缩包和浏览器预览。命令 `node tests/prompts.cjs result` 用模拟条件检查安装选择，不下载软件。

## 常见问题

<details>
<summary>照片有背景，能直接做吗？</summary>

可以。照片默认放入圆形头像框。希望发梢或手臂伸出边框时，请使用透明 PNG 或让有图像处理能力的助手先处理轮廓。
</details>

<details>
<summary>为什么角色没随每一次按键挥手？</summary>

普通皮肤中的 APNG 按时间播放。单张图默认只让装饰动起来。要让角色眨眼或挥手，需要提供动作表或让具备生图能力的助手先生成一组姿势。
</details>

<details>
<summary>为什么微软拼音的候选框还是原样？</summary>

先检查是否在 Windows 11 的文本输入设置里选中了自定义主题。旧版输入体验和部分面板的显示不同，背景可能只在部分面板可见。Windows 10 保留预览图。
</details>

<details>
<summary>生成后找不到宣传图怎么办？</summary>

生成时说明需要小红书图，或在命令末尾加上 `--xhs`。只要封面和安装图时，改用 `--pages 1,5`。
</details>

## 素材范围

项目许可适用于工具代码。用户提供的图片、角色、商标和字体沿用各自的权利范围。分享成品前请确认素材允许相应用途。本页胡桃与神里绫华为《原神》非官方同人效果展示，角色权利归原权利人所有，展示图不随代码授予许可。Skill 安装包不含这两位角色的素材。

## 使用与分享

这个项目采用 [MIT 协议](LICENSE.txt)，你可以免费使用、修改，也可以用它接单赚钱。

如果它真的帮你赚到了钱，欢迎回来告诉我一声。我也挺想知道，大家用它做出了什么有意思的东西。

如果觉得好用，欢迎给项目点个 Star。

<p align="center"><a href="https://www.yuntuagi.cn/learning"><picture><source media="(max-width: 740px)" srcset="https://raw.githubusercontent.com/YuntuTech/.github/main/profile/links/study-small.q90.webp"><img src="https://raw.githubusercontent.com/YuntuTech/.github/main/profile/links/study.q90.webp" width="24%" alt="免费AI学习"></picture></a> <a href="https://www.yuntuagi.cn/software/skills"><picture><source media="(max-width: 740px)" srcset="https://raw.githubusercontent.com/YuntuTech/.github/main/profile/links/download-small.q90.webp"><img src="https://raw.githubusercontent.com/YuntuTech/.github/main/profile/links/download.q90.webp" width="24%" alt="开源项目下载"></picture></a> <a href="https://www.yuntuagi.cn/enterprise?tab=services"><picture><source media="(max-width: 740px)" srcset="https://raw.githubusercontent.com/YuntuTech/.github/main/profile/links/services-small.q90.webp"><img src="https://raw.githubusercontent.com/YuntuTech/.github/main/profile/links/services.q90.webp" width="24%" alt="企业服务"></picture></a> <a href="https://www.yuntuagi.cn/community"><picture><source media="(max-width: 740px)" srcset="https://raw.githubusercontent.com/YuntuTech/.github/main/profile/links/join-small.q90.webp"><img src="https://raw.githubusercontent.com/YuntuTech/.github/main/profile/links/join.q90.webp" width="24%" alt="加入云途"></picture></a></p>
