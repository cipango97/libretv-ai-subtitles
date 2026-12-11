# LibreTV AI 多语言双字幕 V0.2.0（实验版）

基于 LibreTV v2.24.3（AGPL-3.0-or-later）：https://github.com/LibreSpark/LibreTV/tree/v2.24.3 。本仓库为增量修改及完整构建配方，Dockerfile 从该公开标签下载原始源码，注入新增模块，并构建 Next.js；不会改变原有数据源与搜索逻辑。修改亦按 AGPL-3.0-or-later 提供。公开部署时须按 AGPL 提供对应源代码，保留原项目许可与作者声明；公开自己的构建仓库链接及上游标签。不要将密钥提交到仓库。

## iPhone 部署
1. 先在现有 LibreTV 设置 → 数据 中导出配置，保存到 iPhone 文件（不要公开备份）。保留现有 Render 服务作为回滚。
2. 在 https://console.groq.com/keys 创建 API key，使用免费账户；不要公开 key 或将其填入仓库。
3. 解压 ZIP，在 https://github.com/new 创建公开仓库 `libretv-ai-subtitles`，勾选添加 README。进入仓库，通过 Add file → Upload files 上传解压后的 `Dockerfile`（无扩展名）、README.md 等文件，Commit changes。Dockerfile 独立包含所有构建代码；若上传不可用，可从文本版本复制到 Create new file，文件名为 Dockerfile。
4. https://dashboard.render.com/web/new → Web Service → Git Provider → 连接 GitHub → 选择该仓库；Language/Runtime 选择 Docker，Branch main，Root Directory 留空，Dockerfile Path `./Dockerfile`，Free 实例。名字与旧服务不同。两个免费实例共享每月运行时长和流量等额度。
5. Environment Variables 设置 `PASSWORD`（新站登录密码）、`GROQ_API_KEY`（Groq API key）、`AI_SUBTITLE_TOKEN`（自行设置独立随机口令，至少16字符）、`AI_DAILY_SECONDS`（推荐3600）、`PORT`（8080）、`HOSTNAME`（0.0.0.0）。仅在 Render 后台输入秘密值。
6. Deploy Web Service → 查看 Logs，确认 Live。若构建失败，保留旧服务，保存报错日志（遮盖密钥）。
7. 新站登录，在设置 → 数据导入原有配置（原站的站点本地存储不会自动跨域迁移）。播放有授权的普通未加密 HLS TS 点播。关闭广告分片过滤，以匹配原始时间轴。点击播放器右上角 AI 字幕，输入独立口令，点开启。暂停时可生成当前时间段，播放中预取下一段。支持自动识别语言（默认）、24 种手动语言选项、原文＋简体中文、单语、字号和时间偏移。换集/换源需重新开启；会话口令保留在当前网页内存中。使用网页全屏而非系统视频全屏。

## 从 V0.1.0 升级
若已创建 GitHub 定制仓库，只需替换根目录 Dockerfile（以及独立源码文件，如用于维护），提交 main 分支。Render 自动部署或手动 Deploy latest commit。原环境变量不变，不需创建新 API Key。建议保留原版服务备份。

默认自动模式省略 Groq 的 language 参数，每段独立检测；混合语言、短对白和背景音乐可能降低准确率。可手动指定常用语言；切换后清除当前字幕缓存并停止识别，重新开启即可。字幕仍翻译至简体中文，不是任意目标语言互译。

## 实验版限制
- 仅支持有 ENDLIST 的普通未加密 MPEG-TS HLS（可选低码率复用音视频的变体）。不支持 fMP4、独立音轨、直播、加密 HLS/DRM、字节范围及不连续分片、直链 MP4。播放器本身仍可按原版能力播放；只是 AI 字幕模块不支持这些格式。
- 会额外下载视频分片（优先低码率）并上传到自己的 Render，FFmpeg 提取 16kHz 单声道音频后，仅将音频和转写文本发送给 Groq。请仅用于有权处理的内容。首段可能延迟，部分片源 CORS、代理限制、带宽及广告时间轴可能导致失败或错位。不会自动修改音频输出。
- 每段通常约24秒；最大35秒和16MiB。超过限制会停止并提示。暂停可预先处理当前段；非实时无延迟保证。字幕缓存仅在当前播放页面内存，换集清空。
- AI_DAILY_SECONDS 是当前进程的 UTC 每日软预算，重启或重新部署会重置，不能保证账单上限。建议保留免费 Groq 账户、不启用付费；Render 的流量/构建额度另计。字幕错误会停止自动请求，须手动重试。
- 本地已测分片解析、分组、拒绝加密/直播、真实 FFmpeg 音轨提取、口令校验、模拟 Groq 自动语言识别、手动指定语言、中文翻译、限流、JSX 语法。没有可联网构建上游代码的环境，未实际完成 Docker 构建、Render 部署、真实 API 请求或 iPhone 验证。此包是可部署的候选源码，不是验证上线的生产版本。

官方参考：https://github.com/LibreSpark/LibreTV/wiki/Player 、https://console.groq.com/docs/speech-to-text 、https://console.groq.com/docs/rate-limits 、https://render.com/docs/docker 。
