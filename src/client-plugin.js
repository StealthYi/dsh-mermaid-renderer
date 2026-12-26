import React from 'react'
import zh from '../locale/zh.json' with { type: 'json' }
import en from '../locale/en.json' with { type: 'json' }
import {
  BUILTIN_MARKDOWN_KEY, CHAT_FENCE_ID, CHAT_FENCE_SLOT, DOCUMENT_SLOT,
  LOCALE_NS, MERMAID_LANGUAGES, WORKBENCH_ID, WORKBENCH_KIND, WORKBENCH_TAB_SLOT,
} from './constants.js'
import { MermaidFence } from './diagram.js'
import { createDocumentMarkdownWrapper } from './markdown.js'
import { createMermaidEngine } from './renderer.js'
import { flattenDictionary } from './utils.js'
import { MermaidGuideIcon, MermaidWorkbench, MermaidWorkbenchTitle } from './workbench.js'

export function createClientPlugin(ReactRuntime = React) {
  const h = ReactRuntime.createElement
  return {
    inject: ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs'],
    apply(ctx) {
      ctx.effect(() => ctx.locale.register(LOCALE_NS, {
        zh: flattenDictionary(zh),
        en: flattenDictionary(en),
      }), 'mermaid: dictionaries')
      const t = ctx.locale.bind(LOCALE_NS)
      const engine = createMermaidEngine({ windowScope: window })
      ctx.effect(() => () => engine.dispose(), 'mermaid: rendering queue and cache')

      function Fence(props) {
        return h(MermaidFence, { ...props, t, engine })
      }
      const MarkdownBody = createDocumentMarkdownWrapper({
        ctx, engine, t,
        openBrowser(url) {
          if (ctx.sidebarRight?.openTab) ctx.sidebarRight.openTab('browser', { params: { url } })
          else if (!window.open(url, '_blank', 'noopener,noreferrer')) throw new Error('External browser could not be opened')
        },
      })

      for (const language of MERMAID_LANGUAGES) {
        const id = `${CHAT_FENCE_ID}/${language}`
        ctx.effect(() => ctx.slots.inject(CHAT_FENCE_SLOT, () => ctx.slots.register({
          name: CHAT_FENCE_SLOT,
          id,
          key: language,
          order: 100,
          locale: LOCALE_NS,
        }, Fence)), `mermaid: conversation ${language} fence`)
      }

      // Keep the original Markdown menu and render Mermaid inline inside the
      // native Markdown selection itself.
      ctx.effect(() => ctx.slots.inject(DOCUMENT_SLOT, () => ctx.slots.register({
        name: DOCUMENT_SLOT,
        key: BUILTIN_MARKDOWN_KEY,
        priority: -1,
        locale: 'documentMarkdown',
      }, MarkdownBody)), 'mermaid: inline rendering inside Markdown')

      ctx.effect(() => ctx.sidebarRightTabs.register({
        id: WORKBENCH_ID,
        kind: WORKBENCH_KIND,
        title: () => t('workbench.title'),
        keepMounted: true,
        guide: [{
          id: 'mermaid', order: 45,
          title: () => t('workbench.title'),
          description: () => t('workbench.description'),
          icon: MermaidGuideIcon,
        }],
      }), 'mermaid: workbench tab type')

      function WorkbenchBody(props) {
        const tabInfo = props.useTabInfo?.()
        const draftScope = tabInfo?.panel?.id ?? 'default'
        return h(MermaidWorkbench, {
          key: `${props.sessionId}:${draftScope}`,
          engine, useDocumentPortal: props.useDocumentPortal,
          sessionId: props.sessionId, draftScope, visible: tabInfo?.tab?.visible ?? true, t,
        })
      }
      function WorkbenchTitle(props) {
        return h(MermaidWorkbenchTitle, { t: props.t })
      }
      ctx.effect(() => ctx.slots.inject(WORKBENCH_TAB_SLOT, () => ctx.slots.register({
        name: WORKBENCH_TAB_SLOT, key: WORKBENCH_ID, locale: LOCALE_NS,
      }, WorkbenchBody)), 'mermaid: workbench body')
      ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
        name: 'sidebar.right.pane.tab.title', key: WORKBENCH_ID, locale: LOCALE_NS,
      }, WorkbenchTitle)), 'mermaid: workbench title')
    },
  }
}
