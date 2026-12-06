/*
 * MIT License — Copyright (c) 2024 Philippe Vollenweider <pvollenweider@jahia.com>
 */

/**
 * jnt:contentList — "hidden.areaList" view: the list of an area that limits its number of items
 * (grid listLimit). The area asks for this view, so the limit it passes as a render parameter is
 * applied even when the list is a plain content list, which Jahia's JSP list view would render whole.
 *
 * Not a "default" view (see List/default.server.tsx); the "hidden." prefix keeps it out of the view
 * picker.
 */
import { jahiaComponent } from "@jahia/javascript-modules-library";
import { AREA_LIST_VIEW } from "../../utils/sub-node-area.js";
import { LIST_CACHE_PROPERTIES, ListItems } from "./ListItems.js";

jahiaComponent(
  {
    nodeType: "jnt:contentList",
    componentType: "view",
    name: AREA_LIST_VIEW,
    displayName: "Area list",
    properties: LIST_CACHE_PROPERTIES,
  },
  () => <ListItems />,
);
