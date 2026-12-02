/*
 * MIT License — Copyright (c) 2024 Philippe Vollenweider <pvollenweider@jahia.com>
 */

/**
 * jnt:contentList — "hidden.tabPane" view used inside bootstrap5nt:tabs Tab.Pane.
 *
 * Not a "default" view: the JS engine matches a view on any supertype and asks the JS engine before
 * the JSP engine, so a default view here replaced the default view of every jnt:contentList subtype
 * of other modules (Jahia/javascript-modules#824). The "hidden." prefix keeps it out of the view picker.
 *
 * When <Render node={listNode} view="hidden.tabPane" /> is called from the tabs view, Jahia
 * switches currentNode to the contentList. This view then renders all
 * droppable children of that list and exposes AddContentButtons so
 * editors can add content directly to the correct tab panel.
 */
import {
  AddContentButtons,
  jahiaComponent,
  Render,
  useServerContext,
} from "@jahia/javascript-modules-library";
import { applyAreaLimit, getPageItems, readRenderParameters } from "../../utils/pager.js";

jahiaComponent(
  {
    nodeType: "jnt:contentList",
    componentType: "view",
    name: "hidden.tabPane",
    displayName: "Tab panel content",
    // Paging parameters, as the jmix:list view
    properties: {
      "cache.requestParameters": "N-*,filter,begin${currentNode.identifier},end${currentNode.identifier},pagesize${currentNode.identifier}",
    },
  },
  () => {
    const { currentNode, currentResource, renderContext } = useServerContext();
    // Every droppable item, or one page of them when a bootstrap5nt:pagination is bound to the list
    let children = getPageItems(currentNode, renderContext.getRequest());
    // Limit set by the area that displays this list (grid listLimit)
    children = applyAreaLimit(children, readRenderParameters(currentResource));

    return (
      <>
        {children.map((child) => (
          <Render key={child.getIdentifier()} node={child} />
        ))}
        <AddContentButtons />
      </>
    );
  },
);
