# Windows 安装与恢复

1. 先从成品目录运行安装助手的 check。检测 .ssf 文件关联与目标程序、当前用户的微软拼音输入配置、Windows 构建版本。记录当前的默认输入法、搜狗皮肤和分窗状态。只在有明确安装意图时继续。
2. 搜狗缺失时默认等待选择。Y 调用 winget 交互安装，检查安装器的组件选项，确认安装成功后再次检测关联才应用皮肤。S 仅打开[搜狗官网](https://pinyin.sogou.com/)。N 不下载，不运行安装器。确认对话框、系统权限和第三方协议按宿主规则处理。无法确认则保留包并报告。仅关联损坏时可用搜狗客户端的本地导入。
3. 有旧版搜狗 SSF 时助手优先把首次识别到的本地副本保存到当前账户的 LocalAppData 下 YuntuIME 子目录。没有副本时记住旧名称、在搜狗的「我的皮肤」选回。restore 会尝试唤起备份，须在输入框复核。用户要求恢复时同时恢复此前记下的分窗状态。不要卸载输入法或重置语言列表。
4. 微软拼音缺失时，询问是否向当前语言列表添加微软拼音。现有中文语言只追加键盘。未安装简体中文则追加该语言，用户拒绝时跳过。已有键盘时不重新写入。若系统还在下载基本键入，等待完成后再次试打。如需移除，仅卸载本次新增且用户指定的键盘。参见[微软输入配置](https://learn.microsoft.com/windows-hardware/manufacture/desktop/default-input-locales-for-windows-language-packs)。
5. Win11 进入[文本输入设置](https://learn.microsoft.com/windows/apps/develop/launch/launch-settings-app)，入口为 ms-settings:personalization-textinput。助手定位到的 background.png 是持久副本，有别于临时解压路径。记下当前选中的主题。检查是否已有用户自定义主题。若覆盖现有自定义项且无法保留，先告知并等待决定，不擅自覆盖。
6. 由能操作桌面的助手读取系统实际控件。在「自定义主题」选择编辑，进入窗口背景，选择图片，浏览到本次 background.png，预览角色位置。兼容版本若可选适应方式，优先完整显示主体。依据 Win11-配色.json 选深浅文字，在允许的范围内应用颜色。保存并选中该主题。没有相应控件时说明当前版限制，不能写未经验证的注册表项。
7. 在新空白记事本切换到新版微软拼音中文，试短词与长句，分别检查主题选择、候选文字可读性、实际背景显示。若图片只作用于触摸键盘等面板，要明确说明。恢复时从文本输入选回之前记录的主题并再次试打。应用或回退可能影响其他输入面板。Win10 上不执行这一节。

## 回读与失败处理

- 检测到搜狗安装记录但 .ssf 关联无效时，不调用 WinGet。手动导入后，确认搜狗外观预览和打字窗口。安装和恢复都需要 ActiveSkinName 与安装文件内容同时匹配才报告 SOGOU_ACTIVE_VERIFIED。配置无法读取时保留未确认状态。
- Win11 查询[微软公布的文本输入设置](https://learn.microsoft.com/windows/apps/develop/settings/settings-windows-11#text-input)。安装助手在首次准备背景时将主题名、索引和数据版本记录在背景旁的 original-theme.json 中。再次准备同一包时保留首次记录。安装前和保存后都运行 check，核对 WIN11_SELECTED。WIN11_THEME_UNKNOWN 表示未读到名称，此时直接检查设置页。读不到时不猜测默认值。
- 恢复时选回 WIN11_PREVIOUS 对应主题，再运行 check。WIN11_ORIGINAL_SELECTION_MATCH 表示名称和编号相同。自定义主题共用名称时无法判断图像是否相同，必须检查画面。只记录选择，不备份自定义主题内部内容，不写系统主题注册表。
