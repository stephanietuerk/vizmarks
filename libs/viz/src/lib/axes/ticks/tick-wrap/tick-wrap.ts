/** Specifies how axis tick labels wrap. */
export interface TickWrap {
  readonly maintainXPosition: boolean;
  readonly maintainYPosition: boolean;
  readonly lineHeight: number;
  readonly breakOnChars: string[];
  readonly spaceAroundBreakChars: boolean;
  readonly width:
    | 'bandwidth'
    | number
    | ((chartWidth: number, numOfTicks: number) => number)
    | undefined;
}
