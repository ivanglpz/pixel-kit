import { isInstanceChildId } from "./components/address";

export type Topic =
  | "doc"
  | "selection"
  | "history"
  | "viewport"
  | "tool"
  | "interaction"
  | `node:${string}`;

export type Listener = () => void;

export interface Store<State> {
  readonly getState: () => State;
  readonly setState: (next: State, topics: readonly Topic[]) => void;
  readonly subscribe: (topic: Topic, listener: Listener) => () => void;
}

interface Subscription {
  readonly topic: Topic;
  readonly listener: Listener;
}

interface Cell<State> {
  state: State;
  subscriptions: readonly Subscription[];
}

export function nodeTopic(nodeId: string): Topic {
  return isInstanceChildId(nodeId) ? "doc" : `node:${nodeId}`;
}

function uniqueTopics(topics: readonly Topic[]): readonly Topic[] {
  return topics.filter((topic, index) => topics.indexOf(topic) === index);
}

export function createStore<State>(initial: State): Store<State> {
  const cell: Cell<State> = { state: initial, subscriptions: [] };

  const getState = () => cell.state;

  const setState = (next: State, topics: readonly Topic[]) => {
    cell.state = next;
    const changed = uniqueTopics(topics);
    cell.subscriptions
      .filter((subscription) => changed.includes(subscription.topic))
      .forEach((subscription) => subscription.listener());
  };

  const subscribe = (topic: Topic, listener: Listener) => {
    const subscription: Subscription = { topic, listener };
    cell.subscriptions = [...cell.subscriptions, subscription];
    return () => {
      cell.subscriptions = cell.subscriptions.filter(
        (candidate) => candidate !== subscription,
      );
    };
  };

  return { getState, setState, subscribe };
}
