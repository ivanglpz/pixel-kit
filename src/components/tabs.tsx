import { editorSessions } from "@/editor/bridge/registry";
import { constants } from "@/editor/constants/color";
import { GET_TABS_BY_USER, REMOVE_TAB_ATOM } from "@/jotai/tabs";
import { useAtomValue, useSetAtom } from "jotai";
import { Home, Plus } from "lucide-react";
import { useRouter } from "next/router";
import { Profile } from "./Profile";
import { Tab } from "./tab";

export const TabsProjects = () => {
  const router = useRouter();
  const removeTab = useSetAtom(REMOVE_TAB_ATOM);

  const tabs = useAtomValue(GET_TABS_BY_USER);

  const selectedId =
    typeof router.query.id === "string" ? router.query.id : null;

  const handleCloseTab = (projectId: string) => {
    const remainingTabs = tabs.filter((tab) => tab._id !== projectId);
    removeTab(projectId);
    editorSessions.close(projectId);
    if (selectedId !== projectId) return;
    router.push(
      remainingTabs.length > 0
        ? `/app/project/${remainingTabs[0]._id}`
        : "/app",
    );
  };

  return (
    <header className="grid grid-cols-[33px_1fr_40px] gap-4 border-b border-border  p-2 h-12">
      <section className="flex flex-row items-center justify-center gap-4">
        <button
          onClick={() => {
            router.push("/app");
          }}
          // className=" w-full h-full flex items-center justify-center  bg-blue-400 p-2 rounded-sm cursor-pointer "
          className="w-full h-full flex items-center justify-center bg-brand p-[5px] cursor-pointer rounded-[6px]"
        >
          <Home
            size={constants.icon.size + 6}
            strokeWidth={2}
            color={constants.theme.colors.white}
          />
        </button>
      </section>
      <div className="flex flex-row items-center justify-start h-full w-full overflow-x-scroll overflow-y-hidden gap-2 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
        {tabs.map((tab) => (
          <Tab
            key={tab._id}
            tab={tab}
            isSelected={tab._id === selectedId}
            onClick={() => router.push(`/app/project/${tab._id}`)}
            onDelete={() => handleCloseTab(tab._id)}
          />
        ))}
        <button
          onClick={() => {
            router.push("/app/project/create");
          }}
          className="flex justify-center items-center p-3"
        >
          <Plus size={16} />
        </button>
      </div>
      <Profile />
    </header>
  );
};
