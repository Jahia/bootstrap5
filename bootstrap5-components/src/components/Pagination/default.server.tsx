/*
 * MIT License — Copyright (c) 2024 Philippe Vollenweider <pvollenweider@jahia.com>
 */

/**
 * bootstrap5nt:pagination — pager for the list the component is bound to (j:bindedComponent).
 *
 * Port of the 2.x JSP view. The pager and the list agree on three URL parameters, the ones of
 * Jahia's JSP pager: begin{listId}, end{listId} and pagesize{listId}. As in 2.x, place the pager
 * before its list for the first page to be limited without any parameter in the URL.
 */
import { buildNodeUrl, jahiaComponent, server, useServerContext } from "@jahia/javascript-modules-library";
import type { JCRNodeWrapper } from "org.jahia.services.content";
import { useTranslation } from "react-i18next";
import {
  beginParam, endParam, getListItems, listBeginAttribute, listEndAttribute, pageRange, pageSizeParam,
  toCount, toRequestPageSize, type PageRange,
} from "../../utils/pager.js";

/** A java.util.Map or java.util.Collection created or read through GraalVM host access. */
interface JavaContainer {
  get(key: unknown): unknown;
  put(key: unknown, value: unknown): unknown;
  add(value: unknown): boolean;
  addAll(values: unknown): boolean;
}

/** GraalVM host access: Java.type("java.util.HashMap") returns the Java class. */
declare const Java: { type(className: string): new () => JavaContainer };

type ServerContext = ReturnType<typeof useServerContext>;

interface PaginationProps {
  /** Whether to render the pager UI (from displayPager property) */
  displayPager?: boolean;
  // bootstrap5mix:advancedPagination
  pageSize?: number;
  nbOfPages?: number;
  nbOfPagesInEdit?: number;
  layout?: string;
  align?: string;
}

/** The list the pager is bound to, or undefined when it is bound to nothing or to something else. */
function getBoundList(node: JCRNodeWrapper, renderContext: unknown): JCRNodeWrapper | undefined {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const bound = server.render.getBoundNode(node, renderContext as any) as JCRNodeWrapper | null;
    return bound?.isNodeType("jmix:list") ? bound : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Request parameters the links keep, and the cached pager varies on: the paging parameters of the
 * lists of the page, the search parameters, and the list filters.
 */
const KEPT_PARAMETER_PREFIXES = ["begin", "end", "pagesize", "src_", "N-"];
const KEPT_PARAMETER_NAMES = ["filter"];
const CACHE_REQUEST_PARAMETERS = [...KEPT_PARAMETER_PREFIXES.map((prefix) => `${prefix}*`), ...KEPT_PARAMETER_NAMES].join(",");

function isKeptParameter(name: string): boolean {
  return KEPT_PARAMETER_NAMES.includes(name) || KEPT_PARAMETER_PREFIXES.some((prefix) => name.startsWith(prefix));
}

/** The kept request parameters, without the ones the pager rebuilds itself. */
function otherParameters(request: unknown, excluded: string[]): [string, string][] {
  const result: [string, string][] = [];
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const req = request as any;
    const names = req.getParameterNames();
    while (names.hasMoreElements()) {
      const name = String(names.nextElement());
      if (excluded.includes(name) || !isKeptParameter(name)) continue;
      const value = req.getParameter(name);
      if (value !== null && value !== undefined) result.push([name, String(value)]);
    }
  } catch {
    // no extra parameter can be read: the links only carry the paging ones
  }
  return result;
}

/**
 * Page size: the URL parameter of this list, then the search one, then the configured value
 * (the edit-mode value in edit mode, so editors see the whole list)
 */
function resolvePageSize(
  request: ReturnType<ServerContext["renderContext"]["getRequest"]>,
  listId: string,
  isEditMode: boolean,
  defaultPageSize: number,
  editPageSize: number,
): number {
  // Request values are capped (the configured sizes are not): a larger configured size also
  // raises the cap, so the links the pager itself builds keep working
  const requestCap = Math.max(defaultPageSize, editPageSize);
  return toRequestPageSize(request.getParameter(pageSizeParam(listId)), requestCap)
    || toRequestPageSize(request.getParameter("src_itemsPerPage"), requestCap)
    || (isEditMode ? editPageSize : defaultPageSize)
    || 10;
}

