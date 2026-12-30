"use client";

import {
  Article,
  ArticleStatus,
  ArticleBasicInfo,
  ArticleDto,
  ArticleBasicInfoSchema,
  Content,
} from "@pc-builder/shared/article";
import { Name as ProductName, Label as ProductLabel } from "@pc-builder/shared/part/product";
import { useForm } from "@tanstack/react-form";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { useLeaveWarning } from "@/hooks/useLeaveWarning";
import { AutoGrowingTextArea } from "@/ui/Input";
import { GenericItemTreeStore } from "@/utils/tree";

import { useAutosave } from "../../hooks/useAutosave";
import {
  ArticleTreeItemData,
  mapContentToTreeNodes,
  mapTreeNodesToContent,
} from "../../utils/articleTreeMapper";
import { clearLocalDraft, loadLocalDraft, storeLocalDraft } from "../../utils/localDraft";
import { ChoiceGroup, CoverInput, EmojiInput, SubmitBar, TagInput, TopicInput } from "../form/";
import { ContentListInput } from "../input";
import { RestoreBar } from "./RestoreBar";

const extractArticleBasicInfo = (article: Article) => {
  const info: ArticleBasicInfo = {
    title: article.title ?? "",
    standfirst: article.standfirst ?? "",
    cover: article.cover,
    icon: article.icon,
    topic: article.topic ?? [],
    part: article.part ?? [],
    tag: article.tag ?? [],
  };

  return info;
};

interface EditableArticleProps {
  article: Article;
  isNew?: boolean;
  onSubmit: (payload: ArticleDto) => Promise<void>;
  /** @returns Whether it is deleted: the user can still say no. */
  onDelete?: () => Promise<boolean>;
  isSaving: boolean;
}

const PRODUCT_OPTIONS = Object.values(ProductName).map((value) => ({
  label: ProductLabel[value],
  value,
}));

/** What is in the editor. */
type Written = { info: ArticleBasicInfo; content: Content[] };

const toText = ({ info, content }: Written) => JSON.stringify([info, content]);

const noChange = () => () => {};
const inTheBrowser = () => true;
const onTheServer = () => false;

/** The editor, which first offers the changes kept in this browser. */
function EditableArticle(props: EditableArticleProps) {
  const { article } = props;
  const userId = useAuth()?.id ?? "";

  const [saved] = useState<Written>(() => ({
    info: extractArticleBasicInfo(article),
    // As the tree gives it, to be compared with
    content: mapTreeNodesToContent(mapContentToTreeNodes(article.content)),
  }));
  const [start, setStart] = useState(saved);
  const [isAnswered, setIsAnswered] = useState(false);

  // Only the browser has it: read after hydration, or the page would differ from the server.
  const inBrowser = useSyncExternalStore(noChange, inTheBrowser, onTheServer);
  const kept = useMemo(() => {
    const draft = inBrowser ? loadLocalDraft(userId, article.id) : null;
    return draft && toText(draft) !== toText(saved) ? draft : null;
  }, [inBrowser, userId, article.id, saved]);
  const offer = isAnswered ? null : kept;

  return (
    <>
      {offer && (
        <RestoreBar
          savedAt={offer.savedAt}
          isOutdated={
            !!article.updatedAt &&
            offer.updatedAt?.getTime() !== new Date(article.updatedAt).getTime()
          }
          onRestore={() => {
            setStart(offer);
            setIsAnswered(true);
          }}
          onDiscard={() => {
            clearLocalDraft(userId, article.id);
            setIsAnswered(true);
          }}
        />
      )}
      <Editor
        key={start === saved ? "saved" : "restored"}
        {...props}
        userId={userId}
        start={start}
        savedText={toText(saved)}
        // Not over the changes which are still offered
        isAutosaved={inBrowser && !offer}
      />
    </>
  );
}

interface EditorProps extends EditableArticleProps {
  userId: string;
  start: Written;
  savedText: string;
  isAutosaved: boolean;
}

