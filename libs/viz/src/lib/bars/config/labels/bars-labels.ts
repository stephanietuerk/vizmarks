export interface BarsLabels<Datum> {
  readonly color: {
    readonly default: string;
    readonly withinBarAlternative: string;
  };
  readonly display: boolean;
  readonly noValueFunction: (d: Datum) => string;
  readonly offset: number;
}
