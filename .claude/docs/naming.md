# Naming: extended detail

> Summarizes `.claude/rules/naming.md` (the pattern and banned names per category, file names, collisions, length) and adds the examples, the helper verb table, the unions, mutations and hook-value conventions and the checklist. Folder layout is in `.claude/rules/architecture.md`.

---

## 1. Primitive values

### 1.1 Strings

A noun for the content. Add a format suffix only when the format is the point.

| Pattern | Example |
| --- | --- |
| content noun | `projectName`, `searchQuery`, `fontFamily` |
| identifier | `shapeId`, `pageId`, `targetParentId` (`id` alone only inside its own entity) |
| format-bearing | `todayYMD` (`YYYY-MM-DD`), `selectedMonthYM` (`YYYY-MM`), `expiresAtIso`, `previewDataUrl` |

**Banned:** `xxxString`, `xxxStr`, `xxxText` unless it is literally UI copy, `str`, `s`.

### 1.2 Numbers

A quantity noun, with the unit when it has one.

| Pattern | Example |
| --- | --- |
| count | `totalPages`, `selectedCount`, `rowsPerPage` |
| index | `page`, `stepIndex` |
| with unit | `days`, `durationMs`, `strokeWidthPx` |
| ratio | `zoom`, `opacity`, `progress` |

