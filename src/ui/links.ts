import { syntaxTree } from '@codemirror/language';
import { RangeSetBuilder, type Extension } from '@codemirror/state';
import { Decoration, EditorView, ViewPlugin, WidgetType, type DecorationSet, type ViewUpdate } from '@codemirror/view';
import { editorInfoField, editorLivePreviewField, getLinkpath, type MarkdownPostProcessor } from 'obsidian';
import { choiceKey, type IconCatalog } from '../icons/IconCatalog';
import type { IconChoice } from '../icons/types';

const LINK_ICON_CLASS = 'icon-atlas-link';

/** What the link decorations need to know; the plugin answers. */
export interface LinkSources {
  /** False while icons in links are switched off. */
  enabled(): boolean;
  /** The icon of the file a link leads to, when the link resolves and the file has one. */
  ofLink(linkpath: string, sourcePath: string): IconChoice | null;
  /** Grows whenever an icon or a setting changes, so decorations know they are stale. */
  revision(): number;
}

function linkIcon(catalog: IconCatalog, choice: IconChoice): HTMLElement | null {
  const icon = catalog.render(choice, false);
  icon?.addClass(LINK_ICON_CLASS);
  return icon;
}

/** A rendered link remembers the note it stands in, which is what its target is resolved against. */
const SOURCE_ATTRIBUTE = 'data-icon-atlas-source';
const RENDERED_LINK_SELECTOR = `a.internal-link[${SOURCE_ATTRIBUTE}]`;

function decorateRenderedLink(catalog: IconCatalog, sources: LinkSources, link: HTMLElement): void {
  const href = link.dataset.href;
  const sourcePath = link.getAttribute(SOURCE_ATTRIBUTE) ?? '';
  const choice = sources.enabled() && href !== undefined ? sources.ofLink(getLinkpath(href), sourcePath) : null;
  const key = choice ? choiceKey(choice) : undefined;
  const present = link.querySelector<HTMLElement>(`:scope > .${LINK_ICON_CLASS}`);
  if (present?.dataset.key === key) return;
  present?.remove();
  const icon = choice ? linkIcon(catalog, choice) : null;
  if (!icon) return;
  icon.dataset.key = key;
  link.prepend(icon);
}

/**
 * Puts the icon of the linked file in front of each internal link of rendered Markdown:
 * the reading view, and the embeds, callouts and tables of the editor.
 */
export function linkPostProcessor(catalog: IconCatalog, sources: LinkSources): MarkdownPostProcessor {
  return (element, context) => {
    element.querySelectorAll<HTMLElement>('a.internal-link').forEach((link) => {
      link.setAttribute(SOURCE_ATTRIBUTE, context.sourcePath);
      decorateRenderedLink(catalog, sources, link);
    });
  };
}

/** Brings the icons of the rendered links under `root` up to date. */
export function refreshRenderedLinks(catalog: IconCatalog, sources: LinkSources, root: ParentNode): void {
  root.querySelectorAll<HTMLElement>(RENDERED_LINK_SELECTOR).forEach((link) => decorateRenderedLink(catalog, sources, link));
}

/** Takes the icons of the rendered links under `root` away. */
export function clearRenderedLinks(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>(RENDERED_LINK_SELECTOR).forEach((link) => {
    link.querySelector(`:scope > .${LINK_ICON_CLASS}`)?.remove();
    link.removeAttribute(SOURCE_ATTRIBUTE);
  });
}

class LinkIconWidget extends WidgetType {
  constructor(
    private readonly catalog: IconCatalog,
    private readonly choice: IconChoice,
  ) {
    super();
  }

  eq(other: LinkIconWidget): boolean {
    return choiceKey(other.choice) === choiceKey(this.choice);
  }

  toDOM(): HTMLElement {
    // An icon that can no longer be drawn leaves an empty place holder.
    return linkIcon(this.catalog, this.choice) ?? createSpan();
  }

  ignoreEvent(): boolean {
    return false;
  }
}

/** The syntax tree names the parts of `[[target|alias]]` with these words. */
const LINK_START = 'formatting-link-start';
const LINK_TARGET = 'hmd-internal-link';
const LINK_ALIAS = 'link-alias';

/**
 * Puts the icon of the linked file in front of each internal link of the editor in
 * live preview. Only the part of the note that is on screen is read, and only when it
 * changes, so typing stays as fast as without the plugin.
 */
export function linkExtension(catalog: IconCatalog, sources: LinkSources): Extension {
  const build = (view: EditorView): DecorationSet => {
    const builder = new RangeSetBuilder<Decoration>();
    if (!sources.enabled() || !view.state.field(editorLivePreviewField)) return builder.finish();
    const sourcePath = view.state.field(editorInfoField).file?.path ?? '';

    for (const { from, to } of view.visibleRanges) {
      let start: number | null = null;
      syntaxTree(view.state).iterate({
        from,
        to,
        enter: (node) => {
          const name = node.name;
          if (name.includes(LINK_START)) {
            start = node.from;
          } else if (start !== null && name.includes(LINK_TARGET) && !name.includes(LINK_ALIAS)) {
            const choice = sources.ofLink(getLinkpath(view.state.doc.sliceString(node.from, node.to)), sourcePath);
            if (choice) builder.add(start, start, Decoration.widget({ widget: new LinkIconWidget(catalog, choice), side: -1 }));
            start = null;
          }
        },
      });
    }
    return builder.finish();
  };

  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      private revision = sources.revision();

      constructor(view: EditorView) {
        this.decorations = build(view);
      }

      update(update: ViewUpdate): void {
        const stale = this.revision !== sources.revision();
        const modeChanged = update.startState.field(editorLivePreviewField) !== update.state.field(editorLivePreviewField);
        const parsedFurther = syntaxTree(update.startState) !== syntaxTree(update.state);
        if (stale || modeChanged || parsedFurther || update.docChanged || update.viewportChanged) {
          this.revision = sources.revision();
          this.decorations = build(update.view);
        }
      }
    },
    { decorations: (plugin) => plugin.decorations },
  );
}
