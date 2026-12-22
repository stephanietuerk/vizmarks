/** A D3 format string, or a function that returns the label of a tick. */
export type TickFormat<Tick> = string | ((value: Tick) => string);
