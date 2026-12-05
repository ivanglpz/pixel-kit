import type { OrganizationSummary } from "@/domain/organizations";
import type {
  OrganizationVisibility,
  OrganizationVisibilityInput,
} from "@/domain/organization-visibility";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRenameOrganization } from "./useOrganizationMutations";
import { useUpdateOrganizationVisibility } from "./useOrganizationVisibility";

export interface SettingsSavePlan {
  readonly name: string | null;
  readonly gallery: OrganizationVisibilityInput | null;
}

export interface SettingsSaveOutcome {
  readonly organization: OrganizationSummary | null;
  readonly gallery: OrganizationVisibility | null;
}

export interface Attempt<T> {
  readonly failed: boolean;
  readonly value: T | null;
}

type ToastKey =
  | "organizationNameFailed"
  | "organizationGalleryFailed"
  | "organizationPublished"
  | "organizationSettingsSaved";

export function attempt<T>(promise: Promise<T | null>): Promise<Attempt<T>> {
  return promise.then(
    (value) => ({ failed: false, value }),
    () => ({ failed: true, value: null }),
  );
}

interface SaveToast {
  readonly kind: "error" | "success";
  readonly key: ToastKey;
}

export function toastKeysFor(
  name: Attempt<OrganizationSummary>,
  gallery: Attempt<OrganizationVisibility>,
): readonly SaveToast[] {
  const errors: readonly SaveToast[] = [
    ...(name.failed
      ? [{ kind: "error" as const, key: "organizationNameFailed" as const }]
      : []),
    ...(gallery.failed
      ? [{ kind: "error" as const, key: "organizationGalleryFailed" as const }]
      : []),
  ];
  if (errors.length > 0) return errors;
  const key: ToastKey =
    gallery.value?.isPublic === true
      ? "organizationPublished"
      : "organizationSettingsSaved";
  return [{ kind: "success", key }];
}

function notifySave(
  t: (key: ToastKey) => string,
  name: Attempt<OrganizationSummary>,
  gallery: Attempt<OrganizationVisibility>,
) {
  toastKeysFor(name, gallery).forEach(({ kind, key }) => toast[kind](t(key)));
}

export function useSaveOrganizationSettings(organizationId: string) {
  const t = useTranslations("toasts");
  const rename = useRenameOrganization(organizationId);
  const gallery = useUpdateOrganizationVisibility(organizationId);

  const save = async (plan: SettingsSavePlan): Promise<SettingsSaveOutcome> => {
    const [name, saved] = await Promise.all([
      attempt(
        plan.name === null
          ? Promise.resolve(null)
          : rename.renameAsync(plan.name),
      ),
      attempt(
        plan.gallery === null
          ? Promise.resolve(null)
          : gallery.saveAsync(plan.gallery),
      ),
    ]);
    notifySave(t, name, saved);
    return { organization: name.value, gallery: saved.value };
  };

  return {
    save,
    resetName: rename.reset,
    resetGallery: gallery.reset,
    isPending: rename.isPending || gallery.isPending,
    nameErrorKind: rename.errorKind,
    galleryErrorKind: gallery.errorKind,
    galleryErrorAvailableAt: gallery.errorAvailableAt,
  };
}
