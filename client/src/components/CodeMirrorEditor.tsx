import { useRef, useEffect, useMemo } from 'react';
import { EditorView, basicSetup } from 'codemirror';
import { EditorState } from '@codemirror/state';
import { oneDark } from '@codemirror/theme-one-dark';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { json } from '@codemirror/lang-json';
import { markdown } from '@codemirror/lang-markdown';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { sql } from '@codemirror/lang-sql';
import { yaml } from '@codemirror/lang-yaml';

const languageMap: Record<string, () => import('@codemirror/language').LanguageSupport> = {
  javascript: () => javascript(),
  typescript: () => javascript({ typescript: true }),
  jsx: () => javascript({ jsx: true }),
  tsx: () => javascript({ jsx: true, typescript: true }),
  python: () => python(),
  json: () => json(),
  markdown: () => markdown(),
  html: () => html(),
  css: () => css(),
  sql: () => sql(),
  yaml: () => yaml(),
};

interface CodeMirrorEditorProps {
  value: string;
  language?: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
}

export default function CodeMirrorEditor({ value, language = 'plaintext', onChange, readOnly = false }: CodeMirrorEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);

  const extensions = useMemo(() => {
    const ext: any[] = [basicSetup];
    const theme = localStorage.getItem('quiver_theme');
    if (theme === 'dark') {
      ext.push(oneDark);
    }
    const langFn = languageMap[language];
    if (langFn) {
      ext.push(langFn());
    }
    if (readOnly) {
      ext.push(EditorView.editable.of(false));
    }
    return ext;
  }, [language, readOnly]);

  useEffect(() => {
    if (!editorRef.current) return;

    if (viewRef.current) {
      viewRef.current.destroy();
    }

    const state = EditorState.create({
      doc: value,
      extensions: [
        ...extensions,
        onChange ? EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChange(update.state.doc.toString());
          }
        }) : [],
      ],
    });

    viewRef.current = new EditorView({
      state,
      parent: editorRef.current,
    });

    return () => {
      if (viewRef.current) {
        viewRef.current.destroy();
        viewRef.current = null;
      }
    };
  }, [value, extensions, onChange]);

  return <div ref={editorRef} className="h-full overflow-auto" />;
}
