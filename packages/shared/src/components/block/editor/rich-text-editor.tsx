import EditorInner from '@house-of-wizard/shared/components/block/editor/editor-inner'
import EditorToolbar from '@house-of-wizard/shared/components/block/editor/editor-toolbar'
import { getExtension, Provider } from '@house-of-wizard/shared/lib/editor-system'
import { shadcnTheme } from '@house-of-wizard/shared/lib/editor-theme'
import { cn } from '@house-of-wizard/shared/lib/utils'
import { useMemo } from 'react'

interface RichTextEditorProps {
  initialHtml?: string
  onChange?: (html: string) => void
  editorKey?: string | number
  hasError?: boolean
  className?: string
  placeholder?: string
}

export default function RichTextEditor({
  initialHtml,
  onChange,
  editorKey,
  hasError,
  className,
  placeholder,
}: RichTextEditorProps) {
  const extensions = useMemo(() => getExtension({ placeholder }), [placeholder])

  return (
    <div
      dir="ltr"
      className={cn(
        'bg-background overflow-hidden rounded-lg border transition-colors',
        'focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/15',
        hasError && 'border-destructive',
        className
      )}
    >
      <Provider key={editorKey} extensions={extensions} config={{ theme: shadcnTheme }}>
        <EditorToolbar />
        <EditorInner initialHtml={initialHtml} onChange={onChange} />
      </Provider>
    </div>
  )
}
