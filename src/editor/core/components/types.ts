import type { ImageRef } from "../types";

export const MAX_INSTANCE_DEPTH = 8;

export const PAGE_ROLES = ["canvas", "components"] as const;
export type PageRole = (typeof PAGE_ROLES)[number];

export const COMPONENT_STATUSES = ["active", "deleted"] as const;
export type ComponentStatus = (typeof COMPONENT_STATUSES)[number];

export interface VariantValue {
  readonly property: string;
  readonly value: string;
}

export interface VariantProperty {
  readonly name: string;
  readonly values: readonly string[];
  readonly defaultValue: string;
}

export type ComponentRole =
  | {
      readonly kind: "component";
      readonly status: ComponentStatus;
      readonly variant: readonly VariantValue[];
    }
  | {
      readonly kind: "set";
      readonly status: ComponentStatus;
      readonly properties: readonly VariantProperty[];
    };

export type InstanceOverride =
  | { readonly path: string; readonly prop: "text"; readonly value: string }
  | { readonly path: string; readonly prop: "image"; readonly value: ImageRef }
  | {
      readonly path: string;
      readonly prop: "fillColor" | "strokeColor";
      readonly value: string;
    }
  | { readonly path: string; readonly prop: "visible"; readonly value: boolean }
  | {
      readonly path: "";
      readonly prop: "width" | "height";
      readonly value: number;
    };

export type OverridableProp = InstanceOverride["prop"];

export interface OverrideKey {
  readonly path: string;
  readonly prop: OverridableProp;
}

export interface InstanceRef {
  readonly componentId: string;
  readonly overrides: readonly InstanceOverride[];
}

export type NodeAddress =
  | { readonly kind: "stored"; readonly id: string }
  | {
      readonly kind: "instance-child";
      readonly instanceId: string;
      readonly path: string;
    };

export type InstanceStatus = "ok" | "missing" | "cycle" | "too-deep";