/**
 * Keeps request attributes with the cached pager: when the pager is served from the cache, Jahia's
 * cache filter sets them again, so the list rendered after it still gets its page.
 */
function keepWithCachedFragment(request: unknown, names: string[]): void {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const moduleMap = (request as any).getAttribute("moduleMap") as JavaContainer | null;
    if (moduleMap === null || moduleMap === undefined) return;
    const kept = new (Java.type("java.util.ArrayList"))();
    const previous = moduleMap.get("requestAttributesToCache");
    if (previous !== null && previous !== undefined) kept.addAll(previous);
    for (const name of names) kept.add(name);
    moduleMap.put("requestAttributesToCache", kept);
  } catch {
    // the list then follows the URL parameters when the pager comes from the cache
  }
}

/**
 * Tell the list, when it renders after the pager, which items the page holds: through the
 * begin_{listId} / end_{listId} request attributes of Jahia's pager, which Jahia's JSP list view
 * and this module's list views read, and through "pagerLimits", the map 2.x also filled.
 */
function publishPageRange(request: unknown, listId: string, range: PageRange): void {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const req = request as any;
    req.setAttribute(listBeginAttribute(listId), range.begin);
    req.setAttribute(listEndAttribute(listId), range.end);
  } catch {
    // the list then only follows the URL parameters
    return;
  }
  keepWithCachedFragment(request, [listBeginAttribute(listId), listEndAttribute(listId)]);
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const req = request as any;
    let pagerLimits = req.getAttribute("pagerLimits") as JavaContainer | null;
    if (pagerLimits === null || pagerLimits === undefined) {
      pagerLimits = new (Java.type("java.util.HashMap"))();
      req.setAttribute("pagerLimits", pagerLimits);
    }
    pagerLimits.put(listId, range.end);
  } catch {
    // only lists that read "pagerLimits" need it
  }
}

/** The first and last page numbers shown. */
function paginationWindow(currentPage: number, nbPages: number, nbOfPages: number) {
  const windowBegin = currentPage < nbOfPages ? 1 : currentPage - (nbOfPages - 1);
  const paginationBegin = nbOfPages > 1
    ? windowBegin
    : currentPage;
  const paginationEnd = nbOfPages > 1
    ? Math.min(nbPages, paginationBegin + (nbOfPages - 1))
    : currentPage;
  return { paginationBegin, paginationEnd };
}

/** The URL of a page: the paging parameters, then the other parameters of the request. */
function pageUrlBuilder(
  baseUrl: string,
  listId: string,
  pageSize: number,
  extraParameters: [string, string][],
): (page: number) => string {
  return (page: number): string => {
    const parameters: [string, string][] = [
      [beginParam(listId), String((page - 1) * pageSize)],
      [endParam(listId), String(page * pageSize - 1)],
      [pageSizeParam(listId), String(pageSize)],
      ...extraParameters,
    ];
    const query = parameters
      .map(([name, value]) => `${encodeURIComponent(name)}=${encodeURIComponent(value)}`)
      .join("&");
    return `${baseUrl}${baseUrl.includes("?") ? "&" : "?"}${query}`;
  };
}

/** The previous / next item: a link when it leads somewhere, a disabled item otherwise. */
function renderArrowItem(
  { enabled, href, rel, symbol, label }: { enabled: boolean; href: string; rel: string; symbol: string; label: string },
) {
  return (
    <li className={`page-item${enabled ? "" : " disabled"}`}>
      {enabled ? (
        <a className="page-link" href={href} rel={rel}>
          <span aria-hidden="true">{symbol}</span>
          <span className="visually-hidden">{label}</span>
        </a>
      ) : (
        <span className="page-link">
          <span aria-hidden="true">{symbol}</span>
          <span className="visually-hidden">{label}</span>
        </span>
      )}
    </li>
  );
}

