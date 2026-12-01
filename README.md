# Global Muse · AI Portrait & Image Generator

面向直播特效 Icon 制作的 AI 人物素材生成工具。

A self-hosted AI image generation tool for portrait assets and live-effect icons, powered by OpenAI GPT Image. Generate batches, browse a local gallery, reuse saved settings with Redo, and cancel generation. Bring your own OpenAI API key.

将反复挑选模特、修改描述和整理素材的操作，收进一个网页：配置生成条件，批量生成，在图片库筛选、下载或重做。它负责准备人物素材；特效叠加、展示截图和最终 Icon 制作仍在 Effect House 等后续工具中完成。

[查看完整项目案例与操作演示](https://siyuan-portfolio.com/projects#tools/global-muse)

![Global Muse 图片生成界面：首次运行时图片库为空](docs/images/interface.png)

## 项目背景

项目最初服务于一批涉及 48 个国家的国旗贴脸特效素材制作，之后逐步整理为可复用的个人工具。当前版本按五个常用地区组织人物生成方向，而非逐国选择；生成结果需要人工筛选。

## 当前功能

- 配置地区、性别、风格、场景、景别、数量，并用创意度、风格强度和附加指令补充要求。
- 由文本模型扩写摄影提示词，再调用图像模型生成，并显示过程日志。
- 图片保存在本地，刷新后可继续预览、下载。
- 带参数记录的图片可沿用条件 Redo；旧图使用当前表单设置。Redo 会生成新文件，保留原图。
- 图片生成和 Redo 期间可以取消，停止后续批次并中断当前请求。模型服务商已经接收的请求仍可能执行、计费，取消不代表退款。
- 当前提示词要求在最高发丝到画面顶边之间预留约 30% 的画面高度，便于后续展示头戴特效。这是生成引导，不是精确排版保证；留白开关尚未实现。

当前版本专注于图片生成。飞书回传已暂停，图片生成不需要飞书账号。

## 本地启动

需要 Node.js 20.9+、npm，以及可访问所用模型的个人 API 账号。API 费用由运行者承担，项目不附带共享密钥或免费额度。

```bash
git clone https://github.com/zengsiyuan-coder/global-muse.git
cd global-muse
npm ci
cp .env.example .env.local
```

编辑 `.env.local`，填写自己的 `OPENAI_API_KEY`。当前代码使用 `gpt-4o-mini` 扩写提示词、`gpt-image-2` 生成图片；需要账号具备对应模型和图像规格的调用权限。模型名称与图像规格见 `src/lib/generate.ts`，具体可用性以服务商和账号权限为准。

```bash
npm run dev -- --hostname 127.0.0.1
```

打开 [http://127.0.0.1:3000](http://127.0.0.1:3000)。更改密钥后重启服务。如果模型接口无法连接，请检查当前网络和本机代理；不要复制他人的代理端口作为默认配置。

运行本地生产版本：

```bash
npm run build
npm run start -- --hostname 127.0.0.1
```

构建时需要联网下载项目使用的字体。服务进程运行期间网页才可访问；移动项目目录后，需要从新位置重新启动。

## 配置与文件保存

| 配置 / 目录 | 用途 |
| --- | --- |
| `OPENAI_API_KEY` | 图片流程必需，仅由服务器读取 |
| `public/icons/` | 本地生成的图片与图片库素材 |
| `.image-store/` | 图片的生成参数及提示词，用于复用和 Redo |

迁移或备份时，应将图片与 `.image-store/` 一起保留，否则旧图可能无法恢复原参数。生产素材与参数记录不随当前源码版本分发，首次运行的图片库为空。历史版本仍可能含有早期图片；移出当前版本不等于删除历史提交。

真实配置写入 `.env.local`，不要提交 `.env`、`.env.local`、密钥、访问令牌或带凭证的 Git 地址，也不要给密钥加 `NEXT_PUBLIC_` 前缀。`.env.example` 只提供空白配置项。

这是使用本地磁盘保存文件的个人工具，当前没有用户登录、访问鉴权或配额控制。上述启动方式仅监听本机；如果开放给其他人访问，应先补齐访问控制和费用限制，避免他人使用你的额度。它不能作为纯静态站点运行，也不适合直接依赖临时文件系统长期存储素材。

## 技术与检查

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · OpenAI SDK

```bash
npm run lint
npm test
```

测试使用本地模拟模型服务，验证图片流程、参数保存与取消行为，不产生真实模型费用。早期仅适用于原机器的独立批处理脚本不随当前源码版本分发。

## 许可证与素材

本项目原创代码与说明文档采用 [MIT License](LICENSE)。允许使用、修改、分发及商用，需保留版权声明与许可证文本。第三方依赖仍遵循各自的许可证。

作品集链接、外部引用的界面截图、制作案例及历史版本中的生产图片不纳入本项目的 MIT 代码授权，不随当前源码版本重新分发；使用这些素材需另行确认相应授权。API 使用与生成内容还须遵守模型服务商的条款。
