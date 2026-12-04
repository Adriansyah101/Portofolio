import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRightIcon, ExternalIcon, Icon } from "./Icons.jsx";
import { ReleaseBadge } from "./ProjectBits.jsx";
import { renderInlineCode, softBreak } from "../utils/text.jsx";
import { useLocalized } from "../context/LanguageContext.jsx";
import { ui } from "../constants/index.js";
import { useResolvedLinks } from "../hooks/useGitHubReleases.js";

/* -------------------------------------------------------------------------- */
/*                         Case-study content blocks                          */
/* -------------------------------------------------------------------------- */

/*
 * Grids here use container queries (`@xl:` …), not viewport breakpoints: the
 * same blocks render full width on phones and inside a narrower reading pane
 * on desktop, so they follow the width of the nearest `@container`.
 */

const cardGrid = (count) =>
  count === 3 ? "@xl:grid-cols-2 @3xl:grid-cols-3" : count >= 4 ? "@xl:grid-cols-2 @5xl:grid-cols-4" : "@xl:grid-cols-2";

const Cards = ({ items }) => (
  <ul className={`grid grid-cols-1 gap-5 ${cardGrid(items.length)}`}>
    {items.map((item, index) => (
      <li
        key={item.title}
        className={`card-border flex flex-col gap-3 rounded-xl p-6 ${
          items.length === 3 && index === 2 ? "@xl:col-span-2 @3xl:col-span-1" : ""
        }`}
      >
        <span className="flex-center size-11 rounded-full bg-black-50 text-accent-cyan">
          <Icon name={item.icon} className="size-5" />
        </span>
        <h3 className="text-lg font-semibold text-white-50">{item.title}</h3>
        <p className="leading-relaxed text-white-50/70">{renderInlineCode(item.body)}</p>
      </li>
    ))}
  </ul>
);

const Timeline = ({ items }) => (
  <ol className="grid grid-cols-1 gap-5 @xl:grid-cols-2 @5xl:grid-cols-4">
    {items.map((item, index) => (
      <li key={item.title} className="case-timeline-item">
        <span className={`case-timeline-dot ${index === items.length - 1 ? "lost" : ""}`} aria-hidden="true" />
        <p className="font-mono text-xs tracking-widest text-accent-cyan uppercase">{item.when}</p>
        <h3 className="mt-2 text-lg font-semibold text-white-50">{item.title}</h3>
        <p className="mt-2 leading-relaxed text-white-50/70">{item.body}</p>
      </li>
    ))}
  </ol>
);