/** A numbered page: the current one is not a link. */
function renderPageItem(page: number, currentPage: number, buildPageUrl: (page: number) => string) {
  return page === currentPage ? (
    <li key={page} className="page-item active" aria-current="page">
      <span className="page-link">{page}</span>
    </li>
  ) : (
    <li key={page} className="page-item">
      <a className="page-link" href={buildPageUrl(page)}>{page}</a>
    </li>
  );
}

jahiaComponent(
  {
    nodeType: "bootstrap5nt:pagination",
    componentType: "view",
    name: "default",
    displayName: "Pagination",
    // The current page and the links come from the kept request parameters
    properties: { "cache.requestParameters": CACHE_REQUEST_PARAMETERS },
  },
  ({
    displayPager = false,
    pageSize: configuredPageSize,
    nbOfPages: configuredNbOfPages,
    nbOfPagesInEdit: configuredNbOfPagesInEdit,
    layout,
    align,
  }: PaginationProps) => {
    const { currentNode, renderContext, mainNode } = useServerContext();
    const { t } = useTranslation();
    const isEditMode = renderContext.isEditMode();

    const placeholder = isEditMode ? (
      <small>
        <strong>{currentNode.getName()}</strong>{" "}
        ({t("bootstrap5nt_pagination.label.empty")})
      </small>
    ) : null;

    const boundList = getBoundList(currentNode, renderContext);
    if (!boundList) return placeholder;

    // The pager changes with the list content
    try {
      server.render.addCacheDependency({ node: boundList }, renderContext);
    } catch {
      // the dependency is an optimisation of cache flushing only
    }

    const advancedPagination = currentNode.isNodeType("bootstrap5mix:advancedPagination");
    const request = renderContext.getRequest();
    const listId = boundList.getIdentifier();

    const defaultPageSize = advancedPagination ? Number(configuredPageSize ?? 10) : 10;
    const editPageSize = advancedPagination ? Number(configuredNbOfPagesInEdit ?? 100) : 100;
    const pageSize = resolvePageSize(request, listId, isEditMode, defaultPageSize, editPageSize);
    const total = getListItems(boundList).length;
    const range = pageRange(toCount(request.getParameter(beginParam(listId))) ?? 0, pageSize, total);

    publishPageRange(request, listId, range);

    const nbPages = Math.ceil(total / pageSize);
    const currentPage = Math.min(Math.floor(range.begin / pageSize) + 1, Math.max(1, nbPages));

    if (!displayPager || total === 0 || nbPages === 0) return placeholder;

    const nbOfPages = advancedPagination ? Number(configuredNbOfPages ?? 10) : 10;
    const layoutClass = advancedPagination && layout && layout !== "default" ? ` ${layout}` : "";
    const alignClass = advancedPagination && align && align !== "justify-content-start" ? ` ${align}` : "";

    const { paginationBegin, paginationEnd } = paginationWindow(currentPage, nbPages, nbOfPages);

    // Links keep the other paging, search and filter parameters of the request
    const extraParameters = otherParameters(request, [beginParam(listId), endParam(listId), pageSizeParam(listId)]);
    const buildPageUrl = pageUrlBuilder(buildNodeUrl(mainNode), listId, pageSize, extraParameters);

    return (
      <nav aria-label={t("bootstrap5nt_pagination")}>
        <ul className={`pagination${layoutClass}${alignClass}`}>
          {renderArrowItem({
            enabled: currentPage > 1,
            href: buildPageUrl(currentPage - 1),
            rel: "prev",
            symbol: "\u00ab",
            label: t("bootstrap5mix_advancedPagination.previous"),
          })}

          {Array.from({ length: Math.max(0, paginationEnd - paginationBegin + 1) }, (_, i) =>
            renderPageItem(paginationBegin + i, currentPage, buildPageUrl))}

          {renderArrowItem({
            enabled: currentPage < nbPages,
            href: buildPageUrl(currentPage + 1),
            rel: "next",
            symbol: "\u00bb",
            label: t("bootstrap5mix_advancedPagination.next"),
          })}
        </ul>
      </nav>
    );
  },
);