function Editor({
  article,
  isNew = false,
  onSubmit,
  onDelete,
  isSaving,
  userId,
  start,
  savedText,
  isAutosaved,
}: EditorProps) {
  const submitStatusRef = useRef<ArticleStatus>(ArticleStatus.Draft);

  const store = useMemo(() => {
    const nodes = mapContentToTreeNodes(start.content);
    return new GenericItemTreeStore<ArticleTreeItemData>(nodes);
  }, [start.content]); // Only once per component mount session

  const form = useForm({
    defaultValues: start.info,
    validators: {
      onChange: ({ value }) => {
        const res = ArticleBasicInfoSchema.safeParse(value);
        if (res.success) return undefined;

        // By field, so that each message is drawn under its input
        return {
          fields: Object.fromEntries(
            res.error.issues.map(({ path, message }) => [path.join("."), message])
          ),
        };
      },
    },
    onSubmit: async ({ value }) => {
      if (isSaving) return;
      const submitStatus = submitStatusRef.current;
      const content = mapTreeNodesToContent(store.tree.children);

      const payload: ArticleDto = {
        ...value,
        content,
        status: submitStatus,
      };
      try {
        await onSubmit(payload);
      } catch {
        // The user is told already. The changes stay here, and in the browser.
        return;
      }
      finish();
    },
  });

  const getWritten = (): Written => ({
    info: form.state.values,
    content: mapTreeNodesToContent(store.tree.children),
  });
  const canLeave = useLeaveWarning(() => !isSaving && toText(getWritten()) !== savedText);
  const finish = useAutosave({
    enabled: isAutosaved,
    snapshot: () => toText(getWritten()),
    saved: savedText,
    keep: () => {
      const { updatedAt } = article;
      storeLocalDraft(userId, article.id, {
        ...getWritten(),
        savedAt: new Date(),
        updatedAt: updatedAt && new Date(updatedAt),
      });
    },
    forget: () => clearLocalDraft(userId, article.id),
  });

  const canvasRef = useRef<HTMLDivElement>(null);

  const handleSubmit = async (status: ArticleStatus) => {
    submitStatusRef.current = status;
    await form.handleSubmit();

    // The input with the error can be far above the button
    const invalid = Object.entries(form.state.fieldMeta).find(([, meta]) => meta?.errors.length);
    if (invalid) {
      canvasRef.current
        ?.querySelector<HTMLElement>(`[name="${invalid[0]}"], #article-${invalid[0]}`)
        ?.focus();
    }
  };

  return (
    <div ref={canvasRef} className="w-full max-w-none my-6 md:px-12 pb-24">
      {/* Editor Cover area */}
      <div className="relative w-full h-50 md:h-65">
        <form.Subscribe selector={(state) => state.values.cover}>
          {(cover) => (
            <CoverInput value={cover} onChange={(val) => form.setFieldValue("cover", val)} />
          )}
        </form.Subscribe>

        <form.Subscribe selector={(state) => state.values.icon}>
          {(icon) => (
            <EmojiInput value={icon} onChange={(val) => form.setFieldValue("icon", val)} />
          )}
        </form.Subscribe>
      </div>

      {/* Editing Canvas */}
      <div className="pt-16 md:px-12">
        {/* Topic, tag and part metadata inputs */}
        <div className="space-y-4 mb-6 text-sm bg-well border border-border rounded-2xl p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <form.Field name="topic">
              {(field) => {
                const hasError = field.state.meta.errors.length > 0;
                const errorId = "article-topic-error";
                return (
                  <div>
                    <TopicInput
                      id="article-topic"
                      value={field.state.value ?? []}
                      onChange={field.handleChange}
                      aria-invalid={hasError || undefined}
                      aria-describedby={hasError ? errorId : undefined}
                    />
                    {hasError && (
                      <div id={errorId} className="text-danger text-xs font-semibold mt-1">
                        {field.state.meta.errors.join(", ")}
                      </div>
                    )}
                  </div>
                );
              }}
            </form.Field>

            <form.Field name="tag">
              {(field) => {
                const hasError = field.state.meta.errors.length > 0;
                const errorId = "article-tag-error";
                return (
                  <div>
                    <TagInput
                      id="article-tag"
                      value={field.state.value ?? []}
                      onChange={field.handleChange}
                      aria-invalid={hasError || undefined}
                      aria-describedby={hasError ? errorId : undefined}
                    />
                    {hasError && (
                      <div id={errorId} className="text-danger text-xs font-semibold mt-1">
                        {field.state.meta.errors.join(", ")}
                      </div>
                    )}
                  </div>
                );
              }}
            </form.Field>
          </div>

          <div className="flex flex-wrap md:flex-nowrap items-center gap-1.5">
            <span className="text-muted font-semibold">Part Category:</span>
            <form.Field name="part">
              {(field) => (
                <div>
                  <ChoiceGroup
                    label="Part Category"
                    options={PRODUCT_OPTIONS}
                    value={field.state.value ?? []}
                    onChange={field.handleChange}
                  />
                  {field.state.meta.errors.length > 0 && (
                    <div className="text-danger text-xs font-semibold mt-1">
                      {field.state.meta.errors.join(", ")}
                    </div>
                  )}
                </div>
              )}
            </form.Field>
          </div>
        </div>

        {/* Title */}
        <form.Field name="title">
          {(field) => (
            <div className="w-full">
              <AutoGrowingTextArea
                name={field.name}
                value={field.state.value ?? ""}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                placeholder="Untitled Article"
                className="font-sans text-3xl md:text-5xl font-black text-text tracking-tight leading-tight mb-2 my-2 placeholder-muted"
              />
              {field.state.meta.errors.length > 0 && (
                <div className="text-danger text-sm font-semibold mb-4 px-1">
                  {field.state.meta.errors.join(", ")}
                </div>
              )}
            </div>
          )}
        </form.Field>

        {/* Standfirst */}
        <form.Field name="standfirst">
          {(field) => (
            <div className="w-full">
              <AutoGrowingTextArea
                name={field.name}
                value={field.state.value ?? ""}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                placeholder="Write a short, engaging standfirst introduction..."
                className="font-serif text-lg text-muted leading-relaxed italic border-l-4 border-border pl-4 mb-8 placeholder-muted"
              />
              {field.state.meta.errors.length > 0 && (
                <div className="text-danger text-sm font-semibold mb-4 px-1">
                  {field.state.meta.errors.join(", ")}
                </div>
              )}
            </div>
          )}
        </form.Field>

        <hr className="border-border mb-6" />

        {/* Recursive Block List Editor */}
        <div className="space-y-2">
          <ContentListInput store={store} />
        </div>
      </div>

      {/* Floating Sticky Bottom Control Bar */}
      <form.Subscribe selector={(state) => state.values.title}>
        {(title) => (
          <SubmitBar
            title={title}
            status={isNew ? undefined : article.status}
            isSaving={isSaving}
            onDelete={onDelete && (async () => void ((await onDelete()) && finish()))}
            canLeave={canLeave}
            onSubmit={handleSubmit}
          />
        )}
      </form.Subscribe>
    </div>
  );
}

export { EditableArticle };
