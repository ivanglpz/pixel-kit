import { selectCurrentPageId, selectPageColor } from "../bridge/selectors";
import { useCoreSelector } from "../bridge/useCoreSelector";
import { useDispatch } from "../bridge/useDispatch";
import { Input } from "../components/input";

export function SidebarRightColorBg() {
  const dispatch = useDispatch();

  const pageId = useCoreSelector("doc", selectCurrentPageId);
  const color = useCoreSelector("doc", selectPageColor);

  if (pageId === null || color === null) return null;

  const handleChange = (nextColor: string) => {
    dispatch({ kind: "setPageColor", pageId, color: nextColor });
  };

  return (
    <section className="flex flex-col gap-1.5">
      <Input.Label text="Color" />
      <Input.Container id={`pixel-kit-canvas-color`}>
        <Input.Grid>
          <Input.IconContainer>
            <Input.Color
              id={`pixel-kit-canvas-color`}
              value={color}
              onChange={handleChange}
            />
          </Input.IconContainer>
          <Input.Label text={`#${color.replace(/#/, "")}`} />
        </Input.Grid>
      </Input.Container>
    </section>
  );
}
