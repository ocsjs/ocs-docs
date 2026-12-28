---
title: 开发文档
tags:
  - 开发文档
  - API
---

### 说明

> 由于现在盗版脚本猖獗，所以只提供部分 API 以及开发教程，如需二次开发或者加入开发者，请联系作者进行确认并获取使用步骤。

### 项目技术选型

- 框架：原生 js + WebComponent
- 脚本：原生 js + WebComponent

### 项目结构

```
+ packages/
    + core      ## 自研脚本框架
    + scripts   ## 脚本核心实现
    + utils     ## 工具库
```

所有网课学习核心功能都在 `packages/scripts/src/projects/` 文件夹下

### AnswererWrapper 题库配置 {#AnswererWrapper}

> OCS 提供了强大的 [`题库配置解析器`](https://github.com/enncy/online-course-script/blob/3.0/packages/scripts/src/browser/core/worker/answer.wrapper.handler.ts)，你可以对接大多数的题库进行使用

**类型** : Array\<[`AnswererWrapper`](#AnswererWrapper)\>

**参数** :

| 参数         | 类型                           | 必填 | 说明                                                                                                                                                    |
| ------------ | ------------------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| url          | string                         | 是   | 请求路径，可已解析[特殊占位符](#特殊占位符)                                                                                                             |
| name         | string                         | 是   | 题库名字                                                                                                                                                |
| icon         | string                         | 否   | 题库图标：emoji/短文本（≤8 字符）或 http/https 图片 URL（16px 小图标），缺省或图片加载失败时回退主页 emoji 🏠                                           |
| homepage     | string                         | 否   | 题库网址，仅接受有效的 HTTP/HTTPS 绝对地址；无效地址只显示文本，不提供跳转                                                                              |
| data         | Record\<string, string\>       | 否   | 传递的参数, get 请求将会添加到 url 后面， post 请求会生成请求体 ， 可已解析[特殊占位符](#特殊占位符) ， 或者[自定义字段解析方法](#custom-field-handler) |
| method       | "post" \| "get"                | 否   | 默认 `get` , 请求方法                                                                                                                                   |
| contentType  | "json" \| "text"               | 否   | 默认 `json` , 定义 handler 中的参数类型（已废弃，使用 responseType 替代）                                                                               |
| responseType | "json" \| "text"               | 否   | 默认 `json` , 定义 handler 中的参数类型                                                                                                                 |
| type         | "fetch" \| "GM_xmlhttpRequest" | 否   | 默认 `fetch` , 请求类型, `fetch` 是用浏览器原生 API， `GM_xmlhttpRequest` 使用油猴自带 API , 可进行跨域。                                               |
| headers      | Record\<string, string\>       | 否   | 默认 `{}`                                                                                                                                               |
| handler      | string                         | 是   | 响应解析器，详情请看下面说明                                                                                                                            |
| handler_v2   | string                         | 否   | 响应解析协议 V2，支持 `{ list, extra }`；支持该字段的新版 Core 优先使用，未提供时回退 `handler`，旧版会忽略此字段                                      |
| gui          | string                         | 否   | 题库控件 GUI 地址（HTTP/HTTPS，**必须与 url 同源**，支持[特殊占位符](#特殊占位符)），题库列表显示时自动拉取最新控件，见[题库控件 GUI](#extra-features)  |

`handler` 选项是个字符串 ， 使用 Function(string) 构造方法进行解析生成方法，方法传入的第一个参数是 `请求获取到的文本/数据（使用 contentType 定义的数据）`

- handler 中需要对请求到的数据进行解析，并返回一个数组，二维数组，对象形式 `{ list, extra }`，或者 undefined
  - 对象形式中 `list` 为上述任意合法数组，`extra` 为题库级附加数据（[第三方额外功能 API](#extra-features)）
  - 如果配置需要兼容仅支持数组的旧版 OCS，不要把 `handler` 直接改为对象形式，应保留下方双轨配置中的数组协议，并使用 `handler_v2` 提供对象形式

#### 双轨响应解析：handler 与 handler_v2

为同时兼容旧版脚本和新版只读控件，题库配置可以同时提供两个解析器：

- `handler`：必填的旧版兼容协议。需要兼容旧版时，应始终返回 `[题目, 答案]`、二维数组或 `undefined`。
- `handler_v2`：可选的响应解析协议 V2，可返回 `{ list, extra }`。支持该字段的新版 Core 优先使用它；未提供时回退 `handler`。
- 旧版 Core 不识别 `handler_v2`，会继续使用 `handler`，因此接口新增的 `extra` 不会影响旧版答案解析。
- `handler_v2` 指的是响应解析协议版本，与请求体中的 `v` 字段无关。

```json
{
  "handler": "return (res)=>res.code === 1 ? [res.question,res.answer] : undefined",
  "handler_v2": "return (res)=>res.code === 1 ? ({list:[res.question,res.answer],extra:res.extra}) : undefined"
}
```

> 注意：仅支持数组的旧版 Core 如果直接收到 `{ list, extra }`，会跳过解析并显示 0 个结果。公共题库配置应保持 `handler` 的数组返回约定，不要通过改变原字段的返回类型来新增能力。

- 注意事项：
  - 如果题库需要返回一个多选题的答案，需要将答案用[`特殊符号`](https://github.com/ocsjs/ocsjs/blob/4.0/packages/core/src/core/worker/utils.ts#L59)分隔 ，而不是将答案写成数组。
    - 例子： `return (res)=> res.code === 1 ? [res.question,res.answer.join('#')] : undefined` ， 使用 `join` 方法将数组转换成字符串 。
  - `【重要】`需要将题库配置中 homepage 以及 url 所涉及到的域名，在到脚本头部元信息 `@connect` 中新增域名，否则无法请求到数据。
    - 例子： url 是 https://example.com/search 则需要添加对应的元信息 `@connect example.com`，或者在脚本管理器设置中找到 `@connect 模式：`， 将其设置为宽松模式。 更多详情请查看油猴跨域 API: `https://www.tampermonkey.net/documentation.php#meta:connect`，
  - 如果不想手动配置 @connect 可以安装官方打包的 [【全域名通用版本】](#common-version) ，但是请求时会出现弹窗，可以让用户可以选择允许全部域名进行请求。

---

- 返回一个数组 : `[题目, 答案]`

> 假设接口数据(res)为：

```json
{
  "code": 1,
  "question": "中国梦是什么？",
  "answer": "实现中华民族伟大复兴，本质是国家富强、民族振兴、人民幸福。"
}
```

handler 例子：

```json
{
  "handler": "return (res)=> res.code === 1 ? [res.question,res.answer] : undefined"
}
```

---

- 或者二维数组 : `[[题目1, 答案1], [题目2, 答案2]]` , 注意这里的答案 12，并不是多选题的答案，而是每个题目所对应的答案，因为每个题目搜索时，不同题库返回可以有多个相似的题目。多选题返回格式看上面的注意事项。

> 假设接口数据(res)为：

```json
{
  "code": 1,
  "results": [
    {
      "question": "中国梦是什么？",
      "answer": "实现中华民族伟大复兴，本质是国家富强、民族振兴、人民幸福。"
    }
  ]
}
```

handler 例子：

```json
{
  "handler": "return (res)=> res.code === 1 ? res.results.map(r=>([r.question,r.answer])) : undefined"
}
```

---

- 在搜题结果中增加 `tags` 标识

每条搜题结果的数组第三项是附加数据对象，可在其中的 `tags` 数组添加标识：

```text
[题目, 答案, { tags: [{ text, title, color }] }]
```

| 字段  | 类型   | 必填 | 说明                                                             |
| ----- | ------ | ---- | ---------------------------------------------------------------- |
| text  | string | 是   | 标签显示的简短文本                                               |
| title | string | 否   | 鼠标悬浮时显示的完整说明                                         |
| color | string | 否   | 标签颜色，内置支持 `blue`、`green`、`gray`、`red`、`yellow` |

> 假设接口数据(res)为：

```json
{
  "code": 1,
  "question": "中国梦是什么？",
  "answer": "实现中华民族伟大复兴，本质是国家富强、民族振兴、人民幸福。",
  "tags": [
    {
      "text": "题库匹配",
      "title": "此答案来自题库精确匹配",
      "color": "green"
    }
  ]
}
```

旧版数组 `handler` 例子：

```json
{
  "handler": "return (res)=>res.code === 1 ? [res.question,res.answer,{tags:res.tags}] : undefined"
}
```

使用 `handler_v2` 时，将同样的第三项放入 `list`：

```json
{
  "handler_v2": "return (res)=>res.code === 1 ? ({list:[res.question,res.answer,{tags:res.tags}],extra:res.extra}) : undefined"
}
```

二维数组返回多个结果时，每个结果都可以分别设置第三项 `tags`。此外，第三项设置 `ai: true` 或 `cache: true` 时，OCS 会自动追加 AI 或题库缓存标识，无需在 `tags` 中重复添加。

---

- 如果题库接口搜索不到，需要显示某些信息（需要提醒用户的信息）

> 假设接口数据(res)为：

```json
{
  "code": 0,
  "msg": "搜索不到"
}
```

handler 例子：

```json
{
  "handler": "return (res)=>res.code === 1 ? [res.question,res.answer] : [res.msg, undefined]  "
}
```

---

- 如果题库接口不存在题目的内容，题目可以直接写 undefined ，（OCS 会自动将搜索的题目显示）

> 假设接口数据(res)为：

```json
{
  "code": 1,
  "answer": "实现中华民族伟大复兴，本质是国家富强、民族振兴、人民幸福。"
}
```

handler 例子：

```json
{
  "handler": "return (res)=> res.code === 1 ? [undefined, res.answer] : undefined"
}
```

**简单例子**

> 假设有一个接口 : https://example.com/search?title=1+2,2+3

> 此接口返回 `{code: 1, data: { answers: [3 , 5] , title:'1+2' }, msg:'成功'}`

```ts
// 这段代码是模仿脚本中的调用方式
defaultAnswerWrapperHandler(
    {
        // 题目
        title: '1+2,2+3',
        // 题目选项
        type: 'single',
        // 题目选项
        options: 'A. xxx\nB. xxx\nC. xxx\nD. xxx'
    },
      // 可以有多个题库配置
    [
        {
            url: "https://example.com/search/"// url 也可以进行解析 ${title} , 例如 https://example.com/search/${title}/,
            method: "get",
            contentType: "json",
            data: {
                title: "${title}", // 1+2,2+3,
                abc: "123", // 自定义参数,
            },
            handler: "return (res)=> res.code === 0 ? undefined : [res.data.title, res.data.answers[0]]"  // 取第一个结果
            // 或者多个结果
            // handler: "return (res)=> res.code === 0 ? undefined : res.data.answers.map(a=>([res.data.title, a]))"
        },
    ]
);

```

### 自定义字段解析方法 {#custom-field-handler}

> 4.7.21 版本新增

data 中的数据可以进行自定义解析，原理与 handler 一致，第一个参数是脚本的上下文参数 env: `{title, options, type}`

注意，OCS 只会检测第一层嵌套的字段，如果是对象，并且有 handler 字段，则会进行 `字段解析` ，
如果是字符串，则会进行 [特殊占位符](#特殊占位符) 解析，如果是其他类型，则是按照数据传输。

例子：

```ts
// 这段代码是模仿脚本中的调用方式
defaultAnswerWrapperHandler(
  {
    // 题目
    title: "【单选题】1+2 = ?",
    // 题目选项 目前支持的题目类型有 single,multiple,judgement,completion
    type: "single",
    // 题目选项
    options: "A. 1\nB. 2\nC. 3\nD. 4",
  },
  [
    // 从这里开始这是题库配置
    {
      // ...
      data: {
        // 格式必须按照这样写，需要有 handler 字段
        //例子1： 把 title 进行特殊处理
        question: {
          handler: "return (env)=> env.title.replace('单选题','')",
        },
        // 如果不想转换，可以正常写
        question: "${title}",
        // 例子2 ： 把 options 字段解析成数组，（因为脚本默认传递的 options 参数是一个字符串，每个选项使用 \n 分隔）
        options: {
          handler: "return (env)=> env.options.split('\\n')",
        },
        // 例子3： 把 type 转换成服务器需要的格式
        type: {
          handler: `
              return (env)=>{
                return env.type === 'single' ? 1 : 
                env.type === 'multiple' ? 2 :
                env.type === 'judgement' ? 3 : 
                env.type === 'completion' ? 4 : 0
              }
          `,
        },
      },
      // ...
    },
  ],
);
```

解析后的实际发送数据为：

```json
{
  "title": "【】1+2 = ?",
  "options": ["A. 1", "B. 2", "C. 3", "D. 4"],
  "type": 1
}
```

多层嵌套数据例子：

> 例子 1. 魔改 OCS 成 chatgpt 聊天工具

> 使用 chatgpt 在脚本在线搜题功能中实现上下文存储对话

> handler 里面可以使用 \n 进行代码换行，毕竟是传递到 new Function 的第一个参数里面的

messages 部分的 handler:

```js
return (env) => {
  const messages = JSON.parse(localStorage.getItem("chatgpt-messages") || "[]");
  const content = env.title;
  messages.push({ content, role: "user" });
  localStorage.setItem("chatgpt-messages", JSON.stringify(messages));
  return messages;
};
```

handler 部分:

> 假设响应是 json 格式 ， 并且 res.content 是 chatgpt 的回答， 进行储存对话

```js
return (res) => {
  const messages = JSON.parse(localStorage.getItem("chatgpt-messages") || "[]");
  messages.push({ content: res.content, role: "assistant" });
  localStorage.setItem("chatgpt-messages", JSON.stringify(messages));
  const question = messages[messages.length - 2].content;
  const answer = res.content;
  return [question, answer];
};
```

```json
[
  {
    // ... 这里写 chatgpt 接口参数
    "data": {
      "messages":{
        "handler":"\n    return (env)=>{\n        const messages = JSON.parse(localStorage.getItem(\"chatgpt-messages\") || \"[]\")\n        const content = env.title\n        messages.push({content, role: \"user\"})\n  localStorage.setItem('chatgpt-messages', JSON.stringify(messages));\n        return messages\n    }\n"
      }
    },
    "handler":"'return (res) => {\n  const messages = JSON.parse(localStorage.getItem(\"chatgpt-messages\") || \"[]}\");\n  messages.push({ content: res.content, role: \"assistant\" });\n localStorage.setItem('chatgpt-messages', JSON.stringify(messages));\n  const question = messages[messages.length - 2].content;\n  const answer = res.content;\n  return [question, answer];\n}'"
    ...
  },
];
```

魔改结束，这只是示例，并不代表实际能够运行。

---

### 特殊占位符

- `${xxx}` 是变量占位符，根据脚本调用 `defaultAnswerWrapperHandler` 时提供的上下文替换；未提供的自定义变量替换为空字符串，`title/options/type/images/suggestion_*` 等内置字段会先由默认 handler 补为空字符串或空数组等默认值
  - 可以使用在 `data` 和 `url` 字段中
  - 可以解析
    - `${title}`: 题目标题
    - `${type}`: 题目类型，可能为空
    - `${options}`: 题目选项，可能为空
    - `${images}`: 图片 base64 数组（[图片题参数](#image-question)，仅开启图片题优化且含图片时存在）
    - `${suggestion_title}`: 图片 URL 替换为 `[图片N]` 占位符后的题干（[图片题参数](#image-question)）
    - `${suggestion_options}`: 图片 URL 替换为 `[图片N]` 占位符后的选项（[图片题参数](#image-question)）

### 图片题参数（suggestion_title / options / images） {#image-question}

> 用于图片题/公式题：OCS 开启「图片题优化」（通用-全局设置）后，会自动提取题干与选项中的图片 URL，转换为 base64 并生成占位符文本。**原题 `title` / `options` 不会被覆盖**，新增字段仅在 `data` 中显式引用后才随请求提交。

| 占位符                  | 类型                | 说明                                                                                                                        |
| ----------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `${images}`             | string[]            | base64 图片数组，统一为 `data:image/png;base64,...` 格式；**与 `[图片N]` 占位符编号严格同序**（`images[0]` 对应 `[图片1]`） |
| `${suggestion_title}`   | string              | 题干中图片 URL 替换为 `[图片N]` 占位符后的文本（占位符左右各两个空格，便于题库解析）                                        |
| `${suggestion_options}` | string \| undefined | 选项中图片 URL 同样替换为占位符；**选项无图片时该字段不存在**                                                               |

行为细节：

- **生成时机**：仅当开启图片题优化，且题干/选项中匹配到图片 URL（常见扩展名 + 雨课堂 `ue_i` 无扩展名链接）时才生成这三个字段
- **小图放大**：宽或高小于 14px 的图片会自动放大（部分题库/模型会拒绝过小图片）；转换失败的图片会被跳过
- **选项去重**：`options` 与 `suggestion_options` 均按行去重（保持首次出现顺序）
- **提交方式**：`images` 为 base64 数组，必须 **POST** 随请求体提交，GET 无法承载
- **安全**：旧配置（只引用 `${title}` / `${options}`）不会上传任何新增字段，图片内容不会被意外提交

配置示例（引用图片题参数）：

```jsonc
[
  {
    "name": "某题库",
    "url": "https://api.example.com/search",
    "method": "post",
    "type": "GM_xmlhttpRequest",
    "data": {
      "question": "${suggestion_title}",
      "options": "${suggestion_options}",
      "images": "${images}",
      "type": "${type}",
    },
    "handler": "return (res)=>res.code === 0 ? [res.data.question, res.data.answer] : undefined",
  },
]
```

### 题库控件 GUI（只读展示 + 安全链接） {#extra-features}

> 稳定版仅允许题库在 OCS 中展示只读信息和安全外链。AI 设置统一在个人中心修改，错题反馈通过普通链接进入个人中心处理。
>
> **稳定版不提供** `input/select/request/modal/copy/actions/$context/feedback`，点击控件不会触发题库业务 request。

> 可以使用[题库控件可视化编辑器](/gui-editor)在线编辑 JSON，并分别预览题库配置位和搜索结果位的实际效果。

#### 渲染位置与数据来源 {#extra-features-placements}

| placement       | 位置                                   | 数据来源                                                          |
| --------------- | -------------------------------------- | ----------------------------------------------------------------- |
| `search-result` | 搜索结果中每个题库卡片的控件区         | handler 返回的 `extra.features`，仅在当次搜索结果生成时校验和渲染 |
| `answerer-list` | 通用-全局设置-题库配置窗口的题库列表项 | `AnswererWrapper.gui` 自动拉取或手动刷新                          |

#### GUI 控件接口与安全约束 {#extra-features-gui}

`GET <AnswererWrapper.gui>` 支持 `${title}` 等[特殊占位符](#特殊占位符)，列表位无题目上下文时替换为空字符串。响应必须是 JSON 对象，并包含 `features` 数组：

```jsonc
{
  "features": [
    { "type": "text", "text": "昵称：演示用户" },
    { "type": "text", "text": "AI搜题功能：已开启" },
    { "type": "text", "text": "当前模型：demo-model" },
    { "type": "progress", "value": 120, "max": 200 },
    {
      "type": "button",
      "label": "修改AI设置",
      "variant": "primary",
      "action": { "kind": "link", "url": "https://tk.enncy.cn/user/dashboard" },
    },
  ],
}
```

请求与响应必须满足：

- `gui` 和 `url` 均为绝对 HTTP/HTTPS 地址，且初始 `origin` 相同；不同源时在请求前直接拒绝，不发送请求、不显示控件。
- 最终响应 `finalUrl` 也必须同源；跨源响应直接丢弃。响应后检查不能撤回 GM 已经发生的跨源重定向，不能把该检查理解为完整的数据防泄漏保证。
- GUI 请求不复制搜索 `headers`，只发送固定的 `Accept: application/json`；Authorization、Cookie、token、JWT、session、API key 等字段不会进入 GUI 请求。
- 请求默认超时 15 秒；HTTP 仅接受 2xx；响应按 UTF-8 字节计算最多 1MB，JSON 结构不合法或缺少 features 数组时显示加载错误。
- 初始 disabled 的题库不请求 GUI；启用时加载，停用时清空控件并使 pending 响应失效，手动刷新不能绕过 disabled，旧响应不能恢复控件。
- 合法空数组与加载失败分别展示“暂无只读控件”和具体错误。
- 服务端 GUI 响应应设置 `Cache-Control: private, no-store`，代理和应用日志必须对 token 脱敏。

`AnswererWrapper.homepage` 仅接受有效的 HTTP/HTTPS 绝对地址；无效地址只显示文本，不提供跳转。

#### handler 返回形式 {#extra-features-handler}

```js
return (res) => ({
  list: res.results.map((r) => [r.question, r.answer]),
  // 服务端只生成只读控件与安全链接，不生成业务动作
  extra: res.extra,
});
```

搜索结果位不会生成 `$context`，不会调用 `/gui/action`，也不会处理响应 `actions` 联动。

#### 控件项类型 {#extra-features-items}

所有控件均支持可选 `placement`（仅 `search-result` 或 `answerer-list`）和纯文本 `tooltip`（1–200 字符）。tooltip 统一在根元素复用 `$ui.tooltip`，文本转义后传入，不解析 HTML。

顶层最多 10 项，row 最多读取 10 个子控件，row 与 children 共享 50 个节点总预算。超限、非法字段或非法项会显示警告；嵌套 row/divider 由同一校验器拒绝。控件字段采用逐类型白名单，合法控件混入白名单外字段时也会整条拒绝。

| 类型       | 允许字段                                                                                                                    | 说明                                                                                                   |
| ---------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `text`     | `text`（必填，≤200 字符）、`label`、`color`、`tooltip`、`placement`                                                         | 纯文本展示                                                                                             |
| `progress` | `value`（有限数值）、`max`（默认 100，>0）、`color`、`width`、`tooltip`、`placement`                                        | 只读进度条；width 钳制为 24–160px                                                                      |
| `alert`    | `level`（必填）、`text`（必填，≤500 字符）、`tooltip`、`placement`                                                          | level 为 `success / info / warn / error`                                                               |
| `row`      | `children`、`justify`、`gap`、`tooltip`、`placement`                                                                        | 不允许嵌套 row/divider；justify 为 `flex-start / center / flex-end / space-between`，gap 钳制为 0–24px |
| `divider`  | `text`、`tooltip`、`placement`                                                                                              | 只读分隔线；可选 `text`（≤200 字符）显示在间隔线中间                                                   |
| `button`   | `label`（必填）、`icon`、`color`、`variant`、`size`、`shape`、`disabled`、`href`、`action`、`width`、`tooltip`、`placement` | 仅支持安全链接；`action` 或 `href` 至少提供一项                                                        |

`color` 支持预设枚举 `blue / gray / red / green / orange`，以及 hex、rgb/rgba。非法 CSS 颜色值一律忽略。

**HTML 不被支持**：任何控件带 `html: true` 都会被整条拒绝。未声明 `html` 或显式 `html: false` 时，所有文本均按纯文本渲染。

#### 按钮外观与安全链接 {#extra-features-button}

| 属性       | 类型与默认值                                        | 说明                                                                                                                  |
| ---------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `variant`  | `secondary`（默认）/ `primary` / `outline` / `text` | `primary` 为主色填充；`secondary` 为灰色填充；`outline` 为描边；`text` 为文本样式，hover 显示边框。全部使用 Flat 设计 |
| `size`     | `small`（默认）/ `mini` / `medium` / `large`        | 控制按钮高度、内边距和字号                                                                                            |
| `shape`    | `square`（默认）/ `circle` / `round`                | 分别为长方形（默认圆角 4px）、圆形和全圆角                                                                            |
| `disabled` | boolean，默认 `false`                               | 禁止导航；同时设置 `aria-disabled`、取消 Tab 聚焦并拦截点击                                                           |
| `href`     | HTTP/HTTPS 绝对地址                                 | 原生链接声明；与 action 同时提供时 href 优先                                                                          |
| `width`    | number                                              | 自定义宽度，钳制 24–160px                                                                                             |

安全链接可使用任一声明：

```jsonc
{ "type": "button", "label": "个人中心", "href": "https://example.com/user" }
```

```jsonc
{
  "type": "button",
  "label": "搜题记录",
  "action": {
    "kind": "link",
    "url": "https://example.com/user/question-record",
  },
}
```

`action` 仅允许 `{ kind: 'link', url }` 两个字段。`action.link` 与 `href` 进入同一 URL 校验和原生锚点渲染路径；相对地址、`javascript:`、`data:`、`file:` 和其他非法 URL 均不可点击。所有外链统一使用：

```text
target="_blank"
rel="noopener noreferrer"
```

#### 明确拒绝的协议能力 {#extra-features-rejected}

稳定版在顶层、row、任意响应数据或任何公共 Worker 入口中均拒绝：

- `input`，包括 text、password、checkbox、switcher 和 submit。
- `select`。
- `request`、业务 payload、业务 headers 和 `$context`。
- `modal` 及嵌套 modal。
- `copy`、`feedback` 和其他非 link 动作。
- `html: true`。
- 响应级 `actions` 联动和 `features` 整体替换。

校验器之外不提供可调用的交互执行入口。非法交互控件不会产生可点击 DOM，也不会发起业务 request。

#### AI 设置与错题反馈迁移 {#extra-features-migration}

AI 设置只读显示当前状态，点击“修改AI设置”只打开 `https://tk.enncy.cn/user/dashboard` 的 AI 设置区域。用户在个人中心修改并保存后，OCS 下次自动加载或手动刷新显示最新状态。链接不携带长期 token。

错题反馈使用普通安全链接：

```jsonc
{
  "type": "button",
  "label": "错题反馈",
  "action": {
    "kind": "link",
    "url": "https://tk.enncy.cn/user/question-feedback?record_id=单次搜题记录ID",
  },
}
```

约束如下：

- OCS 只打开携带 `record_id` 的普通链接，不使用 request 动作、不在 URL 中携带 token 或 `$context`。
- 个人中心读取链接中的 `record_id` 后，通过 `POST /question-feedback/report-by-record` 自动提交并弹出结果；未登录时先登录并回跳，完成后清除 URL 中的记录 ID。
- 普通/AI 搜题记录页也可通过同一接口手动反馈；服务端校验记录归属和答案存在性，从搜题历史生成题目、选项和答案快照，同一用户、同一记录重复提交保持幂等。
- 个人中心 `/user/question-feedback` 用于显示反馈、处理状态、回复和详情，待处理记录可撤销，本列表页不直接新建反馈。
- 管理端可将反馈标记为待处理、处理中、已解决或已驳回，并填写处理回复。

服务端已移除 `/gui/action`，个人中心是唯一 AI 设置写入入口。

<div id="全域名通用版本"></div>

## 全域名通用版本 {#common-version}

> 开发人员专用版本，@connect 中自带 \* 全域名通配符，可以跨域请求，但是会弹出提示框，让用户选择是否允许跨域请求。

> 与官方的脚本新版本自动检测同步

- 油叉安装： [https://greasyfork.org/zh-CN/scripts/481438](https://greasyfork.org/zh-CN/scripts/481438)
- 脚本猫脚本站安装： [https://scriptcat.org/zh-CN/script-show-page/1398](https://scriptcat.org/zh-CN/script-show-page/1398)
