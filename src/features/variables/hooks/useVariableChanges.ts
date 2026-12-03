import {
  applyVariableOps,
  type VariableCollection,
  type VariableOp,
  type VariableOpRejectReason,
} from "@/editor/variables";
import {
  sendVariableChanges,
  VariableChangeError,
} from "@/features/variables/services/variables";
import type { VariableChangeFailure } from "@/domain/variables";
import {
  useMutation,
  useMutationState,
  useQueryClient,
  type MutationStatus,
  type QueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { VARIABLES_QUERY_KEY } from "./useOrganizationVariables";

export type VariableOpsBuilder = (
  collection: VariableCollection,
) => readonly VariableOp[];

export type VariableSubmitResult =
  | { readonly kind: "sent" }
  | { readonly kind: "rejected"; readonly reason: VariableOpRejectReason };

interface VariableChangeRequest {
  readonly base: VariableCollection | null;
  readonly build: VariableOpsBuilder;
}

interface VariableChangeContext {
  readonly previous: readonly VariableCollection[] | undefined;
}

type Collections = readonly VariableCollection[];

export type VariableChangeStatus = MutationStatus;

interface VariableChangeAttempt {
  readonly status: MutationStatus;
  readonly request: unknown;
}

function isChangeRequest(value: unknown): value is VariableChangeRequest {
  return (
    typeof value === "object" &&
    value !== null &&
    "build" in value &&
    typeof value.build === "function"
  );
}

function replaceCollection(
  collections: Collections,
  next: VariableCollection,
): Collections {
  return collections.some((collection) => collection.id === next.id)
    ? collections.map((collection) =>
        collection.id === next.id ? next : collection,
      )
    : [...collections, next];
}

function mergeServerCollection(
  collections: Collections | undefined,
  next: VariableCollection,
): Collections {
  if (collections === undefined) return [next];
  const cached = collections.find((collection) => collection.id === next.id);
  return cached !== undefined && cached.rev > next.rev
    ? collections
    : replaceCollection(collections, next);
}

function firstCollection(
  collections: Collections | undefined,
): VariableCollection | null {
  return collections === undefined ? null : (collections[0] ?? null);
}

function toFailureReason(error: Error): VariableChangeFailure {
  return error instanceof VariableChangeError ? error.reason : "unknown";
}

async function sendChange(
  organizationId: string | null,
  { base, build }: VariableChangeRequest,
): Promise<VariableCollection> {
  if (organizationId === null) throw new VariableChangeError("not-found");
  const target =
    base ??
    (await sendVariableChanges({
      organizationId,
      collectionId: null,
      baseRev: 0,
      ops: [],
    }));
  return sendVariableChanges({
    organizationId,
    collectionId: target.id,
    baseRev: target.rev,
    ops: build(target),
  });
}

async function applyOptimisticChange(
  queryClient: QueryClient,
  organizationId: string | null,
  { base, build }: VariableChangeRequest,
): Promise<VariableChangeContext> {
  await queryClient.cancelQueries({
    queryKey: [VARIABLES_QUERY_KEY, organizationId],
  });
  const previous = queryClient.getQueryData<Collections>([
    VARIABLES_QUERY_KEY,
    organizationId,
  ]);
  if (base === null || previous === undefined) return { previous };
  const applied = applyVariableOps(base, build(base), new Date().toISOString());
  if (applied.kind === "ok") {
    queryClient.setQueryData<Collections>(
      [VARIABLES_QUERY_KEY, organizationId],
      replaceCollection(previous, applied.collection),
    );
  }
  return { previous };
}

function useVariableMutation(organizationId: string | null) {
  const t = useTranslations("editor.variables");
  const queryClient = useQueryClient();

  return useMutation<
    VariableCollection,
    Error,
    VariableChangeRequest,
    VariableChangeContext
  >({
    mutationKey: [VARIABLES_QUERY_KEY, organizationId],
    mutationFn: (request) => sendChange(organizationId, request),
    onMutate: (request) =>
      applyOptimisticChange(queryClient, organizationId, request),
    onSuccess: (collection) => {
      queryClient.setQueryData<Collections>(
        [VARIABLES_QUERY_KEY, organizationId],
        (current) => mergeServerCollection(current, collection),
      );
    },
    onError: (error, _request, context) => {
      if (context !== undefined && context.previous !== undefined) {
        queryClient.setQueryData<Collections>(
          [VARIABLES_QUERY_KEY, organizationId],
          context.previous,
        );
      }
      toast.error(t(`failures.${toFailureReason(error)}`));
      return queryClient.invalidateQueries({
        queryKey: [VARIABLES_QUERY_KEY, organizationId],
      });
    },
  });
}

function checkRequest(
  base: VariableCollection | null,
  build: VariableOpsBuilder,
): VariableSubmitResult {
  if (base === null) return { kind: "sent" };
  const checked = applyVariableOps(base, build(base), new Date().toISOString());
  return checked.kind === "rejected"
    ? { kind: "rejected", reason: checked.reason }
    : { kind: "sent" };
}

export function useVariableChanges(organizationId: string | null) {
  const queryClient = useQueryClient();
  const attempts = useMutationState<VariableChangeAttempt>({
    filters: { mutationKey: [VARIABLES_QUERY_KEY, organizationId] },
    select: (attempt) => ({
      status: attempt.state.status,
      request: attempt.state.variables,
    }),
  });
  const mutation = useVariableMutation(organizationId);

  const lastAttempt = attempts.at(-1) ?? null;
  const status: VariableChangeStatus =
    lastAttempt === null ? "idle" : lastAttempt.status;

  const submit = (build: VariableOpsBuilder): VariableSubmitResult => {
    const base = firstCollection(
      queryClient.getQueryData<Collections>([
        VARIABLES_QUERY_KEY,
        organizationId,
      ]),
    );
    const result = checkRequest(base, build);
    if (result.kind === "sent") mutation.mutate({ base, build });
    return result;
  };

  const retry = () => {
    if (lastAttempt === null || !isChangeRequest(lastAttempt.request)) return;
    submit(lastAttempt.request.build);
  };

  return { submit, retry, status, isPending: status === "pending" };
}
