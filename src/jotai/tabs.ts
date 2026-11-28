import { IProject } from "@/db/schemas/types";
import { editorSessions } from "@/editor/bridge/registry";
import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";
import { userAtom } from "./user";

export const TABS_ID = "tabs_app";

export type TabsProps = Omit<IProject, "data" | "name"> & { userId: string };

export const TABS_PERSIST_ATOM = atomWithStorage<TabsProps[]>(TABS_ID, []);

export const GET_TABS_BY_USER = atom((get) => {
  const tabs = get(TABS_PERSIST_ATOM);
  const user = get(userAtom);
  return tabs.filter((e) => e.userId === user?.data?.user?.userId);
});

export const ADD_TAB_ATOM = atom(null, (get, set, args: IProject) => {
  const tabs = get(TABS_PERSIST_ATOM);
  if (tabs.some((tab) => tab._id === args?._id)) return;

  const user = get(userAtom);

  set(TABS_PERSIST_ATOM, [
    ...tabs,
    { ...args, userId: user?.data?.user?.userId || "" },
  ]);
});

export const REMOVE_TAB_ATOM = atom(null, (get, set, projectId: string) => {
  set(
    TABS_PERSIST_ATOM,
    get(TABS_PERSIST_ATOM).filter((tab) => tab._id !== projectId),
  );
  editorSessions.close(projectId);
});
