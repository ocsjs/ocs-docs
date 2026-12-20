import type { GuiPlacement } from './types';

export interface GuiExample {
    id: string;
    label: string;
    description: string;
    url: string;
    placement: GuiPlacement;
}

export const DEFAULT_EXAMPLE_ID = 'full-coverage';
export const GUI_EXAMPLES: GuiExample[] = [
    {
        id: DEFAULT_EXAMPLE_ID,
        label: '全覆盖测试示例（gui.json）',
        description: '包含全部只读控件、按钮属性、row 布局和 placement 示例',
        url: '/examples/gui.json',
        placement: 'answerer-list'
    },
    {
        id: 'search-result',
        label: '搜索结果位置示例（search-result.json）',
        description: '简单题库信息和错题反馈按钮，使用真实搜索结果元素预览',
        url: '/examples/search-result.json',
        placement: 'search-result'
    },
    {
        id: 'search-result-row',
        label: '搜索结果位单行横向示例（search-result-row.json）',
        description: '单行横向展示题库信息、服务状态和错题反馈按钮',
        url: '/examples/search-result-row.json',
        placement: 'search-result'
    }
];

export function getGuiExample(id: string): GuiExample {
    return GUI_EXAMPLES.find((example) => example.id === id) ?? GUI_EXAMPLES[0];
}

export interface ParsedGuiDocument {
    features: unknown;
    formatted: string;
}

/** 编辑器只解析数据，不执行 JSON 中的任何字符串或脚本。 */
export function parseGuiText(text: string): ParsedGuiDocument {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        throw new Error('根节点必须是包含 features 数组的 JSON 对象');
    }
    const features = (parsed as { features?: unknown }).features;
    if (!Array.isArray(features)) {
        throw new Error('根节点必须包含 features 数组');
    }
    return { features, formatted: JSON.stringify(parsed, null, 2) };
}

/**
 * 后续布局编辑系统的协议适配边界。
 * 可视化行编辑和拖拽只修改文档树，最终仍通过 OCS 校验器渲染。
 */
export interface GuiEditorNode {
    id: string;
    type: 'text' | 'progress' | 'alert' | 'button' | 'divider' | 'row';
    props: Record<string, unknown>;
    children?: GuiEditorNode[];
}

export interface GuiEditorDocument {
    roots: GuiEditorNode[];
}