**Banned:** `xxxNumber`, `num`, `n`, `xxxLength` as a variable (read `shapes.length` where it's used, or name it `shapeCount`), `xxxAmount` for a count.

### 1.3 Booleans

A predicate with `is`, `has`, `can` or `should`, positive and present tense.

| Prefix | Meaning | Example |
| --- | --- | --- |
| `is` | state | `isSelected`, `isLocked`, `isExportDialogOpen` |
| `has` | presence | `hasChildren`, `hasNextPage`, `hasUnsavedChanges` |
| `can` | permission or capability | `canEdit`, `canUndo` |
| `should` | a decision the caller honours | `shouldSnapToGrid` |

```ts
const isExpired = session.expiresAtIso < nowIso;
const hasChildren = shape.children.length > 0;
```

Primitive props keep the library's names: dialogs take `open` and `onOpenChange`, inputs take `disabled`.

**Banned:** negatives (`isNotVisible`), `xxxFlag`, bare adjectives as state (`editing`, `dragging`), `showXxx` for a stored boolean (`showDeleteDialog` → `isDeleteDialogOpen`).

### 1.4 Dates

A `Date` is a plain noun. A date **string** carries its format, so nobody compares a `Date` with a string by accident.

```ts
const now = new Date();
const todayYMD = formatYMD(now);
```

**Banned:** `date` alone when there are several, `xxxDate` on a string without its format, `timestamp` for anything that isn't a Unix timestamp.

---

## 2. Collections

### 2.1 Arrays

A plural noun. A derived array says **how it differs** from its source.

| Pattern | Example |
| --- | --- |
| source | `shapes`, `pages`, `projects`, `members` |
| derived | `visibleShapes`, `lockedShapes`, `sortedPages` |
| snapshot | `previousShapes` |
| ids | `selectedShapeIds`, `invitedMemberIds` |

Selection state is a `string[]` of ids, toggled with `includes` and `filter`, never a `Set`.

**Banned:** `xxxList`, `xxxArray`, `xxxItems`, `xxxCollection`, a singular name for an array.

### 2.2 The element of a collection

The singular of the collection's noun. Table rows are `row` because the collection is `rows`.

```ts
pages.find((page) => page.id === pageId);
shapes.filter((shape) => shape.isVisible);
rows.map((row) => row.email);
```

**Banned:** `item`, `el`, `x`, `d`, `r`, `obj`, single letters, `i` for anything that isn't an index.

### 2.3 Lookups

Say what maps **from** and **to** with `X_BY_Y` or `xByY`.

```ts
const ICON_BY_TOOL: Record<ShapeTool, IconComponent> = { … };
const shapesById = buildShapesById(shapes);
```

**Banned:** `xxxMap`, `xxxDict`, `xxxLookup`, `xxxRecord`, `mapping`.

---

## 3. Objects and entities

### 3.1 One entity

The singular domain noun: `project`, `page`, `shape`, `user`, `organization`.

### 3.2 Several of the same entity in one scope

Qualify by **role or moment**, never by kind or number.

| Qualifier | Meaning | Example |
| --- | --- | --- |
| `active` | the one the app is scoped to | `activePage` |
| `selected` | the one the user picked | `selectedShape` |
| `target` | where an action moves something | `targetParentId` |
| `updated` | the server's answer after a mutation | `updatedProject` |
| `previous` | the snapshot before an optimistic write or an undo step | `previousShapes` |

**Banned:** `shape1`, `shapeObj`, `shapeData`, `shapeInfo`, `tmpShape`, `newShape` unless it is literally the created shape.

### 3.3 Discriminated unions

The value is the concept, the discriminant is `kind`, members are camelCase nouns.

```ts
type PageDialog =
	| { kind: "none" }
	| { kind: "renamePage"; pageId: string }
	| { kind: "deletePage"; pageId: string };

const [pageDialog, setPageDialog] = useState<PageDialog>(NO_PAGE_DIALOG);
```

One union replaces several `isXDialogOpen` booleans that can contradict each other.

**Banned:** `type` or `mode` as the discriminant, SCREAMING member values, `xxxState` as the value name.

### 3.4 Payloads and params

`payload` for a request body, `params` or `options` for a bag of settings passed in. Qualify only when two coexist.

---

## 4. Values that come out of hooks

### 4.1 Queries

Destructure and name each field after the **resource**. When two hooks return the same field names, suffix with the resource.

```tsx
const { data: projects, isLoading: isLoadingProjects } = useProjects();
const {
	data: members,
	isError: isMembersError,
	refetch: refetchMembers,
} = useOrganizationMembers(organizationId);
```

**Banned for new code:** `projectsQuery`, `membersResult`, `detail`, keeping `data` as `data`, `query.data.results` chains inside JSX.

### 4.2 Mutations

The **action as the user would say it**. The object is the action and its members read as English at every call site.

```tsx
const deleteProject = useDeleteProject();

const handleConfirmDelete = () =>
	deleteProject.mutate(project.id, {
		onSuccess: () => onOpenChange(false),
		onError: () => toast.error("The project couldn't be deleted"),
	});

<Button disabled={deleteProject.isPending} onClick={handleConfirmDelete} />
```

**Banned:** `xxxMutation`, `mutateXxx`, `doXxx`, `const { mutate: deleteProject }`.

### 4.3 `useState`

`[noun, setNoun]` or `[isX, setIsX]`.

```ts
const [zoom, setZoom] = useState(DEFAULT_ZOOM);
const [selectedShapeIds, setSelectedShapeIds] = useState<string[]>([]);
const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
```

**Banned:** `[state, setState]`, `[data, setData]`, `[value, setValue]` outside a generic input, `xxxState`, a bare `[open, setOpen]` when a component has more than one dialog.

### 4.4 Refs, atoms, memos

- `xxxRef` is allowed because it changes how you read the value: `stageRef`, `fileInputRef`.
- Atoms end in `Atom`: `selectedShapeIdsAtom`. Write-only atoms name the action: `deleteShapesAtom`.
- A `useMemo` or `useCallback` is named exactly like the value it wraps. **Banned:** `memoizedX`, `xCallback`.

---

## 5. Functions

### 5.1 Pure helpers

Verb + object. The verb tells the reader what comes back without reading the body.

| Verb | Returns | Example |
| --- | --- | --- |
| `find` | one element or `null` | `findShapeById` |
| `filter` | a subset | `filterVisibleShapes` |
| `resolve` | a value derived from inputs | `resolveRouteAccess` |
| `build` | a new structure | `buildShapeTree`, `buildExportStage` |
| `compute` | a calculation | `computeBounds` |
| `parse` | a typed value from `unknown` | `parseProjectDocument` |
| `format` | a display string | `formatFileSize` |
| `sort` | a new sorted copy | `sortPagesByOrder` |
| `toX`, `xToY` | a representation change | `toExportFileName`, `hexToRgba` |
| `is`, `has`, `can` | a boolean | `isFrameShape`, `hasChildren` |
| `add`, `remove`, `toggle` | a **new** structure | `toggleSelectedId`, `removeShapeFromTree` |
| `report` | sends to monitoring | `reportIssue` |

**Banned:** `process`, `manage`, `do`, `perform`, `run`, `transform`, `handle` outside event handlers, `get` for something that computes or searches, `check` for a boolean, `xxxHelper`, `xxxUtil`, `Async`, `Fn` or `Callback` suffixes.

### 5.2 Services

A `<resource>Service` object whose methods name the API action on the resource: `projectsService.getById(projectId)`, `projectsService.update(payload)`, `organizationsService.invite(organizationId, payload)`. `get` belongs here, for a GET request, and nowhere else.

### 5.3 Event handlers

`handle` + the user action. The prop it feeds is `on` + the same action.

```tsx
const handleDeletePress = (pageId: string) => setPageDialog({ kind: "deletePage", pageId });
const handleConfirmDelete = () => deletePage.mutate(pageDialog.pageId);

<DeletePageDialog onConfirm={handleConfirmDelete} />
```

When one component handles the same action for two entities, qualify by entity: `handleConfirmDeletePage`, `handleConfirmDeleteShape`.

**Banned:** `onXxx` for the implementation, `xxxHandler`, `handleClick` or `handleChange` with no object, `handleXxx` for functions no UI event calls.

### 5.4 Library options

The library's own names (`queryFn`, `mutationFn`, `onSuccess`, `onError`). Parameters inside them are named by role: `(updatedProject, payload)`, `(error, variables, context)`.

---

## 6. Types

### 6.1 Entities and shapes

The concept in PascalCase. Suffixes that **carry information** stay:

| Suffix | Means | Example |
| --- | --- | --- |
| `Props` | a component's props | `DeleteProjectDialogProps` |
| `Response` | the server's shape of a resource | `ProjectResponse`, `LoginResponse` |
| `Payload` | a request body | `UpdateProjectPayload` |
| `Params`, `Options` | a bag of arguments | `ExportImageOptions` |
| `FormValues` | a form's values inferred from its schema | `LoginFormValues` |
| `Row` | one row of a table | `MemberRow` |
| `Variables`, `Context`, `Config` | library generics, settings | |

**Banned for new types:** `IXxx`, `TXxx` (except generic parameters), `xxxType`, `xxxInterface`, `xxxModel`, `xxxDTO`, `xxxData`, `xxxItem`, `xxxState` for a plain shape.

### 6.2 Unions and `as const`

The `as const` source is the plural in `UPPER_SNAKE_CASE`; the type is derived from it.

```ts
export const SHAPE_TOOLS = ["box", "text", "image", "frame"] as const;
export type ShapeTool = (typeof SHAPE_TOOLS)[number];
```

Members mirror the API (`snake_case`) when they come from the server and are camelCase when they are app-only.

**Banned:** `xxxEnum`, `xxxValues`, `enum` declarations.

### 6.3 Generic parameters

A single `T` when its meaning is obvious, otherwise `TData`, `TError`, `TVariables`, `TContext`. This is the only place a `T` prefix is allowed.

---

## 7. Components

What it **shows** or **lets the user do**, with the UI word the reader already knows.

| UI word | Example |
| --- | --- |
| `Card`, `Cards` | `ProjectCard` |
| `Dialog` | `DeleteProjectDialog`, `ExportDialog` |
| `Table`, `Row` | `MembersTable` |
| `Panel`, `Toolbar`, `Sidebar` | `LayersPanel`, `ShapeToolbar` |
| `Tab`, `Tabs` | `PagesTabs` |
| `Form`, `Picker`, `Select` | `LoginForm`, `ColorPicker`, `FontSelect` |
| `Guard`, `Layout`, `Wizard` | `AuthGuard`, `EditorLayout` |
| `Header`, `Button`, `Badge`, `Summary`, `List` | `ProjectHeader`, `LogoutButton` |

The screen a route renders is `XxxView`: `EditorView`, `ProjectsView`. Route files export a default function named `XxxPage` or `XxxLayout`.

### 7.1 Props

Data props are nouns (`project`, `shapes`), boolean props are predicates (`isDeleting`, `canEdit`) except primitive names like `open` and `disabled`, callbacks are `onX` (`onConfirm`, `onOpenChange`, `onSuccess`).

**Banned:** `xxxComponent`, `xxxWrapper`, `xxxContainer`, `xxxWidget`, `xxxItem` or `xxxCell` for a row, `CustomXxx`, `NewXxx`, `BaseXxx`, `GenericXxx`, `xxxScreen`, `View` on anything that isn't a screen, `xxxForm` for something that isn't a form, `data` or `item` as a prop that has a domain name, `handleXxx` as a prop.

---

## 8. Hooks

`use` + what the hook **gives you** or **lets you do**.

```ts
useProjects();
useSelectedShapes();
useDeleteProject();
useCurrentUser();
```

**Banned:** `useXxxQuery`, `useXxxMutation`, `useXxxData`, `useXxxState`, `useXxxLogic`, `useXxxHelper`, `useFetchXxx`, `useGetXxx`, `useLoadXxx`.

---

## 9. Constants

`UPPER_SNAKE_CASE` for a value that never changes at runtime. The name is the concept.

| Pattern | Example |
| --- | --- |
| query key | `PROJECTS_QUERY_KEY` |
| catalogue | `SHAPE_TOOLS`, `EXPORT_FORMATS` |
| config | `ENDPOINTS`, `CACHE_CONFIG` |
| limit | `MAX_ZOOM`, `MAX_UPLOAD_BYTES` |
| sentinel | `NO_PAGE_DIALOG` |
| lookup | `ICON_BY_TOOL` |

**Banned:** `xxxConstants`, `xxxValues`, `CONST_` prefix, `DEFAULT_` on something that isn't a default, camelCase for a true constant.

---

## 10. i18n keys

Only when the project has i18n. `<area>.<subarea>.<leaf>`. The first segment is the feature or area, nested as deep as the screen needs. The leaf is camelCase and named by its **role**: `title`, `description`, `empty`, `error`, `deleteError`, `confirmButton`. Plurals use the library's convention. Keys built from an API value keep the API's spelling.

**Banned:** keys that copy the English sentence, `text1`, `label2`, a new top-level area for a single key.

---

## 11. Collisions

When two things in one scope would share a name, distinguish by **role**, never by kind or number.

Wrong:

```ts
const shapeData = shapes.find((item) => item.id === parentId);
const { mutate: moveShapes, isPending: isPending2 } = useMoveShapes();
```

Right:

```ts
const targetParent = shapes.find((shape) => shape.id === targetParentId);
const moveShapes = useMoveShapes();
```

---

## 12. Checklist

1. Find the category above and apply its pattern.
2. Strip every banned prefix or suffix.
3. Read each usage aloud: `deleteProject.mutate(project.id)`, `if (hasChildren)`, `pages.find((page) => …)`. It should sound like English.
4. Two names collide? Rename by role.
5. A boolean without `is`, `has`, `can` or `should`? Fix it, unless it is a primitive prop like `open`.
6. A helper whose verb doesn't tell you what comes back? Pick one from 5.1.
