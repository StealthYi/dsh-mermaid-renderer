export const LOCALE_NS = 'dsh-mermaid-renderer'
export const CHAT_FENCE_SLOT = 'conversation.chat.markdown.fence'
export const CHAT_FENCE_ID = '@stealthyi/dsh-mermaid-renderer'
export const DOCUMENT_SLOT = 'sidebar.right.tab.document'
export const BUILTIN_MARKDOWN_KEY = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/markdown'
export const WORKBENCH_ID = '@stealthyi/dsh-mermaid-renderer/workbench'
export const WORKBENCH_KIND = 'mermaid-workbench'
export const WORKBENCH_TAB_SLOT = 'sidebar.right.pane.tab'
export const MAX_SOURCE_LENGTH = 100_000
export const MAX_DOCUMENT_LENGTH = 2_000_000
export const PLUGIN_STYLE_URL = '@stealthyi/dsh-mermaid-renderer/styles'
export const MERMAID_LANGUAGES = ['mermaid']

export function languageWord(value) {
  const match = /^[A-Za-z0-9_-]+/.exec(String(value ?? '').trim())
  return match?.[0].toLowerCase() ?? ''
}

export function isMermaidLanguage(value) {
  return languageWord(value) === 'mermaid'
}
