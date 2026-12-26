"use client";

import { createContext, useContext, type ReactNode } from "react";

export const PERSON_COLOR_COUNT = 8;

const NamesContext = createContext<string[]>([]);

/** Gives everyone in the group a different color, up to eight people. */
export function PeopleColorsProvider({
  names,
  children,
}: {
  names: string[];
  children: ReactNode;
}) {
  return (
    <NamesContext.Provider value={names}>{children}</NamesContext.Provider>
  );
}

/** Returns the color index for a name. People outside the group get a fixed one. */
export function usePersonColor() {
  const names = useContext(NamesContext);

  return (name: string) => {
    const position = names.indexOf(name);
    if (position >= 0) return position % PERSON_COLOR_COUNT;
    let hash = 0;
    for (const char of name) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
    return hash % PERSON_COLOR_COUNT;
  };
}