/** Numbered pipeline: a horizontal row on wide screens, a stack on phones. */
const Flow = ({ steps, caption }) => (
  <figure>
    <figcaption className="mb-4 font-mono text-xs tracking-widest text-blue-50 uppercase">{caption}</figcaption>
    <ol className="grid grid-cols-1 gap-8 @lg:grid-cols-2 @5xl:grid-cols-5 @5xl:gap-6">
      {steps.map((step, index) => (
        <li
          key={step.title}
          className={`flow-step ${steps.length % 2 === 1 && index === steps.length - 1 ? "@lg:col-span-2 @5xl:col-span-1" : ""}`}
        >
          <div className="flex items-center justify-between">
            <span className="flex-center size-10 rounded-lg bg-black-50 text-accent-cyan">
              <Icon name={step.icon} className="size-5" />
            </span>
            <span className="font-mono text-xs text-blue-50">{String(index + 1).padStart(2, "0")}</span>
          </div>
          <h3 className="mt-4 font-semibold text-white-50">{step.title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-white-50/65">{step.body}</p>
          {index < steps.length - 1 && (
            <span className="flow-connector" aria-hidden="true">
              <ArrowRightIcon className="size-4" />
            </span>
          )}
        </li>
      ))}
    </ol>
  </figure>
);

/** Legacy service (offline) replaced by a chain of new components. */
const Architecture = ({ legacy, nodes }) => {
  const { caseStudy: text } = useLocalized(ui);
  return (
    <figure className="arch-diagram" aria-label={text.architectureLabel}>
      <div className="arch-legacy">
        <div className="flex items-center justify-between gap-3">
          <span className="flex-center size-10 rounded-lg bg-rose-400/10 text-rose-300">
            <Icon name={legacy.icon} className="size-5" />
          </span>
          <span className="rounded-full border border-rose-400/30 px-2.5 py-0.5 font-mono text-[11px] text-rose-300 uppercase">
            {text.offline}
          </span>
        </div>
        <h3 className="mt-4 font-semibold text-white-50/70 line-through decoration-rose-400/60">{legacy.title}</h3>
        <p className="mt-1 text-sm text-white-50/70">{legacy.body}</p>
      </div>

      <div className="arch-replaced" aria-hidden="true">
        <span>{text.replacedBy}</span>
        <ArrowRightIcon className="size-5 rotate-90 @5xl:rotate-0" />
      </div>

      <ol className="arch-chain">
        {nodes.map((node, index) => (
          <li key={node.title} className="arch-node">
            <span className="flex-center size-10 rounded-lg bg-accent-cyan/10 text-accent-cyan">
              <Icon name={node.icon} className="size-5" />
            </span>
            <h3 className="mt-4 font-semibold text-white-50">{node.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-white-50/70">{renderInlineCode(node.body)}</p>
            {index < nodes.length - 1 && (
              <span className="arch-connector" aria-hidden="true">
                <ArrowRightIcon className="size-4" />
              </span>
            )}
          </li>
        ))}
      </ol>
    </figure>
  );
};

/**
 * Table whose first column names each row. Cells are key caps (`kbd`) for
 * control bindings, or text with inline code when `plain` is set.
 */
export const DataTable = ({ caption, columns, rows, plain = false }) => (
  <div className="data-table-wrap">
    <table className={`data-table ${plain ? "is-plain" : ""}`} style={{ "--cols": columns.length - 1 }}>
      {caption && <caption>{caption}</caption>}
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column} scope="col">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row[0]}>
            {row.map((cell, index) =>
              index === 0 ? (
                <th key={index} scope="row">
                  {plain ? renderInlineCode(cell) : cell}
                </th>
              ) : (
                <td key={index}>{plain ? renderInlineCode(cell) : <kbd className="kbd-text">{cell}</kbd>}</td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const Checklist = ({ title, items }) => (
  <div className="card-border rounded-xl p-6 md:p-8">
    <h3 className="text-lg font-semibold text-white-50">{title}</h3>
    <ul className="mt-5 grid grid-cols-1 gap-3 @xl:grid-cols-2">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3 text-body">
          <Icon name="shield" className="mt-0.5 size-5 flex-none text-emerald-300" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  </div>
);

const CopyButton = ({ text }) => {
  const [copied, setCopied] = useState(false);
  const { caseStudy: labels } = useLocalized(ui);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button type="button" onClick={copy} className="copy-btn">
      <span aria-live="polite">{copied ? labels.copied : labels.copy}</span>
    </button>
  );
};

const Code = ({ caption, snippets, note }) => (
  <div className="card-border rounded-xl p-6 md:p-8">
    <h3 className="text-lg font-semibold text-white-50">{caption}</h3>
    <div className="mt-5 grid grid-cols-1 gap-4 @3xl:grid-cols-2">
      {snippets.map((snippet) => (
        <div key={snippet.label} className="min-w-0">
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="font-mono text-xs tracking-widest text-blue-50 uppercase">{snippet.label}</p>
            <CopyButton text={snippet.code} />
          </div>
          <pre className="code-block">
            <code>{snippet.code}</code>
          </pre>
        </div>
      ))}
    </div>
    {note && <p className="mt-4 text-sm text-white-50/60">{note}</p>}
  </div>
);

/**
 * Links: `to` is an internal route (cross-links between case studies and
 * notes), `href` an external page; one with `release` follows that
 * repository's latest release.
 */
const Links = ({ items }) => {
  const resolved = useResolvedLinks(items);
  return (
    <div className="flex flex-wrap gap-3">
      {resolved.map((item) => {
        const className = `project-link ${item.primary ? "primary" : "secondary"}`;
        const content = (
          <>
            <Icon name={item.icon} className="size-4 flex-none" />
            {item.label}
          </>
        );
        return item.to ? (
          <Link key={item.to + item.label} to={item.to} className={className}>
            {content}
            <ArrowRightIcon className="size-4 flex-none" />
          </Link>
        ) : (
          <a key={item.href + item.label} href={item.href} target="_blank" rel="noopener noreferrer" className={className}>
            {content}
          </a>
        );
      })}
    </div>
  );
};

/** Repository-relative part of a GitHub URL, e.g. "Repo/tree/main/host/core". */
const githubPath = (href) => href.replace(/^https:\/\/github\.com\/[^/]+\//, "");

/**
 * One GitHub repository: its name and live release badge, then direct links
 * (releases, repository, loader core, technical notes), each with its path
 * in the repository shown in full.
 */
const RepositoryEntry = ({ item }) => {
  const paths = useResolvedLinks(item.links);
  return (
    <li className="repo-card">
      <div className="repo-head">
        <h3 className="min-w-0 font-mono text-base font-semibold wrap-break-word text-white-50">{softBreak(item.repo)}</h3>
        <ReleaseBadge projectId={item.release} detailed />
      </div>
      <ul className="repo-links">
        {paths.map((link) => (
          <li key={link.href} className="min-w-0">
            <a href={link.href} target="_blank" rel="noopener noreferrer" className="repo-link group">
              <Icon name={link.icon} className="mt-0.5 size-4 flex-none text-blue-50" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-white-50">{link.label}</span>
                <span className="block font-mono text-[11px] wrap-break-word text-blue-50">{softBreak(githubPath(link.href))}</span>
              </span>
              <ExternalIcon className="mt-0.5 size-4 flex-none text-blue-50 transition-colors group-hover:text-white" />
            </a>
          </li>
        ))}
      </ul>
    </li>
  );
};

/** GitHub repositories & releases: every repository that ships the project, one entry each. */
const Repositories = ({ items }) => (
  <ul className="flex flex-col gap-4">
    {items.map((item) => (
      <RepositoryEntry key={item.id} item={item} />
    ))}
  </ul>
);

const Prose = ({ paragraphs }) => (
  <div className="flex max-w-3xl flex-col gap-4 text-lg leading-relaxed text-body">
    {paragraphs.map((paragraph) => (
      <p key={paragraph}>{renderInlineCode(paragraph)}</p>
    ))}
  </div>
);

const blockMap = {
  prose: Prose,
  cards: Cards,
  timeline: Timeline,
  flow: Flow,
  architecture: Architecture,
  table: DataTable,
  checklist: Checklist,
  code: Code,
  links: Links,
  repositories: Repositories,
};

export const CaseStudyBlock = ({ block }) => {
  const Component = blockMap[block.type];
  return Component ? <Component {...block} /> : null;
};
