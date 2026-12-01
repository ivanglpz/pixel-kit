import type { PageState, StoredNode } from "../document";
import type { VariableIndex } from "../variables/types";
import type { ComponentIndex, PageEntries } from "./index-components";
import type { LibraryItem } from "./library";
import type { ResolveMemoEntry, ResolvedInstance } from "./resolve-instance";
import type { ViewEntry } from "./view-page";

export interface IndexEntry {
  readonly variables: VariableIndex;
  readonly index: ComponentIndex;
}

export interface ComponentCaches {
  readonly pageEntries: WeakMap<PageState, PageEntries>;
  readonly indexes: WeakMap<readonly PageState[], IndexEntry>;
  readonly resolved: WeakMap<StoredNode, ResolveMemoEntry>;
  readonly views: WeakMap<PageState, ViewEntry>;
  readonly hosts: WeakMap<ResolvedInstance, StoredNode>;
  readonly instances: WeakMap<PageState["nodes"], readonly StoredNode[]>;
  readonly library: WeakMap<ComponentIndex, readonly LibraryItem[]>;
}

export function createComponentCaches(): ComponentCaches {
  return {
    pageEntries: new WeakMap(),
    indexes: new WeakMap(),
    resolved: new WeakMap(),
    views: new WeakMap(),
    hosts: new WeakMap(),
    instances: new WeakMap(),
    library: new WeakMap(),
  };
}
