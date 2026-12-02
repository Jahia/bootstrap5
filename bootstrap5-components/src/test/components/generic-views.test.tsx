/// <reference types="vite/client" />
import { _getRegisteredKeys } from '@jahia/javascript-modules-library';

// Load every view of the module, so the guard sees all of them and not only the ones a test imports.
import.meta.glob('../../components/**/*.server.tsx', { eager: true });

// The JS engine matches a view on any supertype or mixin of the node, and asks the JS engine before
// the JSP engine: a JS view on a generic type replaces the JSP view of every subtype, even one on the
// exact type and from another module (Jahia/javascript-modules#824). A default view on these types
// hid the results of jnt:query and the default view of other modules' lists (e.g. jacademy:whatsNewDX).
const GENERIC_TYPES = [
  'nt:base',
  'jnt:content',
  'jmix:droppableContent',
  'jmix:list',
  'jmix:renderableList',
  'jnt:contentList',
];

describe('views on generic core types', () => {
  test('the module loads its views', () => {
    expect(_getRegisteredKeys()).toContain('jmix:isAreaList:default');
  });

  test.each(GENERIC_TYPES)('no default view on %s', (nodeType) => {
    expect(_getRegisteredKeys()).not.toContain(`${nodeType}:default`);
  });
});
