import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { GuiPlacement, PreviewStatus } from './types';

interface PreviewPanelProps {
    features: unknown;
    placement: GuiPlacement;
    revision: number;
    onWarnings: (warnings: string[]) => void;
}

const CHANNEL = 'ocs-gui-editor';

const statusText: Record<PreviewStatus, string> = {
    loading: '正在加载 OCS 预览资源…',
    ready: '预览资源已就绪',
    rendering: '正在渲染…',
    success: '已使用 OCS 实际算法渲染',
    error: '预览加载失败'
};

export default function PreviewPanel({ features, placement, revision, onWarnings }: PreviewPanelProps) {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const readyRef = useRef(false);
    const requestIdRef = useRef(0);
    const latestRef = useRef({ features, placement, revision });
    const warningsRef = useRef(onWarnings);
    const [frameKey, setFrameKey] = useState(0);
    const [status, setStatus] = useState<PreviewStatus>('loading');
    const [error, setError] = useState('');
    const [frameHeight, setFrameHeight] = useState(360);

    latestRef.current = { features, placement, revision };
    warningsRef.current = onWarnings;

    const renderLatest = useCallback(() => {
        const frame = iframeRef.current;
        if (!readyRef.current || !frame?.contentWindow) return;
        const id = ++requestIdRef.current;
        const latest = latestRef.current;
        setStatus('rendering');
        frame.contentWindow.postMessage(
            {
                channel: CHANNEL,
                type: 'render',
                id,
                placement: latest.placement,
                features: latest.features
            },
            '*'
        );
    }, []);

    useEffect(() => {
        readyRef.current = false;
        setStatus('loading');
        setError('');
        setFrameHeight(360);
        warningsRef.current([]);
        const timer = window.setTimeout(() => {
            if (!readyRef.current) {
                setStatus('error');
                setError('OCS 预览资源加载超时，请检查网络后重试。');
            }
        }, 16000);

        const onMessage = (event: MessageEvent) => {
            if (event.source !== iframeRef.current?.contentWindow || event.origin !== window.location.origin) return;
            const message = event.data;
            if (!message || message.channel !== CHANNEL) return;
            if (message.type === 'resize') {
                const height = Number(message.height);
                if (Number.isFinite(height) && height > 0) setFrameHeight(Math.max(320, Math.ceil(height)));
                return;
            }
            if (message.type === 'ready') {
                readyRef.current = true;
                window.clearTimeout(timer);
                setStatus('ready');
                renderLatest();
                return;
            }
            if (message.id !== undefined && message.id !== requestIdRef.current) return;
            if (message.type === 'rendered') {
                setStatus('success');
                setError('');
                warningsRef.current(Array.isArray(message.warnings) ? message.warnings.map(String) : []);
                return;
            }
            if (message.type === 'error') {
                setStatus('error');
                setError(String(message.message || '预览渲染失败'));
            }
        };

        window.addEventListener('message', onMessage);
        return () => {
            readyRef.current = false;
            requestIdRef.current++;
            window.clearTimeout(timer);
            window.removeEventListener('message', onMessage);
        };
    }, [frameKey, renderLatest]);

    useEffect(() => {
        renderLatest();
    }, [features, placement, revision, renderLatest]);

    return (
        <section aria-label="题库控件预览">
            <div aria-live="polite" role="status">
                {statusText[status]}
            </div>
            {error ? (
                <div role="alert">
                    <p>{error}</p>
                    <button type="button" onClick={() => setFrameKey((key) => key + 1)}>
                        重新加载预览
                    </button>
                </div>
            ) : null}
            <iframe
                key={frameKey}
                ref={iframeRef}
                title="OCS 题库控件实际渲染预览"
                src="/gui-editor-preview.html"
                onLoad={() => {
                    iframeRef.current?.contentWindow?.postMessage({ channel: CHANNEL, type: 'init' }, '*');
                }}
                sandbox="allow-scripts allow-same-origin allow-popups"
                scrolling="no"
                style={{ width: '100%', height: frameHeight, minHeight: 320, border: 0, overflow: 'hidden' }}
            />
        </section>
    );
}
