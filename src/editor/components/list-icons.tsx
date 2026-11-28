import * as AllIcons from "lucide-static";
import { useState } from "react";
import { Input } from "./input";

const iconObjects: { [key: string]: string }[] = Object.entries(AllIcons).map(
  ([name, svg]) => ({ name, svg }),
);

type ListIconsProps = {
  onCreate: (svg: string, svgName: string) => void;
};
export const ListIcons = ({ onCreate }: ListIconsProps) => {
  const [query, setQuery] = useState("");
  return (
    <section className="flex flex-col overflow-hidden gap-3">
      <div className="flex flex-col">
        <Input.withPause>
          <Input.Text
            value={query}
            placeholder="Search a icon..."
            onChange={(e) => setQuery(e)}
          />
        </Input.withPause>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,_minmax(40px,_1fr))] gap-3 auto-rows-[40px] overflow-y-scroll w-full">
        {iconObjects
          .filter((e) => e.name.toLowerCase().includes(query.toLowerCase()))
          ?.map((e) => (
            <button
              key={`icon-${e.name}`}
              className="flex justify-center items-center rounded-[8px] hover:bg-gray-600"
              onClick={() => {
                const parser = new DOMParser();
                const svgDOM = parser
                  .parseFromString(e.svg, "image/svg+xml")
                  .querySelector("svg");

                if (svgDOM) {
                  const serializer = new XMLSerializer();
                  const svgString = serializer.serializeToString(svgDOM);
                  onCreate(svgString, e.name);
                }
              }}
            >
              <div
                dangerouslySetInnerHTML={{
                  __html: e.svg,
                }}
              />
            </button>
          ))}
      </div>
    </section>
  );
};
