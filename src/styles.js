export const PLUGIN_CSS = `
:is(.dshmmd-document,.dshmmd-workbench,.dshmmd-card,.dshmmd-lightbox){
  --dshmmd-ink:#0b1f3a;
  --dshmmd-line:#12304f;
  --dshmmd-blue:#2563eb;
  --dshmmd-blue-strong:#1746a2;
  --dshmmd-blue-soft:#eef5ff;
  --dshmmd-blue-pale:#f7fbff;
  --dshmmd-surface:#fff;
  color:var(--dshmmd-ink);
}
.dshmmd-document{box-sizing:border-box;min-width:0;padding:10px 12px 24px;font:var(--dsw-font-markdown-base,inherit);white-space:normal;overflow-wrap:anywhere;background:var(--dshmmd-surface)}
.dshmmd-markdown{min-width:0;color:var(--dshmmd-ink);font:inherit;line-height:inherit;overflow-wrap:anywhere}
.dshmmd-markdown>:first-child{margin-top:0}
.dshmmd-markdown h1,.dshmmd-markdown h2,.dshmmd-markdown h3,.dshmmd-markdown h4,.dshmmd-markdown h5,.dshmmd-markdown h6{color:var(--dshmmd-ink);font-weight:650;line-height:1.35;scroll-margin-top:16px}
.dshmmd-markdown h1{font:var(--dsw-font-markdown-h1,inherit);margin:1em 0 .65em}
.dshmmd-markdown h2{font:var(--dsw-font-markdown-h2,inherit);margin:1.15em 0 .6em}
.dshmmd-markdown h3{font:var(--dsw-font-markdown-h3,inherit);margin:1.1em 0 .55em}
.dshmmd-markdown h4{font:var(--dsw-font-markdown-h4,inherit);margin:1em 0 .5em}
.dshmmd-markdown h5,.dshmmd-markdown h6{font-size:1em;margin:1em 0 .5em}
.dshmmd-markdown p{margin:.8em 0}
.dshmmd-markdown a{color:var(--dshmmd-blue-strong);text-decoration:none}
.dshmmd-markdown a:hover{text-decoration:underline}
.dshmmd-markdown ul,.dshmmd-markdown ol{padding-inline-start:1.7em;margin:.8em 0}
.dshmmd-markdown li{margin:.25em 0}
.dshmmd-markdown li>p{margin:.35em 0}
.dshmmd-markdown blockquote{margin:1em 0;padding:.15em 1em;border-inline-start:3px solid var(--dshmmd-line);color:var(--dshmmd-ink);background:var(--dshmmd-blue-pale)}
.dshmmd-markdown hr{border:0;border-top:1px solid var(--dshmmd-line);margin:1.5em 0}
.dshmmd-markdown code:not(pre code){font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Consolas,monospace);font-size:.9em;padding:.15em .35em;border:1px solid var(--dshmmd-line);border-radius:var(--dsw-radius-sm,4px);background:var(--dshmmd-blue-soft)}
.dshmmd-markdown img{display:block;max-width:100%;height:auto;border-radius:var(--dsw-radius-md,8px);margin:1em 0;background:var(--dshmmd-surface)}
.dshmmd-table-scroll{max-width:100%;overflow:auto;margin:1em 0;border:1px solid var(--dshmmd-line);border-radius:var(--dsw-radius-md,8px)}
.dshmmd-table-scroll table{border-collapse:collapse;width:max-content;min-width:100%;font-size:.94em}
.dshmmd-table-scroll th,.dshmmd-table-scroll td{padding:.55em .8em;border-bottom:1px solid var(--dshmmd-line);border-inline-end:1px solid var(--dshmmd-line);vertical-align:top}
.dshmmd-table-scroll th{background:var(--dshmmd-blue-soft);font-weight:650}
.dshmmd-table-scroll tr:last-child td{border-bottom:0}
.dshmmd-table-scroll th:last-child,.dshmmd-table-scroll td:last-child{border-inline-end:0}
.dshmmd-task-item{list-style:none}
.dshmmd-task-item input{margin-inline-end:.45em;accent-color:var(--dshmmd-blue)}
.dshmmd-frontmatter{margin:0 0 16px;padding:10px 12px;border:1px solid var(--dshmmd-line);border-radius:var(--dsw-radius-md,8px);background:var(--dshmmd-blue-pale);font:var(--dsw-font-markdown-small,inherit)}
.dshmmd-frontmatter-title{margin:0 0 8px;color:var(--dshmmd-line);font-size:.86em;font-weight:650}
.dshmmd-frontmatter-fields{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:4px 16px;margin:0}
.dshmmd-frontmatter-fields dt{font-family:var(--ds-font-family-code,ui-monospace,monospace);color:var(--dshmmd-line)}
.dshmmd-frontmatter-fields dd{margin:0;white-space:pre-wrap}
.dshmmd-frontmatter-source{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font-family:var(--ds-font-family-code,ui-monospace,monospace)}
.dshmmd-chat{min-width:0}
.dshmmd-chat>.dshmmd-card{margin:0}
.dshmmd-card{box-sizing:border-box;min-width:0;margin:12px 0;border:1px solid var(--dshmmd-line);border-radius:var(--dsw-radius-md,8px);background:var(--dshmmd-surface);overflow:hidden;color:var(--dshmmd-ink);container-type:inline-size}
.dshmmd-card *{box-sizing:border-box}
.dshmmd-toolbar{display:flex;align-items:center;flex-wrap:wrap;gap:4px;min-height:38px;padding:4px 8px 4px 11px;border-bottom:1px solid var(--dshmmd-line);background:var(--dshmmd-blue-pale)}
.dshmmd-title{display:flex;align-items:center;gap:7px;min-width:0;margin-inline-end:auto;color:var(--dshmmd-line);font-size:12px;font-weight:650;line-height:1.2}
.dshmmd-title svg{width:15px;height:15px;color:var(--dshmmd-blue);flex:none}
.dshmmd-actions{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:2px;max-width:100%}
.dshmmd-button{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-width:27px;height:27px;padding:0 6px;border:1px solid var(--dshmmd-line);border-radius:5px;background:var(--dshmmd-surface);color:var(--dshmmd-ink);font:inherit;font-size:11px;cursor:pointer;white-space:nowrap}
.dshmmd-button:hover{background:var(--dshmmd-blue-soft);color:var(--dshmmd-blue-strong)}
.dshmmd-button:focus-visible{outline:2px solid var(--dshmmd-blue);outline-offset:1px}
.dshmmd-button:disabled{opacity:.45;cursor:default;background:var(--dshmmd-surface)}
.dshmmd-button svg{width:14px;height:14px;flex:none}
.dshmmd-zoom-label{min-width:43px;text-align:center;color:var(--dshmmd-line);font-size:10px;font-variant-numeric:tabular-nums}
.dshmmd-notice{padding:4px 11px;border-bottom:1px solid var(--dshmmd-line);background:var(--dshmmd-blue-pale);color:var(--dshmmd-line);font-size:11px;line-height:1.4}
.dshmmd-separator{height:14px;width:1px;margin:0 3px;background:var(--dshmmd-line)}
.dshmmd-stage{position:relative;min-height:112px;max-height:620px;overflow:auto;background:var(--dshmmd-surface);scrollbar-width:thin}
.dshmmd-stage:focus-visible{outline:2px solid var(--dshmmd-blue);outline-offset:-3px}
.dshmmd-pannable{cursor:grab}
.dshmmd-pannable:active{cursor:grabbing;user-select:none}
.dshmmd-canvas{display:flex;justify-content:center;align-items:flex-start;box-sizing:border-box;width:max-content;min-width:100%;padding:16px}
.dshmmd-svg-host{min-width:0;flex:none;line-height:0}
.dshmmd-svg-host svg{display:block;width:100%;height:100%;max-width:none}
.dshmmd-state{display:flex;align-items:center;justify-content:center;gap:8px;min-height:80px;padding:18px;color:var(--dshmmd-line);font-size:12px;text-align:center}
.dshmmd-spinner{width:14px;height:14px;border:2px solid var(--dshmmd-blue-soft);border-top-color:var(--dshmmd-blue);border-radius:50%;animation:dshmmd-spin .8s linear infinite}
@keyframes dshmmd-spin{to{transform:rotate(360deg)}}
.dshmmd-source{margin:0;max-height:420px;padding:14px 16px;overflow:auto;background:var(--dshmmd-blue-pale);color:var(--dshmmd-ink);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Consolas,monospace);font-size:var(--dsh-code-font-size,12px);line-height:1.55;white-space:pre;tab-size:2}
.dshmmd-source-wrap{white-space:pre-wrap;overflow-wrap:anywhere}
.dshmmd-error{padding:12px 14px;border-bottom:1px solid var(--dshmmd-line);background:var(--dshmmd-surface);color:var(--dshmmd-ink);font-size:12px;line-height:1.5}
.dshmmd-error-title{display:flex;align-items:center;gap:6px;color:var(--dsw-alias-state-error-primary,#dc2626);font-weight:650}
.dshmmd-error-detail{margin:6px 0 0;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--dshmmd-line);font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:11px}
.dshmmd-error-hint{margin:5px 0 0;color:var(--dshmmd-line)}
.dshmmd-error .dshmmd-button{margin-top:8px}
.dshmmd-code{margin:1em 0;border:1px solid var(--dshmmd-line);border-radius:var(--dsw-radius-md,8px);overflow:hidden;background:var(--dshmmd-surface)}
.dshmmd-code .dshmmd-toolbar{min-height:34px}
.dshmmd-code-language{font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:11px;color:var(--dshmmd-line)}
.dshmmd-image-unavailable{display:inline-block;padding:4px 7px;border:1px dashed var(--dshmmd-line);border-radius:var(--dsw-radius-sm,4px);background:var(--dshmmd-blue-pale);color:var(--dshmmd-line);font-size:.9em}
.dshmmd-file-link{padding:0;border:0;background:transparent;color:var(--dshmmd-blue-strong);font:inherit;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px;cursor:pointer}
.dshmmd-file-link:hover{text-decoration-style:solid}
.dshmmd-markdown a[role="link"]{cursor:pointer}
.dshmmd-file-link:focus-visible{outline:2px solid var(--dshmmd-blue);outline-offset:2px;border-radius:2px}
.dshmmd-document-notice{margin:0 0 12px;padding:8px 10px;border:1px solid var(--dshmmd-line);border-radius:var(--dsw-radius-sm,6px);background:var(--dshmmd-blue-pale);color:var(--dshmmd-line);font-size:12px}
.dshmmd-lightbox{position:fixed;inset:16px;z-index:1000;box-sizing:border-box;display:flex;flex-direction:column;min-width:0;padding:12px;border:1px solid var(--dshmmd-line);border-radius:var(--dsw-radius-md,8px);background:var(--dshmmd-blue-pale);font:var(--dsw-font,inherit);overflow:hidden}
.dshmmd-lightbox-header{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:4px 4px 10px;border-bottom:1px solid var(--dshmmd-line)}
.dshmmd-lightbox .dshmmd-stage{flex:1;min-height:0;max-height:none;margin-top:10px;border:1px solid var(--dshmmd-line)}
.dshmmd-workbench{box-sizing:border-box;min-width:0;min-height:100%;padding:14px;font:var(--dsw-font,inherit);background:var(--dshmmd-blue-pale);container-type:inline-size;container-name:dshmmd-workbench}
.dshmmd-workbench *{box-sizing:border-box}
.dshmmd-workbench-header h2{margin:0;font-size:17px;line-height:1.4;font-weight:650;color:var(--dshmmd-ink)}
.dshmmd-workbench-header p{margin:5px 0 0;color:var(--dshmmd-line);font-size:12px;line-height:1.5}
.dshmmd-workbench-toolbar{display:flex;align-items:center;flex-wrap:wrap;gap:5px;margin:13px 0 12px}
.dshmmd-workbench-toolbar>label{color:var(--dshmmd-line);font-size:11px}
.dshmmd-select{max-width:100%;height:29px;padding:3px 7px;border:1px solid var(--dshmmd-line);border-radius:var(--dsw-radius-sm,5px);background:var(--dshmmd-surface);color:var(--dshmmd-ink);font:inherit;font-size:11px}
.dshmmd-select:focus-visible{outline:2px solid var(--dshmmd-blue);outline-offset:1px}
.dshmmd-workbench-body{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;align-items:start}
.dshmmd-editor-panel,.dshmmd-preview-panel{min-width:0}
.dshmmd-section-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 8px;color:var(--dshmmd-line);font-size:11px;line-height:1.4}
.dshmmd-section-heading label,.dshmmd-section-heading h3{margin:0;color:var(--dshmmd-ink);font-size:12px;font-weight:650}
.dshmmd-source-editor{display:block;width:100%;min-height:240px;height:30vh;max-height:560px;resize:vertical;padding:12px;border:1px solid var(--dshmmd-line);border-radius:var(--dsw-radius-md,8px);background:var(--dshmmd-surface);color:var(--dshmmd-ink);font-family:var(--ds-font-family-code,ui-monospace,Consolas,monospace);font-size:var(--dsh-code-font-size,12px);line-height:1.55;tab-size:2;white-space:pre;overflow:auto}
.dshmmd-source-editor:focus-visible{outline:2px solid var(--dshmmd-blue);outline-offset:-2px}
.dshmmd-editor-footer{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-top:7px;color:var(--dshmmd-line);font-size:10px}
.dshmmd-workbench-status{padding:7px 9px;margin:0 0 12px;border:1px solid var(--dshmmd-line);border-radius:var(--dsw-radius-sm,6px);background:var(--dshmmd-surface);color:var(--dshmmd-line);font-size:11px;line-height:1.5;overflow-wrap:anywhere}
.dshmmd-workbench-privacy{display:flex;align-items:flex-start;gap:6px;margin:16px 0 0;color:var(--dshmmd-line);font-size:10px;line-height:1.5}
.dshmmd-workbench-privacy svg{width:13px;height:13px;flex:none;color:var(--dshmmd-blue)}
.dshmmd-self-test{margin:0 0 14px;padding:10px 12px;border:1px solid var(--dshmmd-line);border-radius:var(--dsw-radius-md,8px);background:var(--dshmmd-surface)}
.dshmmd-self-test ul{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;margin:8px 0 0;padding:0;list-style:none}
.dshmmd-self-test li{display:flex;align-items:flex-start;gap:7px;min-width:0;font-size:11px;line-height:1.5;color:var(--dshmmd-ink)}
.dshmmd-self-test li>svg{width:14px;height:14px;flex:none;color:var(--dshmmd-line)}
.dshmmd-self-test li[data-test-status="passed"]>svg{color:#15803d}
.dshmmd-self-test li[data-test-status="failed"]>svg{color:#dc2626}
.dshmmd-self-test-detail{min-width:0;color:var(--dshmmd-line);overflow-wrap:anywhere}
@container dshmmd-workbench(min-width:500px){.dshmmd-self-test ul{grid-template-columns:repeat(2,minmax(0,1fr))}}
@container dshmmd-workbench(min-width:700px){.dshmmd-workbench-body{grid-template-columns:minmax(0,1fr) minmax(0,1.2fr)}.dshmmd-source-editor{height:430px}}
@media(max-width:520px){.dshmmd-button-text{display:none}.dshmmd-toolbar{padding-inline-start:8px}.dshmmd-stage{padding:10px}.dshmmd-document{padding-inline:8px}.dshmmd-zoom-label{display:none}}
@container(max-width:400px){.dshmmd-button-text{display:none}.dshmmd-zoom-label{display:none}.dshmmd-separator{display:none}}
@media(prefers-reduced-motion:reduce){.dshmmd-spinner{animation:none}}
`
