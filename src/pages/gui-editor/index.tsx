import React, { useCallback, useEffect, useRef, useState } from 'react';
import Layout from '@theme/Layout';
import PreviewPanel from '../../components/GuiEditor/PreviewPanel';
import type { GuiPlacement } from '../../components/GuiEditor/types';
import {
    DEFAULT_EXAMPLE_ID,
    getGuiExample,
    GUI_EXAMPLES,
    parseGuiText
} from '../../components/GuiEditor/editor-model';
import styles from './styles.module.css';

export default function GuiEditorPage() {
    const [selectedExample, setSelectedExample] = useState(DEFAULT_EXAMPLE_ID);
    const [text, setText] = useState('');
    const [features, setFeatures] = useState<unknown>([]);
    const [placement, setPlacement] = useState<GuiPlacement>('answerer-list');
    const [revision, setRevision] = useState(0);
    const [exampleLoading, setExampleLoading] = useState(true);
    const [exampleError, setExampleError] = useState('');
    const [parseError, setParseError] = useState('');
    const [warnings, setWarnings] = useState<string[]>([]);
    const [copyStatus, setCopyStatus] = useState('');
    const exampleRequestRef = useRef<AbortController | null>(null);

    const loadExample = useCallback(async (id: string) => {
        const example = getGuiExample(id);
        exampleRequestRef.current?.abort();
        const controller = new AbortController();
        exampleRequestRef.current = controller;
        setSelectedExample(example.id);
        setPlacement(example.placement);
        setExampleLoading(true);
        setExampleError('');
        setParseError('');
        try {
            const response = await fetch(example.url, { cache: 'no-store', signal: controller.signal });
            if (!response.ok) throw new Error(`示例加载失败（HTTP ${response.status}）`);
            const parsed = parseGuiText(await response.text());
            if (controller.signal.aborted) return;
            setText(parsed.formatted);
            setFeatures(parsed.features);
            setRevision((value) => value + 1);
        } catch (error) {
            if (controller.signal.aborted) return;
            setExampleError(error instanceof Error ? error.message : String(error));
        } finally {
            if (exampleRequestRef.current === controller) setExampleLoading(false);
        }
    }, []);

    useEffect(() => {
        loadExample(DEFAULT_EXAMPLE_ID);
        return () => exampleRequestRef.current?.abort();
    }, [loadExample]);

    useEffect(() => {
        if (exampleLoading || !text.trim()) {
            setParseError('');
            return;
        }
        const timer = window.setTimeout(() => {
            try {
                const parsed = parseGuiText(text);
                setFeatures(parsed.features);
                setParseError('');
            } catch (error) {
                setParseError(error instanceof Error ? error.message : String(error));
            }
        }, 250);
        return () => window.clearTimeout(timer);
    }, [text, exampleLoading]);

    const renderNow = () => {
        try {
            const parsed = parseGuiText(text);
            setFeatures(parsed.features);
            setParseError('');
            setRevision((value) => value + 1);
        } catch (error) {
            setParseError(error instanceof Error ? error.message : String(error));
        }
    };

    const formatJson = () => {
        try {
            const parsed = parseGuiText(text);
            setText(parsed.formatted);
            setFeatures(parsed.features);
            setParseError('');
            setRevision((value) => value + 1);
        } catch (error) {
            setParseError(error instanceof Error ? error.message : String(error));
        }
    };

    const copyJson = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopyStatus('已复制');
        } catch {
            setCopyStatus('复制失败，请手动选择文本复制');
        }
        window.setTimeout(() => setCopyStatus(''), 1800);
    };

    const currentExample = getGuiExample(selectedExample);
    const displayedError = exampleError || parseError;

    return (
        <Layout title="题库控件可视化编辑器" description="在线编辑并预览 OCS 只读题库控件">
            <main className={styles.page}>
                <header className={styles.header}>
                    <div>
                        <h1>题库控件可视化编辑器</h1>
                        <p>编辑 JSON，使用 OCS 实际校验器和渲染器预览效果。</p>
                    </div>
                    <span className={styles.modeBadge}>JSON 编辑模式</span>
                </header>

                <div className={styles.notice}>
                    示例由 OCS 文档站直接分发，默认自动加载 <code>/examples/gui.json</code>。
                    搜索结果位使用真实 <code>SearchInfosElement</code> 模拟完整题目、题库和答案布局。
                </div>

                <section className={styles.exampleBar} aria-label="示例选择">
                    <label htmlFor="gui-example-select">选择示例</label>
                    <select
                        id="gui-example-select"
                        value={selectedExample}
                        onChange={(event) => loadExample(event.target.value)}
                        disabled={exampleLoading}
                    >
                        {GUI_EXAMPLES.map((example) => (
                            <option key={example.id} value={example.id}>{example.label}</option>
                        ))}
                    </select>
                    <span>{currentExample.description}</span>
                    {exampleLoading ? <strong>正在加载示例…</strong> : null}
                </section>

                <div className={styles.workspace}>
                    <section className={styles.panel} aria-labelledby="json-editor-title">
                        <div className={styles.panelHeader}>
                            <h2 id="json-editor-title">控件 JSON</h2>
                            <div className={styles.actions}>
                                <button type="button" onClick={formatJson} disabled={exampleLoading}>格式化</button>
                                <button type="button" onClick={() => loadExample(selectedExample)} disabled={exampleLoading}>
                                    重置当前示例
                                </button>
                                <button type="button" onClick={copyJson} disabled={exampleLoading || !text}>复制 JSON</button>
                            </div>
                        </div>
                        <label className={styles.editorLabel} htmlFor="gui-json-input">
                            GUI 响应内容（根节点必须包含 features 数组）
                        </label>
                        <textarea
                            id="gui-json-input"
                            className={styles.jsonInput}
                            value={text}
                            onChange={(event) => setText(event.target.value)}
                            placeholder={exampleLoading ? '正在加载默认示例…' : '请输入 GUI JSON'}
                            spellCheck={false}
                            autoCapitalize="off"
                            autoCorrect="off"
                        />
                        <div className={styles.editorFooter}>
                            <button className={styles.primaryAction} type="button" onClick={renderNow} disabled={exampleLoading}>
                                立即渲染
                            </button>
                            <span aria-live="polite">{copyStatus}</span>
                        </div>
                        {displayedError ? <pre className={styles.errorBox} role="alert">{displayedError}</pre> : null}
                    </section>

                    <section className={styles.panel} aria-labelledby="preview-title">
                        <div className={styles.panelHeader}>
                            <h2 id="preview-title">实际渲染预览</h2>
                            <label className={styles.placementControl}>
                                渲染位置
                                <select
                                    value={placement}
                                    onChange={(event) => setPlacement(event.target.value as GuiPlacement)}
                                >
                                    <option value="answerer-list">题库配置位</option>
                                    <option value="search-result">搜索结果位</option>
                                </select>
                            </label>
                        </div>
                        <PreviewPanel
                            features={features}
                            placement={placement}
                            revision={revision}
                            onWarnings={setWarnings}
                        />
                        {warnings.length ? (
                            <div className={styles.warningBox}>
                                <strong>OCS 校验警告</strong>
                                <ul>
                                    {warnings.map((warning, index) => <li key={`${index}-${warning}`}>{warning}</li>)}
                                </ul>
                            </div>
                        ) : null}
                    </section>
                </div>
            </main>
        </Layout>
    );
}
