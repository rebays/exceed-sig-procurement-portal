import { InvalidTransitionError } from "./errors";

export type TransitionTable<S extends string, A extends string> = Record<S, Partial<Record<A, S>>>;

export type StateMachine<S extends string, A extends string> = {
  /** Returns the next state or throws InvalidTransitionError. */
  next(state: S, action: A): S;
  can(state: S, action: A): boolean;
  /** Actions available from a given state. */
  allowed(state: S): A[];
  isTerminal(state: S): boolean;
};

export function defineMachine<S extends string, A extends string>(
  table: TransitionTable<S, A>,
): StateMachine<S, A> {
  return {
    next(state, action) {
      const to = table[state]?.[action];
      if (!to) throw new InvalidTransitionError(state, action);
      return to;
    },
    can(state, action) {
      return Boolean(table[state]?.[action]);
    },
    allowed(state) {
      return Object.keys(table[state] ?? {}) as A[];
    },
    isTerminal(state) {
      return Object.keys(table[state] ?? {}).length === 0;
    },
  };
}
