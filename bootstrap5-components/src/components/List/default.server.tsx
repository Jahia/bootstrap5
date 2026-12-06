/*
 * MIT License — Copyright (c) 2024 Philippe Vollenweider <pvollenweider@jahia.com>
 */

/**
 * jmix:isAreaList — renders the items of an area, one page of them when a bootstrap5nt:pagination is
 * bound to it, and the "add content" button in edit mode.
 *
 * Registered on areas only, not on jmix:list nor jnt:contentList: the JS engine matches a view on any
 * supertype or mixin of the node, and asks the JS engine before the JSP engine, so a "default" view on
 * a generic list type replaces the view of every subtype, even a JSP view of another module on the
 * exact type (Jahia/javascript-modules#824). On jmix:list this view rendered the child nodes of a
 * jnt:query instead of its results, and replaced the default view of other modules' lists. Other lists
 * keep their own view, or the JSP list view of Jahia, which reads the page the pager leaves in the
 * request (begin_{listId} / end_{listId}, as Jahia's own pager).
 *
 * Port of the 2.x jmix:list "list" view, see ListItems.
 *
 * Ordering constraint, same as 2.x: the pager must be rendered BEFORE its list in the page. The
 * pager tells the list its page through request attributes, set when the pager renders, so a list
 * placed before its pager shows all its items on the first display, until the URL carries the paging
 * parameters. See docs/pagination.md.
 */
import { jahiaComponent } from "@jahia/javascript-modules-library";
import { LIST_CACHE_PROPERTIES, ListItems } from "./ListItems.js";

jahiaComponent(
  {
    nodeType: "jmix:isAreaList",
    componentType: "view",
    name: "default",
    displayName: "List",
    // The engine ranks applicable views by priority, module and name only: the lowest priority lets the
    // "default" view of a more specific area type win over this generic one.
    priority: -1,
    properties: LIST_CACHE_PROPERTIES,
  },
  () => <ListItems />,
);
