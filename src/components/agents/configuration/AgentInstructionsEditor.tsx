import { useEffect, useRef } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import { htmlToMarkdown, markdownToHtml } from "../../../lib/markdown";
import { PROMPT_PLACEHOLDER } from "../../../lib/mockAgents";
import { VariableHighlight } from "./variableHighlight";

type Props = {
  value: string;
  onChange: (markdown: string) => void;
  titleCaps: string;
};

export function AgentInstructionsEditor({ value, onChange, titleCaps }: Props) {
  const bootstrapped = useRef(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Underline,
      VariableHighlight,
      Placeholder.configure({
        placeholder: PROMPT_PLACEHOLDER,
      }),
    ],
    content: markdownToHtml(value || PROMPT_PLACEHOLDER),
    editorProps: {
      attributes: {
        class: "agent-prose-editor",
        spellcheck: "true",
      },
    },
    onUpdate: ({ editor: ed }) => {
      onChange(htmlToMarkdown(ed.getHTML()));
    },
  });

  useEffect(() => {
    if (!editor || bootstrapped.current) return;
    bootstrapped.current = true;
    editor.commands.setContent(markdownToHtml(value || ""));
  }, [editor, value]);

  if (!editor) return null;

  return (
    <section className="agent-doc-block agent-doc-block--instructions">
      <p className="agent-doc-kicker">Instructions</p>
      <h2 className="agent-doc-title">{titleCaps}</h2>
      <p className="mb-3 text-sm font-medium text-[#374151]">Persona</p>

      <div className="agent-prose-shell">
        <div className="agent-editor-toolbar" role="toolbar" aria-label="Formatting">
          <ToolbarButton
            label="Bold"
            active={editor.isActive("bold")}
            onClick={() => editor.chain().focus().toggleBold().run()}
          />
          <ToolbarButton
            label="Italic"
            active={editor.isActive("italic")}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          />
          <ToolbarButton
            label="Underline"
            active={editor.isActive("underline")}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
          />
          <span className="agent-editor-toolbar-divider" />
          <ToolbarButton
            label="H2"
            active={editor.isActive("heading", { level: 2 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          />
          <ToolbarButton
            label="H3"
            active={editor.isActive("heading", { level: 3 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          />
          <span className="agent-editor-toolbar-divider" />
          <ToolbarButton
            label="Bullet list"
            active={editor.isActive("bulletList")}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          />
          <ToolbarButton
            label="Numbered list"
            active={editor.isActive("orderedList")}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          />
          <span className="agent-editor-toolbar-divider" />
          <ToolbarButton
            label="Undo"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
          />
          <ToolbarButton
            label="Redo"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
          />
        </div>
        <EditorContent editor={editor} />
      </div>
      <p className="mt-2 text-right text-xs text-[#9ca3af]">
        {value.length} characters · stored as Markdown
      </p>
    </section>
  );
}

function ToolbarButton({
  label,
  active,
  disabled,
  onClick,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`agent-editor-tool${active ? " agent-editor-tool--active" : ""}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
    >
      {label}
    </button>
  );
}