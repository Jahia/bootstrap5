/*
 * MIT License — Copyright (c) 2024 Philippe Vollenweider <pvollenweider@jahia.com>
 */

/**
 * The items of a list, as the 2.x jmix:list "list" view rendered them: one page of them when a
 * bootstrap5nt:pagination is bound to the list, no more than the limit the area or the list sets,
 * and the "add content" button in edit mode. Shared by the list views of this module.
 *
 * The JSP view also honoured emptyListMessage and liveOnly, two values other JSP views passed through
 * the moduleMap request variable; that variable does not exist for JavaScript views, so they are not
 * ported.
 */
import { AddContentButtons, Render, useServerContext } from "@jahia/javascript-modules-library";
import { applyAreaLimit, getPageItems, readRenderParameters } from "../../utils/pager.js";

/** 2.x list.properties: paging parameters, and children shown or hidden by visibility conditions. */
export const LIST_CACHE_PROPERTIES = {
  "cache.requestParameters": "N-*,filter,begin${currentNode.identifier},end${currentNode.identifier},pagesize${currentNode.identifier}",
  "cache.dependsOnVisibilityOf": "$currentNode/[^/]*",
};

export function ListItems() {
  const { currentNode, currentResource, renderContext } = useServerContext();
  const isEditMode = renderContext.isEditMode();
  let items = getPageItems(currentNode, renderContext.getRequest());
  // Limit set by the area that displays this list (grid listLimit)
  items = applyAreaLimit(items, readRenderParameters(currentResource));

  // Optional cap on the number of items (kept from 3.0.x)
  const listLimit = Number.parseInt(currentNode.getPropertyAsString("limit") ?? "", 10);
  if (!Number.isNaN(listLimit) && listLimit > 0) items = items.slice(0, listLimit);

  // View chosen by the editor for the items (jmix:renderableList)
  const subNodesView = currentNode.hasProperty("j:subNodesView")
    ? currentNode.getPropertyAsString("j:subNodesView")
    : "";

  return (
    <>
      {items.map((child) => (
        <Render key={child.getIdentifier()} node={child} {...(subNodesView ? { view: subNodesView } : {})} />
      ))}
      {isEditMode && <div className="clearfix" />}
      {isEditMode && <AddContentButtons />}
    </>
  );
}
